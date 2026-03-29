"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { v4 as uuid } from "uuid";
import { appPrompt } from "@/lib/modal-bridge";

export function InitiativeTracker({ sessionId }: { sessionId: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const session = campaign?.launch.sessions.find((x) => x.id === sessionId);
  if (!session) return null;

  const sorted = [...session.initiative].sort(
    (a, b) => b.initiative - a.initiative,
  );
  const activeIdx = sorted.findIndex((x) => x.active);

  const patch = (initiative: typeof session.initiative) => {
    updateCampaign((c) => ({
      ...c,
      launch: {
        ...c.launch,
        sessions: c.launch.sessions.map((s) =>
          s.id === sessionId ? { ...s, initiative } : s,
        ),
      },
    }));
  };

  return (
    <div className="space-y-2 text-xs">
      <div className="flex gap-1">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="h-7 text-xs"
          onClick={async () => {
            const name = await appPrompt("Combatant name");
            if (!name?.trim()) return;
            const roll = () =>
              Math.floor(
                (typeof crypto !== "undefined" && crypto.getRandomValues
                  ? crypto.getRandomValues(new Uint32Array(1))[0]!
                  : Date.now()) % 20,
              ) + 1;
            patch([
              ...session.initiative,
              {
                id: uuid(),
                name: name.trim(),
                initiative: roll(),
                active: session.initiative.length === 0,
              },
            ]);
          }}
        >
          Add + roll
        </Button>
        <Button
          type="button"
          size="sm"
          className="h-7 text-xs"
          onClick={() => {
            if (!sorted.length) return;
            const nextActive =
              sorted[(activeIdx + 1) % sorted.length]!.id;
            patch(
              session.initiative.map((x) => ({
                ...x,
                active: x.id === nextActive,
              })),
            );
          }}
        >
          Next turn
        </Button>
      </div>
      <ul className="space-y-1">
        {sorted.map((e) => (
          <li
            key={e.id}
            className={`flex items-center gap-1 rounded px-1 py-0.5 ${
              e.active ? "bg-primary/25" : ""
            }`}
          >
            <Input
              className="h-7 w-14 min-w-14 shrink-0 text-center text-xs tabular-nums"
              type="number"
              value={e.initiative}
              onChange={(ev) => {
                patch(
                  session.initiative.map((x) =>
                    x.id === e.id
                      ? { ...x, initiative: Number(ev.target.value) }
                      : x,
                  ),
                );
              }}
            />
            <span className="flex-1 truncate">{e.name}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 text-[10px]"
              onClick={() => patch(session.initiative.filter((x) => x.id !== e.id))}
            >
              ×
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
