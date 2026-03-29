"use client";

import { useEffect, useState } from "react";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";

export function Stopwatch({ sessionId }: { sessionId: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const session = campaign?.launch.sessions.find((x) => x.id === sessionId);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  if (!session) return null;
  const { stopwatch: sw } = session;
  const runningExtra =
    sw.running && sw.startedAt != null ? now - sw.startedAt : 0;
  const total = sw.accumulatedMs + runningExtra;
  const sec = Math.floor(total / 1000) % 60;
  const min = Math.floor(total / 60000);

  const patch = (next: typeof sw) => {
    updateCampaign((c) => ({
      ...c,
      launch: {
        ...c.launch,
        sessions: c.launch.sessions.map((s) =>
          s.id === sessionId ? { ...s, stopwatch: next } : s,
        ),
      },
    }));
  };

  return (
    <div className="flex flex-wrap items-center gap-2 font-mono text-lg">
      <span>
        {String(min).padStart(2, "0")}:{String(sec).padStart(2, "0")}
      </span>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="h-7 text-xs"
        onClick={() => {
          if (!sw.running) {
            patch({ ...sw, running: true, startedAt: Date.now() });
          } else {
            const extra =
              sw.startedAt != null ? Date.now() - sw.startedAt : 0;
            patch({
              running: false,
              startedAt: null,
              accumulatedMs: sw.accumulatedMs + extra,
            });
          }
        }}
      >
        {sw.running ? "Pause" : "Start"}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-7 text-xs"
        onClick={() =>
          patch({ running: false, startedAt: null, accumulatedMs: 0 })
        }
      >
        Reset
      </Button>
    </div>
  );
}
