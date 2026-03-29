"use client";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ModalBridgeHost } from "@/components/shared/modal-bridge-host";
import { useCampaignAutosave } from "@/lib/indexeddb/auto-save";

function AutosaveBridge() {
  useCampaignAutosave();
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <TooltipProvider>
      <AutosaveBridge />
      <ModalBridgeHost />
      {children}
    </TooltipProvider>
  );
}
