"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cardsInPool, weightedPick } from "@/lib/wild-magic/draw";
import { useCampaignStore } from "@/lib/store/campaign-store";

export function WildMagicDrawControls({
  deckId,
  deckIdsAndNames,
  onDeckChange,
}: {
  deckId: string;
  deckIdsAndNames: { id: string; name: string }[];
  onDeckChange?: (id: string) => void;
}) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const [withReplacement, setWithReplacement] = useState(true);
  const [lastText, setLastText] = useState<string | null>(null);

  const deck = campaign?.wildMagic.decks.find((d) => d.id === deckId);

  const pool = deck
    ? cardsInPool(deck.cards, deck.drawnOutIds, withReplacement)
    : [];
  const poolCount = pool.length;

  const draw = () => {
    if (!campaign || !deck) return;
    const pick = weightedPick(pool);
    if (!pick) {
      setLastText(
        withReplacement
          ? "No cards with weight > 0."
          : "Pool is empty — reset or enable replacement.",
      );
      return;
    }
    setLastText(pick.text);
    if (!withReplacement) {
      updateCampaign((c) => ({
        ...c,
        wildMagic: {
          ...c.wildMagic,
          decks: c.wildMagic.decks.map((d) =>
            d.id === deck.id
              ? { ...d, drawnOutIds: [...d.drawnOutIds, pick.id] }
              : d,
          ),
        },
      }));
    }
  };

  const resetPool = () => {
    if (!campaign || !deck) return;
    setLastText(null);
    updateCampaign((c) => ({
      ...c,
      wildMagic: {
        ...c.wildMagic,
        decks: c.wildMagic.decks.map((d) =>
          d.id === deck.id ? { ...d, drawnOutIds: [] } : d,
        ),
      },
    }));
  };

  if (!campaign || !deckIdsAndNames.length) {
    return (
      <p className="text-xs text-muted-foreground">
        Add a deck in the Wild Magic tab first.
      </p>
    );
  }

  if (!deck) {
    return (
      <p className="text-xs text-muted-foreground">Deck not found.</p>
    );
  }

  return (
    <div className="flex flex-col gap-3 text-xs">
      {onDeckChange ? (
        <div className="flex flex-col gap-1">
          <Label className="text-[10px] uppercase text-muted-foreground">
            Deck
          </Label>
          <select
            className="h-9 w-full max-w-full rounded-md border border-input bg-background px-2 text-xs"
            value={deckId}
            onChange={(e) => onDeckChange(e.target.value)}
          >
            {deckIdsAndNames.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <label className="flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          className="size-3.5 rounded border-border"
          checked={withReplacement}
          onChange={(e) => setWithReplacement(e.target.checked)}
        />
        <span>Put card back after draw (draw with replacement)</span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          className="text-xs"
          disabled={poolCount === 0}
          onClick={draw}
        >
          Draw
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="text-xs"
          onClick={resetPool}
        >
          Reset pool
        </Button>
        <span className="tabular-nums text-[10px] text-muted-foreground">
          {withReplacement
            ? `${deck.cards.length} cards`
            : `${poolCount} left in pool`}
        </span>
      </div>

      {lastText !== null && (
        <div className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm leading-snug whitespace-pre-wrap text-foreground">
          {lastText}
        </div>
      )}
    </div>
  );
}
