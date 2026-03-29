/** NdX+mod dice helper for inline commands and the dice widget. */

export function formatDiceRoll(formula: string): string {
  const s = formula.trim().toLowerCase();
  const m = s.match(/^(\d*)d(\d+)([+-]\d+)?$/);
  if (!m) return `Invalid dice: ${formula}`;
  const n = Math.max(1, Math.min(20, parseInt(m[1] || "1", 10) || 1));
  const sides = Math.max(2, Math.min(100, parseInt(m[2] || "6", 10)));
  const mod = m[3] ? parseInt(m[3], 10) : 0;
  let sum = mod;
  const rolls: number[] = [];
  for (let i = 0; i < n; i++) {
    rolls.push(1 + Math.floor(Math.random() * sides));
    sum += rolls[i]!;
  }
  const modStr =
    mod !== 0 ? ` ${mod >= 0 ? "+" : ""}${mod}` : "";
  return `${formula}: [${rolls.join(", ")}]${modStr} = ${sum}`;
}

/** Runs slash-style game commands like `roll 2d6` or `2d6+1`. */
export function tryRunGameCommand(source: string): string | null {
  const raw = source.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const expr = lower.startsWith("roll ") ? raw.slice(5).trim() : raw;
  if (!/^(\d*)d\d+/i.test(expr)) return null;
  return formatDiceRoll(expr);
}
