"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { CampaignShell } from "@/components/campaign/campaign-shell";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { FloatingDiceRoller } from "@/components/shared/dice-roller";

export default function CampaignLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const id = params.id as string;
  const openCampaign = useCampaignStore((s) => s.openCampaign);
  const loadMetaList = useCampaignStore((s) => s.loadMetaList);

  useEffect(() => {
    void loadMetaList();
  }, [loadMetaList]);

  useEffect(() => {
    if (!id) return;
    void openCampaign(id);
  }, [id, openCampaign]);

  return (
    <CampaignShell campaignId={id}>
      {children}
      <FloatingDiceRoller />
    </CampaignShell>
  );
}
