"use client";

import { useCallback, useEffect, useState } from "react";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import {
  buildExportPayload,
  downloadJson,
  estimateExportSizeBytes,
  formatExportSizeLabel,
} from "@/lib/export/json-export";
import { cn } from "@/lib/utils";

const STALE_MS = 10 * 60 * 1000;

export function SaveIndicator() {
  const campaign = useCampaignStore((s) => s.campaign);
  const lastPersistedAt = useCampaignStore((s) => s.lastPersistedAt);
  const [exportBytes, setExportBytes] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!campaign) {
      queueMicrotask(() => setExportBytes(null));
      return;
    }
    let cancelled = false;
    estimateExportSizeBytes(campaign).then((b) => {
      if (!cancelled) setExportBytes(b);
    });
    return () => {
      cancelled = true;
    };
  }, [campaign]);

  const exportCampaign = useCallback(async () => {
    const c = useCampaignStore.getState().campaign;
    if (!c) return;
    const payload = await buildExportPayload(c);
    downloadJson(`${c.name.replace(/\s+/g, "-")}.derail`, payload);
  }, []);

  if (!campaign) return null;

  const last = campaign.lastSavedAt;
  const stale = now - last > STALE_MS;
  const persistLabel =
    lastPersistedAt != null
      ? `Synced ${new Date(lastPersistedAt).toLocaleTimeString()}`
      : "—";

  const mins = Math.floor((now - last) / 60_000);

  return (
    <div className="flex items-center gap-3 text-xs text-muted-foreground">
      <span
        className={cn(
          "tabular-nums",
          stale && "animate-pulse font-medium text-destructive",
        )}
        title={new Date(last).toLocaleString()}
      >
        {stale ? `Last saved ${mins}m ago` : `Saved ${Math.max(0, mins)}m ago`}
      </span>
      <span className="hidden sm:inline opacity-70">{persistLabel}</span>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="h-7 text-xs"
        onClick={() => void exportCampaign()}
      >
        Export
        {exportBytes != null ? ` (${formatExportSizeLabel(exportBytes)})` : ""}
      </Button>
    </div>
  );
}
