"use client";

import { useCallback, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { WikiLink } from "@/lib/linking/wiki-link-extension";
import { GameCommand } from "@/lib/linking/game-command-extension";
import { tryRunGameCommand } from "@/lib/dice";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { useRouter } from "next/navigation";
import { resolveWikiLink } from "@/lib/linking/resolver";
import { appAlert, appPrompt } from "@/lib/modal-bridge";
import { Button } from "@/components/ui/button";

export function OutlineEditor({ campaignId }: { campaignId: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const sectionId = campaign?.draft.activeSectionId;
  const section = campaign?.draft.sections.find((s) => s.id === sectionId);

  const router = useRouter();

  const persistJson = useCallback(
    (json: string) => {
      if (!campaign || !sectionId) return;
      updateCampaign((c) => {
        const nx = {
          ...c,
          draft: {
            ...c.draft,
            sections: c.draft.sections.map((s) =>
              s.id === sectionId ? { ...s, contentJson: json } : s,
            ),
          },
        };
        return nx;
      });
    },
    [campaign, sectionId, updateCampaign],
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({
        placeholder:
          "Beat sheet… [[Roam/Map]] to link. Type [/roll 2d6] for dice chips.",
      }),
      WikiLink,
      GameCommand,
    ],
    editorProps: {
      attributes: {
        class:
          "prose prose-invert max-w-none min-h-[50vh] focus:outline-none px-3 py-2 text-sm",
      },
      handleClickOn: (_view, _pos, node) => {
        if (node.type.name === "gameCommand") {
          const source = node.attrs.source as string;
          const out = tryRunGameCommand(source);
          void (out
            ? appAlert(out)
            : appAlert(
                `Unknown: ${source}. Use roll 2d6 (optional prefix "roll ").`,
              ));
          return true;
        }
        if (node.type.name !== "wikiLink") return false;
        const dest = node.attrs.destination as string;
        const c = useCampaignStore.getState().campaign;
        if (!c) return true;
        const r = resolveWikiLink(c, dest);
        if (!r) return true;
        const path =
          r.tab === "draft"
            ? `draft?section=${r.sectionId}`
            : r.tab === "write"
              ? `write?page=${r.pageId}`
              : r.tab === "roam"
                ? `roam?map=${r.mapId}`
                : r.tab === "wrangle"
                  ? `wrangle?e=${r.entityId}`
                  : r.tab === "deck"
                    ? `deck?p=${r.programId}`
                    : `launch?s=${r.sessionId}`;
        router.push(`/campaign/${campaignId}/${path}`);
        return true;
      },
    },
    content: section ? JSON.parse(section.contentJson) : undefined,
    onUpdate: ({ editor: ed }) => {
      persistJson(JSON.stringify(ed.getJSON()));
    },
  });

  useEffect(() => {
    if (!editor || !section) return;
    const json = JSON.parse(section.contentJson);
    if (JSON.stringify(editor.getJSON()) !== JSON.stringify(json)) {
      editor.commands.setContent(json, { emitUpdate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync editor when switching section
  }, [editor, section?.id, section?.contentJson]);

  if (!section) {
    return <p className="p-4 text-sm text-muted-foreground">Select a section.</p>;
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card/40 px-3 py-2">
        <span className="text-xs font-medium text-muted-foreground">
          Insert
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          onClick={async () => {
            const dest = await appPrompt(
              "Wiki link destination",
              "",
              "e.g. Roam/Stronghold",
            );
            if (dest) editor?.chain().focus().insertWikiLink(dest).run();
          }}
        >
          [[…]]
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 text-xs font-mono"
          onClick={() =>
            editor?.chain().focus().insertGameCommand("roll 2d6").run()
          }
        >
          [/roll 2d6]
        </Button>
      </div>
      <EditorContent editor={editor} className="flex-1 overflow-auto bg-card/20" />
    </div>
  );
}
