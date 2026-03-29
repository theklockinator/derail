"use client";

import { useCampaignStore } from "@/lib/store/campaign-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { v4 as uuid } from "uuid";
import { Pencil } from "lucide-react";
import { appPrompt } from "@/lib/modal-bridge";

export function PageList({ campaignId }: { campaignId: string }) {
  void campaignId;
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  if (!campaign) return null;
  const pages = [...campaign.write.pages].sort((a, b) => a.order - b.order);
  const active = campaign.write.activePageId;

  const addPage = async () => {
    const title = await appPrompt("Page title");
    if (!title?.trim()) return;
    const id = uuid();
    const t = title.trim();
    const maxOrder = Math.max(-1, ...pages.map((p) => p.order));
    updateCampaign((c) => ({
      ...c,
      write: {
        ...c.write,
        activePageId: id,
        pages: [
          ...c.write.pages,
          {
            id,
            title: t,
            order: maxOrder + 1,
            contentJson: JSON.stringify({ type: "doc", content: [{ type: "paragraph" }] }),
          },
        ],
      },
    }));
  };

  const renamePage = async (pageId: string) => {
    const p = campaign.write.pages.find((x) => x.id === pageId);
    if (!p) return;
    const title = await appPrompt("Page name", p.title);
    if (!title?.trim()) return;
    const t = title.trim();
    updateCampaign((c) => ({
      ...c,
      write: {
        ...c.write,
        pages: c.write.pages.map((pg) =>
          pg.id === pageId ? { ...pg, title: t } : pg,
        ),
      },
    }));
  };

  return (
    <div className="flex h-full flex-col border-r border-border bg-sidebar">
      <div className="flex items-center justify-between border-b border-border px-2 py-2">
        <span className="text-xs font-semibold uppercase text-muted-foreground">Pages</span>
        <Button type="button" variant="secondary" size="sm" className="h-7 text-xs" onClick={addPage}>
          Add
        </Button>
      </div>
      <div className="flex flex-col gap-0.5 p-1">
        {pages.map((p) => (
          <div key={p.id} className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() =>
                updateCampaign((c) => ({
                  ...c,
                  write: { ...c.write, activePageId: p.id },
                }))
              }
              className={cn(
                "min-w-0 flex-1 truncate rounded px-2 py-1.5 text-left text-sm hover:bg-muted/40",
                p.id === active && "bg-primary/15 font-medium",
              )}
            >
              {p.title}
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
              title="Rename page"
              onClick={() => renamePage(p.id)}
            >
              <Pencil className="size-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
