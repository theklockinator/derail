import type { Campaign } from "@/types/campaign";
import { saveAssetBlob } from "@/lib/indexeddb/client";
import { createEmptyCampaign } from "@/lib/campaign-factory";
import { normalizeCampaign } from "@/lib/campaign-migrate";

function base64ToBlob(base64: string, type = "application/octet-stream"): Blob {
  const bin = atob(base64);
  const len = bin.length;
  const arr = new Uint8Array(len);
  for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
}

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null;
}

export function parseImportPayload(raw: unknown): {
  campaign: Campaign;
  embedded: Record<string, string>;
} {
  if (!isObject(raw)) throw new Error("Invalid file");
  const ver = raw.__derailVersion;
  if (ver !== 1) throw new Error("Unsupported export version");
  const embedded =
    isObject(raw.__embeddedAssets) && raw.__embeddedAssets
      ? (raw.__embeddedAssets as Record<string, string>)
      : {};
  const stripped = { ...(raw as Record<string, unknown>) };
  delete stripped.__derailVersion;
  delete stripped.__embeddedAssets;
  const partial = stripped as unknown as Campaign;
  if (!partial.id || !partial.name || !partial.draft || !partial.write) {
    throw new Error("Missing campaign fields");
  }
  const base = createEmptyCampaign({ name: partial.name, system: partial.system });
  const c: Campaign = {
    ...base,
    ...partial,
    id: partial.id,
    yesAndChat: partial.yesAndChat ?? [],
    pins: partial.pins ?? [],
    backlinks: partial.backlinks ?? {},
  };
  return { campaign: normalizeCampaign(c), embedded };
}

export async function persistEmbeddedAssets(
  campaignId: string,
  embedded: Record<string, string>,
) {
  for (const [assetId, b64] of Object.entries(embedded)) {
    const blob = base64ToBlob(b64);
    await saveAssetBlob(campaignId, assetId, blob);
  }
}
