"use client"

import { Sidebar, SidebarContent, SidebarHeader, SidebarGroup, SidebarGroupContent, useSidebar } from "@/components/ui/sidebar";
import { EventLog } from "./event-log";
import { Terminal, X } from "lucide-react";
import { Button } from "./ui/button";

export function AppSidebar() {
  const { toggleSidebar } = useSidebar();

  return (
    <Sidebar side="right" collapsible="offcanvas" className="border-l border-border">
      <SidebarHeader className="border-b border-border p-4 bg-card flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-primary" />
          <h2 className="text-xs font-bold uppercase tracking-widest">System Console</h2>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={() => toggleSidebar()}
          className="h-8 w-8 rounded-full hover:bg-muted/50 transition-colors"
          title="Close Console"
        >
          <X className="w-4 h-4 text-muted-foreground" />
        </Button>
      </SidebarHeader>
      <SidebarContent className="bg-black/95">
        <SidebarGroup className="p-0 h-full">
          <SidebarGroupContent className="h-full">
            <EventLog />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
