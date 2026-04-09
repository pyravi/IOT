
# Home Assistant - IoT Relay Control

An AI-powered dashboard for controlling an 8-channel ESP32 relay system via MQTT and Bluetooth.

## 📱 Use as a Mobile App (APK Alternative)
This app is configured as a **Progressive Web App (PWA)**. To use it as a native app on your phone:
1. Deploy the app to **Vercel** or **Firebase** (see below).
2. Open your deployed URL in **Chrome** (Android) or **Safari** (iOS).
3. Tap the browser menu and select **"Install App"** or **"Add to Home Screen"**.
4. The dashboard will now appear as an icon on your phone and open in **full-screen mode**, behaving exactly like a native APK.

## 🚀 How to push to GitHub

If you see a `Permission denied (publickey)` error, it means you are trying to use SSH. Use the **HTTPS** method below:

### 1. Initialize and Push to Main
Open your terminal in the project folder and run:
```bash
# Initialize the local repository
git init

# Add all project files
git add .

# Create your first commit
git commit -m "feat: initial version of Home Assistant dashboard"

# Link your local repo to GitHub using HTTPS
git remote add origin https://github.com/pyravi/IOT.git

# Push the code to the main branch
git push -u origin main
```

### 2. Create and Push the Mobile Branch
```bash
# Create a new branch called mobile-app
git checkout -b mobile-app

# Push the new branch to GitHub
git push -u origin mobile-app
```

## 🌐 Free Deployment
1. Create a free account at [Vercel](https://vercel.com).
2. Connect your GitHub account and import your `IOT` repository.
3. Add your `GEMINI_API_KEY` to the **Environment Variables** section.
4. Click **Deploy**.

## 🔌 ESP32 Configuration
Ensure your ESP32 backend matches the defaults in `src/lib/relay-store.ts`:
- **Bluetooth Name:** `ESP32-Relay-Control`
- **MQTT Port:** `8883` (Secure)
- **Topic Prefix:** `homeautomation/esp32`

## 🛠 Features
- **AI Scheduling:** Natural language processing for relay commands.
- **Dual Mode:** Remote control via MQTT or Local control via Web Bluetooth.
- **WiFi Scanning:** Connect your ESP32 to home networks via the UI.
- **System Console:** Real-time logging of all hardware commands.



# Toubleshoot 

lsof -i :9002 -n -P
kill process id
npm run dev
npx vercel --prod