"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { v4 as uuid } from "uuid";
import { appPrompt } from "@/lib/modal-bridge";

export function EntityList({
  campaignId,
  kind,
  selectedId,
  onSelect,
}: {
  campaignId: string;
  kind: "character" | "monster";
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  void campaignId;
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  if (!campaign) return null;

  const list =
    kind === "character" ? campaign.wrangle.characters : campaign.wrangle.monsters;

  const add = async () => {
    const name = await appPrompt(
      kind === "character" ? "Character name" : "Monster name",
    );
    if (!name?.trim()) return;
    const id = uuid();
    const label = name.trim();
    if (kind === "character") {
      updateCampaign((c) => ({
        ...c,
        wrangle: {
          ...c.wrangle,
          characters: [
            ...c.wrangle.characters,
            {
              id,
              name: label,
              type: "pc",
              ac: 10,
              speed: 30,
              hp: { current: 10, max: 10, temp: 0 },
              abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
              initiative: 0,
              proficiencies: "",
              features: "",
              inventory: "",
            },
          ],
        },
      }));
    } else {
      updateCampaign((c) => ({
        ...c,
        wrangle: {
          ...c.wrangle,
            monsters: [
            ...c.wrangle.monsters,
            {
              id,
              name: label,
              cr: "0",
              xp: 10,
              ac: 10,
              hp: { current: 10, max: 10 },
              speed: "30 ft.",
              abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
            },
          ],
        },
      }));
    }
    onSelect(id);
  };

  return (
    <div className="flex h-full w-56 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center justify-between border-b border-border px-2 py-2">
        <span className="text-xs font-semibold uppercase text-muted-foreground">
          {kind === "character" ? "Characters" : "Monsters"}
        </span>
        <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={add}>
          Add
        </Button>
      </div>
      <div className="flex flex-col gap-0.5 overflow-auto p-1">
        {list.map((e) => (
          <button
            key={e.id}
            type="button"
            className={cn(
              "truncate rounded px-2 py-1.5 text-left text-sm hover:bg-muted/40",
              e.id === selectedId && "bg-primary/15 font-medium",
            )}
            onClick={() => onSelect(e.id)}
          >
            {e.name}
          </button>
        ))}
      </div>
    </div>
  );
}
