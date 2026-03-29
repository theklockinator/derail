"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { ScrollArea } from "@/components/ui/scroll-area";

type Item = { id: string; label: string; href: string };

export function CommandPalette({
  campaignId,
  open,
  onOpenChange,
}: {
  campaignId: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const campaign = useCampaignStore((s) => s.campaign);
  const router = useRouter();
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    if (!campaign) return [];
    const base = `/campaign/${campaignId}`;
    const out: Item[] = [];
    campaign.draft.sections.forEach((s) =>
      out.push({
        id: `d-${s.id}`,
        label: `Draft: ${s.title}`,
        href: `${base}/draft`,
      }),
    );
    campaign.write.pages.forEach((p) =>
      out.push({
        id: `w-${p.id}`,
        label: `Write: ${p.title}`,
        href: `${base}/write`,
      }),
    );
    campaign.roam.maps.forEach((m) =>
      out.push({
        id: `r-${m.id}`,
        label: `Roam: ${m.name}`,
        href: `${base}/roam`,
      }),
    );
    campaign.wrangle.characters.forEach((c) =>
      out.push({
        id: `wc-${c.id}`,
        label: `Wrangle: ${c.name}`,
        href: `${base}/wrangle`,
      }),
    );
    campaign.wrangle.monsters.forEach((m) =>
      out.push({
        id: `wm-${m.id}`,
        label: `Wrangle: ${m.name}`,
        href: `${base}/wrangle`,
      }),
    );
    campaign.deck.programs.forEach((p) =>
      out.push({
        id: `k-${p.id}`,
        label: `Deck: ${p.name}`,
        href: `${base}/deck`,
      }),
    );
    campaign.wildMagic.decks.forEach((d) =>
      out.push({
        id: `wm-${d.id}`,
        label: `Wild Magic: ${d.name}`,
        href: `${base}/wild-magic`,
      }),
    );
    campaign.launch.sessions.forEach((s) =>
      out.push({
        id: `l-${s.id}`,
        label: `Launch: ${s.name}`,
        href: `${base}/launch`,
      }),
    );
    return out;
  }, [campaign, campaignId]);

  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return items.slice(0, 40);
    return items.filter((i) => i.label.toLowerCase().includes(qq)).slice(0, 40);
  }, [items, q]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[20%] max-w-lg translate-y-0 border-border bg-card p-0">
        <DialogHeader className="px-4 pt-4">
          <DialogTitle className="text-sm">Jump to…</DialogTitle>
        </DialogHeader>
        <Input
          autoFocus
          placeholder="Search sections, maps, entities…"
          className="mx-4 mb-2 w-auto"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ScrollArea className="max-h-64 px-2 pb-2">
          <ul className="space-y-1">
            {filtered.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  className="w-full rounded px-3 py-2 text-left text-sm hover:bg-muted/50"
                  onClick={() => {
                    router.push(i.href);
                    onOpenChange(false);
                    setQ("");
                  }}
                >
                  {i.label}
                </button>
              </li>
            ))}
          </ul>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
