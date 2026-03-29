import { useModalBridgeStore } from "@/lib/store/modal-bridge-store";

export function appAlert(message: string) {
  return useModalBridgeStore.getState().alert(message);
}

export function appPrompt(
  title: string,
  defaultValue = "",
  hint?: string,
) {
  return useModalBridgeStore.getState().prompt(title, defaultValue, hint);
}

export function appConfirm(message: string) {
  return useModalBridgeStore.getState().confirm(message);
}
