"use client";

import type { FieldSchema } from "@/types/entities";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type CustomFieldValues = Record<string, string | number | boolean>;

function getRaw(
  values: CustomFieldValues | undefined,
  fieldId: string,
): string | number | boolean | undefined {
  return values?.[fieldId];
}

export function CustomSchemaFields({
  schema,
  values,
  onChange,
}: {
  schema: FieldSchema[];
  values: CustomFieldValues | undefined;
  onChange: (next: CustomFieldValues) => void;
}) {
  if (schema.length === 0) return null;

  const patch = (fieldId: string, v: string | number | boolean) => {
    onChange({ ...(values ?? {}), [fieldId]: v });
  };

  return (
    <div className="space-y-3 rounded-md border border-dashed border-border p-3">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Custom fields
      </div>
      {schema.map((f) => {
        const raw = getRaw(values, f.id);
        switch (f.type) {
          case "text": {
            const val = raw === undefined || raw === null ? "" : String(raw);
            return (
              <div key={f.id}>
                <Label>{f.label}</Label>
                <Input
                  value={val}
                  onChange={(e) => patch(f.id, e.target.value)}
                />
              </div>
            );
          }
          case "number": {
            const n =
              typeof raw === "number"
                ? raw
                : raw === undefined || raw === ""
                  ? 0
                  : Number(raw) || 0;
            return (
              <div key={f.id}>
                <Label>{f.label}</Label>
                <Input
                  type="number"
                  value={n}
                  onChange={(e) => patch(f.id, Number(e.target.value))}
                />
              </div>
            );
          }
          case "checkbox": {
            const checked = Boolean(raw);
            return (
              <label
                key={f.id}
                className="flex cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={checked}
                  onChange={(e) => patch(f.id, e.target.checked)}
                />
                {f.label}
              </label>
            );
          }
          case "select": {
            const opts = (f.options ?? []).filter(Boolean);
            let val = typeof raw === "string" ? raw : "";
            if (opts.length && !opts.includes(val)) val = opts[0] ?? "";
            return (
              <div key={f.id}>
                <Label>{f.label}</Label>
                <select
                  className="mt-1 flex h-9 w-full rounded-md border border-border bg-card px-2 text-sm"
                  value={val}
                  onChange={(e) => patch(f.id, e.target.value)}
                >
                  {opts.length === 0 ? (
                    <option value="">—</option>
                  ) : (
                    opts.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))
                  )}
                </select>
              </div>
            );
          }
          default:
            return null;
        }
      })}
    </div>
  );
}
