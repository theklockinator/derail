import * as Blockly from "blockly";
import { javascriptGenerator, Order } from "blockly/javascript";
import type { Campaign } from "@/types/campaign";
import type { WrangleBind } from "@/lib/deck/wrangle-bind";
import { readWrangleNumber } from "@/lib/deck/wrangle-bind";
import { registerWrangleGenerators } from "@/lib/deck/wrangle-blocks";

export type GeneratedDeckWidget = {
  kind: string;
  label: string;
  value?: number;
  step?: number;
  text?: string;
  wrangleBind?: WrangleBind;
  /** Combined `ctx` expression from enclosing if blocks; Launch re-checks on click */
  guardExpr?: string | null;
};

export function registerDeckGenerators() {
  javascriptGenerator.forBlock["deck_number"] = (block) => {
    const n = block.getFieldValue("NUM");
    return [String(Number(n) || 0), Order.ATOMIC];
  };

  javascriptGenerator.forBlock["deck_text"] = (block) => {
    const t = block.getFieldValue("TEXT");
    return [JSON.stringify(t), Order.ATOMIC];
  };

  javascriptGenerator.forBlock["deck_boolean"] = (block) => {
    const raw = block.getFieldValue("BOOL");
    const on = raw === "TRUE" || raw === true;
    return [on ? "true" : "false", Order.ATOMIC];
  };

  javascriptGenerator.forBlock["deck_roll"] = (block) => {
    const sides = Number(block.getFieldValue("SIDES")) || 20;
    const s = Math.max(2, Math.floor(sides));
    return [
      `(Math.floor(Math.random() * ${s}) + 1)`,
      Order.FUNCTION_CALL,
    ];
  };

  javascriptGenerator.forBlock["deck_var_get"] = (block) => {
    const name = block.getFieldValue("NAME");
    return [`Number(vars[${JSON.stringify(name)}] ?? 0)`, Order.ATOMIC];
  };

  javascriptGenerator.forBlock["deck_compare_gt"] = (block) => {
    const a =
      javascriptGenerator.valueToCode(block, "A", Order.RELATIONAL) || "0";
    const b =
      javascriptGenerator.valueToCode(block, "B", Order.RELATIONAL) || "0";
    return [`(Number(${a}) > Number(${b}))`, Order.RELATIONAL];
  };

  javascriptGenerator.forBlock["deck_let_number"] = (block) => {
    const name = block.getFieldValue("NAME");
    const v =
      javascriptGenerator.valueToCode(block, "VALUE", Order.ASSIGNMENT) || "0";
    return `vars[${JSON.stringify(name)}] = Number(${v});\n`;
  };

  javascriptGenerator.forBlock["deck_counter_output"] = (block) => {
    const label =
      javascriptGenerator.valueToCode(block, "LABEL", Order.NONE) ||
      '"Counter"';
    const start =
      javascriptGenerator.valueToCode(block, "START", Order.ATOMIC) || "0";
    return `widgets.push({ kind: "counter", label: ${label}, value: Number(${start}) });\n`;
  };

  javascriptGenerator.forBlock["deck_score_adder_output"] = (block) => {
    const label =
      javascriptGenerator.valueToCode(block, "LABEL", Order.NONE) || '"Score"';
    const start =
      javascriptGenerator.valueToCode(block, "START", Order.ATOMIC) || "0";
    const step =
      javascriptGenerator.valueToCode(block, "STEP", Order.ATOMIC) || "1";
    return `widgets.push({ kind: "score_adder", label: ${label}, value: Number(${start}), step: Number(${step}) });\n`;
  };

  javascriptGenerator.forBlock["deck_text_display_output"] = (block) => {
    const text =
      javascriptGenerator.valueToCode(block, "TEXT", Order.NONE) || '"Note"';
    return `widgets.push({ kind: "text", label: "", text: ${text} });\n`;
  };

  javascriptGenerator.forBlock["deck_if_widgets"] = (block) => {
    const cond =
      javascriptGenerator.valueToCode(block, "IF", Order.NONE) || "false";
    const branch = javascriptGenerator.statementToCode(block, "DO");
    return `if (${cond}) {\n${branch}}\n`;
  };

  javascriptGenerator.forBlock["deck_if_else_widgets"] = (block) => {
    const cond =
      javascriptGenerator.valueToCode(block, "IF", Order.NONE) || "false";
    const thenBranch = javascriptGenerator.statementToCode(block, "DO");
    const elseBranch = javascriptGenerator.statementToCode(block, "ELSE");
    return `if (${cond}) {\n${thenBranch}} else {\n${elseBranch}}\n`;
  };

  javascriptGenerator.forBlock["deck_repeat_widgets"] = (block) => {
    const count =
      javascriptGenerator.valueToCode(block, "COUNT", Order.ASSIGNMENT) || "0";
    const branch = javascriptGenerator.statementToCode(block, "DO");
    return `for (let __i = 0; __i < Math.max(0, Math.floor(Number(${count}))); __i++) {\n${branch}}\n`;
  };
}

export function workspaceToWidgets(
  workspace: Blockly.Workspace,
  campaign: Campaign | null,
): GeneratedDeckWidget[] {
  try {
    registerDeckGenerators();
    registerWrangleGenerators();
    const code = javascriptGenerator.workspaceToCode(workspace);
    const widgets: GeneratedDeckWidget[] = [];
    const vars: Record<string, number> = {};
    const ctx = {
      getStat(kind: string, entityId: string, path: string) {
        if (!entityId || !path) return 0;
        const bind: WrangleBind = {
          kind: kind as WrangleBind["kind"],
          entityId,
          path,
        };
        return readWrangleNumber(campaign, bind) ?? 0;
      },
    };
    const fn = new Function("widgets", "vars", "ctx", code);
    fn(widgets, vars, ctx);
    return widgets;
  } catch {
    return [];
  }
}
