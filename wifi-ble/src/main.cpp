#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <Preferences.h>
#include <NimBLEDevice.h>

const char* apSsid = "ESP32-IOT";
const char* apPassword = "iotadmin@12345!";

WebServer server(80);
Preferences prefs;

String wifiStatus = "Not connected";
String bleStatus = "Not connected";
String savedSsid;
String savedPassword;
String wifiScanHtml;
String bleScanHtml;

NimBLEClient* bleClient = nullptr;
NimBLEServer* bleServer = nullptr;
NimBLEService* bleService = nullptr;
NimBLECharacteristic* bleCharacteristic = nullptr;

String bleConnectedAddress;

String esc(const String& s) {
  String out = s;
  out.replace("&", "&amp;");
  out.replace("<", "&lt;");
  out.replace(">", "&gt;");
  out.replace("\"", "&quot;");
  return out;
}

void loadWifiCreds() {
  prefs.begin("cfg", true);
  savedSsid = prefs.getString("ssid", "");
  savedPassword = prefs.getString("pass", "");
  prefs.end();
}

void saveWifiCreds(const String& ssid, const String& pass) {
  prefs.begin("cfg", false);
  prefs.putString("ssid", ssid);
  prefs.putString("pass", pass);
  prefs.end();
  savedSsid = ssid;
  savedPassword = pass;
}

void startBleAdvertising() {
  bleServer = NimBLEDevice::createServer();
  bleService = bleServer->createService("180F");

  bleCharacteristic = bleService->createCharacteristic(
      "2A19",
      NIMBLE_PROPERTY::READ | NIMBLE_PROPERTY::WRITE
  );
  bleCharacteristic->setValue("ESP32 BLE Ready");
  bleService->start();

  NimBLEAdvertising* advertising = NimBLEDevice::getAdvertising();
  advertising->addServiceUUID("180F");
  advertising->start();

  bleStatus = "Advertising as ESP32-BLE";
  Serial.println("BLE advertising started");
  Serial.println("BLE Name: ESP32-BLE");
}

bool connectHomeWifi(const String& ssid, const String& pass) {
  if (ssid.isEmpty()) {
    wifiStatus = "SSID is empty";
    return false;
  }

  WiFi.begin(ssid.c_str(), pass.c_str());
  unsigned long startMs = millis();

  while (WiFi.status() != WL_CONNECTED && millis() - startMs < 15000) {
    delay(300);
  }

  if (WiFi.status() == WL_CONNECTED) {
    wifiStatus = "Connected to " + ssid + " | IP: " + WiFi.localIP().toString();
    saveWifiCreds(ssid, pass);
    Serial.println(wifiStatus);
    return true;
  }

  wifiStatus = "Failed to connect to " + ssid;
  Serial.println(wifiStatus);
  return false;
}

void scanWifi() {
  Serial.println("Scanning Wi-Fi...");
  wifiScanHtml = "";

  int count = WiFi.scanNetworks();
  if (count <= 0) {
    wifiScanHtml = "<p>No Wi-Fi networks found</p>";
    return;
  }

  for (int i = 0; i < count; i++) {
    String ssid = WiFi.SSID(i);
    int rssi = WiFi.RSSI(i);
    wifiScanHtml += "<label style='display:block;margin:8px 0;'>"
                    "<input type='radio' name='ssid' value='" + esc(ssid) + "'>"
                    " " + esc(ssid) + " (" + String(rssi) + " dBm)"
                    "</label>";
  }
  WiFi.scanDelete();
}

void scanBle() {
  Serial.println("Scanning BLE...");
  bleScanHtml = "";

  NimBLEScan* scan = NimBLEDevice::getScan();
  scan->setActiveScan(false);

  NimBLEScanResults results = scan->start(4, false);

  if (results.getCount() == 0) {
    bleScanHtml = "<p>No BLE device found</p>";
    return;
  }

  for (int i = 0; i < results.getCount(); i++) {
    NimBLEAdvertisedDevice dev = results.getDevice(i);

    String name = dev.haveName() ? String(dev.getName().c_str()) : "Unknown";
    String mac = String(dev.getAddress().toString().c_str());

    Serial.print("BLE Device: ");
    Serial.print(name);
    Serial.print(" | MAC: ");
    Serial.println(mac);

    bleScanHtml += "<label style='display:block;margin:8px 0;'>"
                   "<input type='radio' name='address' value='" + mac + "'>"
                   + name + " | MAC: " + mac +
                   "</label>";
  }

  scan->clearResults();
}

bool connectBleAddress(const String& address) {
  if (address.isEmpty()) {
    bleStatus = "BLE address is empty";
    return false;
  }

  if (bleClient && bleClient->isConnected()) {
    bleClient->disconnect();
  }

  NimBLEAddress addr(address.c_str());
  bleClient = NimBLEDevice::createClient();

  Serial.print("Connecting BLE to: ");
  Serial.println(address);

  if (bleClient->connect(addr)) {
    bleConnectedAddress = address;
    bleStatus = "BLE connected to " + address;
    Serial.println(bleStatus);
    return true;
  }

  bleStatus = "BLE connect failed for " + address;
  Serial.println(bleStatus);
  return false;
}

void disconnectBle() {
  if (bleClient && bleClient->isConnected()) {
    bleClient->disconnect();
  }
  bleConnectedAddress = "";
  bleStatus = "BLE disconnected";
  Serial.println(bleStatus);
}

String page() {
  String html;
  html.reserve(9000);

  html += "<!DOCTYPE html><html><head><meta charset='UTF-8'>"
          "<meta name='viewport' content='width=device-width, initial-scale=1'>"
          "<title>ESP32 Wi-Fi + BLE</title>"
          "<style>"
          "body{font-family:Arial,sans-serif;background:#eef2f7;color:#111827;margin:0;padding:20px;}"
          ".wrap{max-width:900px;margin:0 auto;display:grid;gap:16px;}"
          ".card{background:#fff;border-radius:14px;padding:18px;box-shadow:0 8px 24px rgba(0,0,0,.08);}"
          "input[type=password],button{padding:10px;border-radius:10px;}"
          "button{border:none;background:#0f766e;color:#fff;cursor:pointer;margin-top:10px;}"
          ".status{background:#e0f2fe;padding:12px;border-radius:10px;margin:8px 0;}"
          "</style></head><body><div class='wrap'>";

  html += "<div class='card'><h2>ESP32 Access Point</h2>"
          "<div class='status'><b>AP SSID:</b> " + esc(String(apSsid)) + "</div>"
          "<div class='status'><b>AP Password:</b> " + esc(String(apPassword)) + "</div>"
          "<div class='status'><b>AP IP:</b> " + WiFi.softAPIP().toString() + "</div>"
          "<div class='status'><b>Wi-Fi Status:</b> " + esc(wifiStatus) + "</div>"
          "<div class='status'><b>BLE Status:</b> " + esc(bleStatus) + "</div>"
          "</div>";

  html += "<div class='card'><h2>Wi-Fi Scan</h2>"
          "<form method='POST' action='/scan-wifi'>"
          "<button type='submit'>Scan Wi-Fi</button></form>";

  if (wifiScanHtml.length()) {
    html += "<form method='POST' action='/connect-wifi'>" + wifiScanHtml +
            "<div style='margin-top:10px;'>"
            "<input type='password' name='password' placeholder='Wi-Fi password' style='width:100%;max-width:320px;'>"
            "</div><button type='submit'>Connect Wi-Fi</button></form>";
  }

  html += "</div>";

  html += "<div class='card'><h2>BLE Scan</h2>"
          "<form method='POST' action='/scan-ble'>"
          "<button type='submit'>Scan BLE</button></form>";

  if (bleScanHtml.length()) {
    html += "<form method='POST' action='/connect-ble'>" + bleScanHtml +
            "<button type='submit'>Connect BLE</button></form>"
            "<form method='POST' action='/disconnect-ble'>"
            "<button type='submit'>Disconnect BLE</button></form>";
  }

  html += "</div></div></body></html>";
  return html;
}

void handleRoot() {
  server.send(200, "text/html", page());
}

void handleScanWifi() {
  scanWifi();
  handleRoot();
}

void handleConnectWifi() {
  String ssid = server.arg("ssid");
  String pass = server.arg("password");
  connectHomeWifi(ssid, pass);
  handleRoot();
}

void handleScanBle() {
  scanBle();
  handleRoot();
}

void handleConnectBle() {
  connectBleAddress(server.arg("address"));
  handleRoot();
}

void handleDisconnectBle() {
  disconnectBle();
  handleRoot();
}

void setup() {
  Serial.begin(115200);
  delay(1000);

  WiFi.mode(WIFI_AP_STA);
  WiFi.softAP(apSsid, apPassword);

  loadWifiCreds();
  if (!savedSsid.isEmpty()) {
    connectHomeWifi(savedSsid, savedPassword);
  }

  NimBLEDevice::init("ESP32-BLE");
  startBleAdvertising();

  server.on("/", HTTP_GET, handleRoot);
  server.on("/scan-wifi", HTTP_POST, handleScanWifi);
  server.on("/connect-wifi", HTTP_POST, handleConnectWifi);
  server.on("/scan-ble", HTTP_POST, handleScanBle);
  server.on("/connect-ble", HTTP_POST, handleConnectBle);
  server.on("/disconnect-ble", HTTP_POST, handleDisconnectBle);
  server.begin();

  Serial.println("ESP32 UI started");
  Serial.print("Open: http://");
  Serial.println(WiFi.softAPIP());
}

void loop() {
  server.handleClient();
}