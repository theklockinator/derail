"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LaunchPanel } from "@/components/launch/launch-panel";

function LaunchInner() {
  const search = useSearchParams();
  const s = search.get("s") ?? undefined;
  return <LaunchPanel searchParams={s ? { s } : {}} />;
}

export default function LaunchPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-muted-foreground">Loading…</div>}>
      <LaunchInner />
    </Suspense>
  );
}
