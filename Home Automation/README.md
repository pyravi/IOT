# Home Automation ESP32 Relay Wiring

This project uses a NodeMCU-32S (`ESP32`) with an `HL-58S` 8-channel relay module.

## ESP32 To Relay Pin Diagram

Use this wiring between the ESP32 and relay board inputs:

| Relay Channel | Relay Input | ESP32 GPIO |
| --- | --- | --- |
| Relay 1 | `IN1` | `GPIO 13` |
| Relay 2 | `IN2` | `GPIO 14` |
| Relay 3 | `IN3` | `GPIO 16` |
| Relay 4 | `IN4` | `GPIO 17` |
| Relay 5 | `IN5` | `GPIO 18` |
| Relay 6 | `IN6` | `GPIO 19` |
| Relay 7 | `IN7` | `GPIO 21` |
| Relay 8 | `IN8` | `GPIO 22` |

## Other Pins Used

| Purpose | ESP32 GPIO |
| --- | --- |
| Dimmer 1 | `GPIO 25` |
| Dimmer 2 | `GPIO 26` |

## Power Wiring

- Relay board power must come from an external `5V` supply
- Connect relay board `GND` to ESP32 `GND`
- Do not power the relay board from ESP32 `3.3V`
- The relay logic in the code is `active LOW`

## Basic Connection Layout

```text
ESP32                Relay Board
-----                -----------
GPIO 13  ----------> IN1
GPIO 14  ----------> IN2
GPIO 16  ----------> IN3
GPIO 17  ----------> IN4
GPIO 18  ----------> IN5
GPIO 19  ----------> IN6
GPIO 21  ----------> IN7
GPIO 22  ----------> IN8
GND      ----------> GND

External 5V Supply -> Relay VCC / JD-VCC
```

## Wi-Fi

Current Wi-Fi settings in code:

- SSID: `Black Pearl`
- Password: set in [src/main.cpp](/Users/ravishanker.singh/Documents/PlatformIO/Projects/Home%20Automation/src/main.cpp)

After upload, open the serial monitor:

```bash
~/.platformio/penv/bin/pio device monitor -p /dev/cu.usbserial-110 -b 115200
```

Then open the IP shown in serial monitor in your browser.

## Upload

```bash
~/.platformio/penv/bin/pio run -t upload
~/.platformio/penv/bin/pio device monitor -p /dev/cu.usbserial-110 -b 115200
```

## Browser MQTT Test Page

Open [mqtt-test.html](/Users/ravishanker.singh/Documents/PlatformIO/Projects/Home%20Automation/mqtt-test.html) in a browser to test the EMQX topics without MQTTX.

- Broker URL used by the page: `wss://df71f226.ala.asia-southeast1.emqxsl.com:8084/mqtt`
- Username: `ESP32-Relay-Control`
- Password: same EMQX Cloud password used in the firmware
- Default topic prefix: `homeautomation/esp32-node32s`
- It subscribes to:
  - `homeautomation/esp32-node32s/state`
  - `homeautomation/esp32-node32s/availability`
- It can publish relay, dimmer, and manual MQTT commands directly from the browser over secure WebSocket

## Quick Test

1. Power the relay board with external `5V`
2. Connect common `GND` between ESP32 and relay board
3. Upload the firmware
4. Open the web page from the IP shown in serial monitor
5. Toggle one relay at a time and confirm click and channel LED

## Important Notes

- If Relay 1 to Relay 4 do not work, first verify the wiring matches the GPIO table above
- If the serial monitor disconnects when a relay switches, check relay board power and grounding
- Keep AC load wiring away from the ESP32 USB cable and logic wires
