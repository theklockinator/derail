import type { WrangleBind } from "@/lib/deck/wrangle-bind";

export type WidgetKind =
  | "counter"
  | "bar"
  | "button"
  | "text"
  | "score_adder";

export interface DeckWidgetSpec {
  id: string;
  kind: WidgetKind;
  label: string;
  initialValue?: number;
  maxValue?: number;
  text?: string;
  /** Increment for score_adder +/− buttons */
  step?: number;
  /** When set, Launch +/- updates Wrangle and reads initial value live */
  wrangleBind?: WrangleBind;
  /** Blockly condition(s) that must be true for Wrangle +/- to apply */
  guardExpr?: string | null;
}

export interface DeckProgram {
  id: string;
  name: string;
  description: string;
  blocklyJson: string; // Blockly serialization
  widgets: DeckWidgetSpec[];
}
