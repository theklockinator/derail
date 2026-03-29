export interface SessionNote {
  id: string;
  title: string;
  markdown: string;
}

export interface SessionStopwatch {
  startedAt: number | null;
  accumulatedMs: number;
  running: boolean;
}

export interface InitiativeEntry {
  id: string;
  name: string;
  initiative: number;
  hp?: number;
  active: boolean;
}

export type LaunchWidgetType =
  | "notes"
  | "stopwatch"
  | "initiative"
  | "deck"
  | "wild_magic"
  | "write_embed"
  | "link_card";

export interface LaunchWidgetItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  type: LaunchWidgetType;
  /** deck program id if type deck */
  programId?: string;
  /** wild magic deck id if type wild_magic */
  wildMagicDeckId?: string;
  /** optional linked target */
  linkTarget?: string;
}

export interface Session {
  id: string;
  name: string;
  startedAt: string;
  notes: SessionNote[];
  activeNoteId: string | null;
  stopwatch: SessionStopwatch;
  initiative: InitiativeEntry[];
  layout: LaunchWidgetItem[];
  recapDraft?: string;
}
