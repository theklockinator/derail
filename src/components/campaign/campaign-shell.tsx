"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useHotkeys } from "react-hotkeys-hook";
import { TabBar } from "@/components/layout/tab-bar";
import { YesAndSidebar } from "@/components/layout/yes-and-sidebar";
import { SaveIndicator } from "@/components/layout/save-indicator";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { useUIStore } from "@/lib/store/ui-store";
import {
  buildExportPayload,
  downloadJson,
} from "@/lib/export/json-export";
import { Input } from "@/components/ui/input";
import { CommandPalette } from "@/components/shared/command-palette";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PinBar } from "@/components/campaign/pin-bar";

export function CampaignShell({
  campaignId,
  children,
}: {
  campaignId: string;
  children: React.ReactNode;
}) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const undo = useCampaignStore((s) => s.undo);
  const redo = useCampaignStore((s) => s.redo);
  const commandOpen = useUIStore((s) => s.commandPaletteOpen);
  const setCommandOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const shortcutsOpen = useUIStore((s) => s.shortcutsOpen);
  const setShortcutsOpen = useUIStore((s) => s.setShortcutsOpen);
  const toggleYesAnd = useUIStore((s) => s.toggleYesAnd);

  useHotkeys(
    "mod+s",
    (e) => {
      e.preventDefault();
      const c = useCampaignStore.getState().campaign;
      if (!c) return;
      void (async () => {
        const payload = await buildExportPayload(c);
        downloadJson(`${c.name.replace(/\s+/g, "-")}.derail`, payload);
      })();
    },
    { enableOnFormTags: true },
    [campaignId],
  );

  useHotkeys("mod+k", () => setCommandOpen(true), { enableOnFormTags: true }, [
    setCommandOpen,
  ]);
  useHotkeys("mod+z", () => undo(), { enableOnFormTags: ["INPUT", "TEXTAREA"] });
  useHotkeys("mod+shift+z", () => redo(), {
    enableOnFormTags: ["INPUT", "TEXTAREA"],
  });
  useHotkeys(
    "shift+?",
    () => setShortcutsOpen(true),
    { enableOnFormTags: true },
    [setShortcutsOpen],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "?" && !e.metaKey && !e.ctrlKey) {
        const t = e.target as HTMLElement;
        if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setShortcutsOpen]);

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 items-center gap-3 border-b border-border bg-card px-3 py-2">
        <Link
          href="/"
          className="text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          Dashboard
        </Link>
        {campaign && (
          <Input
            className="h-8 max-w-xs border-none bg-transparent text-sm font-semibold focus-visible:ring-1"
            value={campaign.name}
            onChange={(e) =>
              updateCampaign((c) => ({ ...c, name: e.target.value }))
            }
            aria-label="Campaign name"
          />
        )}
        <div className="ml-auto flex items-center gap-2">
          <SaveIndicator />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={toggleYesAnd}
          >
            Yes, And
          </Button>
        </div>
      </header>
      <TabBar campaignId={campaignId} />
      <PinBar campaignId={campaignId} />
      <div className="flex min-h-0 flex-1">
        <main className="min-h-0 min-w-0 flex-1 overflow-auto">{children}</main>
        <YesAndSidebar />
      </div>
      <CommandPalette
        campaignId={campaignId}
        open={commandOpen}
        onOpenChange={setCommandOpen}
      />
      <Dialog open={shortcutsOpen} onOpenChange={setShortcutsOpen}>
        <DialogContent className="max-w-md border-border bg-card">
          <DialogHeader>
            <DialogTitle>Shortcuts</DialogTitle>
          </DialogHeader>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <kbd className="rounded border border-border px-1">⌘S</kbd> Export
              JSON
            </li>
            <li>
              <kbd className="rounded border border-border px-1">⌘K</kbd> Command
              palette
            </li>
            <li>
              <kbd className="rounded border border-border px-1">⌘Z</kbd> Undo
            </li>
            <li>
              <kbd className="rounded border border-border px-1">⌘⇧Z</kbd> Redo
            </li>
            <li>
              <kbd className="rounded border border-border px-1">?</kbd> This
              panel
            </li>
            <li>
              In Draft / Write, type{" "}
              <code className="rounded border border-border px-1 text-xs">
                [/roll 2d6]
              </code>{" "}
              and click the chip to roll.
            </li>
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
