import assert from "node:assert/strict";
import { test } from "node:test";

import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { inGit } from "./git-project.ts";
import { prototypesOf, SERVER } from "./prototype-helpers.ts";

// The lines full screen's bar says while Doodle is at it, and after.

test("what Doodle says it changes is on the run, and a failed turn did not do it", async () => {
  const factory = await explorationsFactory([], SERVER);
  inGit(factory.project);
  const { prototypes } = prototypesOf(factory);
  try {
    const x1 = explorationOf(factory.store, "X-1");
    const asked = {
      card: "prototype-a",
      change: "Late orders first",
      doing: "Putting the late orders first",
      done: "Late orders are first now",
    };
    await prototypes.start(x1, asked);
    assert.deepEqual(prototypes.mode.runOf("X-1", "A").said, {
      doing: asked.doing,
      done: asked.done,
    });
    await prototypes.finish(x1, { said: "", problem: "It was stopped." });
    assert.deepEqual(prototypes.mode.runOf("X-1", "A").said, {});
  } finally {
    prototypes.close();
    await factory.close();
  }
});
