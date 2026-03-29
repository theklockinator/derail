export const LINK_REGEX = /\[\[([^\]]+)\]\]/g;

export function parseWikiLinks(text: string): string[] {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  const re = new RegExp(LINK_REGEX.source, "g");
  while ((m = re.exec(text)) !== null) {
    if (m[1]) out.push(m[1].trim());
  }
  return out;
}

export function splitLinkPath(dest: string): string[] {
  return dest.split("/").map((s) => s.trim()).filter(Boolean);
}
