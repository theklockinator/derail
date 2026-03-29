"use client";

import { create } from "zustand";

type ActiveModal =
  | { type: "alert"; message: string; onClose: () => void }
  | {
      type: "prompt";
      title: string;
      hint?: string;
      defaultValue: string;
      onClose: (value: string | null) => void;
    }
  | { type: "confirm"; message: string; onClose: (ok: boolean) => void };

type ModalBridgeState = {
  active: ActiveModal | null;
  alert: (message: string) => Promise<void>;
  prompt: (
    title: string,
    defaultValue?: string,
    hint?: string,
  ) => Promise<string | null>;
  confirm: (message: string) => Promise<boolean>;
  clear: () => void;
};

export const useModalBridgeStore = create<ModalBridgeState>((set, get) => ({
  active: null,

  clear: () => set({ active: null }),

  alert(message) {
    return new Promise((resolve) => {
      set({
        active: {
          type: "alert",
          message,
          onClose: () => {
            get().clear();
            resolve();
          },
        },
      });
    });
  },

  prompt(title, defaultValue = "", hint?: string) {
    return new Promise((resolve) => {
      set({
        active: {
          type: "prompt",
          title,
          hint,
          defaultValue,
          onClose: (value) => {
            get().clear();
            resolve(value);
          },
        },
      });
    });
  },

  confirm(message) {
    return new Promise((resolve) => {
      set({
        active: {
          type: "confirm",
          message,
          onClose: (ok) => {
            get().clear();
            resolve(ok);
          },
        },
      });
    });
  },
}));
