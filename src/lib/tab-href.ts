export function campaignTabHref(campaignId: string, tab: string): string {
  const base = `/campaign/${campaignId}`;
  const k = tab.toLowerCase();
  if (k.includes("deck")) return `${base}/deck`;
  if (k === "launch") return `${base}/launch`;
  if (k === "roam") return `${base}/roam`;
  if (k === "wrangle") return `${base}/wrangle`;
  if (k === "write") return `${base}/write`;
  return `${base}/draft`;
}
