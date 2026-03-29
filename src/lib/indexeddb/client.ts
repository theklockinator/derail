import { get, set, del, keys } from "idb-keyval";

const PREFIX = "derail:";

export const IDB_KEYS = {
  metaList: `${PREFIX}campaign-meta-list`,
  campaign: (id: string) => `${PREFIX}campaign:${id}`,
  asset: (campaignId: string, assetId: string) =>
    `${PREFIX}asset:${campaignId}:${assetId}`,
};

export async function getCampaignMetaList(): Promise<
  { id: string; name: string; system: "dnd5e" | "custom"; updatedAt: string }[]
> {
  const list = await get(IDB_KEYS.metaList);
  return Array.isArray(list) ? list : [];
}

export async function setCampaignMetaList(
  list: { id: string; name: string; system: "dnd5e" | "custom"; updatedAt: string }[],
) {
  await set(IDB_KEYS.metaList, list.slice(0, 6));
}

export async function saveCampaignDocument(id: string, data: unknown) {
  await set(IDB_KEYS.campaign(id), data);
}

export async function loadCampaignDocument(id: string): Promise<unknown | undefined> {
  return get(IDB_KEYS.campaign(id));
}

export async function deleteCampaignDocument(id: string) {
  await del(IDB_KEYS.campaign(id));
  const assetKeys = await keys();
  for (const k of assetKeys) {
    if (typeof k === "string" && k.startsWith(`${PREFIX}asset:${id}:`)) {
      await del(k);
    }
  }
}

export async function saveAssetBlob(
  campaignId: string,
  assetId: string,
  blob: Blob,
) {
  await set(IDB_KEYS.asset(campaignId, assetId), blob);
}

export async function loadAssetBlob(
  campaignId: string,
  assetId: string,
): Promise<Blob | undefined> {
  const b = await get<Blob>(IDB_KEYS.asset(campaignId, assetId));
  return b;
}
