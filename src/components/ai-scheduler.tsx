"use client"

import { useState } from 'react';
import { Sparkles, Loader2, Send, Cpu } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useRelayStore } from '@/lib/relay-store';
import { naturalLanguageScheduleRelay } from '@/ai/flows/natural-language-schedule-relay';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

export function AIScheduler() {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const addLog = useRelayStore(s => s.addLog);
  const toggleRelay = useRelayStore(s => s.toggleRelay);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const currentTime = new Date().toISOString();
      const result = await naturalLanguageScheduleRelay({
        naturalLanguagePrompt: prompt,
        currentTime,
      });

      if (result) {
        const { relayNumber, action, scheduleType, timestamp, delaySeconds } = result;
        
        let logMsg = '';
        if (scheduleType === 'immediate') {
          logMsg = `AI CORE: Immediate execution on Relay ${relayNumber} (${action})`;
          await toggleRelay(relayNumber, action === 'on');
        } else if (scheduleType === 'at_time' && timestamp) {
          const timeStr = new Date(timestamp).toLocaleTimeString();
          logMsg = `AI CORE: Scheduled Relay ${relayNumber} ${action} at ${timeStr}`;
        } else if (scheduleType === 'after_delay' && delaySeconds !== undefined) {
          logMsg = `AI CORE: Scheduled Relay ${relayNumber} ${action} after ${delaySeconds}s delay`;
        }

        addLog(logMsg, 'info');
        toast({
          title: "Logic Processed",
          description: logMsg,
          className: "bg-primary text-primary-foreground border-none font-bold",
        });
        setPrompt('');
      }
    } catch (error) {
      console.error(error);
      addLog("AI ERR: Failed to interpret neural request", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative group overflow-hidden bg-card/40 border border-border/50 rounded-[1.5rem] p-6 shadow-sm backdrop-blur-sm transition-all duration-500 hover:border-primary/30">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
      
      <div className="relative z-10 flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-foreground/80">Neural Command Bridge</h3>
            <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-tighter">Natural Language Relay Interface</p>
          </div>
        </div>
        <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 text-[9px] font-black uppercase tracking-widest px-2 py-0.5">Ready</Badge>
      </div>

      <form onSubmit={handleSubmit} className="relative z-10 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 group">
          <Input 
            placeholder="e.g. 'Turn on bed light at 10 PM'..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="h-12 bg-background/50 border-border/50 focus-visible:ring-primary rounded-xl pl-12 transition-all duration-300 focus:bg-background shadow-inner"
          />
          <Cpu className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/50 transition-colors group-focus-within:text-primary" />
        </div>
        <Button 
          disabled={isLoading || !prompt.trim()}
          type="submit"
          className="h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest text-[10px] px-8 rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-95"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="ml-3">Process</span>
        </Button>
      </form>
      
      <div className="relative z-10 mt-6 flex flex-wrap gap-2">
        <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 mr-2 py-1">Quick Hints:</span>
        {["Turn off all lights", "Fan on in 5 min", "Relay 5 toggle"].map((hint) => (
          <button 
            key={hint}
            type="button"
            onClick={() => setPrompt(hint)}
            className="text-[9px] font-bold uppercase tracking-tight text-muted-foreground/60 hover:text-primary transition-colors bg-white/5 hover:bg-primary/10 px-2 py-1 rounded-md border border-border/50"
          >
            "{hint}"
          </button>
        ))}
      </div>
    </div>
  );
}
