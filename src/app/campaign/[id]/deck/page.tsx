"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DeckPanel } from "@/components/deck/deck-panel";

function DeckInner() {
  const search = useSearchParams();
  const p = search.get("p") ?? undefined;
  return <DeckPanel searchParams={p ? { p } : {}} />;
}

export default function DeckPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-muted-foreground">Loading…</div>}>
      <DeckInner />
    </Suspense>
  );
}
