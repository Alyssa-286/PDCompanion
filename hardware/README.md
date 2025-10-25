# Hardware Module 🔧

This folder contains firmware and documentation for the PD SafeCap hardware components.

## 📦 Components

### 1. PD SafeCap (Cap Module)

- **File**: `pd_cap_esp32/pd_cap_esp32.ino`
- **Purpose**: Fall detection, head impact monitoring, SOS button
- **Microcontroller**: ESP32 DevKit V1 or ESP32-C3
- **Sensors**: MPU6050 (accelerometer + gyroscope)
- **Outputs**: Buzzer, LED, optional vibration motor

### 2. Wrist Companion

- **File**: `pd_wrist_esp32/pd_wrist_esp32.ino`
- **Purpose**: Hand tremor measurement
- **Microcontroller**: ESP32-C3 (low power)
- **Sensors**: MPU6050 (wrist-mounted)
- **Connectivity**: BLE or Wi-Fi

## 🛠️ Required Parts (Bill of Materials)

### Cap Module:

- [ ] ESP32 DevKit V1 or ESP32-C3 (x1)
- [ ] MPU6050 6-axis IMU (x1)
- [ ] Push button (SOS button) (x1)
- [ ] Buzzer (active or passive) (x1)
- [ ] LED (x1-3 for status indicators)
- [ ] 500-1000mAh LiPo battery (x1)
- [ ] Resistors: 10kΩ (x2), 220Ω (x3)
- [ ] Jumper wires
- [ ] Baseball cap or similar
- [ ] Foam padding for comfort
- [ ] Velcro strips for attachment

### Wrist Module:

- [ ] ESP32-C3 mini (x1)
- [ ] MPU6050 6-axis IMU (x1)
- [ ] 200-500mAh LiPo battery (x1)
- [ ] Wrist strap or band
- [ ] Small project box or 3D printed case
- [ ] Jumper wires

## 📚 Required Arduino Libraries

Install these through Arduino IDE Library Manager or PlatformIO:

```
- WiFi (built-in for ESP32)
- Wire (I2C communication, built-in)
- MPU6050 by Electronic Cats
- ArduinoJson (v6+)
- PubSubClient (for MQTT, optional)
- Firebase ESP32 Client (optional)
- BLE (built-in ESP32 library)
```

## 🔌 Pin Connections

See detailed wiring diagrams:

- `cap_pin_connections.txt` - Cap module pin layout
- `wrist_pin_connections.txt` - Wrist module pin layout
- `wiring_diagram.png` - Visual diagram (create this during assembly)

## ⚡ Power Management

- **Battery Safety**: Use protected LiPo batteries with over-discharge protection
- **Voltage**: ESP32 runs on 3.3V, can be powered via USB (5V) or battery (3.7V LiPo)
- **Charging**: Use TP4056 charging module for safe LiPo charging
- **Battery Life**:
  - Cap module: 6-8 hours (with Wi-Fi active)
  - Wrist module: 8-12 hours (BLE mode)

## 🚀 Getting Started

### Step 1: Set up Arduino IDE

1. Install Arduino IDE 2.0+
2. Add ESP32 board support:
   - Go to File → Preferences
   - Add to Additional Board Manager URLs:
     ```
     https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
     ```
   - Go to Tools → Board → Board Manager
   - Search "ESP32" and install "esp32 by Espressif Systems"

### Step 2: Connect Hardware

1. Follow the pin connection diagrams
2. Double-check power connections (3.3V and GND)
3. Connect ESP32 to computer via USB

### Step 3: Upload Code

1. Open `pd_cap_esp32/pd_cap_esp32.ino`
2. Update Wi-Fi credentials (SSID and password)
3. Update backend API URL
4. Select: Tools → Board → ESP32 Dev Module
5. Select correct COM port
6. Click Upload button

### Step 4: Test

1. Open Serial Monitor (115200 baud)
2. Watch for connection messages
3. Test sensors by moving the device
4. Press SOS button to test alert

## 🧪 Testing Without Backend

The firmware includes a test mode that prints sensor data to Serial Monitor:

1. Uncomment `#define DEBUG_MODE` in the code
2. Upload and open Serial Monitor
3. You'll see real-time sensor readings

## 📊 Data Flow

```
MPU6050 Sensor
    ↓
ESP32 (reads I2C)
    ↓
Filter & Process
    ↓
Detect Events (fall/tremor)
    ↓
Send to Backend (Wi-Fi/BLE)
```

## ⚙️ Configuration

Edit these values in the `.ino` files:

```cpp
// Wi-Fi credentials
const char* ssid = "YOUR_WIFI_NAME";
const char* password = "YOUR_WIFI_PASSWORD";

// Backend API endpoint
const char* serverUrl = "http://your-backend-url.com/api/sensor/event";

// Sensor sampling rate
const int SAMPLE_RATE = 100; // Hz

// Detection thresholds
const float FALL_THRESHOLD = 2.5; // G-force
const float TREMOR_FREQ_MIN = 3.0; // Hz
const float TREMOR_FREQ_MAX = 7.0; // Hz
```

## 🐛 Troubleshooting

### ESP32 won't upload

- Hold down BOOT button while clicking Upload
- Check correct COM port selected
- Try different USB cable

### MPU6050 not detected

- Check I2C connections (SDA, SCL)
- Check 3.3V power and GND
- Run I2C scanner sketch to verify address (usually 0x68)

### Wi-Fi won't connect

- Check SSID and password spelling
- Ensure 2.4GHz network (ESP32 doesn't support 5GHz)
- Check router security settings

### Battery drains fast

- Reduce Wi-Fi polling frequency
- Enable deep sleep mode when idle
- Check for short circuits

## 📁 File Structure

```
hardware/
├── README.md (this file)
├── pd_cap_esp32/
│   └── pd_cap_esp32.ino        # Cap firmware
├── pd_wrist_esp32/
│   └── pd_wrist_esp32.ino      # Wrist firmware
├── libraries/                   # Custom libraries (if any)
├── cap_pin_connections.txt     # Cap wiring guide
├── wrist_pin_connections.txt   # Wrist wiring guide
└── test_scripts/               # Standalone test sketches
    ├── test_mpu6050.ino        # Test IMU sensor
    ├── test_wifi.ino           # Test Wi-Fi connection
    └── test_button.ino         # Test SOS button
```

## 🎯 Next Steps

After uploading firmware:

1. Test each sensor individually
2. Calibrate thresholds based on real movements
3. Mount sensors securely in cap/wrist band
4. Test battery life
5. Integrate with backend API

## 🔗 Useful Resources

- [ESP32 Pinout Reference](https://randomnerdtutorials.com/esp32-pinout-reference-gpios/)
- [MPU6050 Library Documentation](https://github.com/ElectronicCats/mpu6050)
- [ESP32 Power Consumption Guide](https://lastminuteengineers.com/esp32-sleep-modes-power-consumption/)

## ⚠️ Safety Notes

- Never leave LiPo batteries charging unattended
- Don't expose batteries to high temperatures
- Use proper insulation to prevent shorts
- Keep electronics away from moisture
- Test thoroughly before wearing for extended periods
