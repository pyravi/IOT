# Circuit Commander - IOT Relay Control

An AI-powered dashboard for controlling an 8-channel ESP32 relay system via MQTT and Bluetooth.

## 🚀 How to push to GitHub

If you see a `Permission denied (publickey)` error, it means you are trying to use SSH. Use the **HTTPS** method below instead:

### 1. Initialize and Push to Main
Open your terminal in the project folder and run:
```bash
# Initialize the local repository
git init

# Add all project files
git add .

# Create your first commit
git commit -m "feat: initial version of Circuit Commander dashboard"

# Link your local repo to GitHub using HTTPS
git remote add origin https://github.com/pyravi/IOT.git

# If you already added an origin, update it to HTTPS:
# git remote set-url origin https://github.com/pyravi/IOT.git

# Push the code to the main branch
git push -u origin main
```

### 2. Create and Push the Mobile Branch
After pushing to main, run these commands to create and push the `mobile-app` branch:
```bash
# Create a new branch called mobile-app
git checkout -b mobile-app

# Push the new branch to GitHub
git push -u origin mobile-app
```

## 🛠 Features
- **AI Scheduling:** Natural language processing for relay commands (e.g., "Turn off the lights in 30 minutes").
- **MQTT Mode:** Remote control via your MQTT broker.
- **Local Mode:** Direct control using Web Bluetooth (R1ON/R1OFF command structure).
- **WiFi Scanning:** Select from nearby networks and save credentials.
- **System Console:** Real-time logging of all PUB/SUB and Local commands.

## 📱 Mobile Optimized
The dashboard uses a responsive Sidebar layout. To view the **System Console** on mobile, click the **Terminal icon** in the top navigation bar.

## 🔌 ESP32 Configuration
Ensure your ESP32 backend is configured with the following defaults found in `src/lib/relay-store.ts`:
- **Bluetooth Name:** `ESP32-Relay-Control`
- **MQTT Port:** `8883` (Secure)
- **Topic Prefix:** `homeautomation/esp32`

## Development
Run the dashboard locally:
```bash
npm run dev
```

Run the Genkit AI developer UI:
```bash
npm run genkit:dev
```
