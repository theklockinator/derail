import { Node, mergeAttributes, nodeInputRule } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    gameCommand: {
      insertGameCommand: (source: string) => ReturnType;
    };
  }
}

export const GameCommand = Node.create({
  name: "gameCommand",
  group: "inline",
  inline: true,
  atom: true,

  addAttributes() {
    return {
      source: { default: "" },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'span[data-game-command="true"]',
        getAttrs: (el) => ({
          source:
            (el as HTMLSpanElement).getAttribute("data-source")?.trim() ?? "",
        }),
      },
    ];
  },

  renderHTML({ node, HTMLAttributes }) {
    const source = String(node.attrs.source ?? "");
    return [
      "span",
      mergeAttributes(
        {
          "data-game-command": "true",
          "data-source": source,
          class:
            "game-command-chip rounded-md border border-accent/50 bg-accent/15 px-1.5 py-0.5 font-mono text-[0.8em] text-accent cursor-pointer select-none",
        },
        HTMLAttributes,
      ),
      `[/${source}]`,
    ];
  },

  renderText({ node }) {
    return `[/${node.attrs.source as string}]`;
  },

  addCommands() {
    return {
      insertGameCommand:
        (source: string) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { source: source.trim() },
          }),
    };
  },

  addInputRules() {
    return [
      nodeInputRule({
        find: /\[\/([^\]]+)\]$/,
        type: this.type,
        getAttributes: (match) => ({
          source: match[1]?.trim() ?? "",
        }),
      }),
    ];
  },
});
