#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <WiFiClientSecure.h>
#include "emqxsl-ca.h"

#define ENABLE_LOCAL_WEB 0
#define ENABLE_BLUETOOTH 0

#if ENABLE_LOCAL_WEB
  #include <ESPAsyncWebServer.h>
  #include <AsyncTCP.h>
#endif

#if ENABLE_BLUETOOTH
  #include <BluetoothSerial.h>
#endif

const char* ssid = "Black Pearl";
const char* password = "Admin@12345!";
const char* bluetoothName = "ESP32-Relay-Control";

const char* mqttBroker = "df71f226.ala.asia-southeast1.emqxsl.com";
const uint16_t mqttPort = 8883;
const char* mqttUsername = "ESP32-Relay-Control";
const char* mqttPassword = "uSWWpu2nGhEVMqL";
const char* mqttTopicPrefix = "homeautomation/esp32-node32s";

#if ENABLE_LOCAL_WEB
AsyncWebServer server(80);
AsyncWebSocket ws("/ws");
#endif

#if ENABLE_BLUETOOTH
BluetoothSerial serialBT;
#endif

WiFiClientSecure secureClient;
PubSubClient mqttClient(secureClient);

#define RELAY_ON LOW
#define RELAY_OFF HIGH

uint8_t relayPins[8] = {13, 14, 16, 17, 18, 19, 21, 22};
bool relayState[8] = {0};

uint8_t dimPins[2] = {25, 26};
int dimValue[2] = {0, 0};

#if ENABLE_BLUETOOTH
String bluetoothBuffer;
#endif
bool wifiConnected = false;
bool apMode = false;
unsigned long lastMqttConnectAttempt = 0;

String buildTopic(const char* suffix) {
  return String(mqttTopicPrefix) + suffix;
}

String getState() {
  String json = "{";

  json += "\"relays\":[";
  for (int i = 0; i < 8; i++) {
    json += relayState[i] ? "1" : "0";
    if (i < 7) json += ",";
  }
  json += "],";

  json += "\"dim\":[";
  for (int i = 0; i < 2; i++) {
    json += dimValue[i];
    if (i < 1) json += ",";
  }
  json += "],";

  json += "\"wifi\":";
  json += wifiConnected ? "true" : "false";
  json += ",";
  json += "\"mqtt\":";
  json += mqttClient.connected() ? "true" : "false";
  json += ",";
  json += "\"ip\":\"";
  json += apMode ? WiFi.softAPIP().toString() : WiFi.localIP().toString();
  json += "\",";
  json += "\"broker\":\"";
  json += mqttBroker;
  json += "\",";
  json += "\"topicPrefix\":\"";
  json += mqttTopicPrefix;
  json += "\"";

  json += "}";
  return json;
}

void notifyClients() {
#if ENABLE_LOCAL_WEB
  ws.textAll(getState());
#endif
}

void publishState() {
  if (!mqttClient.connected()) {
    return;
  }

  const String state = getState();
  mqttClient.publish(buildTopic("/state").c_str(), state.c_str(), true);
}

void setRelay(int index, bool state) {
  if (index < 0 || index >= 8) {
    return;
  }

  relayState[index] = state;
  digitalWrite(relayPins[index], state ? RELAY_ON : RELAY_OFF);

  Serial.print("Relay ");
  Serial.print(index + 1);
  Serial.print(" -> GPIO ");
  Serial.print(relayPins[index]);
  Serial.print(" : ");
  Serial.println(state ? "ON" : "OFF");
}

void setDimmer(int channel, int value) {
  if (channel < 0 || channel >= 2) {
    return;
  }

  dimValue[channel] = constrain(value, 0, 255);
  ledcWrite(channel, dimValue[channel]);

  Serial.print("Dimmer ");
  Serial.print(channel + 1);
  Serial.print(" : ");
  Serial.println(dimValue[channel]);
}

void applyAndBroadcast() {
  notifyClients();
  publishState();
}

void printBluetoothHelp() {
#if ENABLE_BLUETOOTH
  Serial.println("Bluetooth commands:");
  Serial.println("  R1ON / R1OFF / R1TOGGLE");
  Serial.println("  R2ON ... R8OFF");
  Serial.println("  ALLON / ALLOFF");
  Serial.println("  D0:128 / D1:255");
  Serial.println("  STATUS");
#endif
}

bool handleRelayCommand(int relayNumber, const String& action) {
  if (relayNumber < 1 || relayNumber > 8) {
    return false;
  }

  const int index = relayNumber - 1;
  if (action == "ON" || action == "1") {
    setRelay(index, true);
  } else if (action == "OFF" || action == "0") {
    setRelay(index, false);
  } else if (action == "TOGGLE") {
    setRelay(index, !relayState[index]);
  } else {
    return false;
  }

  return true;
}

bool handleBluetoothCommand(String command) {
#if !ENABLE_BLUETOOTH
  (void)command;
  return false;
#else
  command.trim();
  command.toUpperCase();

  if (command.isEmpty()) {
    return false;
  }

  Serial.print("Bluetooth command: ");
  Serial.println(command);

  if (command == "ALLON") {
    for (int i = 0; i < 8; ++i) setRelay(i, true);
    applyAndBroadcast();
    serialBT.println("OK ALL ON");
    return true;
  }

  if (command == "ALLOFF") {
    for (int i = 0; i < 8; ++i) setRelay(i, false);
    applyAndBroadcast();
    serialBT.println("OK ALL OFF");
    return true;
  }

  if (command == "STATUS") {
    serialBT.println(getState());
    return true;
  }

  if (command == "HELP") {
    serialBT.println("Commands: R1ON R1OFF R1TOGGLE ALLON ALLOFF D0:128 D1:255 STATUS");
    return true;
  }

  if (command.startsWith("R")) {
    int relayNumber = 0;
    int pos = 1;

    while (pos < command.length() && isDigit(command[pos])) {
      relayNumber = relayNumber * 10 + (command[pos] - '0');
      ++pos;
    }

    const String action = command.substring(pos);
    if (handleRelayCommand(relayNumber, action)) {
      applyAndBroadcast();
      serialBT.println("OK " + command);
      return true;
    }
  }

  if (command.startsWith("D") && command.length() >= 4) {
    const int channel = command.substring(1, 2).toInt();
    const int separator = command.indexOf(':');
    if (separator > 1 && channel >= 0 && channel < 2) {
      setDimmer(channel, command.substring(separator + 1).toInt());
      applyAndBroadcast();
      serialBT.println("OK " + command);
      return true;
    }
  }

  serialBT.println("ERR Unknown command");
  return false;
#endif
}

void handleMqttMessage(char* topic, byte* payload, unsigned int length) {
  String topicText = topic;
  String message;
  for (unsigned int i = 0; i < length; ++i) {
    message += static_cast<char>(payload[i]);
  }
  message.trim();
  message.toUpperCase();

  Serial.print("MQTT message [");
  Serial.print(topicText);
  Serial.print("] ");
  Serial.println(message);

  const String relayPrefix = buildTopic("/relay/");
  const String dimmerPrefix = buildTopic("/dimmer/");

  if (topicText == buildTopic("/all/set")) {
    if (message == "ON" || message == "1") {
      for (int i = 0; i < 8; ++i) setRelay(i, true);
      applyAndBroadcast();
    } else if (message == "OFF" || message == "0") {
      for (int i = 0; i < 8; ++i) setRelay(i, false);
      applyAndBroadcast();
    }
    return;
  }

  if (topicText == buildTopic("/command")) {
    if (message == "STATUS") {
      publishState();
    }
    return;
  }

  if (topicText.startsWith(relayPrefix) && topicText.endsWith("/set")) {
    const String relayNumberText = topicText.substring(relayPrefix.length(), topicText.lastIndexOf('/'));
    const int relayNumber = relayNumberText.toInt();
    if (handleRelayCommand(relayNumber, message)) {
      applyAndBroadcast();
    }
    return;
  }

  if (topicText.startsWith(dimmerPrefix) && topicText.endsWith("/set")) {
    const String channelText = topicText.substring(dimmerPrefix.length(), topicText.lastIndexOf('/'));
    const int channel = channelText.toInt();
    if (channel >= 0 && channel < 2) {
      setDimmer(channel, message.toInt());
      applyAndBroadcast();
    }
  }
}

void connectMqtt() {
  if (!wifiConnected || apMode || mqttClient.connected()) {
    return;
  }

  if (millis() - lastMqttConnectAttempt < 5000) {
    return;
  }

  lastMqttConnectAttempt = millis();

  String clientId = "esp32-node32s-";
  clientId += String((uint32_t)(ESP.getEfuseMac() & 0xFFFFFFFF), HEX);

  Serial.print("Free heap before MQTT TLS connect: ");
  Serial.println(ESP.getFreeHeap());
  Serial.print("Connecting to EMQX broker ");
  Serial.print(mqttBroker);
  Serial.print(":");
  Serial.println(mqttPort);

  bool connected = false;
  if (strlen(mqttUsername) > 0) {
    connected = mqttClient.connect(clientId.c_str(), mqttUsername, mqttPassword);
  } else {
    connected = mqttClient.connect(clientId.c_str());
  }

  if (!connected) {
    Serial.print("MQTT connect failed, rc=");
    Serial.println(mqttClient.state());
    Serial.print("Free heap after MQTT failure: ");
    Serial.println(ESP.getFreeHeap());
    return;
  }

  Serial.println("MQTT connected");
  mqttClient.subscribe(buildTopic("/relay/+/set").c_str());
  mqttClient.subscribe(buildTopic("/dimmer/+/set").c_str());
  mqttClient.subscribe(buildTopic("/all/set").c_str());
  mqttClient.subscribe(buildTopic("/command").c_str());
  mqttClient.publish(buildTopic("/availability").c_str(), "online", true);
  publishState();
}

#if ENABLE_LOCAL_WEB
void onWsEvent(AsyncWebSocket* serverRef, AsyncWebSocketClient* client, AwsEventType type,
               void* arg, uint8_t* data, size_t len) {
  (void)serverRef;
  if (type == WS_EVT_CONNECT) {
    Serial.println("Web client connected");
    client->text(getState());
    return;
  }

  if (type != WS_EVT_DATA) {
    return;
  }

  AwsFrameInfo* info = static_cast<AwsFrameInfo*>(arg);
  if (!(info->final && info->index == 0 && info->len == len && info->opcode == WS_TEXT)) {
    return;
  }

  String msg;
  for (size_t i = 0; i < len; ++i) {
    msg += static_cast<char>(data[i]);
  }

  if (msg.startsWith("R")) {
    const int index = msg.substring(1).toInt();
    if (index >= 0 && index < 8) {
      setRelay(index, !relayState[index]);
      applyAndBroadcast();
    }
    return;
  }

  if (msg.startsWith("D")) {
    const int channel = msg.substring(1, 2).toInt();
    const int value = msg.substring(2).toInt();
    setDimmer(channel, value);
    applyAndBroadcast();
    return;
  }

  if (msg == "ALLON") {
    for (int i = 0; i < 8; ++i) setRelay(i, true);
    applyAndBroadcast();
    return;
  }

  if (msg == "ALLOFF") {
    for (int i = 0; i < 8; ++i) setRelay(i, false);
    applyAndBroadcast();
  }
}

const char index_html[] PROGMEM = R"rawliteral(
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ESP32 Control</title>
<style>
:root{--bg:#0b1220;--card:#111827;--accent:#22c55e;--off:#ef4444;--text:#e5e7eb;}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui;background:var(--bg);color:var(--text);padding:16px}
h2{text-align:center;margin-bottom:12px;font-weight:600}
.top{display:flex;gap:10px;margin-bottom:15px}
button{flex:1;padding:12px;border:none;border-radius:10px;font-weight:600;cursor:pointer}
.onBtn{background:var(--accent);color:#022c22;}
.offBtn{background:#1f2937;color:#ddd;}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px}
.card{background:var(--card);padding:12px;border-radius:12px;text-align:center}
.toggle{margin-top:10px;padding:10px;border-radius:8px;border:none;width:100%;font-weight:600}
.on{background:var(--accent);color:#022c22;}
.off{background:var(--off);color:white;}
.sliderBox{margin-top:18px}
.slider{width:100%;margin-top:10px}
.label{font-size:13px;opacity:.7}
.status{margin-top:14px;font-size:13px;line-height:1.6;opacity:.85}
code{background:#1f2937;padding:2px 6px;border-radius:6px}
</style>
</head>
<body>
<h2>ESP32 EMQX Smart Control</h2>
<div class="top">
  <button class="onBtn" onclick="send('ALLON')">ALL ON</button>
  <button class="offBtn" onclick="send('ALLOFF')">ALL OFF</button>
</div>
<div class="grid" id="relays"></div>
<div class="sliderBox">
  <div class="label">Dimmer 1</div>
  <input type="range" min="0" max="255" class="slider" id="d0" oninput="dim(0,this.value)">
  <div class="label">Dimmer 2</div>
  <input type="range" min="0" max="255" class="slider" id="d1" oninput="dim(1,this.value)">
</div>
<div class="sliderBox">
  <div class="label">Bluetooth device: <strong>ESP32-Relay-Control</strong></div>
  <div class="label">MQTT broker: <code>df71f226.ala.asia-southeast1.emqxsl.com:8883</code></div>
  <div class="label">Topic prefix: <code>homeautomation/esp32-node32s</code></div>
</div>
<div class="status" id="status">Connecting...</div>
<script>
let ws = new WebSocket(`ws://${location.hostname}/ws`);
function send(msg){ ws.send(msg); }
function dim(ch,val){ ws.send("D"+ch+val); }
function render(data){
  let html="";
  data.relays.forEach((r,i)=>{
    html+=`<div class="card"><div>Relay ${i+1}</div><button class="toggle ${r?'on':'off'}" onclick="send('R${i}')">${r?'ON':'OFF'}</button></div>`;
  });
  document.getElementById("relays").innerHTML = html;
  document.getElementById("d0").value = data.dim[0];
  document.getElementById("d1").value = data.dim[1];
  document.getElementById("status").innerHTML =
    `Wi-Fi: ${data.wifi ? 'Connected' : 'Offline'}<br>` +
    `MQTT: ${data.mqtt ? 'Connected' : 'Disconnected'}<br>` +
    `IP: ${data.ip}<br>` +
    `Broker: ${data.broker}<br>` +
    `Topic Prefix: ${data.topicPrefix}`;
}
ws.onmessage = (e)=>{ render(JSON.parse(e.data)); };
</script>
</body>
</html>
)rawliteral";
#endif

void setup() {
  Serial.begin(115200);
  delay(800);

  Serial.println();
  Serial.println("ESP32 EMQX relay dashboard boot");
  Serial.println("Relay mapping:");
  for (int i = 0; i < 8; i++) {
    Serial.print("  Relay ");
    Serial.print(i + 1);
    Serial.print(" -> GPIO ");
    Serial.println(relayPins[i]);
  }

  for (int i = 0; i < 8; i++) {
    pinMode(relayPins[i], OUTPUT);
    digitalWrite(relayPins[i], RELAY_OFF);
  }

  for (int i = 0; i < 2; i++) {
    ledcSetup(i, 5000, 8);
    ledcAttachPin(dimPins[i], i);
    setDimmer(i, 0);
  }

  secureClient.setCACert(EMQXSL_CA_CRT);
  secureClient.setHandshakeTimeout(20);

  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(ssid, password);

  if (WiFi.waitForConnectResult() != WL_CONNECTED) {
    wifiConnected = false;
    apMode = true;
    WiFi.softAP("ESP32-EMQX", "12345678");
    Serial.println("AP IP:");
    Serial.println(WiFi.softAPIP());
    Serial.println("MQTT unavailable until ESP32 joins normal Wi-Fi");
  } else {
    wifiConnected = true;
    apMode = false;
    Serial.println("WiFi IP:");
    Serial.println(WiFi.localIP());
    Serial.print("EMQX broker: ");
    Serial.print(mqttBroker);
    Serial.print(":");
    Serial.println(mqttPort);
    Serial.print("MQTT topic prefix: ");
    Serial.println(mqttTopicPrefix);
  }

  mqttClient.setServer(mqttBroker, mqttPort);
  mqttClient.setCallback(handleMqttMessage);
  connectMqtt();

#if ENABLE_BLUETOOTH
  if (serialBT.begin(bluetoothName)) {
    Serial.print("Bluetooth ready: ");
    Serial.println(bluetoothName);
    printBluetoothHelp();
  } else {
    Serial.println("Bluetooth failed to start");
  }
#endif

#if ENABLE_LOCAL_WEB
  ws.onEvent(onWsEvent);
  server.addHandler(&ws);
  server.on("/", HTTP_GET, [](AsyncWebServerRequest* request) {
    request->send_P(200, "text/html", index_html);
  });
  server.begin();
#endif
}

void loop() {
#if ENABLE_LOCAL_WEB
  ws.cleanupClients();
#endif

  if (wifiConnected) {
    connectMqtt();
    mqttClient.loop();
  }

#if ENABLE_BLUETOOTH
  while (serialBT.available()) {
    const char ch = static_cast<char>(serialBT.read());
    if (ch == '\n' || ch == '\r') {
      if (!bluetoothBuffer.isEmpty()) {
        handleBluetoothCommand(bluetoothBuffer);
        bluetoothBuffer = "";
      }
      continue;
    }

    bluetoothBuffer += ch;
  }
#endif
}
