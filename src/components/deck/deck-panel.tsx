"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { BlocklyWorkspace } from "@/components/deck/blockly-workspace";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { v4 as uuid } from "uuid";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { appPrompt } from "@/lib/modal-bridge";
import type { GeneratedDeckWidget } from "@/lib/deck/code-generator";
import type { WidgetKind } from "@/types/deck";

export function DeckPanel({ searchParams }: { searchParams?: { p?: string } }) {
  const params = useParams();
  const router = useRouter();
  const campaignId = params.id as string;
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const [preview, setPreview] = useState<GeneratedDeckWidget[]>([]);

  const firstId = campaign?.deck.programs[0]?.id ?? null;
  const requestedId = searchParams?.p ?? null;
  const resolvedProgramId =
    requestedId && campaign?.deck.programs.some((p) => p.id === requestedId)
      ? requestedId
      : firstId;
  const program = campaign?.deck.programs.find(
    (p) => p.id === resolvedProgramId,
  );

  useEffect(() => {
    if (!campaign?.deck.programs.length || !firstId) return;
    if (!requestedId || !campaign.deck.programs.some((p) => p.id === requestedId)) {
      router.replace(`/campaign/${campaignId}/deck?p=${firstId}`);
    }
  }, [campaign, campaignId, firstId, requestedId, router]);

  const onBlocklyJson = useCallback(
    (json: string, widgets: GeneratedDeckWidget[]) => {
      if (!campaign || !resolvedProgramId) return;
      updateCampaign(
        (c) => ({
          ...c,
          deck: {
            ...c.deck,
            programs: c.deck.programs.map((p) =>
              p.id === resolvedProgramId
                ? {
                    ...p,
                    blocklyJson: json,
                    widgets: widgets.map((w, i) => ({
                      id: `w-${i}`,
                      kind: w.kind as WidgetKind,
                      label: w.label,
                      initialValue: w.value,
                      step: w.step,
                      text: w.text,
                      wrangleBind: w.wrangleBind,
                      guardExpr: w.guardExpr,
                    })),
                  }
                : p,
            ),
          },
        }),
        { recordUndo: false },
      );
    },
    [campaign, resolvedProgramId, updateCampaign],
  );

  const addProgram = async () => {
    const name = await appPrompt("Program name");
    if (!name?.trim() || !campaign) return;
    const id = uuid();
    const emptyWorkspace = "{}";
    const label = name.trim();
    updateCampaign((c) => ({
      ...c,
      deck: {
        ...c.deck,
        programs: [
          ...c.deck.programs,
          {
            id,
            name: label,
            description: "",
            blocklyJson: emptyWorkspace,
            widgets: [],
          },
        ],
      },
    }));
    router.push(`/campaign/${campaignId}/deck?p=${id}`);
  };

  if (!campaign) return null;

  return (
    <div className="flex min-h-0 flex-1">
      <div className="flex w-52 shrink-0 flex-col border-r border-border bg-sidebar">
        <div className="border-b border-border p-2">
          <Button size="sm" className="w-full text-xs" onClick={addProgram}>
            New program
          </Button>
        </div>
        <ScrollArea className="flex-1">
          {campaign.deck.programs.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              No programs yet. Create one to open the block workspace.
            </p>
          ) : (
            campaign.deck.programs.map((p) => (
              <Link
                key={p.id}
                href={`/campaign/${campaignId}/deck?p=${p.id}`}
                className={cn(
                  "block truncate px-3 py-2 text-sm hover:bg-muted/40",
                  p.id === resolvedProgramId && "bg-primary/15 font-medium",
                )}
              >
                {p.name}
              </Link>
            ))
          )}
        </ScrollArea>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        {campaign.deck.programs.length === 0 && (
          <div className="rounded-xl border border-border bg-card/60 p-6">
            <h2 className="text-sm font-semibold">Program the Deck</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              The Deck is your custom control panel (HP bars, counters, notes).
              Add a program, then wire blocks together—no empty campaigns here
              after your next new campaign.
            </p>
            <Button size="sm" className="mt-4" onClick={addProgram}>
              Create first program
            </Button>
          </div>
        )}
        {program && (
          <>
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label className="text-xs text-muted-foreground">Name</label>
                <Input
                  value={program.name}
                  onChange={(e) =>
                    updateCampaign((c) => ({
                      ...c,
                      deck: {
                        ...c.deck,
                        programs: c.deck.programs.map((pr) =>
                          pr.id === program.id
                            ? { ...pr, name: e.target.value }
                            : pr,
                        ),
                      },
                    }))
                  }
                />
              </div>
            </div>
            <BlocklyWorkspace
              key={program.id}
              initialBlocklyJson={
                program.blocklyJson &&
                program.blocklyJson !== "{}"
                  ? program.blocklyJson
                  : null
              }
              onWorkspaceChange={(json, widgets) => {
                setPreview(widgets);
                onBlocklyJson(json, widgets);
              }}
            />
            <div className="rounded border border-border bg-card/40 p-3">
              <div className="text-xs font-semibold text-muted-foreground">
                Widget preview
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {preview.map((w, i) => (
                  <li key={i}>
                    {w.kind}: {w.label || w.text || "—"}{" "}
                    {w.value != null ? `(start ${w.value})` : ""}
                    {w.step != null ? ` ±${w.step}` : ""}
                    {w.wrangleBind
                      ? ` → ${w.wrangleBind.kind} ${w.wrangleBind.path}`
                      : ""}
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
