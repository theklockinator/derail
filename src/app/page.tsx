"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  buildExportPayload,
  downloadJson,
} from "@/lib/export/json-export";
import {
  parseImportPayload,
  persistEmbeddedAssets,
} from "@/lib/export/json-import";
import { loadCampaignDocument } from "@/lib/indexeddb/client";
import type { Campaign } from "@/types/campaign";
import { appAlert } from "@/lib/modal-bridge";
import { MoreHorizontal, Plus } from "lucide-react";

export default function DashboardPage() {
  const metaList = useCampaignStore((s) => s.metaList);
  const loadMetaList = useCampaignStore((s) => s.loadMetaList);
  const createCampaign = useCampaignStore((s) => s.createCampaign);
  const deleteCampaignMeta = useCampaignStore((s) => s.deleteCampaignMeta);
  const duplicateCampaign = useCampaignStore((s) => s.duplicateCampaign);
  const importCampaign = useCampaignStore((s) => s.importCampaign);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void loadMetaList();
  }, [loadMetaList]);

  const slots = 6;
  const emptySlots = Math.max(0, slots - metaList.length);

  return (
    <div className="min-h-screen bg-background p-6 text-foreground">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Derail</h1>
          <p className="text-sm text-muted-foreground">
            TTRPG campaign planner — up to {slots} campaigns
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => importRef.current?.click()}
          >
            Import JSON
          </Button>
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const text = await file.text();
              try {
                const raw = JSON.parse(text) as unknown;
                const { campaign, embedded } = parseImportPayload(raw);
                await persistEmbeddedAssets(campaign.id, embedded);
                await importCampaign(campaign);
              } catch (err) {
                void appAlert(
                  err instanceof Error ? err.message : "Import failed",
                );
              }
            }}
          />
          <Button
            size="sm"
            onClick={() =>
              void createCampaign()
                .then((c) => {
                  window.location.href = `/campaign/${c.id}/draft`;
                })
                .catch((e) =>
                  void appAlert(
                    e instanceof Error ? e.message : "Cannot create",
                  ),
                )
            }
          >
            <Plus className="mr-1 size-4" />
            New campaign
          </Button>
        </div>
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metaList.map((m) => (
          <Card key={m.id} className="border-border bg-card">
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <CardTitle className="text-base font-medium">
                <Link href={`/campaign/${m.id}/draft`} className="hover:text-primary">
                  {m.name}
                </Link>
              </CardTitle>
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={cn(
                    buttonVariants({ variant: "ghost", size: "icon" }),
                  )}
                >
                  <MoreHorizontal className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      window.location.href = `/campaign/${m.id}/draft`;
                    }}
                  >
                    Open
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={async () => {
                      try {
                        const c = await duplicateCampaign(m.id);
                        if (c) window.location.href = `/campaign/${c.id}/draft`;
                      } catch (e) {
                        void appAlert(
                          e instanceof Error ? e.message : "Duplicate failed",
                        );
                      }
                    }}
                  >
                    Duplicate as template
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={async () => {
                      const doc = await loadCampaignDocument(m.id);
                      if (!doc) return;
                      const payload = await buildExportPayload(doc as Campaign);
                      downloadJson(
                        `${m.name.replace(/\s+/g, "-")}.derail`,
                        payload,
                      );
                    }}
                  >
                    Export JSON
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive"
                    onClick={() => void deleteCampaignMeta(m.id)}
                  >
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              <p>System: {m.system}</p>
              <p>Updated {new Date(m.updatedAt).toLocaleString()}</p>
            </CardContent>
          </Card>
        ))}
        {Array.from({ length: emptySlots }).map((_, i) => (
          <button
            key={`empty-${i}`}
            type="button"
            onClick={() =>
              void createCampaign()
                .then((c) => {
                  window.location.href = `/campaign/${c.id}/draft`;
                })
                .catch((e) =>
                  void appAlert(
                    e instanceof Error ? e.message : "Cannot create",
                  ),
                )
            }
            className="flex min-h-[140px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/30 text-sm text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
          >
            <Plus className="mb-2 size-8 opacity-50" />
            New campaign
          </button>
        ))}
      </div>
      <footer className="mt-10 flex gap-4 text-xs text-muted-foreground">
        <Link href="/auth/login" className="hover:text-foreground">
          Account / Sign in
        </Link>
      </footer>
    </div>
  );
}
