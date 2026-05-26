# ESP32 Air Quality Monitor — Firebase Bridge

Part of **Project Proton** — built for Eco-thon 26.

A Node.js script that reads real-time air quality data from an ESP32 sensor module over serial and uploads it to Firebase Firestore for persistent cloud storage.

---

## How it works

ESP32 (GP2Y1010 + MQ7) → USB Serial → Node.js → Firebase Firestore

---

## Sensors

| Sensor | Measures |
|--------|----------|
| GP2Y1010AU0F | Dust density (µg/m³), air quality label |
| MQ7 | CO level (ppm), Rs resistance, digital threshold |

---

## Data stored per reading

| Field | Description |
|-------|-------------|
| `dust_voltage` | Raw voltage from dust sensor |
| `dust_density` | Calculated dust density in µg/m³ |
| `dust_label` | Air quality label (Good, Moderate, etc.) |
| `co_raw` | Raw ADC value from MQ7 |
| `co_voltage` | MQ7 voltage |
| `co_rs` | Sensor resistance Rs |
| `co_ppm` | Estimated CO in ppm |
| `co_digital` | Digital threshold output |
| `co_status` | CO status label (Safe, Caution, etc.) |
| `alert` | `true` if unhealthy conditions detected |
| `timestamp` | ISO timestamp of reading |
| `device_id` | Sensor device identifier |

---

## Firestore structure

air_quality/
esp32_sensor_1          ← latest reading (always overwritten)
air_quality_history/
esp32_sensor_1/
readings/
<auto-id>           ← every reading, grows over time
<auto-id>

---

## Prerequisites

- Node.js v16+
- ESP32 connected via USB
- Firebase project with Firestore enabled
- `serviceAccountKey.json` from Firebase Console

---

## Getting Started

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/esp32-firebase-bridge.git
cd esp32-firebase-bridge
```

### 2. Install dependencies
```bash
npm install serialport @serialport/parser-readline firebase-admin
```

### 3. Add your Firebase service account
Download your service account key from:
Firebase Console → Project Settings → Service Accounts → Generate new private key

Place it in the project root as `serviceAccountKey.json`. This file is gitignored and must never be committed.

### 4. Set your COM port
Open `index.js` and update:
```js
const COM_PORT = 'COM5';  // change to your port
```
Not sure which port? Open Device Manager → Ports (COM & LPT) and look for your ESP32.

### 5. Run
```bash
node index.js
```

---

## Project Proton

This bridge is a component of **Project Proton**, developed for **Eco-thon 26** — a sustainability initiative focused on real-time environmental and health monitoring using low-cost IoT hardware.
