export interface WildMagicCard {
  id: string;
  text: string;
  /** Relative draw weight; must be >= 0 (defaults to 1 if missing). */
  weight: number;
}

export interface WildMagicDeck {
  id: string;
  name: string;
  cards: WildMagicCard[];
  /** Card IDs removed from the pool while drawing without replacement. */
  drawnOutIds: string[];
}

export interface WildMagicState {
  decks: WildMagicDeck[];
  activeDeckId: string | null;
}
