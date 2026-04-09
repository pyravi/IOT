import mqtt, { type MqttClient, type IClientOptions } from 'mqtt';

let client: MqttClient | null = null;
let currentUrl: string | null = null;

function normalizeBaseUrl(rawBroker: string, rawPort?: string) {
  const broker = rawBroker.trim();
  const port = rawPort?.trim();

  if (!broker) {
    throw new Error('MQTT broker is required.');
  }

  if (broker.startsWith('ws://') || broker.startsWith('wss://')) {
    const parsed = new URL(broker);

    if (port && !parsed.port) {
      parsed.port = port;
    }

    if (!parsed.pathname || parsed.pathname === '/') {
      parsed.pathname = '/mqtt';
    }

    return parsed.toString();
  }

  if (port === '8883') {
    throw new Error(
      'Port 8883 is usually MQTT TCP/TLS, not WebSocket. Use your broker WebSocket port (commonly 8084/443) or provide a full wss:// URL.'
    );
  }

  const hasPath = broker.includes('/');
  const [hostPart, ...pathParts] = broker.split('/');
  const path = pathParts.length > 0 ? `/${pathParts.join('/')}` : '/mqtt';
  const protocol = port === '443' || port === '8084' || port === '8884' ? 'wss' : 'ws';
  const portSuffix = port ? `:${port}` : '';

  return `${protocol}://${hostPart}${portSuffix}${hasPath ? path : '/mqtt'}`;
}

export function getMqttWebSocketUrl(broker: string, port?: string) {
  return normalizeBaseUrl(broker, port);
}

export async function connectMqttClient(config: {
  broker: string;
  port?: string;
  username?: string;
  password?: string;
  clientId?: string;
}) {
  const url = normalizeBaseUrl(config.broker, config.port);

  if (client?.connected && currentUrl === url) {
    return { client, url };
  }

  if (client) {
    client.end(true);
    client = null;
  }

  const options: IClientOptions = {
    clean: true,
    connectTimeout: 6000,
    reconnectPeriod: 3000,
    clientId: config.clientId,
  };

  if (config.username) {
    options.username = config.username;
  }

  if (config.password) {
    options.password = config.password;
  }

  client = mqtt.connect(url, options);
  currentUrl = url;

  await new Promise<void>((resolve, reject) => {
    if (!client) {
      reject(new Error('Unable to initialize MQTT client.'));
      return;
    }

    const handleConnect = () => {
      cleanup();
      resolve();
    };

    const handleError = (error: Error) => {
      cleanup();
      reject(error);
    };

    const cleanup = () => {
      client?.off('connect', handleConnect);
      client?.off('error', handleError);
    };

    client.once('connect', handleConnect);
    client.once('error', handleError);
  });

  return { client, url };
}

export async function publishMqttMessage(topic: string, payload: string) {
  if (!client?.connected) {
    throw new Error('MQTT client is not connected.');
  }

  await new Promise<void>((resolve, reject) => {
    client?.publish(topic, payload, { qos: 0 }, (error?: Error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

export function disconnectMqttClient(force = false) {
  if (client) {
    client.end(force);
  }

  client = null;
  currentUrl = null;
}

export function getActiveMqttClient() {
  return client;
}
