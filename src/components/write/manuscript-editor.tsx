"use client";

import { useCallback, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Image from "@tiptap/extension-image";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import {
  Table,
  TableRow,
  TableCell,
  TableHeader,
} from "@tiptap/extension-table";
import Typography from "@tiptap/extension-typography";
import Placeholder from "@tiptap/extension-placeholder";
import { WikiLink } from "@/lib/linking/wiki-link-extension";
import { GameCommand } from "@/lib/linking/game-command-extension";
import { tryRunGameCommand } from "@/lib/dice";
import { useCampaignStore } from "@/lib/store/campaign-store";
import { useRouter } from "next/navigation";
import { resolveWikiLink } from "@/lib/linking/resolver";
import { appAlert, appPrompt } from "@/lib/modal-bridge";
import { Button } from "@/components/ui/button";
import { Bold, Italic, List, ListOrdered, Redo2, Undo2 } from "lucide-react";

export function ManuscriptEditor({ campaignId }: { campaignId: string }) {
  const campaign = useCampaignStore((s) => s.campaign);
  const updateCampaign = useCampaignStore((s) => s.updateCampaign);
  const pageId = campaign?.write.activePageId;
  const page = campaign?.write.pages.find((p) => p.id === pageId);
  const router = useRouter();

  const persistJson = useCallback(
    (json: string) => {
      if (!campaign || !pageId) return;
      updateCampaign((c) => ({
        ...c,
        write: {
          ...c.write,
          pages: c.write.pages.map((p) =>
            p.id === pageId ? { ...p, contentJson: json } : p,
          ),
        },
      }));
    },
    [campaign, pageId, updateCampaign],
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3, 4] } }),
      Underline,
      Image,
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Typography,
      Placeholder.configure({
        placeholder:
          "Manuscript… [[Link]] or [/roll 2d6]. Click a chip to roll.",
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
                `Command not recognized: ${source}\nTry: roll 2d6 or 2d6+1`,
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
    content: page ? JSON.parse(page.contentJson) : undefined,
    onUpdate: ({ editor: ed }) => persistJson(JSON.stringify(ed.getJSON())),
  });

  useEffect(() => {
    if (!editor || !page) return;
    const json = JSON.parse(page.contentJson);
    if (JSON.stringify(editor.getJSON()) !== JSON.stringify(json)) {
      editor.commands.setContent(json, { emitUpdate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync editor when switching page
  }, [editor, page?.id, page?.contentJson]);

  if (!page) {
    return <p className="p-4 text-sm text-muted-foreground">Select a page.</p>;
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-card/40 px-2 py-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => editor?.chain().focus().undo().run()}
        >
          <Undo2 className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          onClick={() => editor?.chain().focus().redo().run()}
        >
          <Redo2 className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 text-xs"
          onClick={async () => {
            const dest = await appPrompt(
              "Wiki link destination",
              "",
              "e.g. Wrangle/Goblin",
            );
            if (dest) editor?.chain().focus().insertWikiLink(dest).run();
          }}
        >
          [[link]]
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
          [/roll]
        </Button>
      </div>
      <EditorContent editor={editor} className="flex-1 overflow-auto bg-card/10" />
    </div>
  );
}
