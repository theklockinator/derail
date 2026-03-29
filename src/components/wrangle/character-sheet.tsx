"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import type { Character } from "@/types/entities";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SpellSlotTracker } from "@/components/wrangle/spell-slot-tracker";
import { CustomSchemaFields } from "@/components/wrangle/custom-schema-fields";

function mod(n: number) {
  const m = Math.floor((n - 10) / 2);
  return m >= 0 ? `+${m}` : `${m}`;
}

export function CharacterSheet({ id }: { id: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const c = campaign?.wrangle.characters.find((x) => x.id === id);
  const customSchema = campaign?.wrangle.customSchema ?? [];
  if (!id || !c) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        Select or create a character.
      </p>
    );
  }

  const patch = (fn: (x: Character) => Character) => {
    updateCampaign((cc) => ({
      ...cc,
      wrangle: {
        ...cc.wrangle,
        characters: cc.wrangle.characters.map((ch) =>
          ch.id === id ? fn(ch) : ch,
        ),
      },
    }));
  };

  return (
    <div className="max-w-3xl space-y-4 overflow-auto p-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label>Name</Label>
          <Input
            value={c.name}
            onChange={(e) => patch((x) => ({ ...x, name: e.target.value }))}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <Label>AC</Label>
            <Input
              type="number"
              value={c.ac}
              onChange={(e) =>
                patch((x) => ({ ...x, ac: Number(e.target.value) }))
              }
            />
          </div>
          <div>
            <Label>Speed</Label>
            <Input
              type="number"
              value={c.speed}
              onChange={(e) =>
                patch((x) => ({ ...x, speed: Number(e.target.value) }))
              }
            />
          </div>
          <div>
            <Label>Init</Label>
            <Input
              type="number"
              value={c.initiative}
              onChange={(e) =>
                patch((x) => ({ ...x, initiative: Number(e.target.value) }))
              }
            />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {(
          ["str", "dex", "con", "int", "wis", "cha"] as const
        ).map((k) => (
          <div key={k} className="rounded border border-border p-2 text-center">
            <div className="text-[10px] uppercase text-muted-foreground">{k}</div>
            <Input
              className="mt-1 text-center"
              type="number"
              value={c.abilities[k]}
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
            <div className="text-xs text-muted-foreground">
              {mod(c.abilities[k])}
            </div>
          </div>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div>
          <Label>HP current</Label>
          <Input
            type="number"
            value={c.hp.current}
            onChange={(e) =>
              patch((x) => ({
                ...x,
                hp: { ...x.hp, current: Number(e.target.value) },
              }))
            }
          />
        </div>
        <div>
          <Label>HP max</Label>
          <Input
            type="number"
            value={c.hp.max}
            onChange={(e) =>
              patch((x) => ({
                ...x,
                hp: { ...x.hp, max: Number(e.target.value) },
              }))
            }
          />
        </div>
        <div>
          <Label>Temp HP</Label>
          <Input
            type="number"
            value={c.hp.temp}
            onChange={(e) =>
              patch((x) => ({
                ...x,
                hp: { ...x.hp, temp: Number(e.target.value) },
              }))
            }
          />
        </div>
      </div>
      <SpellSlotTracker characterId={id} />
      <div>
        <Label>Proficiencies</Label>
        <Input
          value={c.proficiencies}
          onChange={(e) =>
            patch((x) => ({ ...x, proficiencies: e.target.value }))
          }
        />
      </div>
      <div>
        <Label>Features</Label>
        <Input
          value={c.features}
          onChange={(e) => patch((x) => ({ ...x, features: e.target.value }))}
        />
      </div>
      <div>
        <Label>Inventory</Label>
        <Input
          value={c.inventory}
          onChange={(e) =>
            patch((x) => ({ ...x, inventory: e.target.value }))
          }
        />
      </div>
      <CustomSchemaFields
        schema={customSchema}
        values={c.customFields}
        onChange={(next) => patch((x) => ({ ...x, customFields: next }))}
      />
    </div>
  );
}
