"use client";

import { create } from "zustand";

type State = {
  yesAndOpen: boolean;
  navSidebarOpen: boolean;
  commandPaletteOpen: boolean;
  shortcutsOpen: boolean;
  setYesAndOpen: (v: boolean) => void;
  toggleYesAnd: () => void;
  setNavSidebarOpen: (v: boolean) => void;
  setCommandPaletteOpen: (v: boolean) => void;
  setShortcutsOpen: (v: boolean) => void;
};

export const useUIStore = create<State>((set) => ({
  yesAndOpen: true,
  navSidebarOpen: true,
  commandPaletteOpen: false,
  shortcutsOpen: false,
  setYesAndOpen: (v) => set({ yesAndOpen: v }),
  toggleYesAnd: () => set((s) => ({ yesAndOpen: !s.yesAndOpen })),
  setNavSidebarOpen: (v) => set({ navSidebarOpen: v }),
  setCommandPaletteOpen: (v) => set({ commandPaletteOpen: v }),
  setShortcutsOpen: (v) => set({ shortcutsOpen: v }),
}));
