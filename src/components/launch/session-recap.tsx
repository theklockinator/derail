"use client";

import { useState } from "react";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function SessionRecap({ sessionId }: { sessionId: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const session = campaign?.launch.sessions.find((x) => x.id === sessionId);
  const [loading, setLoading] = useState(false);

  if (!session) return null;

  const notesText = session.notes.map((n) => n.markdown).join("\n\n");

  const generate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `Summarize this session in a short narrative recap for the GM (no bullet points if possible):\n\n${notesText}`,
            },
          ],
        }),
      });
      const data = (await res.json()) as { content?: string };
      const recap = data.content ?? "";
      updateCampaign((c) => ({
        ...c,
        launch: {
          ...c.launch,
          sessions: c.launch.sessions.map((s) =>
            s.id === sessionId ? { ...s, recapDraft: recap } : s,
          ),
        },
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded border border-border bg-card/30 p-2">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="text-xs"
          disabled={loading || !notesText.trim()}
          onClick={() => void generate()}
        >
          {loading ? "Generating…" : "Generate recap (AI)"}
        </Button>
      </div>
      {session.recapDraft && (
        <Textarea
          className="mt-2 min-h-[100px] text-xs"
          value={session.recapDraft}
          onChange={(e) =>
            updateCampaign((c) => ({
              ...c,
              launch: {
                ...c.launch,
                sessions: c.launch.sessions.map((s) =>
                  s.id === sessionId
                    ? { ...s, recapDraft: e.target.value }
                    : s,
                ),
              },
            }))
          }
        />
      )}
    </div>
  );
}
