
"use client"

import { useEffect, useState } from 'react';
import { Cpu, Wifi, WifiOff, Activity, Terminal, Bluetooth, BluetoothConnected } from 'lucide-react';
import { useRelayStore } from '@/lib/relay-store';
import { RelayCard } from '@/components/relay-card';
import { AIScheduler } from '@/components/ai-scheduler';
import { SettingsDialog } from '@/components/settings-dialog';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { SidebarInset, useSidebar } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';

export default function Home() {
  const { 
    relays, 
    connectionStatus, 
    mqttBroker, 
    connectionMode,
    isConfigured,
    addLog, 
    setConnectionStatus,
    setConnectionMode
  } = useRelayStore();

  const { toggleSidebar, state } = useSidebar();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    // Check if configuration exists
    if (!isConfigured()) {
      setShowOnboarding(true);
    }
  }, [isConfigured]);

  useEffect(() => {
    const connect = async () => {
      if (!isConfigured()) return;
      
      setConnectionStatus('Connecting...');
      addLog(`System: Initiating ${connectionMode} link...`, 'warning');
      
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setConnectionStatus('Connected');
      addLog(`Success: ${connectionMode} tunnel established`, 'success');
    };
    
    connect();
  }, [mqttBroker, connectionMode, setConnectionStatus, addLog, isConfigured]);

  const handleModeToggle = () => {
    const nextMode = connectionMode === 'MQTT' ? 'Bluetooth' : 'MQTT';
    setConnectionMode(nextMode);
    addLog(`Mode Switched: Now using ${nextMode} interface`, 'info');
  };

  const handleConnect = () => {
    setConnectionStatus('Connecting...');
    setTimeout(() => {
      setConnectionStatus('Connected');
      addLog('User triggered re-connection: Link OK', 'success');
    }, 1000);
  };

  return (
    <>
      <AppSidebar />
      <SidebarInset className="min-h-screen flex flex-col">
        {showOnboarding && <SettingsDialog forceOpen={true} />}
        
        <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full p-4 md:p-6 lg:p-8 space-y-6">
          {/* Header Section */}
          <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                <Cpu className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Circuit Commander</h1>
                <p className="text-xs text-muted-foreground uppercase tracking-widest font-semibold flex items-center gap-1.5">
                  <Activity className="w-3 h-3 text-primary" />
                  ESP32 Controller v2.4
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-card border border-border p-2 pr-4 rounded-full shadow-sm">
              <div className={cn(
                "flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                connectionStatus === 'Connected' ? "bg-green-500/10 text-green-500" :
                connectionStatus === 'Connecting...' ? "bg-yellow-500/10 text-yellow-500" :
                "bg-red-500/10 text-red-500"
              )}>
                <div className={cn(
                  "w-2 h-2 rounded-full",
                  connectionStatus === 'Connected' ? "bg-green-500 animate-pulse" :
                  connectionStatus === 'Connecting...' ? "bg-yellow-500 animate-pulse" :
                  "bg-red-500"
                )} />
                {connectionStatus}
              </div>
              
              <div className="h-6 w-px bg-border" />
              
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleModeToggle}
                className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-2"
              >
                {connectionMode === 'MQTT' ? (
                  <><Wifi className="w-3 h-3 text-primary" /> Cloud Mode</>
                ) : (
                  <><Bluetooth className="w-3 h-3 text-secondary" /> Local Mode</>
                )}
              </Button>

              <div className="h-6 w-px bg-border" />

              <div className="flex items-center gap-1">
                <SettingsDialog />
                <Button 
                  variant={state === 'expanded' ? "secondary" : "ghost"} 
                  size="icon" 
                  onClick={() => toggleSidebar()}
                  className="rounded-full hover:bg-primary/10 hover:text-primary relative transition-colors"
                  title={state === 'expanded' ? "Hide Console" : "Show Console"}
                >
                  <Terminal className="w-5 h-5" />
                  {state === 'collapsed' && (
                    <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary rounded-full border-2 border-card" />
                  )}
                </Button>
                {connectionStatus !== 'Connected' && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={handleConnect}
                    className="rounded-full hover:bg-primary/10 hover:text-primary"
                  >
                    <Wifi className="w-5 h-5" />
                  </Button>
                )}
              </div>
            </div>
          </header>

          {/* Main Grid Content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
            {/* Left Column: Relay Controls */}
            <div className="lg:col-span-2 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {relays.map((relay) => (
                  <RelayCard key={relay.id} relay={relay} />
                ))}
              </div>

              {/* AI Input Section */}
              <AIScheduler />

              {/* Connection Insight / Banner */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/10 border border-primary/20 p-6 flex items-center justify-between group">
                <div className="z-10">
                  <h2 className="text-lg font-bold mb-1">
                    {connectionMode === 'MQTT' ? "Cloud Synchronization Active" : "Local Direct Link Enabled"}
                  </h2>
                  <p className="text-sm text-muted-foreground max-w-md">
                    {connectionMode === 'MQTT' 
                      ? `Controller is synced via ${mqttBroker}. Remote access enabled.`
                      : "Using local Bluetooth connection. Low latency control active."}
                  </p>
                </div>
                <div className="absolute -right-8 -bottom-8 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Activity className="w-48 h-48 rotate-12" />
                </div>
              </div>
            </div>

            {/* Right Column: Signal & Status */}
            <div className="space-y-6 flex flex-col">
              <div className="bg-card border border-border rounded-xl p-6 flex-1 flex flex-col justify-center items-center text-center space-y-4">
                <div className={cn(
                  "p-4 rounded-full",
                  connectionMode === 'MQTT' ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"
                )}>
                  {connectionMode === 'MQTT' ? <Wifi className="w-12 h-12" /> : <Bluetooth className="w-12 h-12" />}
                </div>
                <div>
                  <h3 className="font-bold text-lg">{connectionMode} Status</h3>
                  <p className="text-sm text-muted-foreground">
                    {connectionStatus === 'Connected' ? "Secure Link Active" : "Searching for Controller..."}
                  </p>
                </div>
                <div className="flex gap-1.5 items-end h-12">
                  <div className="w-2 h-4 bg-muted rounded-full" />
                  <div className="w-2 h-6 bg-muted rounded-full" />
                  <div className={cn("w-2 h-8 rounded-full", connectionStatus === 'Connected' ? "bg-primary/60" : "bg-muted")} />
                  <div className={cn("w-2 h-12 rounded-full", connectionStatus === 'Connected' ? "bg-primary" : "bg-muted")} />
                </div>
              </div>

              <Button 
                onClick={() => toggleSidebar()}
                variant="outline"
                className={cn(
                  "w-full py-8 border-dashed border-2 hover:bg-muted/50 group transition-all",
                  state === 'expanded' && "bg-muted/30 border-primary/30"
                )}
              >
                <Terminal className={cn(
                  "mr-2 w-5 h-5 transition-colors",
                  state === 'expanded' ? "text-primary" : "group-hover:text-primary"
                )} />
                {state === 'expanded' ? "Hide System Console" : "View Detailed System Logs"}
              </Button>
            </div>
          </div>

          <footer className="pt-4 border-t border-border flex flex-col sm:flex-row justify-between items-center gap-2 text-[10px] text-muted-foreground uppercase tracking-[0.2em] font-medium">
            <span>© 2024 Circuit Commander</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-primary" /> {connectionMode} Active</span>
              <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-secondary" /> AI Enabled</span>
            </div>
          </footer>
        </div>
        <Toaster />
      </SidebarInset>
    </>
  );
}
