import type { Campaign } from "@/types/campaign";

/** Ensure newer campaign fields exist when loading from IndexedDB or import. */
export function normalizeCampaign(c: Campaign): Campaign {
  const wm = c.wildMagic;
  if (!wm || !Array.isArray(wm.decks)) {
    return {
      ...c,
      wildMagic: { decks: [], activeDeckId: null },
    };
  }
  return {
    ...c,
    wildMagic: {
      activeDeckId: wm.activeDeckId ?? null,
      decks: wm.decks.map((d) => ({
        id: d.id,
        name: d.name ?? "Deck",
        drawnOutIds: Array.isArray(d.drawnOutIds) ? d.drawnOutIds : [],
        cards: Array.isArray(d.cards)
          ? d.cards.map((card) => ({
              id: card.id,
              text: card.text ?? "",
              weight:
                typeof card.weight === "number" && Number.isFinite(card.weight)
                  ? Math.max(0, card.weight)
                  : 1,
            }))
          : [],
      })),
    },
  };
}
