"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  {
    href: "draft",
    label: "Draft",
    title: "Acts, beats, outline — wiki links and /roll chips",
  },
  {
    href: "write",
    label: "Write",
    title: "Long-form manuscript and session prose",
  },
  {
    href: "roam",
    label: "Roam",
    title: "Battle maps, tokens, AOE templates",
  },
  {
    href: "wrangle",
    title: "Characters, monsters, stat anchors",
    label: "Wrangle",
  },
  {
    href: "deck",
    label: "The Deck",
    title: "Blockly control panels for the table",
  },
  {
    href: "wild-magic",
    label: "Wild Magic",
    title: "Weighted random card decks",
  },
  { href: "launch", label: "Launch", title: "Sessions and play mode" },
] as const;

export function TabBar({ campaignId }: { campaignId: string }) {
  const pathname = usePathname();
  const base = `/campaign/${campaignId}`;

  return (
    <nav
      className="flex shrink-0 items-center gap-0 border-b border-border bg-gradient-to-b from-card to-card/95 px-1"
      aria-label="Campaign workspace"
    >
      {tabs.map((t) => {
        const path = `${base}/${t.href}`;
        const active = pathname === path || pathname.startsWith(`${path}/`);
        return (
          <Link
            key={t.href}
            href={path}
            title={t.title}
            className={cn(
              "px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-b-2 border-primary text-foreground bg-background/60"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/30",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
