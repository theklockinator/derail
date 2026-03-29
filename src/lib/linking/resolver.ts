import type { Campaign } from "@/types/campaign";
import { splitLinkPath } from "./parser";

export type ResolvedLink =
  | { tab: "draft"; sectionId: string }
  | { tab: "write"; pageId: string }
  | { tab: "roam"; mapId: string }
  | { tab: "wrangle"; entityId: string; kind: "character" | "monster" }
  | { tab: "deck"; programId: string }
  | { tab: "launch"; sessionId: string }
  | null;

function norm(s: string) {
  return s.trim().toLowerCase();
}

export function resolveWikiLink(
  campaign: Campaign,
  destination: string,
): ResolvedLink {
  const parts = splitLinkPath(destination);
  if (parts.length < 2) return null;
  const [tabRaw, ...rest] = parts;
  const tab = norm(tabRaw);
  const path = rest.join("/");

  if (tab === "draft") {
    const s = campaign.draft.sections.find(
      (x) => norm(x.title) === norm(path) || x.id === path,
    );
    return s ? { tab: "draft", sectionId: s.id } : null;
  }
  if (tab === "write") {
    const p = campaign.write.pages.find(
      (x) => norm(x.title) === norm(path) || x.id === path,
    );
    return p ? { tab: "write", pageId: p.id } : null;
  }
  if (tab === "roam") {
    const m = campaign.roam.maps.find(
      (x) => norm(x.name) === norm(path) || x.id === path,
    );
    return m ? { tab: "roam", mapId: m.id } : null;
  }
  if (tab === "wrangle") {
    const c = campaign.wrangle.characters.find(
      (x) => norm(x.name) === norm(path) || x.id === path,
    );
    if (c) return { tab: "wrangle", entityId: c.id, kind: "character" };
    const m = campaign.wrangle.monsters.find(
      (x) => norm(x.name) === norm(path) || x.id === path,
    );
    if (m) return { tab: "wrangle", entityId: m.id, kind: "monster" };
    return null;
  }
  if (tab === "deck") {
    const p = campaign.deck.programs.find(
      (x) => norm(x.name) === norm(path) || x.id === path,
    );
    return p ? { tab: "deck", programId: p.id } : null;
  }
  if (tab === "launch") {
    const s = campaign.launch.sessions.find(
      (x) => norm(x.name) === norm(path) || x.id === path,
    );
    return s ? { tab: "launch", sessionId: s.id } : null;
  }
  return null;
}

export function linkTargetKey(r: NonNullable<ResolvedLink>): string {
  switch (r.tab) {
    case "draft":
      return `draft:${r.sectionId}`;
    case "write":
      return `write:${r.pageId}`;
    case "roam":
      return `roam:${r.mapId}`;
    case "wrangle":
      return `wrangle:${r.entityId}`;
    case "deck":
      return `deck:${r.programId}`;
    case "launch":
      return `launch:${r.sessionId}`;
    default:
      return "";
  }
}

export function recordBacklink(
  campaign: Campaign,
  sourceLabel: string,
  targetKey: string,
): Campaign {
  const prev = campaign.backlinks[targetKey] ?? [];
  if (prev.includes(sourceLabel)) return campaign;
  return {
    ...campaign,
    backlinks: { ...campaign.backlinks, [targetKey]: [...prev, sourceLabel] },
  };
}
