"use client";

import { useCallback, useState } from "react";
import { ChevronRight, MessageSquareText, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { useUIStore } from "@/lib/store/ui-store";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { cn } from "@/lib/utils";
import { v4 as uuid } from "uuid";

const SUGGESTED = [
  "How does grappling work in D&D 5e?",
  "Give me 10 random tavern names.",
  "What happens on a natural 20 on a death saving throw?",
];

export function YesAndSidebar() {
  const open = useUIStore((s) => s.yesAndOpen);
  const toggle = useUIStore((s) => s.toggleYesAnd);
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || !campaign) return;
    setInput("");
    setError(null);
    const userMsg = {
      id: uuid(),
      role: "user" as const,
      content: text,
      createdAt: new Date().toISOString(),
    };
    updateCampaign((c) => ({
      ...c,
      yesAndChat: [...c.yesAndChat, userMsg],
    }));
    setLoading(true);
    try {
      const history = [...campaign.yesAndChat, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const data = (await res.json()) as { content?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Request failed");
        return;
      }
      const assistantMsg = {
        id: uuid(),
        role: "assistant" as const,
        content: data.content ?? "",
        createdAt: new Date().toISOString(),
      };
      updateCampaign((c) => ({
        ...c,
        yesAndChat: [...c.yesAndChat, assistantMsg],
      }));
    } finally {
      setLoading(false);
    }
  }, [campaign, input, updateCampaign]);

  return (
    <aside
      className={cn(
        "flex shrink-0 flex-col border-l border-border bg-sidebar transition-[width] duration-200 ease-out",
        open ? "w-[320px]" : "w-10",
      )}
    >
      <div className="flex items-center justify-between border-b border-border px-1 py-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          onClick={toggle}
          aria-expanded={open}
          aria-label={open ? "Collapse Yes, And" : "Expand Yes, And"}
        >
          {open ? (
            <ChevronRight className="size-4 rotate-180" />
          ) : (
            <MessageSquareText className="size-4" />
          )}
        </Button>
        {open && (
          <span className="truncate pr-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Yes, And
          </span>
        )}
      </div>
      {open && campaign && (
        <>
          <div className="flex flex-wrap gap-1 border-b border-border p-2">
            {SUGGESTED.map((s) => (
              <Button
                key={s}
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-[10px] leading-tight"
                onClick={() => setInput(s)}
              >
                {s.length > 36 ? `${s.slice(0, 36)}…` : s}
              </Button>
            ))}
          </div>
          <ScrollArea className="min-h-0 flex-1 p-2">
            <ul className="space-y-2 text-sm">
              {campaign.yesAndChat.map((m) => (
                <li
                  key={m.id}
                  className={cn(
                    "rounded-md px-2 py-1.5",
                    m.role === "user"
                      ? "ml-4 bg-primary/20 text-foreground"
                      : "mr-4 bg-muted/40 text-muted-foreground",
                  )}
                >
                  {m.content}
                </li>
              ))}
            </ul>
          </ScrollArea>
          {error && (
            <p className="px-2 text-xs text-destructive">{error}</p>
          )}
          <div className="flex gap-1 border-t border-border p-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask mechanics (no campaign context)…"
              className="min-h-[72px] resize-none text-sm"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <Button
              type="button"
              size="icon"
              className="shrink-0 self-end"
              disabled={loading || !input.trim()}
              onClick={() => void send()}
            >
              <Send className="size-4" />
            </Button>
          </div>
        </>
      )}
    </aside>
  );
}
