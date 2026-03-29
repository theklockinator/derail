"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function SpellSlotTracker({ characterId }: { characterId: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const c = campaign?.wrangle.characters.find((x) => x.id === characterId);
  if (!c) return null;

  const slots = c.spellSlots ?? {};

  const setSlots = (next: Record<string, number[]>) => {
    updateCampaign((cc) => ({
      ...cc,
      wrangle: {
        ...cc.wrangle,
        characters: cc.wrangle.characters.map((ch) =>
          ch.id === characterId ? { ...ch, spellSlots: next } : ch,
        ),
      },
    }));
  };

  const ensureLevel = (lv: number) => {
    const key = String(lv);
    const cur =
      slots[key] && slots[key]!.length > 0 ? slots[key]! : [0, 0, 0, 0];
    return { key, cur };
  };

  return (
    <div className="rounded border border-border p-3">
      <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
        Spell slots (click to toggle used)
      </div>
      <div className="flex flex-col gap-2">
        {LEVELS.map((lv) => {
          const { key, cur } = ensureLevel(lv);
          return (
            <div key={lv} className="flex flex-wrap items-center gap-1">
              <span className="w-8 text-xs text-muted-foreground">Lv{lv}</span>
              {cur.map((used, i) => (
                <Button
                  key={i}
                  type="button"
                  size="sm"
                  variant="outline"
                  className={cn(
                    "size-8 p-0 text-xs",
                    used ? "bg-destructive/40" : "bg-primary/25",
                  )}
                  onClick={() => {
                    const copy = { ...slots, [key]: [...cur] };
                    copy[key]![i] = cur[i] ? 0 : 1;
                    setSlots(copy);
                  }}
                >
                  {used ? "×" : "○"}
                </Button>
              ))}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  const copy = { ...slots, [key]: [...cur, 0] };
                  setSlots(copy);
                }}
              >
                +slot
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
