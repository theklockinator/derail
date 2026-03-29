import { Node, mergeAttributes, nodeInputRule } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    wikiLink: {
      insertWikiLink: (destination: string) => ReturnType;
    };
  }
}

export const WikiLink = Node.create({
  name: "wikiLink",
  group: "inline",
  inline: true,
  atom: true,

  addAttributes() {
    return {
      destination: { default: "" },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-wiki-link="true"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(
        {
          "data-wiki-link": "true",
          class:
            "rounded bg-primary/25 px-1 font-mono text-[0.85em] text-primary cursor-pointer border border-primary/40",
        },
        HTMLAttributes,
      ),
      `[[${String(HTMLAttributes.destination ?? "")}]]`,
    ];
  },

  renderText({ node }) {
    return `[[${node.attrs.destination as string}]]`;
  },

  addCommands() {
    return {
      insertWikiLink:
        (destination: string) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { destination },
          }),
    };
  },

  addInputRules() {
    return [
      nodeInputRule({
        find: /\[\[([^\]]+)\]\]$/,
        type: this.type,
        getAttributes: (match) => ({
          destination: match[1]?.trim() ?? "",
        }),
      }),
    ];
  },
});
