import type { WildMagicCard } from "@/types/wild-magic";

export function cardsInPool(
  cards: WildMagicCard[],
  drawnOutIds: string[],
  withReplacement: boolean,
): WildMagicCard[] {
  if (withReplacement) return cards;
  const out = new Set(drawnOutIds);
  return cards.filter((c) => !out.has(c.id));
}

export function weightedPick(cards: WildMagicCard[]): WildMagicCard | null {
  if (!cards.length) return null;
  const weights = cards.map((c) => {
    const w = Number(c.weight);
    return Number.isFinite(w) && w >= 0 ? w : 1;
  });
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return null;
  let r = Math.random() * sum;
  for (let i = 0; i < cards.length; i++) {
    r -= weights[i]!;
    if (r <= 0) return cards[i]!;
  }
  return cards[cards.length - 1]!;
}
