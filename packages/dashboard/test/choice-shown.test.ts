import assert from "node:assert/strict";
import { test } from "node:test";

import { choiceShown } from "../src/components/choice-shown.ts";

const merge = [{ value: "merge" }, { value: "" }];

test("an empty value that is a choice is shown as that choice, not as the first", () => {
  assert.equal(choiceShown("", { default: "", choices: merge }), "");
  assert.equal(choiceShown("merge", { default: "", choices: merge }), "merge");
});

test("with nothing set, a choice shows its default, else its first", () => {
  const choices = [{ value: "off" }, { value: "on" }];
  assert.equal(choiceShown("", { default: "on", choices }), "on");
  assert.equal(choiceShown("", { choices }), "off");
});
