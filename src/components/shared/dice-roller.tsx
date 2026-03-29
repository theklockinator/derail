"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatDiceRoll } from "@/lib/dice";

export function FloatingDiceRoller() {
  const [open, setOpen] = useState(false);
  const [expr, setExpr] = useState("2d6");
  const [last, setLast] = useState("");

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {open && (
        <div className="w-56 rounded border border-border bg-card p-2 shadow-lg">
          <div className="flex gap-1">
            <input
              className="flex-1 rounded border border-border bg-background px-2 py-1 text-xs"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
            />
            <Button
              type="button"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setLast(formatDiceRoll(expr))}
            >
              Roll
            </Button>
          </div>
          {last && (
            <p className="mt-2 font-mono text-[10px] text-muted-foreground">
              {last}
            </p>
          )}
        </div>
      )}
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="shadow-md"
        onClick={() => setOpen(!open)}
      >
        d20
      </Button>
    </div>
  );
}
