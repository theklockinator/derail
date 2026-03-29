import type { Campaign } from "@/types/campaign";
import type { Character, Monster } from "@/types/entities";

export type WrangleEntityKind = "character" | "monster";

export interface WrangleBind {
  kind: WrangleEntityKind;
  entityId: string;
  /** Dot path, e.g. hp.current, abilities.str, or custom:fieldSchemaId */
  path: string;
}

const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"] as const;

export function numericStatOptions(
  campaign: Campaign | null,
  entityKind: WrangleEntityKind,
): [string, string][] {
  const base: [string, string][] = [
    ["HP current", "hp.current"],
    ["HP max", "hp.max"],
    ["AC", "ac"],
  ];
  if (entityKind === "character") {
    base.push(
      ["HP temp", "hp.temp"],
      ["Speed", "speed"],
      ["Initiative", "initiative"],
    );
  } else {
    base.push(["XP", "xp"]);
  }
  for (const k of ABILITIES) {
    base.push([k.toUpperCase(), `abilities.${k}`]);
  }
  const schema = campaign?.wrangle.customSchema ?? [];
  for (const f of schema) {
    if (f.type === "number") {
      base.push([`Custom: ${f.label}`, `custom:${f.id}`]);
    }
  }
  return base;
}

export function entityRefOptions(
  campaign: Campaign | null,
  kind: WrangleEntityKind,
): [string, string][] {
  if (!campaign) return [["—", ""]];
  const list =
    kind === "character"
      ? campaign.wrangle.characters
      : campaign.wrangle.monsters;
  return list.length
    ? list.map((e) => [`${e.name}`, e.id] as [string, string])
    : [["—", ""]];
}

export function readWrangleNumber(
  campaign: Campaign | null,
  bind: WrangleBind | undefined,
): number | undefined {
  if (!campaign || !bind?.entityId || !bind.path) return undefined;
  const ent =
    bind.kind === "character"
      ? campaign.wrangle.characters.find((c) => c.id === bind.entityId)
      : campaign.wrangle.monsters.find((m) => m.id === bind.entityId);
  if (!ent) return undefined;
  return readPathNumber(ent, bind.path);
}

function readPathNumber(
  ent: Character | Monster,
  path: string,
): number | undefined {
  if (path.startsWith("custom:")) {
    const id = path.slice("custom:".length);
    const v = ent.customFields?.[id];
    return typeof v === "number" ? v : Number(v);
  }
  const parts = path.split(".");
  if (parts[0] === "hp" && parts[1]) {
    const hp = ent.hp;
    if (parts[1] === "current") return hp.current;
    if (parts[1] === "max") return hp.max;
    if (parts[1] === "temp" && "temp" in hp) return hp.temp;
    return undefined;
  }
  if (parts[0] === "abilities" && parts[1]) {
    const k = parts[1] as keyof Character["abilities"];
    if (k in ent.abilities) return ent.abilities[k];
  }
  if (parts[0] === "ac") return ent.ac;
  if (parts[0] === "initiative" && "initiative" in ent)
    return ent.initiative;
  if (parts[0] === "speed" && "speed" in ent) {
    const s = ent.speed;
    return typeof s === "number" ? s : Number(s) || 0;
  }
  if (parts[0] === "xp" && "xp" in ent) return ent.xp;
  return undefined;
}

export function applyWrangleDelta(
  c: Campaign,
  bind: WrangleBind,
  delta: number,
): Campaign {
  if (!bind.entityId || !Number.isFinite(delta)) return c;
  return {
    ...c,
    wrangle:
      bind.kind === "character"
        ? {
            ...c.wrangle,
            characters: c.wrangle.characters.map((ch) =>
              ch.id === bind.entityId ? patchEntityNumber(ch, bind.path, delta) : ch,
            ),
          }
        : {
            ...c.wrangle,
            monsters: c.wrangle.monsters.map((m) =>
              m.id === bind.entityId ? patchEntityNumber(m, bind.path, delta) : m,
            ),
          },
  };
}

function patchEntityNumber<E extends Character | Monster>(
  ent: E,
  path: string,
  delta: number,
): E {
  if (path.startsWith("custom:")) {
    const id = path.slice("custom:".length);
    const cur = ent.customFields?.[id];
    const n =
      (typeof cur === "number" ? cur : Number(cur) || 0) + delta;
    return {
      ...ent,
      customFields: { ...(ent.customFields ?? {}), [id]: n },
    };
  }
  const parts = path.split(".");
  if (parts[0] === "hp" && parts[1]) {
    const key = parts[1] as "current" | "max" | "temp";
    if (key === "temp" && !("temp" in ent.hp)) return ent;
    const hp = ent.hp as Character["hp"];
    const cur = (hp as Record<string, number>)[key] ?? 0;
    return { ...ent, hp: { ...hp, [key]: cur + delta } };
  }
  if (parts[0] === "abilities" && parts[1]) {
    const k = parts[1] as keyof Character["abilities"];
    if (!(k in ent.abilities)) return ent;
    return {
      ...ent,
      abilities: {
        ...ent.abilities,
        [k]: ent.abilities[k] + delta,
      },
    };
  }
  if (parts[0] === "ac")
    return { ...ent, ac: ent.ac + delta };
  if (parts[0] === "initiative" && "initiative" in ent)
    return { ...ent, initiative: ent.initiative + delta };
  if (parts[0] === "speed" && "speed" in ent && typeof ent.speed === "number") {
    return { ...ent, speed: ent.speed + delta };
  }
  if (parts[0] === "xp" && "xp" in ent)
    return { ...ent, xp: ent.xp + delta };
  return ent;
}

/** True when no guard; otherwise evaluates Blockly `ctx` expression (e.g. compares). */
export function evalDeckGuard(
  expr: string | null | undefined,
  campaign: Campaign | null,
): boolean {
  if (expr == null || expr === "") return true;
  try {
    const ctx = {
      getStat(kind: string, entityId: string, path: string) {
        const bind: WrangleBind = {
          kind: kind as WrangleEntityKind,
          entityId,
          path,
        };
        return readWrangleNumber(campaign, bind) ?? 0;
      },
    };
    const fn = new Function("ctx", `return !!(${expr})`);
    return Boolean(fn(ctx));
  } catch {
    return false;
  }
}
