"use client";

import { useEffect, useMemo, useState } from "react";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { WildMagicDrawControls } from "@/components/wild-magic/wild-magic-draw-controls";

export function WildMagicLaunchWidget({
  layoutDeckId,
}: {
  layoutDeckId?: string;
}) {
  const campaign = useCampaignStore((s) => s.campaign);
  const decks = campaign?.wildMagic.decks ?? [];
  const deckOptions = useMemo(
    () => decks.map((d) => ({ id: d.id, name: d.name })),
    [decks],
  );

  const initialId = useMemo(() => {
    if (layoutDeckId && decks.some((d) => d.id === layoutDeckId)) {
      return layoutDeckId;
    }
    if (
      campaign?.wildMagic.activeDeckId &&
      decks.some((d) => d.id === campaign.wildMagic.activeDeckId)
    ) {
      return campaign.wildMagic.activeDeckId;
    }
    return decks[0]?.id ?? "";
  }, [campaign?.wildMagic.activeDeckId, decks, layoutDeckId]);

  const [deckId, setDeckId] = useState(initialId);

  useEffect(() => {
    setDeckId(initialId);
  }, [initialId]);

  if (!deckId) {
    return (
      <p className="text-xs text-muted-foreground">
        No Wild Magic decks — add one in the Wild Magic tab.
      </p>
    );
  }

  return (
    <WildMagicDrawControls
      deckId={deckId}
      deckIdsAndNames={deckOptions}
      onDeckChange={setDeckId}
    />
  );
}
