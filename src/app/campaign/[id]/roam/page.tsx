"use client";

import { useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { MapSidebar } from "@/components/roam/map-sidebar";
import { MapCanvasInner } from "@/components/roam/map-canvas";
import { useCampaignStore } from "@/lib/store/campaign-store";

export default function RoamPage() {
  const params = useParams();
  const search = useSearchParams();
  const id = params.id as string;
  const mapQ = search.get("map");
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const campaign = useCampaignStore((s) => s.campaign);

  useEffect(() => {
    if (!mapQ || !campaign) return;
    if (!campaign.roam.maps.some((m) => m.id === mapQ)) return;
    if (campaign.roam.activeMapId === mapQ) return;
    updateCampaign(
      (c) => ({
        ...c,
        roam: { ...c.roam, activeMapId: mapQ },
      }),
      { recordUndo: false },
    );
  }, [mapQ, campaign, updateCampaign]);

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-0">
      <MapSidebar campaignId={id} />
      <MapCanvasInner campaignId={id} />
    </div>
  );
}
