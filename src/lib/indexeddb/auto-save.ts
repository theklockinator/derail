"use client";

import { useEffect } from "react";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { saveCampaignDocument, setCampaignMetaList } from "@/lib/indexeddb/client";

const INTERVAL_MS = 30_000;

export function useCampaignAutosave() {
  const campaign = useCampaignStore((s) => s.campaign);

  useEffect(() => {
    if (!campaign) return;

    const tick = async () => {
      const c = useCampaignStore.getState().campaign;
      if (!c) return;
      const withSave = { ...c, lastSavedAt: Date.now() };
      await saveCampaignDocument(withSave.id, withSave);
      const list = useCampaignStore.getState().metaList.map((m) =>
        m.id === withSave.id
          ? { ...m, name: withSave.name, system: withSave.system, updatedAt: withSave.updatedAt }
          : m,
      );
      await setCampaignMetaList(
        list.map((m) => ({
          id: m.id,
          name: m.name,
          system: m.system,
          updatedAt: m.updatedAt,
        })),
      );
      useCampaignStore.setState({ lastPersistedAt: Date.now(), metaList: list, campaign: withSave });
    };

    const id = window.setInterval(tick, INTERVAL_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- interval keyed by campaign id only
  }, [campaign?.id]);

  useEffect(() => {
    if (!campaign) return;
    saveCampaignDocument(campaign.id, { ...campaign, lastSavedAt: Date.now() }).then(() => {
      useCampaignStore.setState({ lastPersistedAt: Date.now() });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaign?.id]);
}
