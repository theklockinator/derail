import type { Character, FieldSchema, Monster } from "./entities";
import type { DeckProgram } from "./deck";
import type { MapData } from "./map";
import type { Session } from "./session";
import type { WildMagicState } from "./wild-magic";

export interface OutlineSection {
  id: string;
  title: string;
  parentId: string | null;
  order: number;
  contentJson: string; // Tiptap JSON
}

export interface WritePage {
  id: string;
  title: string;
  order: number;
  contentJson: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface Pin {
  id: string;
  label: string;
  targetTab: string;
  targetId: string;
}

export interface Campaign {
  id: string;
  name: string;
  system: "dnd5e" | "custom";
  createdAt: string;
  updatedAt: string;
  lastSavedAt: number;
  draft: { sections: OutlineSection[]; activeSectionId: string | null };
  write: { pages: WritePage[]; activePageId: string | null };
  roam: { maps: MapData[]; activeMapId: string | null };
  wrangle: {
    characters: Character[];
    monsters: Monster[];
    customSchema?: FieldSchema[];
  };
  deck: { programs: DeckProgram[] };
  wildMagic: WildMagicState;
  launch: { sessions: Session[]; activeSessionId: string | null };
  /** target key -> sources that link here */
  backlinks: Record<string, string[]>;
  yesAndChat: ChatMessage[];
  pins: Pin[];
}

export interface CampaignMeta {
  id: string;
  name: string;
  system: "dnd5e" | "custom";
  updatedAt: string;
  sessionCount: number;
}
