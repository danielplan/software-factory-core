import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  checkChanges,
  type Claude,
  generalRoot,
  makerEffort,
  makerModel,
  type RunOptions,
  withChosenModel,
  agentModelKey,
  providerKey,
} from "../src/index.ts";
import { modelSettings } from "../src/agents/model-setting.ts";

const base = {
  cwd: "/copy",
  prompt: "",
  readOnly: false,
  onActivity: () => {},
};

function recorder() {
  const seen: RunOptions[] = [];
  const claude: Claude = {
    run(options) {
      seen.push(options);
      return Promise.resolve({ ok: true, text: "" });
    },
  };
  return { seen, claude };
}

// A project's folder; the models are general, so they are chosen in the
// computer's own home (a fresh one here), the same for any project.
function factoryWith() {
  const root = mkdtempSync(join(tmpdir(), "model-"));
  mkdirSync(join(root, "settings"));
  return root;
}

function choose(text: string) {
  process.env.SOFTWARE_FACTORY_HOME = mkdtempSync(
    join(tmpdir(), "model-home-"),
  );
  mkdirSync(join(generalRoot(), "settings"), { recursive: true });
  writeFileSync(join(generalRoot(), "settings", "factory.env"), text);
}

test("a run uses the chosen model, read again on every run", async () => {
  const { seen, claude } = recorder();
  const root = factoryWith();
  const chosen = withChosenModel(claude, () => root);
  choose("FACTORY_CLAUDE_MODEL=opus\n");
  await chosen.run(base);
  choose("FACTORY_CLAUDE_MODEL=sonnet\n");
  await chosen.run(base);
  assert.deepEqual(
    seen.map((o) => o.model),
    ["opus", "sonnet"],
  );
});

test("with no model chosen, no factory yet, or a model the run names, nothing is added", async () => {
  const { seen, claude } = recorder();
  choose("");
  await withChosenModel(claude, () => factoryWith()).run(base);
  await withChosenModel(claude, () => null).run(base);
  choose("FACTORY_CLAUDE_MODEL=opus\n");
  await withChosenModel(claude, () => factoryWith()).run({
    ...base,
    model: "haiku",
  });
  assert.deepEqual(
    seen.map((o) => o.model),
    [undefined, undefined, "haiku"],
  );
});

test("each agent can use Codex and its own selected model", async () => {
  const claude = recorder();
  const codex = recorder();
  const root = factoryWith();
  const chosen = withChosenModel(claude.claude, () => root, codex.claude);
  choose(
    `${providerKey("explorer")} = codex\n${agentModelKey("explorer")} = gpt-6.1-sol\n`,
  );
  await chosen.run({ ...base, agent: "explorer", model: "sonnet" });
  assert.equal(claude.seen.length, 0);
  assert.equal(codex.seen[0]?.model, "gpt-6.1-sol");
  assert.equal(codex.seen[0].agent, "explorer");
});

test("choosing the provider default clears a run's previous fixed model", async () => {
  const claude = recorder();
  const codex = recorder();
  const chosen = withChosenModel(
    claude.claude,
    () => factoryWith(),
    codex.claude,
  );
  choose(
    `${providerKey("builder")} = codex\n${agentModelKey("builder")} = default\n`,
  );
  await chosen.run({ ...base, agent: "builder", model: "sonnet" });
  assert.equal(codex.seen[0]?.model, undefined);
});

test("the models are picked from a list: the account's default, Opus, Sonnet or Haiku", () => {
  const ask = (key: string, value: string) =>
    checkChanges(modelSettings, { [key]: value });
  assert.deepEqual(ask("FACTORY_CLAUDE_MODEL", "").refused, {});
  assert.deepEqual(ask("FACTORY_CLAUDE_MODEL", "opus").refused, {});
  assert.deepEqual(ask("FACTORY_MAKER_MODEL", "sonnet").refused, {});
  assert.notDeepEqual(ask("FACTORY_CLAUDE_MODEL", "two words").refused, {});
});

test("prototypes are made with Sonnet unless someone picked another model", () => {
  choose("");
  assert.equal(makerModel(null), "sonnet");
  assert.equal(makerModel(factoryWith()), "sonnet");
  choose("FACTORY_CLAUDE_MODEL=opus\nFACTORY_MAKER_MODEL=haiku\n");
  assert.equal(makerModel(factoryWith()), "haiku");
});

test("the maker thinks less than the kobolds who talk: medium unless someone chose another", () => {
  choose("");
  assert.equal(makerEffort(null), "medium");
  assert.equal(makerEffort(factoryWith()), "medium");
  choose("FACTORY_MAKER_EFFORT=low\n");
  assert.equal(makerEffort(factoryWith()), "low");
  choose("FACTORY_MAKER_EFFORT=whatever\n");
  assert.equal(makerEffort(factoryWith()), "medium");
});

test("the chosen model keeps telling a conversation in the middle of a turn", () => {
  const told: string[] = [];
  const claude: Claude = {
    run: () => Promise.resolve({ ok: true, text: "" }),
    tell: (session, message) => {
      told.push(`${session}: ${message}`);
      return true;
    },
  };
  const chosen = withChosenModel(claude, () => null);
  assert.equal(chosen.tell("s1", "also blue"), true);
  assert.deepEqual(told, ["s1: also blue"]);
});

test("the chosen model keeps stopping a conversation's turn", () => {
  const stopped: string[] = [];
  const claude: Claude = {
    run: () => Promise.resolve({ ok: true, text: "" }),
    interrupt: (session) => {
      stopped.push(session);
      return true;
    },
  };
  const chosen = withChosenModel(claude, () => null);
  assert.equal(chosen.interrupt("s1"), true);
  assert.deepEqual(stopped, ["s1"]);
});

test("the kobolds who talk think it through: high unless chosen, read again on every run", async () => {
  const { seen, claude } = recorder();
  let root: string | null = null;
  const chosen = withChosenModel(claude, () => root);
  await chosen.run(base);
  root = factoryWith();
  choose("FACTORY_TALK_EFFORT=xhigh\n");
  await chosen.run(base);
  choose("FACTORY_TALK_EFFORT=nonsense\n");
  await chosen.run(base);
  await chosen.run({ ...base, effort: "low" });
  assert.deepEqual(
    seen.map((o) => o.effort),
    ["high", "xhigh", "high", "low"],
  );
  assert.deepEqual(
    checkChanges(modelSettings, { FACTORY_TALK_EFFORT: "max" }).refused,
    {},
  );
  assert.notDeepEqual(
    checkChanges(modelSettings, { FACTORY_TALK_EFFORT: "lots" }).refused,
    {},
  );
});
