"use client";

import { useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { OutlineTree } from "@/components/draft/outline-tree";
import { OutlineEditor } from "@/components/draft/outline-editor";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { v4 as uuid } from "uuid";

export default function DraftPage() {
  const params = useParams();
  const search = useSearchParams();
  const id = params.id as string;
  const sectionQ = search.get("section");
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const campaign = useCampaignStore((s) => s.campaign);

  useEffect(() => {
    if (!sectionQ || !campaign) return;
    if (!campaign.draft.sections.some((s) => s.id === sectionQ)) return;
    if (campaign.draft.activeSectionId === sectionQ) return;
    updateCampaign(
      (c) => ({
        ...c,
        draft: { ...c.draft, activeSectionId: sectionQ },
      }),
      { recordUndo: false },
    );
  }, [sectionQ, campaign, updateCampaign]);

  const pinSection = () => {
    const sid = campaign?.draft.activeSectionId;
    const sec = campaign?.draft.sections.find((s) => s.id === sid);
    if (!sec) return;
    updateCampaign((c) => ({
      ...c,
      pins: [
        ...c.pins,
        {
          id: uuid(),
          label: sec.title,
          targetTab: "draft",
          targetId: sec.id,
        },
      ],
    }));
  };

  const activeSection = campaign?.draft.sections.find(
    (s) => s.id === campaign?.draft.activeSectionId,
  );

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0">
      <OutlineTree campaignId={id} />
      <div className="flex min-w-0 flex-1 flex-col bg-background">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border bg-card/40 px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
              {activeSection?.title ?? "Outline"}
            </h2>
            <p className="mt-0.5 max-w-xl text-xs text-muted-foreground">
              Beat-level planner: wiki links and inline dice like{" "}
              <code className="rounded bg-muted/50 px-1 font-mono text-[10px]">
                [/roll 2d6]
              </code>
              .
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 text-xs"
            onClick={pinSection}
          >
            Pin section
          </Button>
        </div>
        <OutlineEditor campaignId={id} />
      </div>
    </div>
  );
}
