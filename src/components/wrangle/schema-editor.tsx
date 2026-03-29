"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import type { FieldSchema } from "@/types/entities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { v4 as uuid } from "uuid";

export function SchemaEditor() {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  if (!campaign) return null;

  const schema = campaign.wrangle.customSchema ?? [];

  const add = () => {
    const f: FieldSchema = {
      id: uuid(),
      label: "Field",
      type: "text",
    };
    updateCampaign((c) => ({
      ...c,
      wrangle: {
        ...c.wrangle,
        customSchema: [...(c.wrangle.customSchema ?? []), f],
      },
    }));
  };

  return (
    <div className="max-w-lg space-y-2 p-4">
      <Button type="button" size="sm" onClick={add}>
        Add field
      </Button>
      {schema.map((f) => (
        <div key={f.id} className="space-y-2 rounded border border-border p-2">
          <div className="flex flex-wrap gap-2">
            <Input
              className="min-w-[8rem] flex-1"
              value={f.label}
              onChange={(e) =>
                updateCampaign((c) => ({
                  ...c,
                  wrangle: {
                    ...c.wrangle,
                    customSchema: (c.wrangle.customSchema ?? []).map((x) =>
                      x.id === f.id ? { ...x, label: e.target.value } : x,
                    ),
                  },
                }))
              }
            />
            <select
              className="h-9 rounded border border-border bg-card px-2 text-sm"
              value={f.type}
              onChange={(e) => {
                const t = e.target.value as FieldSchema["type"];
                updateCampaign((c) => ({
                  ...c,
                  wrangle: {
                    ...c.wrangle,
                    customSchema: (c.wrangle.customSchema ?? []).map((x) => {
                      if (x.id !== f.id) return x;
                      if (t === "select" && !x.options?.length) {
                        return { ...x, type: t, options: ["Option A", "Option B"] };
                      }
                      return { ...x, type: t };
                    }),
                  },
                }));
              }}
            >
              <option value="text">text</option>
              <option value="number">number</option>
              <option value="checkbox">checkbox</option>
              <option value="select">select</option>
            </select>
          </div>
          {f.type === "select" && (
            <Input
              placeholder="Options (comma-separated)"
              className="text-xs"
              value={(f.options ?? []).join(", ")}
              onChange={(e) => {
                const options = e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean);
                updateCampaign((c) => ({
                  ...c,
                  wrangle: {
                    ...c.wrangle,
                    customSchema: (c.wrangle.customSchema ?? []).map((x) =>
                      x.id === f.id ? { ...x, options } : x,
                    ),
                  },
                }));
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
