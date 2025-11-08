"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Search, Download, Share2, Settings, BarChart, FileText, Dna } from "lucide-react";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const commands = [
    { label: "Dashboard", icon: BarChart, action: () => router.push("/dashboard") },
    { label: "DNA Results", icon: FileText, action: () => router.push("/dashboard/results") },
    { label: "Genetic Map", icon: Dna, action: () => router.push("/dashboard/map") },
    { label: "Settings", icon: Settings, action: () => router.push("/dashboard/settings") },
    { label: "Download Results", icon: Download, action: () => window.dispatchEvent(new CustomEvent("quickAction", { detail: "download" })) },
    { label: "Share Results", icon: Share2, action: () => window.dispatchEvent(new CustomEvent("quickAction", { detail: "share" })) },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Search className="h-4 w-4" />
          Search...
          <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            ⌘K
          </kbd>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[400px] p-0">
        <Command>
          <CommandInput placeholder="Type a command or search..." />
          <CommandList>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Navigation">
              {commands.slice(0, 4).map((cmd) => (
                <CommandItem
                  key={cmd.label}
                  onSelect={() => {
                    cmd.action();
                    setOpen(false);
                  }}
                >
                  <cmd.icon className="mr-2 h-4 w-4" />
                  {cmd.label}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Actions">
              {commands.slice(4).map((cmd) => (
                <CommandItem
                  key={cmd.label}
                  onSelect={() => {
                    cmd.action();
                    setOpen(false);
                  }}
                >
                  <cmd.icon className="mr-2 h-4 w-4" />
                  {cmd.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}