"use client"

import { useEffect, useState } from 'react';
import { Cpu, Wifi, Activity, Terminal, Bluetooth, LayoutDashboard, Settings2, Bell, Zap } from 'lucide-react';
import { useRelayStore } from '@/lib/relay-store';
import { RelayCard } from '@/components/relay-card';
import { AIScheduler } from '@/components/ai-scheduler';
import { SettingsDialog } from '@/components/settings-dialog';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/toaster';
import { cn } from '@/lib/utils';
import { SidebarInset, useSidebar } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import { Badge } from '@/components/ui/badge';

export default function Home() {
  const { 
    relays, 
    connectionStatus, 
    mqttBroker, 
    connectionMode,
    isConfigured,
    addLog, 
    setConnectionStatus,
    setConnectionMode,
    toggleAllRelays,
    connectMqtt,
    disconnectMqtt,
  } = useRelayStore();

  const { toggleSidebar, state } = useSidebar();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (!isConfigured()) {
      setShowOnboarding(true);
    }
  }, [isConfigured]);

  useEffect(() => {
    if (connectionMode !== 'MQTT') {
      disconnectMqtt();
      return;
    }

    if (!mqttBroker) {
      setConnectionStatus('Disconnected');
      return;
    }

    void connectMqtt().catch(() => {
      // Connection errors are already surfaced via store logs/state.
    });

    return () => {
      disconnectMqtt();
    };
  }, [mqttBroker, connectionMode, connectMqtt, disconnectMqtt, setConnectionStatus]);

  const handleModeToggle = () => {
    const nextMode = connectionMode === 'MQTT' ? 'Bluetooth' : 'MQTT';
    setConnectionMode(nextMode);
    addLog(`Interface Switched: Now routing via ${nextMode}`, 'info');
  };

  const activeCount = relays.filter(r => r.active).length;

  const handleAllOn = () => {
    void toggleAllRelays(true);
  };

  const handleAllOff = () => {
    void toggleAllRelays(false);
  };

  return (
    <>
      <AppSidebar />
      <SidebarInset className="min-h-screen bg-background selection:bg-primary/20">
        {showOnboarding && <SettingsDialog forceOpen={true} />}
        
        <div className="flex-1 flex flex-col max-w-[1400px] mx-auto w-full p-4 md:p-8 space-y-8">
          {/* Main Dashboard Header */}
          <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-2">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/20">
                  <Activity className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
                    Home Assistant
                    <Badge variant="outline" className="text-[10px] uppercase tracking-tighter h-5 border-primary/20 text-primary bg-primary/5">PRO v2.5</Badge>
                  </h1>
                  <div className="flex items-center gap-3 text-[10px] text-muted-foreground uppercase font-bold tracking-widest">
                    <span className="flex items-center gap-1.5"><Zap className="w-3 h-3 text-primary" /> {activeCount} Relays Active</span>
                    <span className="w-1 h-1 rounded-full bg-border" />
                    <span className="flex items-center gap-1.5"><Activity className="w-3 h-3 text-secondary" /> System Healthy</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-card/40 border border-border/50 p-1.5 pr-4 rounded-2xl backdrop-blur-sm shadow-sm">
              <div className="flex items-center gap-2 px-3 py-2">
                <div className={cn(
                  "status-dot",
                  connectionStatus === 'Connected' ? "bg-primary" :
                  connectionStatus === 'Connecting...' ? "bg-yellow-500" :
                  "bg-destructive"
                )} />
                <span className="text-[11px] font-black uppercase tracking-tight">{connectionStatus}</span>
              </div>
              
              <div className="h-8 w-px bg-border/50 mx-1" />
              
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleModeToggle}
                className="h-9 px-4 rounded-xl text-[11px] font-black uppercase tracking-tight flex items-center gap-2 hover:bg-white/5 transition-all"
              >
                {connectionMode === 'MQTT' ? (
                  <><Wifi className="w-3.5 h-3.5 text-primary" /> MQTT Broker</>
                ) : (
                  <><Bluetooth className="w-3.5 h-3.5 text-secondary" /> Bluetooth LE</>
                )}
              </Button>

              <div className="h-8 w-px bg-border/50 mx-1" />

              <div className="flex items-center gap-1">
                <SettingsDialog />
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => toggleSidebar()}
                  className={cn(
                    "rounded-xl w-9 h-9 relative transition-all",
                    state === 'expanded' ? "bg-primary/10 text-primary" : "hover:bg-white/5"
                  )}
                >
                  <Terminal className="w-4 h-4" />
                  {state === 'collapsed' && (
                    <span className="absolute top-2.5 right-2.5 w-1.5 h-1.5 bg-primary rounded-full ring-2 ring-background" />
                  )}
                </Button>
              </div>
            </div>
          </header>

          <div className="grid grid-cols-1 xl:grid-cols-4 gap-8 flex-1">
            {/* Primary Controls */}
            <div className="xl:col-span-3 space-y-8">
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <LayoutDashboard className="w-4 h-4 text-primary" />
                    <h2 className="text-sm font-black uppercase tracking-widest text-foreground/70">Control Center</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="text-[10px] uppercase font-black tracking-wider"
                      onClick={handleAllOn}
                    >
                      All ON
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-[10px] uppercase font-black tracking-wider"
                      onClick={handleAllOff}
                    >
                      All OFF
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {relays.map((relay) => (
                    <RelayCard key={relay.id} relay={relay} />
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary" />
                  <h2 className="text-sm font-black uppercase tracking-widest text-foreground/70">Intelligence & Automation</h2>
                </div>
                <AIScheduler />
              </section>

              {/* Status Banner */}
              <div className="relative group overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary/10 via-background to-secondary/5 border border-primary/10 p-8 shadow-xl">
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <h2 className="text-xl font-black tracking-tight">System Status: Optimized</h2>
                    <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
                      All systems are reporting normal. {connectionMode} interface is handling an average latency of 14ms. AI logic is primed for scheduling requests.
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <Button variant="secondary" className="rounded-xl px-6 font-bold shadow-lg shadow-secondary/10">Run Diagnostics</Button>
                    <Button variant="outline" className="rounded-xl px-6 font-bold bg-background/50 backdrop-blur-sm border-primary/20">System Logs</Button>
                  </div>
                </div>
                {/* Decorative background elements */}
                <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none group-hover:bg-primary/15 transition-all duration-700" />
                <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-64 h-64 bg-secondary/10 rounded-full blur-3xl pointer-events-none group-hover:bg-secondary/15 transition-all duration-700" />
              </div>
            </div>

            {/* Sidebar Stats */}
            <div className="space-y-6">
              <div className="glass-card rounded-[2rem] p-8 space-y-8 flex flex-col items-center text-center shadow-xl">
                <div className="relative">
                  <div className={cn(
                    "w-24 h-24 rounded-[2rem] flex items-center justify-center transition-all duration-500",
                    connectionMode === 'MQTT' ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"
                  )}>
                    {connectionMode === 'MQTT' ? <Wifi className="w-10 h-10" /> : <Bluetooth className="w-10 h-10" />}
                  </div>
                  {connectionStatus === 'Connected' && (
                    <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-background border-4 border-card flex items-center justify-center">
                      <Zap className="w-3.5 h-3.5 text-primary fill-primary" />
                    </div>
                  )}
                </div>
                
                <div className="space-y-1">
                  <h3 className="font-black text-lg tracking-tight">{connectionMode} Uplink</h3>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-widest font-bold">
                    {connectionStatus === 'Connected' ? "Encrypted Channel Active" : "Bridge Handshake Pending"}
                  </p>
                </div>

                <div className="w-full space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] uppercase font-bold tracking-tighter">
                      <span className="text-muted-foreground">Signal Quality</span>
                      <span className="text-primary">98%</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary w-[98%] rounded-full shadow-[0_0_8px_hsl(var(--primary))]" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] uppercase font-bold tracking-tighter">
                      <span className="text-muted-foreground">Traffic</span>
                      <span className="text-secondary">Low</span>
                    </div>
                    <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-secondary w-[15%] rounded-full shadow-[0_0_8px_hsl(var(--secondary))]" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Button 
                  onClick={() => toggleSidebar()}
                  variant="outline"
                  className={cn(
                    "w-full h-16 rounded-2xl border-dashed border-2 hover:bg-primary/5 hover:border-primary/50 group transition-all duration-300",
                    state === 'expanded' && "bg-primary/5 border-primary/40"
                  )}
                >
                  <Terminal className={cn(
                    "mr-3 w-4 h-4 transition-colors",
                    state === 'expanded' ? "text-primary" : "text-muted-foreground group-hover:text-primary"
                  )} />
                  <span className="font-black uppercase tracking-tighter text-[11px]">System Logs</span>
                </Button>
                
                <Button 
                  variant="outline"
                  className="w-full h-16 rounded-2xl border-border/50 hover:bg-white/5 flex items-center justify-between px-6"
                >
                  <div className="flex items-center gap-3">
                    <Settings2 className="w-4 h-4 text-muted-foreground" />
                    <span className="font-black uppercase tracking-tighter text-[11px]">Advanced Ops</span>
                  </div>
                  <Bell className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              </div>
            </div>
          </div>

          <footer className="pt-8 border-t border-border/50 flex flex-col sm:flex-row justify-between items-center gap-4 text-[9px] text-muted-foreground uppercase tracking-[0.3em] font-black">
            <span className="flex items-center gap-2">
              <Cpu className="w-3 h-3" /> 
              Home Assistant v2.5 Deployment
            </span>
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-primary" /> {connectionMode} Path</span>
              <span className="flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-secondary shadow-[0_0_8px_hsl(var(--secondary))]" /> AI Engine V3</span>
              <span className="flex items-center gap-2"><div className="w-1 h-1 rounded-full bg-green-500" /> Secure</span>
            </div>
          </footer>
        </div>
        <Toaster />
      </SidebarInset>
    </>
  );
}
