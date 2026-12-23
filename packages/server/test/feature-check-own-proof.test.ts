import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { skillsFolder } from "@software-factory/skills";
import { stepPrompt } from "../src/extensions/factory/builder/prompts.ts";
import type { BoardCard } from "../src/extensions/factory/builder/decide.ts";

const card: BoardCard = {
  number: 1,
  title: "Keep the list setting",
  body: "",
  url: "https://example.invalid/cards/1",
  stage: "doing",
  closed: false,
  agreedInText: true,
  waitsFor: [],
  thread: [],
  pullRequest: null,
  awaitsAnswer: false,
  labels: [],
  stuck: false,
};

const guide = (name: string) =>
  readFileSync(join(skillsFolder, "check-feature", name), "utf8").replace(
    /\s+/g,
    " ",
  );

test("the feature check's guides ask for the checker's own check, this round", () => {
  const proof = guide("proof.md");
  assert.match(proof, /Proven needs your own check in this round/);
  assert.match(proof, /rerunning the product's `verify` command/);
  assert.match(proof, /only say what to check; they are never proof/);
  assert.match(proof, /cannot check again stays `not-proven`/);
  assert.match(
    guide("SKILL.md"),
    /A change that was made is not a promise proven/,
  );
});

test("a second round's prompt asks to try each promise again", () => {
  const step = { name: "Check the feature", about: "Try it." };
  const prompt = stepPrompt(card, step, null, {
    own: true,
    again: true,
    ending: "check",
  });
  assert.match(prompt, /Proven needs your own check in this round/);
});
