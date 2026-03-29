import { v4 as uuid } from "uuid";
import type { Campaign } from "@/types/campaign";
import type { WildMagicDeck } from "@/types/wild-magic";

export function createEmptyCampaign(partial?: Partial<Pick<Campaign, "name" | "system">>): Campaign {
  const id = uuid();
  const now = new Date().toISOString();
  const sectionId = uuid();
  const pageId = uuid();
  const mapId = uuid();
  const deckProgramId = uuid();
  const wildDeckId = uuid();
  const starterWildDeck: WildMagicDeck = {
    id: wildDeckId,
    name: "Wild surge",
    drawnOutIds: [],
    cards: [
      {
        id: uuid(),
        text: "You cast **fireball** centered on yourself.",
        weight: 1,
      },
      {
        id: uuid(),
        text: "You turn into a potted plant until the start of your next turn.",
        weight: 1,
      },
      {
        id: uuid(),
        text: "For the next minute, you shout when you speak.",
        weight: 2,
      },
    ],
  };
  return {
    id,
    name: partial?.name ?? "New Campaign",
    system: partial?.system ?? "dnd5e",
    createdAt: now,
    updatedAt: now,
    lastSavedAt: Date.now(),
    draft: {
      sections: [
        {
          id: sectionId,
          title: "Act I",
          parentId: null,
          order: 0,
          contentJson: JSON.stringify({
            type: "doc",
            content: [
              {
                type: "heading",
                attrs: { level: 1 },
                content: [{ type: "text", text: "Act I" }],
              },
            ],
          }),
        },
      ],
      activeSectionId: sectionId,
    },
    write: {
      pages: [
        {
          id: pageId,
          title: "Manuscript",
          order: 0,
          contentJson: JSON.stringify({
            type: "doc",
            content: [{ type: "paragraph" }],
          }),
        },
      ],
      activePageId: pageId,
    },
    roam: {
      maps: [
        {
          id: mapId,
          name: "New Map",
          grid: "square",
          cellSize: 40,
          layer: { kind: "draw", cols: 20, rows: 20, tiles: Array(400).fill(0) },
          tokens: [],
          viewOffset: { x: 0, y: 0 },
          zoom: 1,
        },
      ],
      activeMapId: mapId,
    },
    wrangle: {
      characters: [],
      monsters: [],
    },
    deck: {
      programs: [
        {
          id: deckProgramId,
          name: "Table controls",
          description: "Blockly widgets for HP counters and simple UI.",
          blocklyJson: "{}",
          widgets: [],
        },
      ],
    },
    wildMagic: {
      decks: [starterWildDeck],
      activeDeckId: wildDeckId,
    },
    launch: {
      sessions: [],
      activeSessionId: null,
    },
    backlinks: {},
    yesAndChat: [],
    pins: [],
  };
}

export function duplicateCampaignAsTemplate(source: Campaign): Campaign {
  const id = uuid();
  const now = new Date().toISOString();
  return {
    ...source,
    id,
    name: `${source.name} (Copy)`,
    createdAt: now,
    updatedAt: now,
    lastSavedAt: Date.now(),
    launch: {
      ...source.launch,
      sessions: [],
      activeSessionId: null,
    },
  };
}
