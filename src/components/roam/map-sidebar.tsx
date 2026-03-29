"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { v4 as uuid } from "uuid";
import { appPrompt } from "@/lib/modal-bridge";

export function MapSidebar({ campaignId }: { campaignId: string }) {
  void campaignId;
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  if (!campaign) return null;

  const addMap = async () => {
    const name = await appPrompt("Map name");
    if (!name?.trim()) return;
    const id = uuid();
    const tiles = Array(400).fill(0);
    const label = name.trim();
    updateCampaign((c) => ({
      ...c,
      roam: {
        ...c.roam,
        activeMapId: id,
        maps: [
          ...c.roam.maps,
          {
            id,
            name: label,
            grid: "square",
            cellSize: 40,
            layer: { kind: "draw", cols: 20, rows: 20, tiles },
            tokens: [],
            viewOffset: { x: 0, y: 0 },
            zoom: 1,
          },
        ],
      },
    }));
  };

  const placeTokenFromEntity = async () => {
    const map = campaign.roam.maps.find((m) => m.id === campaign.roam.activeMapId);
    if (!map) return;
    const list = [
      ...campaign.wrangle.characters.map((c) => ({
        id: c.id,
        name: c.name,
        t: "character" as const,
      })),
      ...campaign.wrangle.monsters.map((m) => ({
        id: m.id,
        name: m.name,
        t: "monster" as const,
      })),
    ];
    const pick = await appPrompt(
      "Place token",
      "",
      list.length
        ? `Type a name exactly as in Wrangle: ${list.map((x) => x.name).join(", ")}`
        : "Add characters or monsters in Wrangle first.",
    );
    const ent = list.find((x) => x.name.toLowerCase() === pick?.trim().toLowerCase());
    if (!ent) return;
    updateCampaign((c) => ({
      ...c,
      roam: {
        ...c.roam,
        maps: c.roam.maps.map((m) =>
          m.id === map.id
            ? {
                ...m,
                tokens: [
                  ...m.tokens,
                  {
                    id: uuid(),
                    entityType: ent.t,
                    entityId: ent.id,
                    x: 2,
                    y: 2,
                    label: ent.name,
                    conditions: [],
                  },
                ],
              }
            : m,
        ),
      },
    }));
  };

  return (
    <div className="flex h-full w-52 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex items-center justify-between border-b border-border px-2 py-2">
        <span className="text-xs font-semibold uppercase text-muted-foreground">Maps</span>
        <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={addMap}>
          New
        </Button>
      </div>
      <div className="flex flex-col gap-0.5 p-1">
        {campaign.roam.maps.map((m) => (
          <button
            key={m.id}
            type="button"
            className={cn(
              "truncate rounded px-2 py-1.5 text-left text-sm hover:bg-muted/40",
              m.id === campaign.roam.activeMapId && "bg-primary/15 font-medium",
            )}
            onClick={() =>
              updateCampaign((c) => ({
                ...c,
                roam: { ...c.roam, activeMapId: m.id },
              }))
            }
          >
            {m.name}
          </button>
        ))}
      </div>
      <div className="border-t border-border p-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full text-xs"
          onClick={placeTokenFromEntity}
        >
          Place token from Wrangle
        </Button>
      </div>
    </div>
  );
}
