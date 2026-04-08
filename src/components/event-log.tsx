"use client"

import { useEffect, useRef } from 'react';
import { useRelayStore } from '@/lib/relay-store';
import { cn } from '@/lib/utils';

export function EventLog() {
  const logs = useRelayStore(s => s.logs);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="flex flex-col h-full bg-transparent">
      <div className="flex-1 p-4 overflow-y-auto space-y-2 font-code text-xs">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full opacity-30 text-center space-y-2">
            <p className="italic">Waiting for MQTT events...</p>
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex gap-3 border-b border-white/5 pb-2 last:border-0">
              <span className="text-muted-foreground/60 shrink-0 font-mono">[{log.timestamp}]</span>
              <span className={cn(
                "leading-relaxed break-all",
                log.level === 'mqtt' && "text-secondary font-semibold",
                log.level === 'success' && "text-green-400",
                log.level === 'error' && "text-destructive",
                log.level === 'warning' && "text-yellow-400",
                log.level === 'info' && "text-foreground"
              )}>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
