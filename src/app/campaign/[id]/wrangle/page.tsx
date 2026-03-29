"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EntityList } from "@/components/wrangle/entity-list";
import { CharacterSheet } from "@/components/wrangle/character-sheet";
import { StatBlock } from "@/components/wrangle/stat-block";
import { SchemaEditor } from "@/components/wrangle/schema-editor";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";

export default function WranglePage() {
  const params = useParams();
  const search = useSearchParams();
  const id = params.id as string;
  const eQ = search.get("e");
  const [tab, setTab] = useState<"character" | "monster" | "schema">("character");
  const [selected, setSelected] = useState<string | null>(null);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const campaign = useCampaignStore((s) => s.campaign);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- deep-link query ?e= */
    if (!eQ || !campaign) return;
    if (campaign.wrangle.characters.some((c) => c.id === eQ)) {
      setTab("character");
      setSelected(eQ);
    } else if (campaign.wrangle.monsters.some((m) => m.id === eQ)) {
      setTab("monster");
      setSelected(eQ);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [eQ, campaign]);

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-border px-2 py-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-xs"
          onClick={() =>
            updateCampaign((c) => ({
              ...c,
              system: c.system === "dnd5e" ? "custom" : "dnd5e",
            }))
          }
        >
          System: {campaign?.system ?? "—"} (toggle)
        </Button>
      </div>
      <Tabs
        value={tab}
        onValueChange={(v) => {
          setTab(v as typeof tab);
          setSelected(null);
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList className="mx-2 mt-2 w-fit">
          <TabsTrigger value="character">Characters</TabsTrigger>
          <TabsTrigger value="monster">Monsters</TabsTrigger>
          <TabsTrigger value="schema">Schema</TabsTrigger>
        </TabsList>
        <TabsContent value="character" className="mt-0 flex min-h-0 flex-1">
          <EntityList
            campaignId={id}
            kind="character"
            selectedId={selected}
            onSelect={setSelected}
          />
          <CharacterSheet id={selected ?? ""} />
        </TabsContent>
        <TabsContent value="monster" className="mt-0 flex min-h-0 flex-1">
          <EntityList
            campaignId={id}
            kind="monster"
            selectedId={selected}
            onSelect={setSelected}
          />
          <StatBlock id={selected ?? ""} />
        </TabsContent>
        <TabsContent value="schema" className="mt-0 flex-1 overflow-auto">
          <SchemaEditor />
        </TabsContent>
      </Tabs>
    </div>
  );
}
