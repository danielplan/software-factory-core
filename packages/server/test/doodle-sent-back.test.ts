import assert from "node:assert/strict";
import { test } from "node:test";

import type { Claude } from "@software-factory/core";

import { ExplorationTalks } from "../src/extensions/explorations/talks.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// When the factory opens the states of what Doodle built and they are not
// right, Doodle goes back to them as a turn of its own, with what is wrong;
// a turn the team stopped sends nobody back.

async function inTalks(
  back: string[][],
  run: (on: {
    talks: ExplorationTalks;
    prompts: string[];
    stopped: string[];
  }) => Promise<void>,
  answers: { ok: boolean; text: string; error?: string }[] = [],
) {
  const factory = await explorationsFactory();
  const prompts: string[] = [];
  const stopped: string[] = [];
  const claude: Claude = {
    run: (options) => {
      prompts.push(options.prompt);
      return Promise.resolve(
        answers[prompts.length - 1] ?? { ok: true, text: "Done." },
      );
    },
  };
  const talks = new ExplorationTalks({
    claude,
    project: factory.project,
    root: factory.root,
    store: () => factory.store,
    worlds: {
      situationsOf: () => ({
        kind: "world",
        names: [],
        blank: false,
        current: null,
        reads: false,
      }),
    } as never,
    onChange: () => undefined,
  });
  talks.makeWith({
    making: () => [],
    finish: () => Promise.resolve([]),
    sentBack: () => back.shift() ?? [],
    stopped: (id: string) => {
      stopped.push(id);
    },
  } as never);
  try {
    await run({ talks, prompts, stopped });
  } finally {
    await factory.close();
  }
}

test("Doodle is sent back with what the factory found wrong with its states", async () => {
  await inTalks(
    [["Prototype A:\n- “Chat” does not open: nothing answers."], []],
    async ({ talks, prompts, stopped }) => {
      await talks.say("X-1", "Build the dark mode button.");
      assert.equal(prompts.length, 2);
      assert.match(prompts[1] ?? "", /opened the states of your prototype/);
      assert.match(prompts[1] ?? "", /“Chat” does not open/);
      assert.match(prompts[1] ?? "", /Do not say it is ready/);
      assert.deepEqual(stopped, []);
    },
  );
});

test("a turn that is right the first time has no second turn", async () => {
  await inTalks([], async ({ talks, prompts }) => {
    await talks.say("X-1", "Build the dark mode button.");
    assert.equal(prompts.length, 1);
  });
});

test("a turn that failed or was stopped sends nobody back", async () => {
  await inTalks(
    [["Prototype A:\n- wrong"]],
    async ({ talks, prompts, stopped }) => {
      await talks.say("X-1", "Build it.");
      assert.equal(prompts.length, 1);
      assert.deepEqual(stopped, ["X-1"]);
    },
    [{ ok: false, text: "", error: "closed" }],
  );
});
