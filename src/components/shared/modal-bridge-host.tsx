"use client";

import { useEffect, useId, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useModalBridgeStore } from "@/lib/store/modal-bridge-store";

export function ModalBridgeHost() {
  const active = useModalBridgeStore((s) => s.active);
  const [promptValue, setPromptValue] = useState("");
  const inputId = useId();
  const open = active !== null;

  useEffect(() => {
    if (active?.type === "prompt") {
      setPromptValue(active.defaultValue);
    }
  }, [active]);

  useEffect(() => {
    if (open && active?.type === "prompt") {
      const t = window.setTimeout(() => {
        document.getElementById(inputId)?.focus();
      }, 0);
      return () => window.clearTimeout(t);
    }
  }, [open, active?.type, inputId]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          const a = useModalBridgeStore.getState().active;
          if (!a) return;
          if (a.type === "alert") a.onClose();
          else if (a.type === "prompt") a.onClose(null);
          else if (a.type === "confirm") a.onClose(false);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        {active?.type === "alert" ? (
          <>
            <DialogHeader>
              <DialogTitle>Notice</DialogTitle>
              <DialogDescription className="whitespace-pre-wrap">
                {active.message}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter showCloseButton={false}>
              <Button type="button" onClick={() => active.onClose()}>
                OK
              </Button>
            </DialogFooter>
          </>
        ) : null}

        {active?.type === "confirm" ? (
          <>
            <DialogHeader>
              <DialogTitle>Confirm</DialogTitle>
              <DialogDescription className="whitespace-pre-wrap">
                {active.message}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter showCloseButton={false}>
              <Button
                type="button"
                variant="outline"
                onClick={() => active.onClose(false)}
              >
                Cancel
              </Button>
              <Button type="button" onClick={() => active.onClose(true)}>
                OK
              </Button>
            </DialogFooter>
          </>
        ) : null}

        {active?.type === "prompt" ? (
          <>
            <DialogHeader>
              <DialogTitle>{active.title}</DialogTitle>
              {active.hint ? (
                <DialogDescription>{active.hint}</DialogDescription>
              ) : null}
            </DialogHeader>
            <div className="grid gap-2 py-1">
              <Label
                htmlFor={inputId}
                className="sr-only"
              >
                {active.title}
              </Label>
              <Input
                id={inputId}
                value={promptValue}
                onChange={(e) => setPromptValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    active.onClose(promptValue);
                  }
                }}
              />
            </div>
            <DialogFooter showCloseButton={false}>
              <Button
                type="button"
                variant="outline"
                onClick={() => active.onClose(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => active.onClose(promptValue)}
              >
                OK
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
