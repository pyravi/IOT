"use client"

import { Lightbulb, Power, Fan, ToggleLeft, ToggleRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { RelayState, useRelayStore } from '@/lib/relay-store';
import { cn } from '@/lib/utils';

export function RelayCard({ relay }: { relay: RelayState }) {
  const toggleRelay = useRelayStore(s => s.toggleRelay);

  const getIcon = () => {
    switch (relay.type) {
      case 'light': return <Lightbulb className={cn("w-6 h-6", relay.active ? "text-primary fill-primary/20" : "text-muted-foreground")} />;
      case 'fan': return <Fan className={cn("w-6 h-6", relay.active ? "text-secondary animate-fan" : "text-muted-foreground")} />;
      default: return <Power className={cn("w-6 h-6", relay.active ? "text-primary" : "text-muted-foreground")} />;
    }
  };

  return (
    <Card className={cn(
      "p-4 flex flex-col justify-between transition-all duration-300 border-2",
      relay.active ? "border-primary/50 bg-primary/5" : "border-border hover:border-border/80"
    )}>
      <div className="flex items-center justify-between">
        <div className={cn(
          "p-2 rounded-lg bg-muted/50",
          relay.active && relay.type === 'light' && "bg-primary/20",
          relay.active && relay.type === 'fan' && "bg-secondary/20"
        )}>
          {getIcon()}
        </div>
        <Switch 
          checked={relay.active} 
          onCheckedChange={() => toggleRelay(relay.id)}
          className="data-[state=checked]:bg-primary"
        />
      </div>
      <div className="mt-4">
        <h3 className="font-semibold text-sm tracking-tight">{relay.name}</h3>
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-medium">Relay #{relay.id}</p>
      </div>
    </Card>
  );
}