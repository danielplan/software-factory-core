import assert from "node:assert/strict";
import { test } from "node:test";

import { agentEnv, SHELL_LIMIT_MS } from "../src/index.ts";

// Issues #411, #423, #430: a test run or a verify was killed after two
// minutes (exit 143) and run again, with no way to move it to the background.
test("factory agents' shell commands may run for ten minutes", () => {
  const env = agentEnv({ PATH: "/bin", BASH_DEFAULT_TIMEOUT_MS: "120000" });
  assert.equal(SHELL_LIMIT_MS, 600_000);
  assert.equal(env.BASH_DEFAULT_TIMEOUT_MS, "600000");
  assert.equal(env.BASH_MAX_TIMEOUT_MS, "600000");
  assert.equal(env.CLAUDE_CODE_DISABLE_BACKGROUND_TASKS, "1");
  assert.equal(env.PATH, "/bin");
});
