"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import type { Monster } from "@/types/entities";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CustomSchemaFields } from "@/components/wrangle/custom-schema-fields";

export function StatBlock({ id }: { id: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const m = campaign?.wrangle.monsters.find((x) => x.id === id);
  const customSchema = campaign?.wrangle.customSchema ?? [];
  if (!id || !m) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        Select or create a monster.
      </p>
    );
  }

  const patch = (fn: (x: Monster) => Monster) => {
    updateCampaign((cc) => ({
      ...cc,
      wrangle: {
        ...cc.wrangle,
        monsters: cc.wrangle.monsters.map((mo) =>
          mo.id === id ? fn(mo) : mo,
        ),
      },
    }));
  };

  return (
    <div className="max-w-2xl space-y-3 overflow-auto p-4">
      <div className="rounded border-2 border-primary/40 bg-card/50 p-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <Label>Name</Label>
            <Input
              className="font-serif text-lg"
              value={m.name}
              onChange={(e) => patch((x) => ({ ...x, name: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>CR</Label>
              <Input
                value={m.cr}
                onChange={(e) => patch((x) => ({ ...x, cr: e.target.value }))}
              />
            </div>
            <div>
              <Label>XP</Label>
              <Input
                type="number"
                value={m.xp}
                onChange={(e) =>
                  patch((x) => ({ ...x, xp: Number(e.target.value) }))
                }
              />
            </div>
          </div>
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-4">
          <div>
            <Label>AC</Label>
            <Input
              type="number"
              value={m.ac}
              onChange={(e) =>
                patch((x) => ({ ...x, ac: Number(e.target.value) }))
              }
            />
          </div>
          <div>
            <Label>HP</Label>
            <div className="flex gap-1">
              <Input
                type="number"
                value={m.hp.current}
                onChange={(e) =>
                  patch((x) => ({
                    ...x,
                    hp: { ...x.hp, current: Number(e.target.value) },
                  }))
                }
              />
              <Input
                type="number"
                value={m.hp.max}
                onChange={(e) =>
                  patch((x) => ({
                    ...x,
                    hp: { ...x.hp, max: Number(e.target.value) },
                  }))
                }
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <Label>Speed</Label>
            <Input
              value={m.speed}
              onChange={(e) =>
                patch((x) => ({ ...x, speed: e.target.value }))
              }
            />
          </div>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1 sm:grid-cols-6">
          {(["str", "dex", "con", "int", "wis", "cha"] as const).map((k) => (
            <div key={k} className="text-center text-xs">
              <div className="uppercase text-muted-foreground">{k}</div>
              <Input
                type="number"
                className="h-8 text-center"
                value={m.abilities[k]}
                onChange={(e) =>
                  patch((x) => ({
                    ...x,
                    abilities: {
                      ...x.abilities,
                      [k]: Number(e.target.value),
                    },
                  }))
                }
              />
            </div>
          ))}
        </div>
      </div>
      <div>
        <Label>Traits</Label>
        <Textarea
          value={m.traits ?? ""}
          onChange={(e) => patch((x) => ({ ...x, traits: e.target.value }))}
          rows={2}
        />
      </div>
      <div>
        <Label>Actions</Label>
        <Textarea
          value={m.actions ?? ""}
          onChange={(e) => patch((x) => ({ ...x, actions: e.target.value }))}
          rows={4}
        />
      </div>
      <div>
        <Label>Legendary</Label>
        <Textarea
          value={m.legendary ?? ""}
          onChange={(e) =>
            patch((x) => ({ ...x, legendary: e.target.value }))
          }
          rows={2}
        />
      </div>
      <CustomSchemaFields
        schema={customSchema}
        values={m.customFields}
        onChange={(next) => patch((x) => ({ ...x, customFields: next }))}
      />
    </div>
  );
}
