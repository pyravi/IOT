"use client"

import { Lightbulb, Power, Fan, Activity } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { RelayState, useRelayStore } from '@/lib/relay-store';
import { cn } from '@/lib/utils';

export function RelayCard({ relay }: { relay: RelayState }) {
  const toggleRelay = useRelayStore(s => s.toggleRelay);

  const getIcon = () => {
    const iconClass = cn(
      "w-6 h-6 transition-all duration-500",
      relay.active 
        ? (relay.type === 'fan' ? "text-secondary animate-fan" : "text-primary scale-110 drop-shadow-[0_0_8px_rgba(20,184,166,0.5)]") 
        : "text-muted-foreground/50"
    );

    switch (relay.type) {
      case 'light': return <Lightbulb className={iconClass} fill={relay.active ? "currentColor" : "none"} />;
      case 'fan': return <Fan className={iconClass} />;
      default: return <Power className={iconClass} />;
    }
  };

  return (
    <Card 
      className={cn(
        "relative group p-5 flex flex-col justify-between transition-all duration-500 border-border/50 overflow-hidden",
        relay.active ? (relay.type === 'fan' ? "active-glow-secondary border-secondary/30 bg-secondary/5" : "active-glow border-primary/30 bg-primary/5") : "hover:border-primary/20 hover:bg-white/[0.02]"
      )}
    >
      {/* Background Accent */}
      {relay.active && (
        <div className={cn(
          "absolute -right-4 -top-4 w-16 h-16 blur-2xl rounded-full opacity-20 transition-all duration-700",
          relay.type === 'fan' ? "bg-secondary" : "bg-primary"
        )} />
      )}

      <div className="flex items-start justify-between mb-8">
        <div className={cn(
          "p-3 rounded-2xl transition-all duration-500",
          relay.active 
            ? (relay.type === 'fan' ? "bg-secondary/10" : "bg-primary/10") 
            : "bg-muted/30"
        )}>
          {getIcon()}
        </div>
        <Switch 
          checked={relay.active} 
          onCheckedChange={() => {
            void toggleRelay(relay.id);
          }}
          className={cn(
            "data-[state=checked]:bg-primary",
            relay.type === 'fan' && "data-[state=checked]:bg-secondary"
          )}
        />
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <h3 className="font-bold text-sm tracking-tight text-foreground/90">{relay.name}</h3>
          {relay.active && <Activity className="w-3 h-3 text-primary animate-pulse" />}
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground/60 font-bold">Relay {relay.id.toString().padStart(2, '0')}</p>
          <span className={cn(
            "text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md",
            relay.active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground/40"
          )}>
            {relay.active ? 'Active' : 'Idle'}
          </span>
        </div>
      </div>
    </Card>
  );
}
