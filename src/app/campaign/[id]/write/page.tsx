"use client";

import { useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { PageList } from "@/components/write/page-list";
import { ManuscriptEditor } from "@/components/write/manuscript-editor";
import { useCampaignStore } from "@/lib/store/campaign-store";

export default function WritePage() {
  const params = useParams();
  const search = useSearchParams();
  const id = params.id as string;
  const pageQ = search.get("page");
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const campaign = useCampaignStore((s) => s.campaign);

  useEffect(() => {
    if (!pageQ || !campaign) return;
    if (!campaign.write.pages.some((p) => p.id === pageQ)) return;
    if (campaign.write.activePageId === pageQ) return;
    updateCampaign(
      (c) => ({
        ...c,
        write: { ...c.write, activePageId: pageQ },
      }),
      { recordUndo: false },
    );
  }, [pageQ, campaign, updateCampaign]);

  const activePage = campaign?.write.pages.find(
    (p) => p.id === campaign?.write.activePageId,
  );

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0">
      <PageList campaignId={id} />
      <div className="flex min-w-0 flex-1 flex-col bg-background">
        <div className="border-b border-border bg-card/40 px-4 py-3">
          <h2 className="truncate text-sm font-semibold tracking-tight text-foreground">
            {activePage?.title ?? "Manuscript"}
          </h2>
          <p className="mt-0.5 max-w-xl text-xs text-muted-foreground">
            Long-form notes and session prose. Same{" "}
            <code className="rounded bg-muted/50 px-1 font-mono text-[10px]">
              [/roll …]
            </code>{" "}
            commands as Draft; click a chip to roll.
          </p>
        </div>
        <ManuscriptEditor campaignId={id} />
      </div>
    </div>
  );
}
