"use client";

import { useMemo } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, ChevronUp, GripVertical, Pencil } from "lucide-react";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { cn } from "@/lib/utils";
import type { OutlineSection } from "@/types/campaign";
import { Button } from "@/components/ui/button";
import { appPrompt } from "@/lib/modal-bridge";
import { v4 as uuid } from "uuid";

function SortableRow({
  section,
  active,
  depth,
  onSelect,
  onMove,
  onRename,
}: {
  section: OutlineSection;
  active: boolean;
  depth: number;
  onSelect: (id: string) => void;
  onMove: (id: string, dir: -1 | 1) => void;
  onRename: (id: string) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-1 rounded-sm text-sm",
        isDragging && "opacity-60",
        active && "bg-primary/20",
      )}
    >
      <div className="flex flex-col">
        <button
          type="button"
          className="p-0.5 text-muted-foreground hover:text-foreground"
          onClick={() => onMove(section.id, -1)}
        >
          <ChevronUp className="size-3" />
        </button>
        <button
          type="button"
          className="cursor-grab touch-none p-0.5 text-muted-foreground"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-3.5" />
        </button>
        <button
          type="button"
          className="p-0.5 text-muted-foreground hover:text-foreground"
          onClick={() => onMove(section.id, 1)}
        >
          <ChevronDown className="size-3" />
        </button>
      </div>
      <button
        type="button"
        className={cn(
          "min-w-0 flex-1 truncate rounded px-2 py-1 text-left hover:bg-muted/40",
          active && "font-medium text-foreground",
        )}
        style={{ paddingLeft: `${8 + depth * 12}px` }}
        onClick={() => onSelect(section.id)}
      >
        {section.title}
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7 shrink-0 text-muted-foreground hover:text-foreground"
        title="Rename section"
        onClick={(e) => {
          e.stopPropagation();
          onRename(section.id);
        }}
      >
        <Pencil className="size-3.5" />
      </Button>
    </div>
  );
}

function flattenSections(sections: OutlineSection[]) {
  const byParent = (pid: string | null) =>
    sections.filter((s) => s.parentId === pid).sort((a, b) => a.order - b.order);
  const out: { section: OutlineSection; depth: number }[] = [];
  const walk = (parentId: string | null, depth: number) => {
    for (const s of byParent(parentId)) {
      out.push({ section: s, depth });
      walk(s.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

export function OutlineTree({ campaignId }: { campaignId: string }) {
  void campaignId;
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const flat = useMemo(
    () => (campaign ? flattenSections(campaign.draft.sections) : []),
    [campaign],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  if (!campaign) return null;

  const activeId = campaign.draft.activeSectionId;

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const ids = flat.map((f) => f.section.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const moved = campaign.draft.sections.find((s) => s.id === active.id);
    const target = campaign.draft.sections.find((s) => s.id === over.id);
    if (!moved || !target || moved.parentId !== target.parentId) return;
    const siblings = campaign.draft.sections
      .filter((s) => s.parentId === moved.parentId)
      .sort((a, b) => a.order - b.order);
    const sIds = siblings.map((s) => s.id);
    const oi = sIds.indexOf(String(active.id));
    const ni = sIds.indexOf(String(over.id));
    if (oi < 0 || ni < 0) return;
    const nextS = [...sIds];
    const [r] = nextS.splice(oi, 1);
    nextS.splice(ni, 0, r!);
    updateCampaign((c) => ({
      ...c,
      draft: {
        ...c.draft,
        sections: c.draft.sections.map((s) => {
          const idx = nextS.indexOf(s.id);
          if (idx >= 0 && s.parentId === moved.parentId) {
            return { ...s, order: idx };
          }
          return s;
        }),
      },
    }));
  };

  const moveSection = (sectionId: string, dir: -1 | 1) => {
    const s = campaign.draft.sections.find((x) => x.id === sectionId);
    if (!s) return;
    const siblings = campaign.draft.sections
      .filter((x) => x.parentId === s.parentId)
      .sort((a, b) => a.order - b.order);
    const idx = siblings.findIndex((x) => x.id === sectionId);
    const swap = idx + dir;
    if (swap < 0 || swap >= siblings.length) return;
    const a = siblings[idx]!;
    const b = siblings[swap]!;
    updateCampaign((c) => ({
      ...c,
      draft: {
        ...c.draft,
        sections: c.draft.sections.map((sec) => {
          if (sec.id === a.id) return { ...sec, order: b.order };
          if (sec.id === b.id) return { ...sec, order: a.order };
          return sec;
        }),
      },
    }));
  };

  const renameSection = async (sectionId: string) => {
    const s = campaign.draft.sections.find((x) => x.id === sectionId);
    if (!s) return;
    const title = await appPrompt("Section name", s.title);
    if (!title?.trim()) return;
    const t = title.trim();
    updateCampaign((c) => ({
      ...c,
      draft: {
        ...c.draft,
        sections: c.draft.sections.map((sec) =>
          sec.id === sectionId ? { ...sec, title: t } : sec,
        ),
      },
    }));
  };

  const addSection = async () => {
    const title = await appPrompt("Section title");
    if (!title?.trim()) return;
    const id = uuid();
    const t = title.trim();
    const maxOrder = Math.max(
      -1,
      ...campaign.draft.sections
        .filter((s) => s.parentId === null)
        .map((s) => s.order),
    );
    updateCampaign((c) => ({
      ...c,
      draft: {
        ...c.draft,
        activeSectionId: id,
        sections: [
          ...c.draft.sections,
          {
            id,
            title: t,
            parentId: null,
            order: maxOrder + 1,
            contentJson: JSON.stringify({
              type: "doc",
              content: [{ type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: t }] }],
            }),
          },
        ],
      },
    }));
  };

  return (
    <div className="flex h-full flex-col border-r border-border bg-sidebar">
      <div className="flex items-center justify-between border-b border-border px-2 py-2">
        <span className="text-xs font-semibold uppercase text-muted-foreground">
          Sections
        </span>
        <Button type="button" variant="secondary" size="sm" className="h-7 text-xs" onClick={addSection}>
          Add
        </Button>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={onDragEnd}
      >
        <SortableContext
          items={flat.map((f) => f.section.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="flex flex-col gap-0.5 p-1">
            {flat.map(({ section, depth }) => (
              <SortableRow
                key={section.id}
                section={section}
                depth={depth}
                active={section.id === activeId}
                onMove={moveSection}
                onRename={renameSection}
                onSelect={(id) =>
                  updateCampaign((c) => ({
                    ...c,
                    draft: { ...c.draft, activeSectionId: id },
                  }))
                }
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
