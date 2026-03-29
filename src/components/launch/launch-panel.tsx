"use client";

import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import GridLayout, { type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { useCampaignStore } from "@/lib/store/campaign-store";
import type { LaunchWidgetItem, Session } from "@/types/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { v4 as uuid } from "uuid";
import { InitiativeTracker } from "@/components/launch/initiative-tracker";
import { Stopwatch } from "@/components/launch/stopwatch";
import { SessionRecap } from "@/components/launch/session-recap";
import { WildMagicLaunchWidget } from "@/components/wild-magic/wild-magic-launch-widget";
import {
  applyWrangleDelta,
  evalDeckGuard,
  readWrangleNumber,
} from "@/lib/deck/wrangle-bind";
import { appPrompt } from "@/lib/modal-bridge";

function defaultLayout(): LaunchWidgetItem[] {
  return [
    { i: "notes", x: 0, y: 0, w: 6, h: 6, type: "notes" },
    { i: "stop", x: 6, y: 0, w: 3, h: 2, type: "stopwatch" },
    { i: "init", x: 6, y: 2, w: 6, h: 5, type: "initiative" },
  ];
}

function DeckWidgetView({ item }: { item: LaunchWidgetItem }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  /** Re-run guard evaluation for every widget after any score +/- (store + grid child updates can lag one frame). */
  const [guardEpoch, setGuardEpoch] = useState(0);
  const prog = campaign?.deck.programs.find((p) => p.id === item.programId);
  const widgetSig = prog
    ? JSON.stringify(
        prog.widgets.map((w) => ({
          id: w.id,
          kind: w.kind,
          initialValue: w.initialValue,
          step: w.step,
          wrangleBind: w.wrangleBind,
          guardExpr: w.guardExpr,
        })),
      )
    : "";

  const [nums, setNums] = useState<Record<string, number>>({});
  const prevSig = useRef<string>("");

  /** Zustand notifies subscribers, but GridLayout/GridItem can strand inner UI; sync bump forces guard UI to track campaign. */
  useEffect(() => {
    let prev = useCampaignStore.getState().campaign;
    return useCampaignStore.subscribe((state) => {
      if (state.campaign !== prev) {
        prev = state.campaign;
        setGuardEpoch((n) => n + 1);
      }
    });
  }, []);

  useEffect(() => {
    if (!prog || widgetSig === prevSig.current) return;
    prevSig.current = widgetSig;
    const o: Record<string, number> = {};
    for (const w of prog.widgets) {
      if (w.kind === "counter") {
        o[w.id] = w.initialValue ?? 0;
      }
      if (w.kind === "score_adder" && !w.wrangleBind) {
        o[w.id] = w.initialValue ?? 0;
      }
    }
    setNums(o);
  }, [prog, widgetSig]);

  if (!campaign) {
    return null;
  }

  if (!prog) {
    return (
      <p className="text-xs text-muted-foreground">
        Assign a Deck program in layout (programId).
      </p>
    );
  }

  void guardEpoch;

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-2 text-xs">
      <div className="shrink-0 font-medium">{prog.name}</div>
      <div className="flex min-h-0 w-full min-w-0 flex-col gap-2">
        {prog.widgets.map((w) => {
          if (w.kind === "text") {
            return (
              <div
                key={w.id}
                className="w-full min-w-0 rounded-md border border-border/70 bg-muted/30 px-2 py-1.5 text-[11px] leading-snug"
              >
                {w.text?.trim() ? w.text : w.label || "—"}
              </div>
            );
          }
          if (w.kind === "score_adder") {
            const step = Number(w.step) || 1;
            const bind = w.wrangleBind;
            const guardOk = bind
              ? evalDeckGuard(w.guardExpr, campaign)
              : true;
            const v = bind
              ? (readWrangleNumber(campaign, bind) ?? w.initialValue ?? 0)
              : (nums[w.id] ?? w.initialValue ?? 0);
            const applyDelta = (delta: number) => {
              if (bind && !evalDeckGuard(w.guardExpr, campaign)) return;
              if (bind) {
                updateCampaign((c) => applyWrangleDelta(c, bind, delta));
              } else {
                setNums((s) => ({
                  ...s,
                  [w.id]: (s[w.id] ?? w.initialValue ?? 0) + delta,
                }));
              }
              setGuardEpoch((e) => e + 1);
            };
            return (
              <div
                key={w.id}
                className="flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md border border-border/70 bg-card/40 px-2 py-1.5"
              >
                <span className="min-w-0 shrink font-medium">{w.label}</span>
                <span className="tabular-nums text-sm text-foreground">{v}</span>
                {bind ? (
                  <span className="text-[10px] text-muted-foreground inline-flex items-center gap-1">
                    (Wrangle)
                    {w.guardExpr ? (
                      <span title={w.guardExpr}>
                        {guardOk ? "if ✓" : "if ✗"}
                      </span>
                    ) : null}
                  </span>
                ) : null}
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 px-2 font-mono text-[11px]"
                    disabled={!!bind && !guardOk}
                    onClick={() => applyDelta(-step)}
                  >
                    −{step}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="h-7 px-2 font-mono text-[11px]"
                    disabled={!!bind && !guardOk}
                    onClick={() => applyDelta(step)}
                  >
                    +{step}
                  </Button>
                </div>
              </div>
            );
          }
          if (w.kind === "counter") {
            const v = nums[w.id] ?? w.initialValue ?? 0;
            return (
              <div
                key={w.id}
                className="flex w-full min-w-0 flex-wrap items-center gap-2 rounded-md border border-border/70 bg-card/40 px-2 py-1.5"
              >
                <span className="font-medium">{w.label}</span>
                <Input
                  type="number"
                  className="h-8 w-[4.5rem] text-xs"
                  value={v}
                  onChange={(e) =>
                    setNums((s) => ({
                      ...s,
                      [w.id]: Number(e.target.value),
                    }))
                  }
                />
              </div>
            );
          }
          return (
            <div key={w.id} className="text-muted-foreground">
              {w.kind}: {w.label || "—"}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function LaunchPanel({
  searchParams,
}: {
  searchParams?: { s?: string };
}) {
  const params = useParams();
  const campaignId = params.id as string;
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const [width, setWidth] = useState(960);

  useEffect(() => {
    const ro = () => setWidth(Math.min(1200, window.innerWidth - 120));
    ro();
    window.addEventListener("resize", ro);
    return () => window.removeEventListener("resize", ro);
  }, []);

  const sessionId =
    searchParams?.s ??
    campaign?.launch.activeSessionId ??
    campaign?.launch.sessions[0]?.id;

  const session = campaign?.launch.sessions.find((x) => x.id === sessionId);

  const layouts = useMemo((): Layout => {
    if (!session) return [];
    return session.layout.map((l) => ({
      i: l.i,
      x: l.x,
      y: l.y,
      w: l.w,
      h: l.h,
    }));
  }, [session]);

  const onLayoutChange = useCallback(
    (layout: Layout) => {
      if (!campaign || !session) return;
      const map = new Map([...layout].map((x) => [x.i, x]));
      updateCampaign((c) => ({
        ...c,
        launch: {
          ...c.launch,
          sessions: c.launch.sessions.map((s) =>
            s.id === session.id
              ? {
                  ...s,
                  layout: s.layout.map((item) => {
                    const g = map.get(item.i);
                    if (!g) return item;
                    return {
                      ...item,
                      x: g.x,
                      y: g.y,
                      w: g.w,
                      h: g.h,
                    };
                  }),
                }
              : s,
          ),
        },
      }));
    },
    [campaign, session, updateCampaign],
  );

  const newSession = async () => {
    if (!campaign) return;
    const name = await appPrompt(
      "Session name",
      `Session ${campaign.launch.sessions.length + 1}`,
    );
    if (!name?.trim()) return;
    const id = uuid();
    const noteId = uuid();
    const sess: Session = {
      id,
      name: name.trim(),
      startedAt: new Date().toISOString(),
      notes: [{ id: noteId, title: "Scratch", markdown: "" }],
      activeNoteId: noteId,
      stopwatch: { startedAt: null, accumulatedMs: 0, running: false },
      initiative: [],
      layout: defaultLayout(),
    };
    const firstProgram = campaign.deck.programs[0];
    if (firstProgram) {
      sess.layout.push({
        i: "deck1",
        x: 0,
        y: 6,
        w: 6,
        h: 10,
        type: "deck",
        programId: firstProgram.id,
      });
    }
    const firstWild = campaign.wildMagic.decks[0];
    if (firstWild) {
      sess.layout.push({
        i: "wildmagic1",
        x: 6,
        y: 7,
        w: 6,
        h: 5,
        type: "wild_magic",
        wildMagicDeckId: firstWild.id,
      });
    }
    updateCampaign((c) => ({
      ...c,
      launch: {
        sessions: [...c.launch.sessions, sess],
        activeSessionId: id,
      },
    }));
  };

  if (!campaign) return null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" className="text-xs" onClick={newSession}>
          New session
        </Button>
        {campaign.launch.sessions.map((s) => (
          <Link
            key={s.id}
            href={`/campaign/${campaignId}/launch?s=${s.id}`}
            className={`rounded px-2 py-1 text-xs ${s.id === sessionId ? "bg-primary/20" : "bg-muted/40"}`}
          >
            {s.name}
          </Link>
        ))}
      </div>
      {session && (
        <>
          <SessionRecap sessionId={session.id} />
          <div className="min-h-[520px] rounded border border-border bg-card/20 p-2">
            <GridLayout
              className="layout"
              width={width}
              gridConfig={{
                cols: 12,
                rowHeight: 36,
                margin: [8, 8],
                containerPadding: null,
                maxRows: Infinity,
              }}
              dragConfig={{ handle: ".drag-handle" }}
              layout={layouts}
              onLayoutChange={onLayoutChange}
            >
              {session.layout.map((item) => (
                <div
                  key={item.i}
                  className="flex h-full min-h-0 min-w-0 flex-col overflow-y-auto overflow-x-hidden rounded border border-border bg-card p-2"
                >
                  <div className="drag-handle mb-1 shrink-0 cursor-grab text-[10px] uppercase text-muted-foreground">
                    {item.type} · drag
                  </div>
                  <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                  {item.type === "notes" && (
                    <Textarea
                      className="min-h-[120px] flex-1 resize-y text-xs"
                      placeholder="Session notes…"
                      value={
                        session.notes.find((n) => n.id === session.activeNoteId)
                          ?.markdown ??
                        session.notes[0]?.markdown ??
                        ""
                      }
                      onChange={(e) => {
                        const nid =
                          session.activeNoteId ?? session.notes[0]?.id;
                        if (!nid) return;
                        updateCampaign((c) => ({
                          ...c,
                          launch: {
                            ...c.launch,
                            sessions: c.launch.sessions.map((se) =>
                              se.id === session.id
                                ? {
                                    ...se,
                                    notes: se.notes.map((n) =>
                                      n.id === nid
                                        ? { ...n, markdown: e.target.value }
                                        : n,
                                    ),
                                  }
                                : se,
                            ),
                          },
                        }));
                      }}
                    />
                  )}
                  {item.type === "stopwatch" && (
                    <Stopwatch sessionId={session.id} />
                  )}
                  {item.type === "initiative" && (
                    <InitiativeTracker sessionId={session.id} />
                  )}
                  {item.type === "deck" && (
                    <DeckWidgetView item={item} />
                  )}
                  {item.type === "wild_magic" && (
                    <WildMagicLaunchWidget
                      layoutDeckId={item.wildMagicDeckId}
                    />
                  )}
                  </div>
                </div>
              ))}
            </GridLayout>
          </div>
        </>
      )}
    </div>
  );
}
