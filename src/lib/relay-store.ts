import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  connectMqttClient,
  disconnectMqttClient,
  getActiveMqttClient,
  publishMqttMessage,
} from '@/lib/mqtt-client';
import {
  connectBluetoothDevice,
  isBluetoothConnected,
  requestWifiScanOverBluetooth,
  sendConfigOverBluetooth,
} from '@/lib/ble-client';

export type RelayType = 'light' | 'fan' | 'switch';

export interface RelayState {
  id: number;
  name: string;
  type: RelayType;
  active: boolean;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error' | 'mqtt' | 'bluetooth';
}

export interface WifiNetwork {
  ssid: string;
  rssi: number;
  secure: boolean;
}

export interface DeviceSettingsPayload {
  ssid: string;
  wifiPass: string;
  bluetoothName: string;
  mqttBroker: string;
  mqttPort: string;
  mqttUsername: string;
  mqttPass: string;
  mqttTopicPrefix: string;
}

interface RelayStore {
  relays: RelayState[];
  logs: LogEntry[];
  connectionStatus: 'Disconnected' | 'Connecting...' | 'Connected';
  connectionMode: 'MQTT' | 'Bluetooth';
  
  // Device Configuration
  ssid: string;
  wifiPass: string;
  bluetoothName: string;
  mqttBroker: string;
  mqttPort: string;
  mqttUsername: string;
  mqttPass: string;
  mqttTopicPrefix: string;

  // Scanning State
  isScanningWifi: boolean;
  isScanningBluetooth: boolean;
  bluetoothDeviceConnected: boolean;
  scannedNetworks: WifiNetwork[];

  // Actions
  toggleRelay: (id: number, state?: boolean) => Promise<void>;
  toggleAllRelays: (state: boolean) => Promise<void>;
  addLog: (message: string, level?: LogEntry['level']) => void;
  setConnectionStatus: (status: RelayStore['connectionStatus']) => void;
  setConnectionMode: (mode: 'MQTT' | 'Bluetooth') => void;
  updateSettings: (settings: Partial<RelayStore>) => void;
  saveDeviceConfig: (settings: DeviceSettingsPayload) => Promise<void>;
  isConfigured: () => boolean;
  scanBluetooth: (preferredName?: string) => Promise<void>;
  connectBluetooth: (preferredName?: string) => Promise<void>;
  scanWifi: () => Promise<void>;
  connectMqtt: () => Promise<void>;
  disconnectMqtt: () => void;
}

const initialRelays: RelayState[] = [
  { id: 1, name: 'Main Light', type: 'light', active: false },
  { id: 2, name: 'Bed Light', type: 'light', active: false },
  { id: 3, name: 'Ceiling Fan', type: 'fan', active: false },
  { id: 4, name: 'Kitchen Light', type: 'light', active: false },
  { id: 5, name: 'Relay 5', type: 'switch', active: false },
  { id: 6, name: 'Relay 6', type: 'switch', active: false },
  { id: 7, name: 'Relay 7', type: 'switch', active: false },
  { id: 8, name: 'Relay 8', type: 'switch', active: false },
];

export const useRelayStore = create<RelayStore>()(
  persist(
    (set, get) => ({
      relays: initialRelays,
      logs: [],
      connectionStatus: 'Disconnected',
      connectionMode: 'MQTT',
      
      // Default Config
      ssid: '',
      wifiPass: '',
      bluetoothName: 'ESP32-Relay-Control',
      mqttBroker: '',
      mqttPort: '8084',
      mqttUsername: '',
      mqttPass: '',
      mqttTopicPrefix: 'homeautomation/esp32-node32s',

      isScanningWifi: false,
      isScanningBluetooth: false,
      bluetoothDeviceConnected: false,
      scannedNetworks: [],

      toggleRelay: async (id, state) => {
        const s = get();
        const currentRelay = s.relays.find(r => r.id === id);
        const nextActive = state !== undefined ? state : !currentRelay?.active;
        const action = nextActive ? 'ON' : 'OFF';

        if (s.connectionMode === 'MQTT') {
          if (!s.mqttBroker || !s.mqttTopicPrefix) {
            s.addLog('MQTT ERR: Missing broker or topic prefix configuration', 'error');
            throw new Error('MQTT configuration is incomplete.');
          }

          try {
            if (!getActiveMqttClient()?.connected) {
              await get().connectMqtt();
            }

            const topic = `${get().mqttTopicPrefix}/relay/${id}/set`;
            await publishMqttMessage(topic, action);

            set(state => ({
              relays: state.relays.map(relay =>
                relay.id === id ? { ...relay, active: nextActive } : relay
              ),
            }));

            get().addLog(`PUB: ${topic} -> ${action}`, 'mqtt');
            return;
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown MQTT publish failure';
            get().setConnectionStatus('Disconnected');
            get().addLog(`MQTT ERR: ${message}`, 'error');
            throw error;
          }
        }

        set(state => ({
          relays: state.relays.map(relay =>
            relay.id === id ? { ...relay, active: nextActive } : relay
          ),
        }));
        get().addLog(`BT SEND: R${id}${action}`, 'bluetooth');
      },

      toggleAllRelays: async (state) => {
        const s = get();
        const action = state ? 'ON' : 'OFF';

        if (s.connectionMode === 'MQTT') {
          if (!s.mqttBroker || !s.mqttTopicPrefix) {
            s.addLog('MQTT ERR: Missing broker or topic prefix configuration', 'error');
            throw new Error('MQTT configuration is incomplete.');
          }

          try {
            if (!getActiveMqttClient()?.connected) {
              await get().connectMqtt();
            }

            const topic = `${get().mqttTopicPrefix}/all/set`;
            await publishMqttMessage(topic, action);

            set((current) => ({
              relays: current.relays.map((relay) => ({ ...relay, active: state })),
            }));

            get().addLog(`PUB: ${topic} -> ${action}`, 'mqtt');
            return;
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown MQTT publish failure';
            get().setConnectionStatus('Disconnected');
            get().addLog(`MQTT ERR: ${message}`, 'error');
            throw error;
          }
        }

        set((current) => ({
          relays: current.relays.map((relay) => ({ ...relay, active: state })),
        }));
        get().addLog(`BT SEND: ${action === 'ON' ? 'ALLON' : 'ALLOFF'}`, 'bluetooth');
      },

      addLog: (message, level = 'info') => set((s) => ({
        logs: [...s.logs, {
          id: Math.random().toString(36).substr(2, 9),
          timestamp: new Date().toLocaleTimeString([], { hour12: false }),
          message,
          level
        }]
      })),

      setConnectionStatus: (status) => set({ connectionStatus: status }),
      setConnectionMode: (mode) => set({ connectionMode: mode }),
      
      updateSettings: (settings) => set((state) => ({ ...state, ...settings })),

      saveDeviceConfig: async (settings) => {
        const s = get();
        const payload = {
          type: 'config_set',
          ...settings,
        };

        if (s.connectionMode === 'Bluetooth') {
          if (!isBluetoothConnected()) {
            throw new Error('Bluetooth device is not connected. Use "Scan for Device" first.');
          }

          get().addLog('BLE: Sending configuration packet to ESP32', 'bluetooth');
          await sendConfigOverBluetooth(
            settings.bluetoothName || s.bluetoothName,
            settings,
            { requireExistingConnection: true }
          );
          get().addLog('BLE: Configuration sent to ESP32 and saved', 'success');
          return;
        }

        if (!settings.mqttBroker || !settings.mqttTopicPrefix) {
          throw new Error('MQTT broker and topic prefix are required to save config over MQTT.');
        }

        let client = getActiveMqttClient();
        if (!client?.connected) {
          const connected = await connectMqttClient({
            broker: settings.mqttBroker,
            port: settings.mqttPort,
            username: settings.mqttUsername,
            password: settings.mqttPass,
            clientId: `config-save-${Math.random().toString(16).slice(2, 10)}`,
          });
          client = connected.client;
        }

        if (!client?.connected) {
          throw new Error('Unable to connect to MQTT broker for config save.');
        }

        const topic = `${settings.mqttTopicPrefix}/config/set`;
        await publishMqttMessage(topic, JSON.stringify(payload));
        get().addLog(`PUB: ${topic} -> config_set`, 'mqtt');
        get().addLog('MQTT: Configuration sent to ESP32 and saved', 'success');
      },
      
      isConfigured: () => {
        const s = get();
        // A minimal configuration requires a broker or an SSID to be useful
        return !!(s.mqttBroker && s.mqttTopicPrefix) || (!!s.ssid && !!s.wifiPass);
      },

      connectMqtt: async () => {
        const s = get();

        if (s.connectionMode !== 'MQTT') {
          return;
        }

        if (!s.mqttBroker) {
          set({ connectionStatus: 'Disconnected' });
          return;
        }

        set({ connectionStatus: 'Connecting...' });

        try {
          const { client, url } = await connectMqttClient({
            broker: s.mqttBroker,
            port: s.mqttPort,
            username: s.mqttUsername,
            password: s.mqttPass,
            clientId: `relay-dashboard-${Math.random().toString(16).slice(2, 10)}`,
          });

          client.removeAllListeners('close');
          client.removeAllListeners('offline');
          client.removeAllListeners('reconnect');
          client.removeAllListeners('error');

          client.on('close', () => {
            get().setConnectionStatus('Disconnected');
            get().addLog('MQTT: Connection closed', 'warning');
          });

          client.on('offline', () => {
            get().setConnectionStatus('Disconnected');
            get().addLog('MQTT: Client went offline', 'warning');
          });

          client.on('reconnect', () => {
            get().setConnectionStatus('Connecting...');
            get().addLog('MQTT: Reconnecting to broker...', 'warning');
          });

          client.on('error', (error) => {
            get().setConnectionStatus('Disconnected');
            get().addLog(`MQTT ERR: ${error.message}`, 'error');
          });

          const stateTopic = `${s.mqttTopicPrefix}/state`;
          const availabilityTopic = `${s.mqttTopicPrefix}/availability`;
          const statusTopic = `${s.mqttTopicPrefix}/command`;

          await new Promise<void>((resolve, reject) => {
            client.subscribe([stateTopic, availabilityTopic], (subscribeError?: Error | null) => {
              if (subscribeError) {
                reject(subscribeError);
                return;
              }
              resolve();
            });
          });
          get().addLog(`MQTT: Subscribed -> ${stateTopic}`, 'mqtt');
          get().addLog(`MQTT: Subscribed -> ${availabilityTopic}`, 'mqtt');

          await publishMqttMessage(statusTopic, 'STATUS');
          get().addLog(`PUB: ${statusTopic} -> STATUS`, 'mqtt');

          set({ connectionStatus: 'Connected' });
          get().addLog(`MQTT: Connected via ${url}`, 'success');
        } catch (error) {
          const rawMessage = error instanceof Error ? error.message : 'Unknown MQTT connection failure';
          const message = rawMessage.toLowerCase().includes('connack timeout')
            ? 'connack timeout (broker reachable but MQTT-over-WebSocket handshake failed). Check WS port/path, e.g. wss://host:8084/mqtt'
            : rawMessage;
          set({ connectionStatus: 'Disconnected' });
          get().addLog(
            `MQTT ERR: ${message}. Use a browser WebSocket endpoint like wss://broker:8084/mqtt.`,
            'error'
          );
          throw error;
        }
      },

      disconnectMqtt: () => {
        disconnectMqttClient(true);
        set({ connectionStatus: 'Disconnected' });
      },

      connectBluetooth: async (preferredName) => {
        const s = get();
        try {
          const deviceLabel = await connectBluetoothDevice(preferredName ?? s.bluetoothName);
          set({ bluetoothDeviceConnected: true });
          get().addLog(`BLE: Connected to ${deviceLabel}`, 'success');
        } catch (error) {
          set({ bluetoothDeviceConnected: false });
          const message = error instanceof Error ? error.message : 'Unknown BLE connection error';
          get().addLog(`BLE ERR: ${message}`, 'error');
          throw error;
        }
      },

      scanBluetooth: async (preferredName) => {
        set({ isScanningBluetooth: true });
        try {
          await get().connectBluetooth(preferredName);
        } finally {
          set({ isScanningBluetooth: false, bluetoothDeviceConnected: isBluetoothConnected() });
        }
      },

      scanWifi: async () => {
        const normalizeNetworks = (source: unknown): WifiNetwork[] => {
          if (!Array.isArray(source)) {
            return [];
          }

          const networks: WifiNetwork[] = [];
          for (const item of source) {
            if (!item || typeof item !== 'object') {
              continue;
            }
            const candidate = item as Partial<WifiNetwork>;
            if (typeof candidate.ssid !== 'string' || !candidate.ssid.trim()) {
              continue;
            }
            if (typeof candidate.rssi !== 'number' || Number.isNaN(candidate.rssi)) {
              continue;
            }
            networks.push({
              ssid: candidate.ssid,
              rssi: candidate.rssi,
              secure: Boolean(candidate.secure),
            });
          }

          return networks;
        };

        const parsePayload = (payload: string): WifiNetwork[] => {
          const parsed = JSON.parse(payload) as { type?: string; networks?: unknown };
          if (parsed.type !== 'wifi_scan_result') {
            throw new Error('Unexpected scan payload received from ESP32.');
          }
          return normalizeNetworks(parsed.networks);
        };

        set({ isScanningWifi: true });

        try {
          const s = get();

          if (s.connectionMode === 'Bluetooth') {
            if (!isBluetoothConnected()) {
              throw new Error('Bluetooth device is not connected. Click "Scan for Device" first.');
            }

            const response = await requestWifiScanOverBluetooth(
              s.bluetoothName,
              { requireExistingConnection: true }
            );
            const networks = normalizeNetworks(response.networks);
            set({
              scannedNetworks: networks,
              bluetoothDeviceConnected: isBluetoothConnected(),
            });
            get().addLog(`BLE: WiFi Scan Complete - Found ${networks.length} Networks`, 'success');
            return;
          }

          if (!s.mqttBroker || !s.mqttTopicPrefix) {
            throw new Error('MQTT broker and topic prefix are required for WiFi scan in MQTT mode.');
          }

          let client = getActiveMqttClient();
          if (!client?.connected) {
            const connected = await connectMqttClient({
              broker: s.mqttBroker,
              port: s.mqttPort,
              username: s.mqttUsername,
              password: s.mqttPass,
              clientId: `wifi-scan-${Math.random().toString(16).slice(2, 10)}`,
            });
            client = connected.client;
            get().addLog(`MQTT: WiFi scan channel connected via ${connected.url}`, 'success');
          }

          if (!client.connected) {
            throw new Error('Unable to connect to MQTT broker for WiFi scanning.');
          }

          const requestTopic = `${s.mqttTopicPrefix}/wifi/scan`;
          const resultTopic = `${s.mqttTopicPrefix}/wifi/scan/result`;

          const networks = await new Promise<WifiNetwork[]>((resolve, reject) => {
            let timeoutId: ReturnType<typeof setTimeout> | null = null;

            const cleanup = () => {
              if (timeoutId) {
                clearTimeout(timeoutId);
                timeoutId = null;
              }
              client.off('message', onMessage);
              client.unsubscribe(resultTopic);
            };

            const onMessage = (topic: string, message: Buffer) => {
              if (topic !== resultTopic) {
                return;
              }

              try {
                const parsedNetworks = parsePayload(message.toString());
                cleanup();
                resolve(parsedNetworks);
              } catch (error) {
                cleanup();
                reject(error);
              }
            };

            client.on('message', onMessage);
            client.subscribe(resultTopic, { qos: 0 }, async (subscribeErr?: Error | null) => {
              if (subscribeErr) {
                cleanup();
                reject(subscribeErr);
                return;
              }

              try {
                await publishMqttMessage(requestTopic, 'SCAN');
                get().addLog(`PUB: ${requestTopic} -> SCAN`, 'mqtt');
                timeoutId = setTimeout(() => {
                  cleanup();
                  reject(new Error('Timed out waiting for MQTT WiFi scan result.'));
                }, 15000);
              } catch (error) {
                cleanup();
                reject(error);
              }
            });
          });

          set({ scannedNetworks: networks });
          get().addLog(`MQTT: WiFi Scan Complete - Found ${networks.length} Networks`, 'success');
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown WiFi scan error';
          get().addLog(`SCAN ERR: ${message}`, 'error');
          throw error;
        } finally {
          set({ isScanningWifi: false });
        }
      }
    }),
    {
      name: 'home-assistant-storage-v2',
      version: 2,
      migrate: (persistedState: unknown) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return persistedState;
        }

        return {
          ...persistedState,
          wifiPass: '',
          mqttPass: '',
        };
      },
      partialize: (state) => ({
        ssid: state.ssid,
        bluetoothName: state.bluetoothName,
        mqttBroker: state.mqttBroker,
        mqttPort: state.mqttPort,
        mqttUsername: state.mqttUsername,
        mqttTopicPrefix: state.mqttTopicPrefix,
        connectionMode: state.connectionMode,
      }),
    }
  )
);
