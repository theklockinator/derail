import * as Blockly from "blockly";
import { javascriptGenerator, Order } from "blockly/javascript";
import type { Campaign } from "@/types/campaign";
import type { WrangleEntityKind } from "@/lib/deck/wrangle-bind";
import { entityRefOptions, numericStatOptions } from "@/lib/deck/wrangle-bind";

/**
 * Whether `inner` is in the ELSE arm of `ifElse` (including nested blocks).
 * Statement `previousConnection` cannot be used: a block snapped after the
 * if-else on the same stack shares that chain head with the if-else block.
 */
function isBlockUnderElseInput(
  inner: Blockly.Block,
  ifElse: Blockly.Block,
): boolean {
  const first = ifElse.getInputTargetBlock("ELSE");
  if (!first) {
    return false;
  }
  for (let b: Blockly.Block | null = first; b; b = b.getNextBlock()) {
    if (b.getDescendants(true).some((d) => d.id === inner.id)) {
      return true;
    }
  }
  return false;
}

/**
 * AND of enclosing conditions: plain `if` uses cond; `if-else` then-branch uses
 * cond, else-branch uses `!(cond)`; nested outer guards composed left-to-right.
 */
export function enclosingIfGuardExpression(
  block: Blockly.Block,
): string | null {
  const parts: string[] = [];
  let active: Blockly.Block = block;
  let surround: Blockly.Block | null = block.getSurroundParent();
  while (surround) {
    if (surround.type === "deck_if_widgets") {
      const cond =
        javascriptGenerator.valueToCode(surround, "IF", Order.NONE) ||
        "false";
      parts.unshift(`(${cond})`);
    } else if (surround.type === "deck_if_else_widgets") {
      const cond =
        javascriptGenerator.valueToCode(surround, "IF", Order.NONE) ||
        "false";
      const inElse = isBlockUnderElseInput(active, surround);
      parts.unshift(inElse ? `(!(${cond}))` : `(${cond})`);
    }
    active = surround;
    surround = surround.getSurroundParent();
  }
  if (parts.length === 0) return null;
  const joined = parts.join(" && ");
  return joined;
}

export function registerWrangleDeckBlocks(getCampaign: () => Campaign | null) {
  if (Blockly.Blocks["deck_wrangle_stat_get"]) return;

  Blockly.Blocks["deck_wrangle_stat_get"] = {
    init: function init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField("wrangle stat")
        .appendField(
          new Blockly.FieldDropdown([
            ["Character", "character"],
            ["Monster", "monster"],
          ]),
          "ENTITY_KIND",
        )
        .appendField(
          new Blockly.FieldDropdown(function (this: Blockly.FieldDropdown) {
            const b = this.getSourceBlock();
            if (!b) return [["—", ""]];
            const k = b.getFieldValue("ENTITY_KIND") as WrangleEntityKind;
            return entityRefOptions(getCampaign(), k);
          }),
          "ENTITY_ID",
        )
        .appendField(
          new Blockly.FieldDropdown(function (this: Blockly.FieldDropdown) {
            const b = this.getSourceBlock();
            if (!b) return [["—", ""]];
            const k = b.getFieldValue("ENTITY_KIND") as WrangleEntityKind;
            return numericStatOptions(getCampaign(), k);
          }),
          "PATH",
        );
      this.setOutput(true, "Number");
      this.setColour(330);
    },
  };

  Blockly.Blocks["deck_wrangle_score_adder"] = {
    init: function init(this: Blockly.Block) {
      this.appendDummyInput()
        .appendField("Wrangle +/-")
        .appendField(new Blockly.FieldTextInput("HP"), "LABEL")
        .appendField("step")
        .appendField(new Blockly.FieldNumber(1, 0.5, 999, 0.5), "STEP");
      this.appendDummyInput()
        .appendField(
          new Blockly.FieldDropdown([
            ["Character", "character"],
            ["Monster", "monster"],
          ]),
          "ENTITY_KIND",
        )
        .appendField(
          new Blockly.FieldDropdown(function (this: Blockly.FieldDropdown) {
            const b = this.getSourceBlock();
            if (!b) return [["—", ""]];
            const k = b.getFieldValue("ENTITY_KIND") as WrangleEntityKind;
            return entityRefOptions(getCampaign(), k);
          }),
          "ENTITY_ID",
        )
        .appendField(
          new Blockly.FieldDropdown(function (this: Blockly.FieldDropdown) {
            const b = this.getSourceBlock();
            if (!b) return [["—", ""]];
            const k = b.getFieldValue("ENTITY_KIND") as WrangleEntityKind;
            return numericStatOptions(getCampaign(), k);
          }),
          "PATH",
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(20);
    },
  };
}

export function registerWrangleGenerators() {
  javascriptGenerator.forBlock["deck_wrangle_stat_get"] = (block) => {
    const kind = block.getFieldValue("ENTITY_KIND");
    const id = block.getFieldValue("ENTITY_ID");
    const path = block.getFieldValue("PATH");
    return [
      `ctx.getStat(${JSON.stringify(kind)}, ${JSON.stringify(id)}, ${JSON.stringify(path)})`,
      Order.FUNCTION_CALL,
    ];
  };

  javascriptGenerator.forBlock["deck_wrangle_score_adder"] = (block) => {
    const label = JSON.stringify(block.getFieldValue("LABEL") || "Score");
    const step = Number(block.getFieldValue("STEP")) || 1;
    const kind = block.getFieldValue("ENTITY_KIND");
    const id = block.getFieldValue("ENTITY_ID");
    const path = block.getFieldValue("PATH");
    const guard = enclosingIfGuardExpression(block);
    const guardLiteral = guard === null ? "null" : JSON.stringify(guard);
    return `widgets.push({ kind: "score_adder", label: ${label}, step: ${step}, value: Number(ctx.getStat(${JSON.stringify(kind)}, ${JSON.stringify(id)}, ${JSON.stringify(path)})), wrangleBind: { kind: ${JSON.stringify(kind)}, entityId: ${JSON.stringify(id)}, path: ${JSON.stringify(path)} }, guardExpr: ${guardLiteral} });\n`;
  };
}
