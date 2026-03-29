"use client";

import { useMemo, useState } from "react";
import { v4 as uuid } from "uuid";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { WildMagicDrawControls } from "@/components/wild-magic/wild-magic-draw-controls";
import { Separator } from "@/components/ui/separator";
import { Pencil, Trash2 } from "lucide-react";
import { appConfirm, appPrompt } from "@/lib/modal-bridge";

export function WildMagicPanel() {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);

  const decks = campaign?.wildMagic.decks ?? [];
  const activeDeckId = campaign?.wildMagic.activeDeckId ?? null;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const effectiveId = useMemo(() => {
    if (selectedId && decks.some((d) => d.id === selectedId)) return selectedId;
    if (activeDeckId && decks.some((d) => d.id === activeDeckId)) {
      return activeDeckId;
    }
    return decks[0]?.id ?? null;
  }, [activeDeckId, decks, selectedId]);

  const deck = decks.find((d) => d.id === effectiveId);
  const deckOptions = useMemo(
    () => decks.map((d) => ({ id: d.id, name: d.name })),
    [decks],
  );

  const addDeck = async () => {
    if (!campaign) return;
    const name = await appPrompt("Deck name", "New deck");
    if (!name?.trim()) return;
    const id = uuid();
    updateCampaign((c) => ({
      ...c,
      wildMagic: {
        decks: [
          ...c.wildMagic.decks,
          {
            id,
            name: name.trim(),
            drawnOutIds: [],
            cards: [
              {
                id: uuid(),
                text: "First card",
                weight: 1,
              },
            ],
          },
        ],
        activeDeckId: id,
      },
    }));
    setSelectedId(id);
  };

  const renameDeck = async () => {
    if (!campaign || !deck) return;
    const name = await appPrompt("Deck name", deck.name);
    if (!name?.trim()) return;
    updateCampaign((c) => ({
      ...c,
      wildMagic: {
        ...c.wildMagic,
        decks: c.wildMagic.decks.map((d) =>
          d.id === deck.id ? { ...d, name: name.trim() } : d,
        ),
      },
    }));
  };

  const deleteDeck = async () => {
    if (!campaign || !deck) return;
    const ok = await appConfirm(`Delete deck “${deck.name}”?`);
    if (!ok) return;
    const rest = campaign.wildMagic.decks.filter((d) => d.id !== deck.id);
    const nextActive =
      rest.find((d) => d.id === campaign.wildMagic.activeDeckId)?.id ??
      rest[0]?.id ??
      null;
    updateCampaign((c) => ({
      ...c,
      wildMagic: {
        decks: rest,
        activeDeckId: nextActive,
      },
    }));
    setSelectedId(nextActive);
  };

  const setActiveDeck = (id: string) => {
    setSelectedId(id);
    updateCampaign((c) => ({
      ...c,
      wildMagic: { ...c.wildMagic, activeDeckId: id },
    }));
  };

  const addCard = () => {
    if (!campaign || !deck) return;
    const id = uuid();
    updateCampaign((c) => ({
      ...c,
      wildMagic: {
        ...c.wildMagic,
        decks: c.wildMagic.decks.map((d) =>
          d.id === deck.id
            ? {
                ...d,
                cards: [
                  ...d.cards,
                  { id, text: "", weight: 1 },
                ],
              }
            : d,
        ),
      },
    }));
  };

  const updateCard = (
    cardId: string,
    patch: Partial<{ text: string; weight: number }>,
  ) => {
    if (!campaign || !deck) return;
    updateCampaign((c) => ({
      ...c,
      wildMagic: {
        ...c.wildMagic,
        decks: c.wildMagic.decks.map((d) =>
          d.id === deck.id
            ? {
                ...d,
                cards: d.cards.map((card) =>
                  card.id === cardId ? { ...card, ...patch } : card,
                ),
              }
            : d,
        ),
      },
    }));
  };

  const removeCard = (cardId: string) => {
    if (!campaign || !deck) return;
    updateCampaign((c) => ({
      ...c,
      wildMagic: {
        ...c.wildMagic,
        decks: c.wildMagic.decks.map((d) =>
          d.id === deck.id
            ? {
                ...d,
                cards: d.cards.filter((x) => x.id !== cardId),
                drawnOutIds: d.drawnOutIds.filter((x) => x !== cardId),
              }
            : d,
        ),
      },
    }));
  };

  if (!campaign) return null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Wild Magic</h1>
        <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
          Weighted flash-card decks for random tables. Draw with or without
          replacement; reset returns all cards to the pool. Use the Launch tab
          for a compact draw widget during play.
        </p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        <div className="flex w-full shrink-0 flex-col gap-2 border border-border bg-card/40 lg:w-52">
          <div className="flex items-center justify-between border-b border-border px-2 py-2">
            <span className="text-[10px] font-semibold uppercase text-muted-foreground">
              Decks
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-7 text-xs"
              onClick={addDeck}
            >
              New
            </Button>
          </div>
          <ScrollArea className="h-48 lg:h-[min(60vh,28rem)]">
            <div className="flex flex-col gap-0.5 p-1">
              {decks.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setActiveDeck(d.id)}
                  className={`truncate rounded px-2 py-1.5 text-left text-sm hover:bg-muted/40 ${
                    d.id === effectiveId ? "bg-primary/15 font-medium" : ""
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
          {deck ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="min-w-0 flex-1 truncate text-sm font-semibold">
                  {deck.name}
                </h2>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1 text-xs"
                  onClick={renameDeck}
                >
                  <Pencil className="size-3" />
                  Rename
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1 text-xs text-destructive"
                  onClick={deleteDeck}
                >
                  <Trash2 className="size-3" />
                  Delete
                </Button>
              </div>

              <div className="rounded-md border border-border bg-card/30 p-3">
                <p className="mb-2 text-[10px] font-medium uppercase text-muted-foreground">
                  Draw
                </p>
                {effectiveId ? (
                  <WildMagicDrawControls
                    deckId={effectiveId}
                    deckIdsAndNames={deckOptions}
                  />
                ) : null}
              </div>

              <Separator />

              <div className="flex min-h-0 flex-1 flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase text-muted-foreground">
                    Cards
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 text-xs"
                    onClick={addCard}
                  >
                    Add card
                  </Button>
                </div>
                <ScrollArea className="h-[min(50vh,24rem)] rounded-md border border-border">
                  <div className="flex flex-col gap-2 p-2">
                    {deck.cards.map((card) => (
                      <div
                        key={card.id}
                        className="flex flex-col gap-2 rounded-md border border-border/80 bg-background/50 p-2 sm:flex-row sm:items-start"
                      >
                        <Textarea
                          className="min-h-[4.5rem] min-w-0 flex-1 resize-y text-xs"
                          placeholder="Card text…"
                          value={card.text}
                          onChange={(e) =>
                            updateCard(card.id, { text: e.target.value })
                          }
                        />
                        <div className="flex shrink-0 flex-col gap-1 sm:w-24">
                          <label className="text-[10px] text-muted-foreground">
                            Weight
                          </label>
                          <Input
                            type="number"
                            min={0}
                            step={1}
                            className="h-8 text-xs"
                            value={card.weight}
                            onChange={(e) =>
                              updateCard(card.id, {
                                weight: Math.max(
                                  0,
                                  Number(e.target.value) || 0,
                                ),
                              })
                            }
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 text-[10px] text-destructive"
                            onClick={() => removeCard(card.id)}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))}
                    {!deck.cards.length ? (
                      <p className="p-2 text-xs text-muted-foreground">
                        No cards yet — add one.
                      </p>
                    ) : null}
                  </div>
                </ScrollArea>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Create a deck to start.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
