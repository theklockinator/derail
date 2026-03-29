import type { Campaign } from "@/types/campaign";
import { loadAssetBlob } from "@/lib/indexeddb/client";

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

export type ExportPayload = Campaign & {
  __derailVersion: 1;
  __embeddedAssets?: Record<string, string>; // assetId -> base64 data URL or raw base64
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Estimated UTF-8 byte length of JSON after embedding assets */
export async function estimateExportSizeBytes(
  campaign: Campaign,
): Promise<number> {
  const payload = await buildExportPayload(campaign);
  const str = JSON.stringify(payload);
  return new Blob([str]).size;
}

export function formatExportSizeLabel(bytes: number): string {
  return formatBytes(bytes);
}

export async function buildExportPayload(
  campaign: Campaign,
): Promise<ExportPayload> {
  const embedded: Record<string, string> = {};
  for (const map of campaign.roam.maps) {
    if (map.layer.kind === "upload") {
      const blob = await loadAssetBlob(campaign.id, map.layer.assetId);
      if (blob) {
        const buf = await blob.arrayBuffer();
        embedded[map.layer.assetId] = arrayBufferToBase64(buf);
      }
    }
  }
  for (const c of campaign.wrangle.characters) {
    if (c.portraitAssetId) {
      const blob = await loadAssetBlob(campaign.id, c.portraitAssetId);
      if (blob && !embedded[c.portraitAssetId]) {
        const buf = await blob.arrayBuffer();
        embedded[c.portraitAssetId] = arrayBufferToBase64(buf);
      }
    }
  }
  for (const m of campaign.wrangle.monsters) {
    if (m.portraitAssetId) {
      const blob = await loadAssetBlob(campaign.id, m.portraitAssetId);
      if (blob && !embedded[m.portraitAssetId]) {
        const buf = await blob.arrayBuffer();
        embedded[m.portraitAssetId] = arrayBufferToBase64(buf);
      }
    }
  }
  return {
    ...campaign,
    __derailVersion: 1,
    ...(Object.keys(embedded).length ? { __embeddedAssets: embedded } : {}),
  };
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".json") ? filename : `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
