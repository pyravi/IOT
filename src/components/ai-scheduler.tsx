"use client"

import { useState } from 'react';
import { Sparkles, Loader2, Send } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useRelayStore } from '@/lib/relay-store';
import { naturalLanguageScheduleRelay } from '@/ai/flows/natural-language-schedule-relay';
import { toast } from '@/hooks/use-toast';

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
          logMsg = `AI: Executing immediate action on Relay ${relayNumber} (${action})`;
          toggleRelay(relayNumber, action === 'on');
        } else if (scheduleType === 'at_time' && timestamp) {
          const timeStr = new Date(timestamp).toLocaleTimeString();
          logMsg = `AI: Scheduled Relay ${relayNumber} ${action} at ${timeStr}`;
        } else if (scheduleType === 'after_delay' && delaySeconds !== undefined) {
          logMsg = `AI: Scheduled Relay ${relayNumber} ${action} after ${delaySeconds}s delay`;
        }

        addLog(logMsg, 'info');
        toast({
          title: "Action Scheduled",
          description: logMsg,
        });
        setPrompt('');
      }
    } catch (error) {
      console.error(error);
      addLog("AI: Failed to interpret prompt", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 rounded-md bg-primary/10 text-primary">
          <Sparkles className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-semibold tracking-tight">AI Command Center</h3>
      </div>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input 
          placeholder="e.g. 'Turn on bed light at 10 PM'..."
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="bg-background border-border/50 focus-visible:ring-primary"
        />
        <Button 
          disabled={isLoading || !prompt.trim()}
          type="submit"
          className="bg-primary hover:bg-primary/90 text-primary-foreground shrink-0"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="ml-2 hidden sm:inline">Interpret</span>
        </Button>
      </form>
    </div>
  );
}