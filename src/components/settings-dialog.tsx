
"use client"

import { useState, useEffect } from 'react';
import { 
  Settings, Server, Hash, Wifi, Bluetooth, User, Lock, Tag, 
  Search, RefreshCw, Signal, Shield, ShieldOff, CheckCircle2 
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DeviceSettingsPayload, useRelayStore, WifiNetwork } from '@/lib/relay-store';
import { cn } from '@/lib/utils';
import { getMqttWebSocketUrl } from '@/lib/mqtt-client';

interface SettingsDialogProps {
  forceOpen?: boolean;
}

export function SettingsDialog({ forceOpen }: SettingsDialogProps) {
  const store = useRelayStore();
  const [open, setOpen] = useState(forceOpen || false);
  const [activeTab, setActiveTab] = useState("mqtt");
  
  // Local state for form fields
  const [config, setConfig] = useState({
    ssid: store.ssid,
    wifiPass: store.wifiPass,
    bluetoothName: store.bluetoothName,
    mqttBroker: store.mqttBroker,
    mqttPort: store.mqttPort,
    mqttUsername: store.mqttUsername,
    mqttPass: store.mqttPass,
    mqttTopicPrefix: store.mqttTopicPrefix,
  });

  useEffect(() => {
    if (forceOpen) setOpen(true);
  }, [forceOpen]);

  const handleSave = async () => {
    store.updateSettings(config);
    store.addLog(`System Configuration Updated Locally`, 'success');

    try {
      await store.saveDeviceConfig(config as DeviceSettingsPayload);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown save error';
      store.addLog(`SAVE ERR: ${message}`, 'error');
    }

    setOpen(false);
  };

  const handleWifiScan = async () => {
    try {
      await store.scanWifi();
    } catch {
      // Errors are already logged via store.
    }
  };

  const handleBluetoothScan = async () => {
    try {
      await store.scanBluetooth(config.bluetoothName);
    } catch {
      // Errors are already logged via store.
    }
  };

  const selectNetwork = (network: WifiNetwork) => {
    setConfig({ ...config, ssid: network.ssid });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {!forceOpen && (
          <Button variant="ghost" size="icon" className="hover:bg-muted/50 rounded-full">
            <Settings className="w-5 h-5 text-muted-foreground" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary" />
            System Configuration
          </DialogTitle>
          <DialogDescription>
            Configure your ESP32 connectivity parameters. These settings are stored locally.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="mqtt" onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="mqtt">MQTT</TabsTrigger>
            <TabsTrigger value="wifi">WiFi</TabsTrigger>
            <TabsTrigger value="bt">Bluetooth</TabsTrigger>
          </TabsList>

          <TabsContent value="mqtt" className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="flex items-center gap-2"><Server className="w-3 h-3" /> Broker Host / WS URL</Label>
                <Input value={config.mqttBroker} onChange={e => setConfig({...config, mqttBroker: e.target.value})} placeholder="broker.example.com or wss://broker.example.com/mqtt" />
              </div>
              <div className="grid gap-2">
                <Label className="flex items-center gap-2"><Hash className="w-3 h-3" /> Port</Label>
                <Input value={config.mqttPort} onChange={e => setConfig({...config, mqttPort: e.target.value})} placeholder="8084" />
              </div>
            </div>
            <p className="text-[10px] text-muted-foreground italic px-1">
              Browser deployments can only use MQTT over WebSockets. Example:
              {' '}
              {config.mqttBroker ? getMqttWebSocketUrl(config.mqttBroker, config.mqttPort) : 'wss://broker.example.com:8084/mqtt'}
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="flex items-center gap-2"><User className="w-3 h-3" /> Username</Label>
                <Input value={config.mqttUsername} onChange={e => setConfig({...config, mqttUsername: e.target.value})} placeholder="MQTT User" />
              </div>
              <div className="grid gap-2">
                <Label className="flex items-center gap-2"><Lock className="w-3 h-3" /> Password</Label>
                <Input type="password" value={config.mqttPass} onChange={e => setConfig({...config, mqttPass: e.target.value})} placeholder="••••••••" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label className="flex items-center gap-2"><Tag className="w-3 h-3" /> Topic Prefix</Label>
              <Input value={config.mqttTopicPrefix} onChange={e => setConfig({...config, mqttTopicPrefix: e.target.value})} placeholder="homeautomation/esp32-node32s" />
            </div>
          </TabsContent>

          <TabsContent value="wifi" className="space-y-4 py-4">
            <div className="grid gap-2">
              <Label className="flex items-center gap-2"><Wifi className="w-3 h-3" /> SSID</Label>
              <div className="flex gap-2">
                <Input 
                  value={config.ssid} 
                  onChange={e => setConfig({...config, ssid: e.target.value})} 
                  placeholder="Your WiFi SSID" 
                  className="flex-1"
                />
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={handleWifiScan}
                  disabled={store.isScanningWifi || store.isScanningBluetooth}
                  title={
                    store.connectionMode === 'Bluetooth' && !store.bluetoothDeviceConnected
                      ? 'Connect BLE device first using Scan for Device'
                      : 'Scan for Networks'
                  }
                >
                  <RefreshCw className={cn("w-4 h-4", store.isScanningWifi && "animate-spin")} />
                </Button>
              </div>
            </div>
            {store.connectionMode === 'Bluetooth' && !store.bluetoothDeviceConnected && (
              <p className="text-[10px] text-amber-500 italic px-1">
                Bluetooth mode is active. Connect device from the Bluetooth tab first, then scan WiFi.
              </p>
            )}

            {/* Scanned Networks List */}
            {store.scannedNetworks.length > 0 && (
              <div className="bg-muted/30 border border-border rounded-lg p-2 space-y-1">
                <p className="text-[10px] uppercase font-bold text-muted-foreground px-2 pb-1">Found Networks</p>
                {store.scannedNetworks.map((net) => (
                  <button
                    key={net.ssid}
                    onClick={() => selectNetwork(net)}
                    className={cn(
                      "w-full flex items-center justify-between p-2 rounded-md text-sm transition-colors hover:bg-primary/10",
                      config.ssid === net.ssid ? "bg-primary/20 border-primary/20" : "bg-transparent"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Signal className={cn(
                        "w-3.5 h-3.5",
                        net.rssi > -50 ? "text-green-500" : net.rssi > -70 ? "text-yellow-500" : "text-red-500"
                      )} />
                      <span className="font-medium">{net.ssid}</span>
                      {config.ssid === net.ssid && <CheckCircle2 className="w-3 h-3 text-primary" />}
                    </div>
                    {net.secure ? <Shield className="w-3 h-3 text-muted-foreground" /> : <ShieldOff className="w-3 h-3 text-destructive" />}
                  </button>
                ))}
              </div>
            )}

            <div className="grid gap-2">
              <Label className="flex items-center gap-2"><Lock className="w-3 h-3" /> WiFi Password</Label>
              <Input 
                type="password" 
                value={config.wifiPass} 
                onChange={e => setConfig({...config, wifiPass: e.target.value})} 
                placeholder="••••••••" 
              />
            </div>
            <p className="text-[10px] text-muted-foreground italic px-1">
              Select a network from the scan results or enter your SSID manually.
            </p>
          </TabsContent>

          <TabsContent value="bt" className="space-y-4 py-4">
            <div className="grid gap-2">
              <Label className="flex items-center gap-2"><Bluetooth className="w-3 h-3" /> BT Display Name</Label>
              <Input value={config.bluetoothName} onChange={e => setConfig({...config, bluetoothName: e.target.value})} placeholder="ESP32-Relay-Control" />
            </div>
            <div className="p-4 rounded-xl border border-dashed border-border bg-muted/20 text-center space-y-3">
              <Bluetooth className="w-8 h-8 text-secondary mx-auto opacity-50" />
              <div>
                <p className="text-sm font-semibold">Ready for Bluetooth Pairing</p>
                <p className="text-[11px] text-muted-foreground">The app will search for "{config.bluetoothName}"</p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="w-full gap-2"
                onClick={handleBluetoothScan}
                disabled={store.isScanningBluetooth || store.isScanningWifi}
              >
                <Search className={cn("w-3.5 h-3.5", store.isScanningBluetooth && "animate-spin")} />
                {store.bluetoothDeviceConnected ? 'Reconnect Device' : 'Scan for Device'}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground italic">
              Note: Bluetooth local control requires Web Bluetooth support in your browser and a BLE enabled backend.
            </p>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button onClick={handleSave} className="w-full bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20">
            Apply Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
