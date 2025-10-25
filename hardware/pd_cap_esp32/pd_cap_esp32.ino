/*
 * ============================================
 * PD SafeCap - Cap Module Firmware
 * ============================================
 *
 * PURPOSE:
 * This firmware runs on the ESP32 inside the PD SafeCap.
 * It monitors head movements for fall detection and allows
 * emergency SOS button alerts to caregivers.
 *
 * WHAT THIS FILE DOES:
 * 1. Reads acceleration data from MPU6050 sensor (mounted in cap)
 * 2. Detects sudden impacts/falls using threshold detection
 * 3. Listens for SOS button presses
 * 4. Sends alert data to backend API via Wi-Fi
 * 5. Provides buzzer/LED feedback to user
 *
 * HARDWARE CONNECTIONS (see cap_pin_connections.txt):
 * - MPU6050: SDA → GPIO21, SCL → GPIO22
 * - SOS Button: GPIO 13 (with pull-up resistor)
 * - Buzzer: GPIO 14
 * - Status LED: GPIO 2 (built-in LED)
 * - Power: 3.7V LiPo battery
 *
 * HOW TO USE:
 * 1. Install required libraries (see hardware/README.md)
 * 2. Update Wi-Fi credentials below (WIFI_SSID, WIFI_PASSWORD)
 * 3. Update API_ENDPOINT with your backend URL
 * 4. Upload to ESP32 Dev Module board
 * 5. Open Serial Monitor at 115200 baud to see debug output
 *
 * TEAM NOTES FOR BEGINNERS:
 * - setup() runs ONCE when device powers on
 * - loop() runs CONTINUOUSLY forever
 * - I2C is the protocol we use to talk to MPU6050 sensor
 * - HTTP POST is how we send data to the backend
 * - Interrupts are used for button presses (instant response)
 *
 * TODO FOR YOUR TEAM:
 * [ ] Calibrate FALL_THRESHOLD based on real testing
 * [ ] Add deep sleep mode to save battery
 * [ ] Implement local FFT for advanced detection
 * [ ] Add LED patterns for different alert types
 * [ ] Test and tune debounce timing for button
 *
 * ============================================
 */

// ============================================
// LIBRARY IMPORTS
// ============================================
#include <Wire.h>        // I2C communication for MPU6050
#include <WiFi.h>        // Wi-Fi connectivity
#include <HTTPClient.h>  // HTTP requests to backend
#include <ArduinoJson.h> // JSON data formatting
#include <MPU6050.h>     // MPU6050 sensor library

// Uncomment this line to enable detailed debug output
// #define DEBUG_MODE

// ============================================
// CONFIGURATION - UPDATE THESE VALUES!
// ============================================

// Wi-Fi Credentials (replace with your network)
const char *WIFI_SSID = "YOUR_WIFI_SSID";         // TODO: Your Wi-Fi name
const char *WIFI_PASSWORD = "YOUR_WIFI_PASSWORD"; // TODO: Your Wi-Fi password

// Backend API endpoint (replace with your server URL)
const char *API_ENDPOINT = "http://192.168.1.100:5000/api/sensor/event"; // TODO: Update this

// Device identification
const char *DEVICE_ID = "cap_001"; // Unique ID for this cap
const char *DEVICE_TYPE = "cap";
const char *PATIENT_ID = "patient_001"; // TODO: Get from registration

// ============================================
// PIN DEFINITIONS
// ============================================
const int MPU_SDA_PIN = 21;    // I2C data pin for MPU6050
const int MPU_SCL_PIN = 22;    // I2C clock pin for MPU6050
const int SOS_BUTTON_PIN = 13; // SOS emergency button
const int BUZZER_PIN = 14;     // Buzzer for alerts
const int STATUS_LED_PIN = 2;  // Built-in LED for status

// ============================================
// SENSOR THRESHOLDS
// ============================================
// These values determine when events are detected
// You'll need to tune these based on real-world testing

const float FALL_THRESHOLD = 2.5; // G-force (g) for fall detection
                                  // Normal activity: 0.8-1.2g
                                  // Fall/impact: >2.5g

const float INACTIVITY_THRESHOLD = 0.3;     // G-force for "not moving" detection
const unsigned long INACTIVITY_TIME = 5000; // Time (ms) to confirm fall (5 seconds)

const int SAMPLE_RATE = 100;                    // Sensor reading frequency (Hz)
const int SAMPLE_INTERVAL = 1000 / SAMPLE_RATE; // Delay between readings (ms)

// ============================================
// GLOBAL VARIABLES
// ============================================
MPU6050 mpu; // MPU6050 sensor object

// Sensor data storage
int16_t ax, ay, az; // Accelerometer raw values
int16_t gx, gy, gz; // Gyroscope raw values

float accel_x, accel_y, accel_z; // Accelerometer in g-force units
float gyro_x, gyro_y, gyro_z;    // Gyroscope in deg/s

// Fall detection state
bool fallDetected = false;
unsigned long fallDetectedTime = 0;
bool fallAlertSent = false;

// Button handling
volatile bool sosPressed = false; // 'volatile' because used in interrupt
unsigned long lastButtonPress = 0;
const unsigned long DEBOUNCE_DELAY = 300; // Prevent button bounce (ms)

// Wi-Fi and connectivity
bool wifiConnected = false;
unsigned long lastReconnectAttempt = 0;
const unsigned long RECONNECT_INTERVAL = 30000; // Try reconnect every 30s

// ============================================
// SETUP - RUNS ONCE AT STARTUP
// ============================================
void setup()
{
    // Initialize serial communication for debugging
    Serial.begin(115200);
    Serial.println("\n\n========================================");
    Serial.println("PD SafeCap - Cap Module Starting...");
    Serial.println("========================================");

    // Initialize pins
    pinMode(SOS_BUTTON_PIN, INPUT_PULLUP); // Button with internal pull-up
    pinMode(BUZZER_PIN, OUTPUT);
    pinMode(STATUS_LED_PIN, OUTPUT);

    // Set up button interrupt (triggers immediately when pressed)
    attachInterrupt(digitalPinToInterrupt(SOS_BUTTON_PIN), handleSOSButton, FALLING);

    // Initialize I2C for MPU6050
    Wire.begin(MPU_SDA_PIN, MPU_SCL_PIN);

    // Initialize MPU6050 sensor
    Serial.println("Initializing MPU6050...");
    mpu.initialize();

    // Check if sensor is connected
    if (mpu.testConnection())
    {
        Serial.println("✓ MPU6050 connected successfully!");
        blinkLED(3, 200); // Blink 3 times to indicate success
    }
    else
    {
        Serial.println("✗ MPU6050 connection failed!");
        Serial.println("Check your wiring and I2C address.");
        // TODO: Add error handling (continuous LED blink, etc.)
        while (1)
        {
            blinkLED(1, 1000); // Blink slowly forever if sensor fails
        }
    }

    // Configure MPU6050 settings
    mpu.setFullScaleAccelRange(MPU6050_ACCEL_FS_4); // ±4g range
    mpu.setFullScaleGyroRange(MPU6050_GYRO_FS_500); // ±500°/s range

    // Connect to Wi-Fi
    connectWiFi();

    Serial.println("Setup complete! Starting main loop...");
    Serial.println("========================================\n");
}

// ============================================
// MAIN LOOP - RUNS CONTINUOUSLY
// ============================================
void loop()
{
    // Check Wi-Fi connection
    if (WiFi.status() != WL_CONNECTED)
    {
        wifiConnected = false;
        // Try to reconnect periodically
        if (millis() - lastReconnectAttempt > RECONNECT_INTERVAL)
        {
            Serial.println("Wi-Fi disconnected. Attempting reconnect...");
            connectWiFi();
            lastReconnectAttempt = millis();
        }
    }
    else
    {
        wifiConnected = true;
    }

    // Read sensor data from MPU6050
    readSensorData();

    // Calculate total acceleration magnitude
    float accelMagnitude = sqrt(accel_x * accel_x +
                                accel_y * accel_y +
                                accel_z * accel_z);

#ifdef DEBUG_MODE
    // Print sensor values for debugging
    Serial.print("Accel: ");
    Serial.print(accel_x);
    Serial.print(", ");
    Serial.print(accel_y);
    Serial.print(", ");
    Serial.print(accel_z);
    Serial.print(" | Magnitude: ");
    Serial.println(accelMagnitude);
#endif

    // ============================================
    // FALL DETECTION LOGIC
    // ============================================
    // Algorithm: Look for sudden high acceleration followed by no movement

    if (!fallDetected && accelMagnitude > FALL_THRESHOLD)
    {
        // Sudden impact detected!
        Serial.println("⚠ High impact detected! Monitoring for fall...");
        fallDetected = true;
        fallDetectedTime = millis();
        fallAlertSent = false;

        // Sound buzzer briefly
        tone(BUZZER_PIN, 1000, 200); // 1000Hz for 200ms
    }

    // If we detected an impact, check if person is inactive (fell)
    if (fallDetected && !fallAlertSent)
    {
        unsigned long timeSinceImpact = millis() - fallDetectedTime;

        // Check if enough time has passed to confirm fall
        if (timeSinceImpact > INACTIVITY_TIME)
        {
            if (accelMagnitude < INACTIVITY_THRESHOLD)
            {
                // Person is inactive after impact - likely a fall!
                Serial.println("🚨 FALL CONFIRMED! Sending alert...");
                sendFallAlert();
                fallAlertSent = true;

                // Sound emergency buzzer
                for (int i = 0; i < 5; i++)
                {
                    tone(BUZZER_PIN, 2000, 200);
                    delay(300);
                }
            }
            else
            {
                // Person is moving - false alarm, reset
                Serial.println("False alarm - user is moving. Resetting.");
                fallDetected = false;
            }
        }
    }

    // ============================================
    // SOS BUTTON HANDLING
    // ============================================
    if (sosPressed)
    {
        sosPressed = false; // Reset flag

        Serial.println("🆘 SOS BUTTON PRESSED!");
        sendSOSAlert();

        // Provide haptic/audio feedback
        tone(BUZZER_PIN, 1500, 500);
        blinkLED(5, 100);
    }

    // TODO: Add periodic "heartbeat" data sending (every 5 minutes)
    // This lets backend know device is alive

    // Control loop timing
    delay(SAMPLE_INTERVAL);
}

// ============================================
// FUNCTION: Read Sensor Data from MPU6050
// ============================================
void readSensorData()
{
    // Read raw sensor values (16-bit integers)
    mpu.getMotion6(&ax, &ay, &az, &gx, &gy, &gz);

    // Convert to real units
    // MPU6050 scale: ±4g range = 8192 LSB/g
    accel_x = ax / 8192.0;
    accel_y = ay / 8192.0;
    accel_z = az / 8192.0;

    // MPU6050 scale: ±500°/s range = 65.5 LSB/(°/s)
    gyro_x = gx / 65.5;
    gyro_y = gy / 65.5;
    gyro_z = gz / 65.5;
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
        Serial.print("IP address: ");
        Serial.println(WiFi.localIP());
        wifiConnected = true;
        blinkLED(2, 100);
    }
    else
    {
        Serial.println("\n✗ Wi-Fi connection failed.");
        Serial.println("Device will continue trying to connect...");
        wifiConnected = false;
    }
}

// ============================================
// FUNCTION: Send Fall Alert to Backend
// ============================================
void sendFallAlert()
{
    if (!wifiConnected)
    {
        Serial.println("Cannot send alert - no Wi-Fi connection");
        // TODO: Store alert locally and retry later
        return;
    }

    // Create JSON payload
    StaticJsonDocument<512> doc;
    doc["deviceId"] = DEVICE_ID;
    doc["patientId"] = PATIENT_ID;
    doc["type"] = "fall";
    doc["timestamp"] = millis(); // TODO: Use real timestamp from NTP server
    doc["level"] = "critical";

    // Add sensor features
    JsonObject features = doc.createNestedObject("features");
    features["accel_x"] = accel_x;
    features["accel_y"] = accel_y;
    features["accel_z"] = accel_z;
    features["impact_magnitude"] = sqrt(accel_x * accel_x + accel_y * accel_y + accel_z * accel_z);

    // Convert to string
    String jsonString;
    serializeJson(doc, jsonString);

    // Send HTTP POST request
    HTTPClient http;
    http.begin(API_ENDPOINT);
    http.addHeader("Content-Type", "application/json");

    int httpResponseCode = http.POST(jsonString);

    if (httpResponseCode > 0)
    {
        Serial.print("✓ Alert sent successfully. Response code: ");
        Serial.println(httpResponseCode);
    }
    else
    {
        Serial.print("✗ Error sending alert: ");
        Serial.println(http.errorToString(httpResponseCode));
        // TODO: Implement retry logic
    }

    http.end();
}

// ============================================
// FUNCTION: Send SOS Alert to Backend
// ============================================
void sendSOSAlert()
{
    if (!wifiConnected)
    {
        Serial.println("Cannot send SOS - no Wi-Fi connection");
        return;
    }

    // Create JSON payload
    StaticJsonDocument<512> doc;
    doc["deviceId"] = DEVICE_ID;
    doc["patientId"] = PATIENT_ID;
    doc["type"] = "sos";
    doc["timestamp"] = millis();
    doc["level"] = "critical";
    doc["message"] = "User pressed SOS button";

    String jsonString;
    serializeJson(doc, jsonString);

    // Send HTTP POST request
    HTTPClient http;
    http.begin(API_ENDPOINT);
    http.addHeader("Content-Type", "application/json");

    int httpResponseCode = http.POST(jsonString);

    if (httpResponseCode > 0)
    {
        Serial.println("✓ SOS alert sent!");
    }
    else
    {
        Serial.println("✗ Failed to send SOS alert");
    }

    http.end();
}

// ============================================
// INTERRUPT HANDLER: SOS Button Press
// ============================================
// This function is called instantly when button is pressed
// Keep it SHORT - no delays or serial prints!
void IRAM_ATTR handleSOSButton()
{
    unsigned long currentTime = millis();

    // Debounce: ignore if pressed too soon after last press
    if (currentTime - lastButtonPress > DEBOUNCE_DELAY)
    {
        sosPressed = true;
        lastButtonPress = currentTime;
    }
}

// ============================================
// UTILITY FUNCTION: Blink LED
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
// TODO: ADDITIONAL FEATURES TO IMPLEMENT
// ============================================
/*
 * [ ] Add NTP time sync for accurate timestamps
 * [ ] Implement deep sleep mode when inactive (save battery)
 * [ ] Add battery level monitoring and low battery alerts
 * [ ] Store failed alerts in SPIFFS and retry when connected
 * [ ] Add RGB LED for different status colors
 * [ ] Implement local FFT for frequency analysis
 * [ ] Add vibration motor for silent alerts
 * [ ] Implement firmware OTA (Over-The-Air) updates
 * [ ] Add configuration via BLE app (no need to re-upload code)
 * [ ] Implement watchdog timer for crash recovery
 */
