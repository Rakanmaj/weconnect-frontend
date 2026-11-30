import { useEffect, useState } from "react";
import Link from "@/router";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

export function ShellSearch({ open, onOpenChange, navItems, portal }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  return (
    <CommandDialog open={isOpen} onOpenChange={setOpen}>
      <CommandInput placeholder="Search pages and actions…" />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {navItems.map(item => (
            <CommandItem key={item.href} value={item.label} onSelect={() => setOpen(false)}>
              <Link href={item.href} className="w-full">{item.label}</Link>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Quick links">
          <CommandItem onSelect={() => setOpen(false)}>
            <Link href={`/${portal}/settings`}>Settings</Link>
          </CommandItem>
          <CommandItem onSelect={() => setOpen(false)}>
            <Link href={`/${portal}/notifications`}>Notifications</Link>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

export function ShellSearchTrigger({ onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="hidden sm:flex h-10 w-full max-w-sm items-center gap-2 rounded-lg border border-border/50 bg-muted/30 px-3 text-sm text-muted transition-colors hover:bg-muted/50 hover:text-foreground"
    >
      <span className="flex-1 text-left">Search…</span>
      <kbd className="pointer-events-none hidden rounded border border-border/60 bg-card px-1.5 font-mono text-[10px] text-muted lg:inline">⌘K</kbd>
    </button>
  );
}