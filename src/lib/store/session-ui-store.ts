"use client";

import { create } from "zustand";

/** UI-only state for Launch tab (which session is being edited in UI) */
type State = {
  editingSessionId: string | null;
  setEditingSessionId: (id: string | null) => void;
};

export const useSessionUiStore = create<State>((set) => ({
  editingSessionId: null,
  setEditingSessionId: (id) => set({ editingSessionId: id }),
}));
