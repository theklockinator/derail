"use client";

import { useEffect, useRef, useCallback } from "react";
import * as Blockly from "blockly";
import {
  registerDeckGenerators,
  workspaceToWidgets,
  type GeneratedDeckWidget,
} from "@/lib/deck/code-generator";
import {
  DECK_BLOCK_JSON,
  buildDeckToolbox,
} from "@/lib/deck/block-definitions";
import { registerWrangleDeckBlocks } from "@/lib/deck/wrangle-blocks";
import { useCampaignStore } from "@/lib/store/campaign-store";

export function BlocklyWorkspace({
  initialBlocklyJson,
  onWorkspaceChange,
}: {
  initialBlocklyJson: string | null;
  onWorkspaceChange: (json: string, widgets: GeneratedDeckWidget[]) => void;
}) {
  const divRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);

  const emit = useCallback(() => {
    const ws = wsRef.current;
    if (!ws) return;
    const state = Blockly.serialization.workspaces.save(ws);
    registerDeckGenerators();
    const campaign = useCampaignStore.getState().campaign;
    onWorkspaceChange(JSON.stringify(state), workspaceToWidgets(ws, campaign));
  }, [onWorkspaceChange]);

  useEffect(() => {
    if (!divRef.current) return;
    Blockly.common.defineBlocksWithJsonArray(DECK_BLOCK_JSON);
    registerWrangleDeckBlocks(() => useCampaignStore.getState().campaign);
    registerDeckGenerators();
    const ws = Blockly.inject(divRef.current, {
      toolbox: buildDeckToolbox(),
      grid: {
        spacing: 20,
        length: 2,
        colour: "#333",
        snap: true,
      },
      zoom: {
        controls: true,
        wheel: true,
      },
    });
    wsRef.current = ws;
    if (initialBlocklyJson) {
      try {
        const parsed = JSON.parse(initialBlocklyJson) as Parameters<
          typeof Blockly.serialization.workspaces.load
        >[0];
        Blockly.serialization.workspaces.load(parsed, ws);
      } catch {
        /* empty */
      }
    }
    ws.addChangeListener(() => emit());
    emit();

    return () => {
      ws.dispose();
      wsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount once; initial JSON applied at inject
  }, []);

  return (
    <div className="flex flex-col gap-1">
      <p className="text-[11px] text-muted-foreground">
        Toolbox categories group blocks by nature. Use{" "}
        <span className="font-medium text-foreground/80">wrangle stat</span> as a
        number source (HP, AC, custom number fields).{" "}
        <span className="font-medium text-foreground/80">if / if-else</span>{" "}
        gates Wrangle +/-: else-branch uses the negated condition. Plain{" "}
        <span className="font-medium text-foreground/80">Score +/−</span> is
        session-only unless you bind it.
      </p>
      <div
        ref={divRef}
        className="deck-blockly-host h-[min(52vh,560px)] min-h-[360px] w-full overflow-hidden rounded-lg border border-border bg-[#1a1a1a]"
      />
    </div>
  );
}
