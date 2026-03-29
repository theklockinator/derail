"use client";

import Link from "next/link";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { campaignTabHref } from "@/lib/tab-href";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PinBar({ campaignId }: { campaignId: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  if (!campaign?.pins.length) return null;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-border bg-muted/20 px-2 py-1">
      <span className="text-[10px] uppercase text-muted-foreground">Pins</span>
      {campaign.pins.map((p) => (
        <span
          key={p.id}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-xs"
        >
          <Link
            href={campaignTabHref(campaignId, p.targetTab)}
            className="hover:text-primary"
          >
            {p.label}
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-5"
            aria-label="Remove pin"
            onClick={() =>
              updateCampaign((c) => ({
                ...c,
                pins: c.pins.filter((x) => x.id !== p.id),
              }))
            }
          >
            <X className="size-3" />
          </Button>
        </span>
      ))}
    </div>
  );
}
