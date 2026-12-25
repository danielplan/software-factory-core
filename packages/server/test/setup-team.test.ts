import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { teamRoutes } from "../src/coach/setup-team.ts";
import { Refused } from "../src/refused.ts";

test("setup saves the team's choices in the team file, before the factory exists", async () => {
  const project = mkdtempSync(join(tmpdir(), "setup-team-"));
  const routes = teamRoutes(project);
  const get = routes["GET /api/setup/team"];
  const post = routes["POST /api/setup/team"];
  assert.ok(get && post);
  const url = new URL("http://localhost");
  assert.deepEqual(await get(null, url), { cards: 1, usage: true });
  assert.deepEqual(await post({ cards: 3, usage: true }, url), {
    cards: 3,
    usage: true,
  });
  const team = readFileSync(join(project, "factory", "team.env"), "utf8");
  assert.match(team, /FACTORY_PARALLEL_CARDS=3/);
  assert.match(team, /FACTORY_USAGE_LOG=on/);
  assert.ok(!existsSync(join(project, "factory", "factory.json")));
  await assert.rejects(async () => post({ cards: 9 }, url), Refused);
  assert.deepEqual(await post({}, url), { cards: 3, usage: true });
  assert.deepEqual(await post({ usage: false }, url), {
    cards: 3,
    usage: false,
  });
});

test("the notice that the default switched the log on shows until closed", async () => {
  const project = mkdtempSync(join(tmpdir(), "usage-notice-"));
  const routes = teamRoutes(project);
  const get = routes["GET /api/setup/usage-notice"];
  const close = routes["POST /api/setup/usage-notice"];
  assert.ok(get && close);
  const url = new URL("http://localhost");
  // No factory yet: nothing is written down, so nothing to tell.
  assert.deepEqual(await get(null, url), { show: false });
  mkdirSync(join(project, "factory"), { recursive: true });
  writeFileSync(join(project, "factory", "factory.json"), "{}");
  assert.deepEqual(await get(null, url), { show: true });
  await close({}, url);
  assert.deepEqual(await get(null, url), { show: false });
});
