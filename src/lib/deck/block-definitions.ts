/**
 * Blockly block definitions for Deck programs.
 * Each block type is tagged with a nature for toolbox grouping.
 */
import * as Blockly from "blockly";

export type BlockNature =
  | "input"
  | "output"
  | "ui"
  | "random"
  | "condition"
  | "loop"
  | "variable";

export const BLOCK_NATURE: Record<string, BlockNature> = {
  deck_text: "input",
  deck_number: "input",
  deck_counter_output: "output",
  deck_score_adder_output: "output",
  deck_text_display_output: "ui",
  deck_roll: "random",
  deck_boolean: "condition",
  deck_compare_gt: "condition",
  deck_if_widgets: "condition",
  deck_if_else_widgets: "condition",
  deck_repeat_widgets: "loop",
  deck_let_number: "variable",
  deck_var_get: "variable",
  deck_wrangle_stat_get: "variable",
  deck_wrangle_score_adder: "output",
};

export const DECK_BLOCK_TYPES = [
  "deck_text",
  "deck_number",
  "deck_boolean",
  "deck_counter_output",
  "deck_score_adder_output",
  "deck_text_display_output",
  "deck_roll",
  "deck_compare_gt",
  "deck_if_widgets",
  "deck_if_else_widgets",
  "deck_repeat_widgets",
  "deck_let_number",
  "deck_var_get",
  "deck_wrangle_stat_get",
  "deck_wrangle_score_adder",
] as const;

/** Legacy XML sample (unused by workspace; category toolbox is canonical). */
export const toolboxXml = `
<xml xmlns="https://developers.google.com/blockly/xml" id="toolbox" style="display: none">
</xml>`;

export const DECK_BLOCK_JSON = [
  {
    type: "deck_number",
    message0: "%1",
    args0: [{ type: "field_number", name: "NUM", value: 0 }],
    output: "Number",
    colour: 160,
  },
  {
    type: "deck_text",
    message0: "%1",
    args0: [{ type: "field_input", name: "TEXT", text: "Label" }],
    output: "String",
    colour: 160,
  },
  {
    type: "deck_boolean",
    message0: "%1",
    args0: [{ type: "field_checkbox", name: "BOOL", checked: true }],
    output: "Boolean",
    colour: 210,
  },
  {
    type: "deck_roll",
    message0: "roll d%1",
    args0: [
      {
        type: "field_number",
        name: "SIDES",
        value: 20,
        min: 2,
        max: 1000,
      },
    ],
    output: "Number",
    colour: 40,
  },
  {
    type: "deck_var_get",
    message0: "var %1",
    args0: [{ type: "field_input", name: "NAME", text: "score" }],
    output: "Number",
    colour: 330,
  },
  {
    type: "deck_compare_gt",
    message0: "%1 > %2",
    args0: [
      { type: "input_value", name: "A", check: "Number" },
      { type: "input_value", name: "B", check: "Number" },
    ],
    output: "Boolean",
    colour: 210,
  },
  {
    type: "deck_let_number",
    message0: "set %1 to %2",
    args0: [
      { type: "field_input", name: "NAME", text: "score" },
      { type: "input_value", name: "VALUE", check: "Number" },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 330,
  },
  {
    type: "deck_counter_output",
    message0: "Counter %1 start %2",
    args0: [
      { type: "input_value", name: "LABEL", check: "String" },
      { type: "input_value", name: "START", check: "Number" },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 20,
  },
  {
    type: "deck_score_adder_output",
    message0: "Score +/− %1 start %2 step %3",
    args0: [
      { type: "input_value", name: "LABEL", check: "String" },
      { type: "input_value", name: "START", check: "Number" },
      { type: "input_value", name: "STEP", check: "Number" },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 20,
  },
  {
    type: "deck_text_display_output",
    message0: "Label %1",
    args0: [{ type: "input_value", name: "TEXT", check: "String" }],
    previousStatement: null,
    nextStatement: null,
    colour: 290,
  },
  {
    type: "deck_if_widgets",
    message0: "if %1 do %2",
    args0: [
      { type: "input_value", name: "IF", check: "Boolean" },
      { type: "input_statement", name: "DO" },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
  },
  {
    type: "deck_if_else_widgets",
    message0: "if %1 do %2 else %3",
    args0: [
      { type: "input_value", name: "IF", check: "Boolean" },
      { type: "input_statement", name: "DO" },
      { type: "input_statement", name: "ELSE" },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 210,
  },
  {
    type: "deck_repeat_widgets",
    message0: "repeat %1 times do %2",
    args0: [
      { type: "input_value", name: "COUNT", check: "Number" },
      { type: "input_statement", name: "DO" },
    ],
    previousStatement: null,
    nextStatement: null,
    colour: 120,
  },
] satisfies Parameters<typeof Blockly.common.defineBlocksWithJsonArray>[0];

const CATEGORY_ORDER: { name: string; colour: string; nature: BlockNature }[] = [
  { name: "Input", colour: "160", nature: "input" },
  { name: "Output", colour: "20", nature: "output" },
  { name: "UI", colour: "290", nature: "ui" },
  { name: "Random", colour: "40", nature: "random" },
  { name: "Condition", colour: "210", nature: "condition" },
  { name: "Loop", colour: "120", nature: "loop" },
  { name: "Variable", colour: "330", nature: "variable" },
];

export function buildDeckToolbox(): Blockly.utils.toolbox.ToolboxInfo {
  return {
    kind: "categoryToolbox",
    contents: CATEGORY_ORDER.map(({ name, colour, nature }) => ({
      kind: "category" as const,
      name,
      colour,
      contents: DECK_BLOCK_TYPES.filter((t) => BLOCK_NATURE[t] === nature).map(
        (type) => ({ kind: "block" as const, type }),
      ),
    })),
  };
}
