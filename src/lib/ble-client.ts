const BLE_SERVICE_UUID = '12345678-1234-5678-1234-56789abcdef0';
const BLE_COMMAND_UUID = '12345678-1234-5678-1234-56789abcdef1';
const BLE_EVENT_UUID = '12345678-1234-5678-1234-56789abcdef2';

export interface BleEventMessage {
  type: string;
  message?: string;
  networks?: Array<{
    ssid: string;
    rssi: number;
    secure: boolean;
  }>;
  wifi?: boolean;
  mqtt?: boolean;
  ip?: string;
}

interface BleConnection {
  device: {
    name?: string;
    gatt?: {
      connected?: boolean;
      connect: () => Promise<unknown>;
    };
    addEventListener: (type: string, listener: EventListener) => void;
    removeEventListener: (type: string, listener: EventListener) => void;
  };
  server: {
    getPrimaryService: (uuid: string) => Promise<{
      getCharacteristic: (charUuid: string) => Promise<{
        startNotifications: () => Promise<void>;
        writeValueWithoutResponse: (value: Uint8Array) => Promise<void>;
        addEventListener: (type: string, listener: EventListener) => void;
        removeEventListener: (type: string, listener: EventListener) => void;
        value?: DataView | null;
      }>;
    }>;
  };
  commandCharacteristic: {
    writeValueWithoutResponse: (value: Uint8Array) => Promise<void>;
  };
  eventCharacteristic: {
    startNotifications: () => Promise<void>;
    addEventListener: (type: string, listener: EventListener) => void;
    removeEventListener: (type: string, listener: EventListener) => void;
  };
}

let connection: BleConnection | null = null;
let wifiScanResolver: ((value: BleEventMessage) => void) | null = null;
let wifiScanRejecter: ((reason?: unknown) => void) | null = null;
let wifiScanTimeoutId: ReturnType<typeof setTimeout> | null = null;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function cleanupPendingScan(error?: Error) {
  if (wifiScanTimeoutId) {
    clearTimeout(wifiScanTimeoutId);
    wifiScanTimeoutId = null;
  }

  if (error && wifiScanRejecter) {
    wifiScanRejecter(error);
  }

  wifiScanResolver = null;
  wifiScanRejecter = null;
}

function parseEventMessage(raw: string): BleEventMessage {
  try {
    const parsed = JSON.parse(raw) as BleEventMessage;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.type !== 'string') {
      return { type: 'error', message: 'Invalid BLE payload' };
    }
    return parsed;
  } catch {
    return { type: 'error', message: 'Invalid BLE JSON payload' };
  }
}

function handleDisconnected() {
  connection = null;
  cleanupPendingScan(new Error('Bluetooth device disconnected.'));
}

function handleEventNotification(event: Event) {
  const target = event.target as { value?: DataView | null };
  const value = target?.value;
  if (!value) {
    return;
  }

  const bytes = new Uint8Array(value.buffer as ArrayBuffer, value.byteOffset, value.byteLength);
  const message = parseEventMessage(textDecoder.decode(bytes));

  if (message.type === 'wifi_scan_result' && wifiScanResolver) {
    if (wifiScanTimeoutId) {
      clearTimeout(wifiScanTimeoutId);
      wifiScanTimeoutId = null;
    }
    const resolver = wifiScanResolver;
    wifiScanResolver = null;
    wifiScanRejecter = null;
    resolver(message);
    return;
  }

  if (message.type === 'error' && wifiScanRejecter) {
    cleanupPendingScan(new Error(message.message || 'BLE command failed on device.'));
  }
}

async function ensureConnection(preferredName: string): Promise<BleConnection> {
  if (connection?.device.gatt?.connected) {
    return connection;
  }

  if (!('bluetooth' in navigator)) {
    throw new Error('Web Bluetooth is not supported in this browser.');
  }

  const bluetoothApi = (navigator as Navigator & {
    bluetooth?: {
      requestDevice: (options: {
        filters: Array<Record<string, unknown>>;
        optionalServices?: string[];
      }) => Promise<unknown>;
    };
  }).bluetooth;

  if (!bluetoothApi) {
    throw new Error('Web Bluetooth API is not available in this browser.');
  }

  const trimmedName = preferredName.trim();
  const filters: Array<Record<string, unknown>> = trimmedName
    ? [{ namePrefix: trimmedName }, { services: [BLE_SERVICE_UUID] }]
    : [{ services: [BLE_SERVICE_UUID] }];

  const device = await bluetoothApi.requestDevice({
    filters,
    optionalServices: [BLE_SERVICE_UUID],
  }) as BleConnection['device'];

  const gattServer = device.gatt;
  if (!gattServer || typeof gattServer.connect !== 'function') {
    throw new Error('Unable to access GATT server for selected device.');
  }

  const server = await gattServer.connect() as BleConnection['server'];
  const service = await server.getPrimaryService(BLE_SERVICE_UUID);
  const commandCharacteristic = await service.getCharacteristic(BLE_COMMAND_UUID);
  const eventCharacteristic = await service.getCharacteristic(BLE_EVENT_UUID);

  await eventCharacteristic.startNotifications();
  eventCharacteristic.removeEventListener('characteristicvaluechanged', handleEventNotification as EventListener);
  eventCharacteristic.addEventListener('characteristicvaluechanged', handleEventNotification as EventListener);

  device.removeEventListener('gattserverdisconnected', handleDisconnected);
  device.addEventListener('gattserverdisconnected', handleDisconnected);

  connection = {
    device,
    server,
    commandCharacteristic,
    eventCharacteristic,
  };

  return connection;
}

async function writeCommand(payload: Record<string, unknown>) {
  if (!connection) {
    throw new Error('Bluetooth device is not connected.');
  }
  const body = `${JSON.stringify(payload)}\n`;
  await connection.commandCharacteristic.writeValueWithoutResponse(textEncoder.encode(body));
}

export async function sendConfigOverBluetooth(
  preferredName: string,
  payload: {
    ssid: string;
    wifiPass: string;
    bluetoothName: string;
    mqttBroker: string;
    mqttPort: string;
    mqttUsername: string;
    mqttPass: string;
    mqttTopicPrefix: string;
  },
  options?: { requireExistingConnection?: boolean }
) {
  if (options?.requireExistingConnection) {
    if (!connection?.device.gatt?.connected) {
      throw new Error('Bluetooth device is not connected. Scan for device first.');
    }
  } else {
    await ensureConnection(preferredName);
  }

  await writeCommand({
    type: 'config_set',
    ...payload,
  });
}

export function isBluetoothConnected() {
  return !!connection?.device.gatt?.connected;
}

export async function connectBluetoothDevice(preferredName: string) {
  const active = await ensureConnection(preferredName);
  return active.device.name || preferredName || 'ESP32 device';
}

export async function requestWifiScanOverBluetooth(
  preferredName: string,
  options?: { requireExistingConnection?: boolean }
) {
  if (options?.requireExistingConnection) {
    if (!connection?.device.gatt?.connected) {
      throw new Error('Bluetooth device is not connected. Scan for device first.');
    }
  } else {
    await ensureConnection(preferredName);
  }

  cleanupPendingScan();

  const result = new Promise<BleEventMessage>((resolve, reject) => {
    wifiScanResolver = resolve;
    wifiScanRejecter = reject;
    wifiScanTimeoutId = setTimeout(() => {
      cleanupPendingScan(new Error('Timed out waiting for WiFi scan result over Bluetooth.'));
    }, 15000);
  });

  await writeCommand({ type: 'wifi_scan' });
  return result;
}
