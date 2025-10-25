/*
 * ============================================
 * PD SafeCap - Wrist Module Firmware
 * ============================================
 *
 * PURPOSE:
 * This firmware runs on the ESP32 wrist companion device.
 * It continuously monitors hand tremors using an accelerometer/gyroscope
 * and sends tremor data to the backend for AI analysis.
 *
 * WHAT THIS FILE DOES:
 * 1. Reads motion data from wrist-mounted MPU6050 sensor
 * 2. Analyzes tremor frequency (3-7 Hz is typical for Parkinson's)
 * 3. Computes tremor features (amplitude, frequency, power)
 * 4. Sends data to backend via Wi-Fi or BLE
 * 5. Provides medication reminder acknowledgment button
 *
 * HARDWARE CONNECTIONS (see wrist_pin_connections.txt):
 * - MPU6050: SDA → GPIO21, SCL → GPIO22
 * - Med Button: GPIO 13 (optional - for "I took my meds" button)
 * - Status LED: GPIO 2 (built-in)
 * - Power: Small LiPo battery (200-500mAh)
 *
 * HOW TO USE:
 * 1. Install required libraries (see hardware/README.md)
 * 2. Update Wi-Fi credentials or use BLE mode
 * 3. Update API_ENDPOINT with your backend URL
 * 4. Upload to ESP32-C3 or ESP32 board
 * 5. Wear on wrist with sensor on top of hand
 * 6. Open Serial Monitor to see tremor measurements
 *
 * TREMOR DETECTION BASICS FOR BEGINNERS:
 * - Normal hand movement: mostly 0-2 Hz (slow)
 * - Parkinson's tremor: 3-7 Hz (rhythmic shaking)
 * - We use FFT (Fast Fourier Transform) to find dominant frequencies
 * - Higher amplitude at 3-7Hz = more severe tremor
 *
 * TODO FOR YOUR TEAM:
 * [ ] Implement simple FFT or moving average filter
 * [ ] Calibrate tremor detection thresholds
 * [ ] Add BLE mode for phone connectivity
 * [ ] Implement data buffering for offline mode
 * [ ] Add battery optimization (deep sleep)
 * [ ] Correlate tremor with medication timing
 *
 * ============================================
 */

// ============================================
// LIBRARY IMPORTS
// ============================================
#include <Wire.h>        // I2C communication
#include <WiFi.h>        // Wi-Fi connectivity
#include <HTTPClient.h>  // HTTP requests
#include <ArduinoJson.h> // JSON formatting
#include <MPU6050.h>     // MPU6050 sensor library

// Uncomment for detailed debug output
// #define DEBUG_MODE

// ============================================
// CONFIGURATION - UPDATE THESE!
// ============================================

// Wi-Fi Credentials
const char *WIFI_SSID = "YOUR_WIFI_SSID";
const char *WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// Backend API
const char *API_ENDPOINT = "http://192.168.1.100:5000/api/sensor/event";

// Device Info
const char *DEVICE_ID = "wrist_001";
const char *DEVICE_TYPE = "wrist";
const char *PATIENT_ID = "patient_001"; // TODO: Get from registration

// ============================================
// PIN DEFINITIONS
// ============================================
const int MPU_SDA_PIN = 21;
const int MPU_SCL_PIN = 22;
const int MED_BUTTON_PIN = 13; // Optional: medication acknowledgment
const int STATUS_LED_PIN = 2;

// ============================================
// TREMOR DETECTION SETTINGS
// ============================================
const int SAMPLE_RATE = 100; // Samples per second (Hz)
const int SAMPLE_INTERVAL = 1000 / SAMPLE_RATE;

const int WINDOW_SIZE = 200; // Number of samples per analysis window
                             // At 100Hz, 200 samples = 2 seconds

const float TREMOR_FREQ_MIN = 3.0;   // Minimum tremor frequency (Hz)
const float TREMOR_FREQ_MAX = 7.0;   // Maximum tremor frequency (Hz)
const float TREMOR_THRESHOLD = 0.15; // Minimum amplitude to count as tremor (g)

const unsigned long SEND_INTERVAL = 5000; // Send data every 5 seconds

// ============================================
// GLOBAL VARIABLES
// ============================================
MPU6050 mpu;

// Sensor readings
int16_t ax, ay, az;
int16_t gx, gy, gz;

float accel_x, accel_y, accel_z;
float gyro_x, gyro_y, gyro_z;

// Data buffering for analysis
float accelBuffer[WINDOW_SIZE];
int bufferIndex = 0;
bool bufferFull = false;

// Tremor features (computed every window)
float tremor_rms = 0.0;        // Root Mean Square of acceleration
float tremor_peak_freq = 0.0;  // Dominant frequency
float tremor_peak_power = 0.0; // Power at dominant frequency
float tremor_variance = 0.0;   // Variance of signal

// Timing
unsigned long lastSendTime = 0;
unsigned long lastButtonPress = 0;
const unsigned long DEBOUNCE_DELAY = 300;

// Connectivity
bool wifiConnected = false;
unsigned long lastReconnectAttempt = 0;
const unsigned long RECONNECT_INTERVAL = 30000;

// Medication tracking
volatile bool medButtonPressed = false;

// ============================================
// SETUP
// ============================================
void setup()
{
    Serial.begin(115200);
    Serial.println("\n\n========================================");
    Serial.println("PD SafeCap - Wrist Module Starting...");
    Serial.println("========================================");

    // Initialize pins
    pinMode(MED_BUTTON_PIN, INPUT_PULLUP);
    pinMode(STATUS_LED_PIN, OUTPUT);

    // Button interrupt
    attachInterrupt(digitalPinToInterrupt(MED_BUTTON_PIN), handleMedButton, FALLING);

    // Initialize I2C
    Wire.begin(MPU_SDA_PIN, MPU_SCL_PIN);

    // Initialize MPU6050
    Serial.println("Initializing MPU6050...");
    mpu.initialize();

    if (mpu.testConnection())
    {
        Serial.println("✓ MPU6050 connected!");
        blinkLED(3, 200);
    }
    else
    {
        Serial.println("✗ MPU6050 connection failed!");
        while (1)
        {
            blinkLED(1, 1000);
        }
    }

    // Configure sensor ranges
    mpu.setFullScaleAccelRange(MPU6050_ACCEL_FS_4); // ±4g
    mpu.setFullScaleGyroRange(MPU6050_GYRO_FS_500); // ±500°/s

    // Connect to Wi-Fi
    connectWiFi();

    Serial.println("Setup complete! Monitoring tremors...");
    Serial.println("========================================\n");
}

// ============================================
// MAIN LOOP
// ============================================
void loop()
{
    // Check Wi-Fi status
    if (WiFi.status() != WL_CONNECTED)
    {
        wifiConnected = false;
        if (millis() - lastReconnectAttempt > RECONNECT_INTERVAL)
        {
            connectWiFi();
            lastReconnectAttempt = millis();
        }
    }
    else
    {
        wifiConnected = true;
    }

    // Read sensor data
    readSensorData();

    // Calculate acceleration magnitude (total movement)
    float accelMagnitude = sqrt(accel_x * accel_x +
                                accel_y * accel_y +
                                accel_z * accel_z);

    // Add to buffer for analysis
    accelBuffer[bufferIndex] = accelMagnitude;
    bufferIndex++;

    // When buffer is full, analyze and send data
    if (bufferIndex >= WINDOW_SIZE)
    {
        bufferFull = true;
        bufferIndex = 0;

        // Compute tremor features
        computeTremorFeatures();

        // Print tremor status
        printTremorStatus();

        // Send data to backend (if connected and enough time passed)
        if (wifiConnected && millis() - lastSendTime > SEND_INTERVAL)
        {
            sendTremorData();
            lastSendTime = millis();
        }
    }

    // Handle medication button
    if (medButtonPressed)
    {
        medButtonPressed = false;
        Serial.println("💊 Medication acknowledged!");
        sendMedicationAck();
        blinkLED(3, 100);
    }

#ifdef DEBUG_MODE
    Serial.print("Accel: ");
    Serial.print(accel_x, 3);
    Serial.print(", ");
    Serial.print(accel_y, 3);
    Serial.print(", ");
    Serial.print(accel_z, 3);
    Serial.print(" | Mag: ");
    Serial.println(accelMagnitude, 3);
#endif

    delay(SAMPLE_INTERVAL);
}

// ============================================
// FUNCTION: Read Sensor Data
// ============================================
void readSensorData()
{
    mpu.getMotion6(&ax, &ay, &az, &gx, &gy, &gz);

    // Convert to g-force and deg/s
    accel_x = ax / 8192.0;
    accel_y = ay / 8192.0;
    accel_z = az / 8192.0;

    gyro_x = gx / 65.5;
    gyro_y = gy / 65.5;
    gyro_z = gz / 65.5;
}

// ============================================
// FUNCTION: Compute Tremor Features
// ============================================
// This analyzes the buffered data to extract tremor characteristics
void computeTremorFeatures()
{
    // 1. Calculate RMS (Root Mean Square)
    // RMS gives us average tremor amplitude
    float sum = 0.0;
    for (int i = 0; i < WINDOW_SIZE; i++)
    {
        // Subtract 1.0g (gravity) to get movement only
        float val = accelBuffer[i] - 1.0;
        sum += val * val;
    }
    tremor_rms = sqrt(sum / WINDOW_SIZE);

    // 2. Calculate variance
    // Variance tells us how much the signal fluctuates
    float mean = 0.0;
    for (int i = 0; i < WINDOW_SIZE; i++)
    {
        mean += accelBuffer[i];
    }
    mean /= WINDOW_SIZE;

    float variance_sum = 0.0;
    for (int i = 0; i < WINDOW_SIZE; i++)
    {
        float diff = accelBuffer[i] - mean;
        variance_sum += diff * diff;
    }
    tremor_variance = variance_sum / WINDOW_SIZE;

    // 3. Simple peak detection
    // TODO: Implement proper FFT here for frequency analysis
    // For now, use zero-crossing rate as a rough frequency estimate
    int zeroCrossings = 0;
    for (int i = 1; i < WINDOW_SIZE; i++)
    {
        if ((accelBuffer[i] > mean && accelBuffer[i - 1] < mean) ||
            (accelBuffer[i] < mean && accelBuffer[i - 1] > mean))
        {
            zeroCrossings++;
        }
    }

    // Estimate frequency from zero crossings
    // Frequency = (crossings / 2) / time_window
    float windowTime = WINDOW_SIZE / (float)SAMPLE_RATE; // seconds
    tremor_peak_freq = (zeroCrossings / 2.0) / windowTime;

    // Simple power estimate (RMS in tremor frequency range)
    if (tremor_peak_freq >= TREMOR_FREQ_MIN && tremor_peak_freq <= TREMOR_FREQ_MAX)
    {
        tremor_peak_power = tremor_rms;
    }
    else
    {
        tremor_peak_power = 0.0;
    }
}

// ============================================
// FUNCTION: Print Tremor Status
// ============================================
void printTremorStatus()
{
    Serial.println("\n--- Tremor Analysis ---");
    Serial.print("RMS Amplitude: ");
    Serial.print(tremor_rms, 4);
    Serial.println(" g");
    Serial.print("Dominant Freq: ");
    Serial.print(tremor_peak_freq, 2);
    Serial.println(" Hz");
    Serial.print("Power: ");
    Serial.print(tremor_peak_power, 4);
    Serial.println(" g");
    Serial.print("Variance: ");
    Serial.println(tremor_variance, 4);

    // Classify tremor severity
    if (tremor_peak_freq >= TREMOR_FREQ_MIN && tremor_peak_freq <= TREMOR_FREQ_MAX)
    {
        if (tremor_peak_power > TREMOR_THRESHOLD)
        {
            if (tremor_peak_power > 0.5)
            {
                Serial.println("⚠️  SEVERE TREMOR DETECTED");
            }
            else if (tremor_peak_power > 0.3)
            {
                Serial.println("⚠️  MODERATE TREMOR DETECTED");
            }
            else
            {
                Serial.println("⚠️  MILD TREMOR DETECTED");
            }
        }
        else
        {
            Serial.println("✓ No significant tremor");
        }
    }
    else
    {
        Serial.println("✓ Movement outside tremor frequency range");
    }
    Serial.println("----------------------\n");
}

// ============================================
// FUNCTION: Send Tremor Data to Backend
// ============================================
void sendTremorData()
{
    if (!wifiConnected)
    {
        Serial.println("Cannot send data - no Wi-Fi");
        return;
    }

    // Create JSON payload with tremor features
    StaticJsonDocument<768> doc;
    doc["deviceId"] = DEVICE_ID;
    doc["patientId"] = PATIENT_ID;
    doc["type"] = "tremor";
    doc["timestamp"] = millis();

    // Add computed features
    JsonObject features = doc.createNestedObject("features");
    features["rms"] = tremor_rms;
    features["peak_freq"] = tremor_peak_freq;
    features["peak_power"] = tremor_peak_power;
    features["variance"] = tremor_variance;
    features["sample_rate"] = SAMPLE_RATE;
    features["window_size"] = WINDOW_SIZE;

    // Add raw sensor snapshot (for AI training)
    features["accel_x"] = accel_x;
    features["accel_y"] = accel_y;
    features["accel_z"] = accel_z;
    features["gyro_x"] = gyro_x;
    features["gyro_y"] = gyro_y;
    features["gyro_z"] = gyro_z;

    String jsonString;
    serializeJson(doc, jsonString);

    // Send HTTP POST
    HTTPClient http;
    http.begin(API_ENDPOINT);
    http.addHeader("Content-Type", "application/json");

    int httpResponseCode = http.POST(jsonString);

    if (httpResponseCode > 0)
    {
        Serial.print("✓ Data sent. Response: ");
        Serial.println(httpResponseCode);
    }
    else
    {
        Serial.print("✗ Send failed: ");
        Serial.println(http.errorToString(httpResponseCode));
    }

    http.end();
}

// ============================================
// FUNCTION: Send Medication Acknowledgment
// ============================================
void sendMedicationAck()
{
    if (!wifiConnected)
        return;

    StaticJsonDocument<256> doc;
    doc["deviceId"] = DEVICE_ID;
    doc["patientId"] = PATIENT_ID;
    doc["type"] = "medication_ack";
    doc["timestamp"] = millis();
    doc["message"] = "Patient acknowledged medication";

    String jsonString;
    serializeJson(doc, jsonString);

    HTTPClient http;
    http.begin(API_ENDPOINT);
    http.addHeader("Content-Type", "application/json");
    http.POST(jsonString);
    http.end();

    Serial.println("✓ Medication acknowledgment sent");
}

// ============================================
// FUNCTION: Connect to Wi-Fi
// ============================================
void connectWiFi()
{
    Serial.print("Connecting to Wi-Fi: ");
    Serial.println(WIFI_SSID);

    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20)
    {
        delay(500);
        Serial.print(".");
        attempts++;
    }

    if (WiFi.status() == WL_CONNECTED)
    {
        Serial.println("\n✓ Wi-Fi connected!");
        Serial.print("IP: ");
        Serial.println(WiFi.localIP());
        wifiConnected = true;
        blinkLED(2, 100);
    }
    else
    {
        Serial.println("\n✗ Wi-Fi failed");
        wifiConnected = false;
    }
}

// ============================================
// INTERRUPT: Medication Button Handler
// ============================================
void IRAM_ATTR handleMedButton()
{
    unsigned long currentTime = millis();
    if (currentTime - lastButtonPress > DEBOUNCE_DELAY)
    {
        medButtonPressed = true;
        lastButtonPress = currentTime;
    }
}

// ============================================
// UTILITY: Blink LED
// ============================================
void blinkLED(int times, int delayMs)
{
    for (int i = 0; i < times; i++)
    {
        digitalWrite(STATUS_LED_PIN, HIGH);
        delay(delayMs);
        digitalWrite(STATUS_LED_PIN, LOW);
        delay(delayMs);
    }
}

// ============================================
// TODO: FUTURE IMPROVEMENTS
// ============================================
/*
 * BEGINNER-FRIENDLY NEXT STEPS:
 *
 * 1. IMPLEMENT REAL FFT:
 *    - Use ArduinoFFT library
 *    - Get accurate frequency spectrum
 *    - Better tremor detection
 *
 * 2. ADD MACHINE LEARNING:
 *    - Use TensorFlow Lite for Microcontrollers
 *    - Run tremor classifier on-device
 *    - Reduce cloud dependency
 *
 * 3. BATTERY OPTIMIZATION:
 *    - Implement deep sleep between readings
 *    - Wake up on motion or timer
 *    - Extend battery life to 12+ hours
 *
 * 4. BLE MODE:
 *    - Connect to smartphone via Bluetooth
 *    - Phone forwards data to backend
 *    - Save power (no Wi-Fi)
 *
 * 5. MEDICATION CORRELATION:
 *    - Track time since last medication
 *    - Detect "ON" vs "OFF" states
 *    - Provide insights on medication effectiveness
 *
 * 6. CALIBRATION MODE:
 *    - Let user record baseline (no tremor)
 *    - Auto-adjust thresholds per person
 *
 * 7. LOCAL STORAGE:
 *    - Use SPIFFS to store data when offline
 *    - Sync when connected
 *
 * 8. ADVANCED FEATURES:
 *    - Gyroscope-based tremor analysis
 *    - Multi-axis frequency analysis
 *    - Grip strength estimation
 */
