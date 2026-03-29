"use client";

import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import type { Campaign } from "@/types/campaign";
import { createEmptyCampaign, duplicateCampaignAsTemplate } from "@/lib/campaign-factory";
import { normalizeCampaign } from "@/lib/campaign-migrate";
import {
  deleteCampaignDocument,
  getCampaignMetaList,
  loadCampaignDocument,
  saveCampaignDocument,
  setCampaignMetaList,
} from "@/lib/indexeddb/client";
import { v4 as uuid } from "uuid";

const MAX_UNDO = 40;

export type CampaignMeta = {
  id: string;
  name: string;
  system: "dnd5e" | "custom";
  updatedAt: string;
};

function touchCampaign(c: Campaign): Campaign {
  const now = new Date().toISOString();
  return {
    ...c,
    updatedAt: now,
    lastSavedAt: Date.now(),
  };
}

type State = {
  campaign: Campaign | null;
  metaList: CampaignMeta[];
  /** IndexedDB sync timestamp for "last persisted" */
  lastPersistedAt: number | null;
  past: Campaign[];
  future: Campaign[];
  hydrated: boolean;
  setHydrated: (v: boolean) => void;
  loadMetaList: () => Promise<void>;
  persistMetaList: () => Promise<void>;
  openCampaign: (id: string) => Promise<boolean>;
  closeCampaign: () => void;
  createCampaign: (name?: string) => Promise<Campaign>;
  deleteCampaignMeta: (id: string) => Promise<void>;
  duplicateCampaign: (sourceId: string) => Promise<Campaign | null>;
  importCampaign: (c: Campaign) => Promise<void>;
  updateCampaign: (fn: (c: Campaign) => Campaign, opts?: { recordUndo?: boolean }) => void;
  replaceCampaign: (c: Campaign, opts?: { recordUndo?: boolean }) => void;
  undo: () => void;
  redo: () => void;
  snapshotForUndo: () => void;
};

function clone(c: Campaign): Campaign {
  return JSON.parse(JSON.stringify(c)) as Campaign;
}

export const useCampaignStore = create<State>()(
  subscribeWithSelector((set, get) => ({
    campaign: null,
    metaList: [],
    lastPersistedAt: null,
    past: [],
    future: [],
    hydrated: false,

    setHydrated: (v) => set({ hydrated: v }),

    loadMetaList: async () => {
      const raw = await getCampaignMetaList();
      set({
        metaList: raw.map((m) => ({
          id: m.id,
          name: m.name,
          system: m.system,
          updatedAt: m.updatedAt,
        })),
        hydrated: true,
      });
    },

    persistMetaList: async () => {
      const { metaList } = get();
      await setCampaignMetaList(
        metaList.map((m) => ({
          id: m.id,
          name: m.name,
          system: m.system,
          updatedAt: m.updatedAt,
        })),
      );
    },

    openCampaign: async (id) => {
      const doc = await loadCampaignDocument(id);
      if (!doc) return false;
      const campaign = normalizeCampaign(doc as Campaign);
      set({
        campaign,
        past: [],
        future: [],
        lastPersistedAt: Date.now(),
      });
      return true;
    },

    closeCampaign: () =>
      set({ campaign: null, past: [], future: [], lastPersistedAt: null }),

    createCampaign: async (name) => {
      if (get().metaList.length >= 6) {
        throw new Error("Maximum 6 campaigns — delete or export one first.");
      }
      const c = createEmptyCampaign({ name });
      await saveCampaignDocument(c.id, c);
      const meta: CampaignMeta = {
        id: c.id,
        name: c.name,
        system: c.system,
        updatedAt: c.updatedAt,
      };
      const list = [...get().metaList, meta].slice(0, 6);
      set({ metaList: list });
      await setCampaignMetaList(
        list.map((m) => ({
          id: m.id,
          name: m.name,
          system: m.system,
          updatedAt: m.updatedAt,
        })),
      );
      set({ campaign: c, past: [], future: [], lastPersistedAt: Date.now() });
      return c;
    },

    deleteCampaignMeta: async (id) => {
      await deleteCampaignDocument(id);
      const list = get().metaList.filter((m) => m.id !== id);
      set({ metaList: list });
      await setCampaignMetaList(
        list.map((m) => ({
          id: m.id,
          name: m.name,
          system: m.system,
          updatedAt: m.updatedAt,
        })),
      );
      if (get().campaign?.id === id) {
        set({ campaign: null, past: [], future: [] });
      }
    },

    duplicateCampaign: async (sourceId) => {
      if (get().metaList.length >= 6) {
        throw new Error("Maximum 6 campaigns — delete one before duplicating.");
      }
      const doc = await loadCampaignDocument(sourceId);
      if (!doc) return null;
      const copy = duplicateCampaignAsTemplate(
        normalizeCampaign(doc as Campaign),
      );
      await saveCampaignDocument(copy.id, copy);
      const meta: CampaignMeta = {
        id: copy.id,
        name: copy.name,
        system: copy.system,
        updatedAt: copy.updatedAt,
      };
      const list = [...get().metaList, meta].slice(0, 6);
      set({ metaList: list });
      await setCampaignMetaList(
        list.map((m) => ({
          id: m.id,
          name: m.name,
          system: m.system,
          updatedAt: m.updatedAt,
        })),
      );
      return copy;
    },

    importCampaign: async (c) => {
      if (get().metaList.length >= 6) {
        throw new Error("Maximum 6 campaigns — delete one before import.");
      }
      const exists = get().metaList.some((m) => m.id === c.id);
      if (exists) {
        c = { ...c, id: uuid(), name: `${c.name} (imported)` };
      }
      const touched = touchCampaign(c);
      await saveCampaignDocument(touched.id, touched);
      const meta: CampaignMeta = {
        id: touched.id,
        name: touched.name,
        system: touched.system,
        updatedAt: touched.updatedAt,
      };
      const list = [...get().metaList, meta].slice(-6);
      set({ metaList: list, campaign: touched, past: [], future: [] });
      await setCampaignMetaList(
        list.map((m) => ({
          id: m.id,
          name: m.name,
          system: m.system,
          updatedAt: m.updatedAt,
        })),
      );
    },

    snapshotForUndo: () => {
      const cur = get().campaign;
      if (!cur) return;
      const past = [...get().past, clone(cur)];
      if (past.length > MAX_UNDO) past.shift();
      set({ past, future: [] });
    },

    updateCampaign: (fn, opts) => {
      const cur = get().campaign;
      if (!cur) return;
      if (opts?.recordUndo !== false) get().snapshotForUndo();
      const next = touchCampaign(fn(cur));
      set({ campaign: next });
      const metaList = get().metaList.map((m) =>
        m.id === next.id
          ? {
              ...m,
              name: next.name,
              system: next.system,
              updatedAt: next.updatedAt,
            }
          : m,
      );
      set({ metaList });
    },

    replaceCampaign: (c, opts) => {
      if (opts?.recordUndo !== false) get().snapshotForUndo();
      const next = touchCampaign(c);
      set({ campaign: next });
      const metaList = get().metaList.map((m) =>
        m.id === next.id
          ? {
              ...m,
              name: next.name,
              system: next.system,
              updatedAt: next.updatedAt,
            }
          : m,
      );
      set({ metaList });
    },

    undo: () => {
      const { past, future, campaign } = get();
      if (!past.length || !campaign) return;
      const prev = past[past.length - 1]!;
      const newPast = past.slice(0, -1);
      set({
        campaign: prev,
        past: newPast,
        future: [clone(campaign), ...future].slice(0, MAX_UNDO),
      });
    },

    redo: () => {
      const { past, future, campaign } = get();
      if (!future.length || !campaign) return;
      const nxt = future[0]!;
      set({
        campaign: nxt,
        future: future.slice(1),
        past: [...past, clone(campaign)!].slice(-MAX_UNDO),
      });
    },
  })),
);

