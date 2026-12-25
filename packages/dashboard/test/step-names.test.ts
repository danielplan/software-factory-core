import assert from "node:assert/strict";
import { test } from "node:test";

import { FACTORY_FLOW } from "../../server/src/extensions/factory/flow-steps.ts";
import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";
import {
  CORE_STEPS,
  RETIRED_STEPS,
  firstSentence,
  stepDoes,
  stepName,
  stepNamer,
} from "../src/extensions/factory/step-names.ts";
import type { FlowView } from "../src/api/schemas/flow.ts";

// A step's name and what it does, in the language shown: the core's steps
// from the catalogue, a team's own step by the name and sentence it gave.

const en = messagesIn("en");
const de = messagesIn("de");

test("every step of the core's line has its words in every language", () => {
  assert.deepEqual(
    [...CORE_STEPS].sort((a, b) => a.localeCompare(b)),
    [...FACTORY_FLOW.map((one) => one.id), ...RETIRED_STEPS].sort((a, b) =>
      a.localeCompare(b),
    ),
  );
  for (const locale of LOCALES) {
    const t = messagesIn(locale);
    for (const id of CORE_STEPS) {
      const name = stepName({ id, name: "x" }, t);
      const does = stepDoes({ id, name: "x", about: null }, t);
      assert.ok(
        name !== "x" && !name.startsWith("factory."),
        `${locale} ${id}`,
      );
      assert.ok(does && !does.startsWith("factory."), `${locale} ${id}`);
      assert.ok(!name.includes("·") && !does.includes("·"), `${locale} ${id}`);
    }
  }
});

test("a core step is named in the language shown", () => {
  assert.equal(stepName({ id: "refactor", name: "Refactor" }, en), "Refactor");
  assert.equal(
    stepName({ id: "refactor", name: "Refactor" }, de),
    "Überarbeiten",
  );
});

test("a team's own step keeps the name and the first sentence it gave", () => {
  const own = {
    id: "legal-review",
    name: "Legal review",
    about: "A lawyer reads the change. Then it goes on.",
  };
  assert.equal(stepName(own, de), "Legal review");
  assert.equal(stepDoes(own, de), "A lawyer reads the change.");
  assert.equal(stepDoes({ ...own, about: null }, de), null);
  assert.equal(firstSentence("No full stop here"), "No full stop here");
  assert.equal(firstSentence("v1.2 is out. Next."), "v1.2 is out.");
});

test("the sign's step name is found on the line and said in the language shown", () => {
  const view = {
    line: [{ id: "refactor", name: "Refactor" }],
    fixers: [{ id: "fix-checks", name: "Fix the checks" }],
  } as unknown as FlowView;
  const say = stepNamer(view, de);
  assert.equal(say("Refactor"), "Überarbeiten");
  assert.equal(say("Fix the checks"), "Prüfungen reparieren");
  assert.equal(say("Legal review"), "Legal review");
  assert.equal(stepNamer(null, de)("Refactor"), "Refactor");
});
