# Home Assistant - IOT Relay Control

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
git commit -m "feat: initial version of Home Assistant dashboard"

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

## 🌐 Free Deployment
You can deploy this dashboard for free using several platforms. Once deployed, you can access it from anywhere in the world.

### 1. Vercel (Recommended)
1. Create a free account at [Vercel](https://vercel.com).
2. Connect your GitHub account.
3. Select your `IOT` repository and click **Deploy**.
4. **Important:** Add your `GEMINI_API_KEY` to the Environment Variables section in the Vercel dashboard.

### 2. Firebase App Hosting
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Create a new project.
3. Navigate to **App Hosting** and connect your GitHub repository.
4. Follow the steps to deploy your Next.js site.

## 📱 Use as a Mobile App (Android APK Alternative)
To use this as a dedicated mobile app on your phone without needing a Play Store APK:
1. Open your deployed URL in **Chrome** (Android) or **Safari** (iOS).
2. Tap the **Menu** (three dots) or **Share** button.
3. Select **"Add to Home Screen"**.
4. The dashboard will now appear as an icon on your phone and open in **standalone mode** (full-screen, no address bar), just like a real APK.

## 🛠 Features
- **AI Scheduling:** Natural language processing for relay commands (e.g., "Turn off the lights in 30 minutes").
- **MQTT Mode:** Remote control via your MQTT broker.
- **Local Mode:** Direct control using Web Bluetooth (R1ON/R1OFF command structure).
- **WiFi Scanning:** Select from nearby networks and save credentials.
- **System Console:** Real-time logging of all PUB/SUB and Local commands.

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
