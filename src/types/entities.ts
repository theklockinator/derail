export interface AbilityScores {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export interface Character {
  id: string;
  name: string;
  type: "pc" | "npc";
  ac: number;
  speed: number;
  hp: { current: number; max: number; temp: number };
  abilities: AbilityScores;
  initiative: number;
  spellSlots?: Record<string, number[]>; // level -> slots used (boolean or count)
  proficiencies: string;
  features: string;
  inventory: string;
  portraitAssetId?: string;
  customFields?: Record<string, string | number | boolean>;
}

export interface Monster {
  id: string;
  name: string;
  cr: string;
  xp: number;
  ac: number;
  hp: { current: number; max: number };
  speed: string;
  abilities: AbilityScores;
  skills?: string;
  senses?: string;
  languages?: string;
  traits?: string;
  actions?: string;
  reactions?: string;
  legendary?: string;
  portraitAssetId?: string;
  customFields?: Record<string, string | number | boolean>;
}

export type FieldSchema = {
  id: string;
  label: string;
  type: "text" | "number" | "checkbox" | "select";
  options?: string[];
};
