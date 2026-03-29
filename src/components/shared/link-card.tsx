"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import { resolveWikiLink } from "@/lib/linking/resolver";
import { cn } from "@/lib/utils";

export function LinkCardPreview({
  destination,
  className,
}: {
  destination: string;
  className?: string;
}) {
  const campaign = useCampaignStore((s) => s.campaign);
  if (!campaign) return null;
  const r = resolveWikiLink(campaign, destination);
  if (!r) {
    return (
      <span className={cn("text-xs text-destructive", className)}>
        Broken link: {destination}
      </span>
    );
  }
  let title = "";
  switch (r.tab) {
    case "draft":
      title =
        campaign.draft.sections.find((s) => s.id === r.sectionId)?.title ?? "Section";
      break;
    case "write":
      title =
        campaign.write.pages.find((p) => p.id === r.pageId)?.title ?? "Page";
      break;
    case "roam":
      title = campaign.roam.maps.find((m) => m.id === r.mapId)?.name ?? "Map";
      break;
    case "wrangle": {
      const ch = campaign.wrangle.characters.find((c) => c.id === r.entityId);
      const mo = campaign.wrangle.monsters.find((m) => m.id === r.entityId);
      title = ch?.name ?? mo?.name ?? "Entity";
      break;
    }
    case "deck":
      title =
        campaign.deck.programs.find((p) => p.id === r.programId)?.name ?? "Program";
      break;
    case "launch":
      title =
        campaign.launch.sessions.find((s) => s.id === r.sessionId)?.name ?? "Session";
      break;
  }
  return (
    <div
      className={cn(
        "rounded border border-border bg-muted/20 px-2 py-1 text-xs text-muted-foreground",
        className,
      )}
    >
      <span className="font-mono text-[10px] uppercase text-primary">{r.tab}</span>
      <div className="font-medium text-foreground">{title}</div>
    </div>
  );
}
