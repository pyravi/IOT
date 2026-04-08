
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
  scannedNetworks: WifiNetwork[];

  // Actions
  toggleRelay: (id: number, state?: boolean) => void;
  addLog: (message: string, level?: LogEntry['level']) => void;
  setConnectionStatus: (status: RelayStore['connectionStatus']) => void;
  setConnectionMode: (mode: 'MQTT' | 'Bluetooth') => void;
  updateSettings: (settings: Partial<RelayStore>) => void;
  isConfigured: () => boolean;
  scanWifi: () => Promise<void>;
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
      mqttPort: '8883',
      mqttUsername: '',
      mqttPass: '',
      mqttTopicPrefix: 'homeautomation/esp32',

      isScanningWifi: false,
      scannedNetworks: [],

      toggleRelay: (id, state) => set((s) => {
        const newRelays = s.relays.map(r => {
          if (r.id === id) {
            const nextActive = state !== undefined ? state : !r.active;
            return { ...r, active: nextActive };
          }
          return r;
        });
        
        const target = newRelays.find(r => r.id === id);
        const action = target?.active ? 'ON' : 'OFF';
        
        let logMsg = '';
        if (s.connectionMode === 'MQTT') {
          logMsg = `PUB: ${s.mqttTopicPrefix}/relay/${id}/set -> ${action}`;
        } else {
          logMsg = `BT SEND: R${id}${action}`;
        }
        
        return {
          relays: newRelays,
          logs: [...s.logs, {
            id: Math.random().toString(36).substr(2, 9),
            timestamp: new Date().toLocaleTimeString([], { hour12: false }),
            message: logMsg,
            level: s.connectionMode === 'MQTT' ? 'mqtt' : 'bluetooth'
          }]
        };
      }),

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
      
      isConfigured: () => {
        const s = get();
        // A minimal configuration requires a broker or an SSID to be useful
        return !!(s.mqttBroker && s.mqttTopicPrefix) || (!!s.ssid && !!s.wifiPass);
      },

      scanWifi: async () => {
        set({ isScanningWifi: true });
        // Simulate ESP32 Scanning for networks
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const mockNetworks: WifiNetwork[] = [
          { ssid: 'Home-WiFi-5G', rssi: -45, secure: true },
          { ssid: 'Starlink_Guest', rssi: -60, secure: true },
          { ssid: 'ESP32_Config_AP', rssi: -30, secure: false },
          { ssid: 'Neighborhood_Net', rssi: -85, secure: true },
        ];
        
        set({ 
          scannedNetworks: mockNetworks,
          isScanningWifi: false 
        });
        get().addLog('System: WiFi Scan Complete - Found 4 Networks', 'info');
      }
    }),
    {
      name: 'circuit-commander-storage-v2',
      partialize: (state) => ({
        ssid: state.ssid,
        wifiPass: state.wifiPass,
        bluetoothName: state.bluetoothName,
        mqttBroker: state.mqttBroker,
        mqttPort: state.mqttPort,
        mqttUsername: state.mqttUsername,
        mqttPass: state.mqttPass,
        mqttTopicPrefix: state.mqttTopicPrefix,
        connectionMode: state.connectionMode,
      }),
    }
  )
);
