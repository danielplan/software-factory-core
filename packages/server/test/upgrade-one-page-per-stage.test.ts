import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { MIGRATIONS } from "../src/upgrade/migrations.ts";
import { onePagePerStage } from "../src/upgrade/one-page-per-stage.ts";

// 0.15.37: the upgrade says how many explorations that waited or were kept
// for later move on when the factory starts; a factory without any hears
// nothing about them.

function rootWith(statuses: string[]): string {
  const root = join(mkdtempSync(join(tmpdir(), "upgrade-pages-")), "factory");
  statuses.forEach((status, at) => {
    const folder = join(root, "kobble", "explorations", `X-${String(at + 1)}`);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, "exploration.json"), JSON.stringify({ status }));
  });
  mkdirSync(root, { recursive: true });
  return root;
}

test("the migration is part of 0.15.37", () => {
  assert.ok(
    MIGRATIONS.some(
      (m) => m.version === "0.15.37" && m.run === onePagePerStage,
    ),
  );
});

test("waiting and kept-for-later explorations are counted; open ones are not", () => {
  const { done } = onePagePerStage({
    root: rootWith(["waiting", "waiting", "later", "exploring", "dropped"]),
  });
  assert.equal(done.length, 2);
  assert.match(done[0] ?? "", /^2 waiting explorations become signals/);
  assert.match(
    done[1] ?? "",
    /^1 exploration kept for later becomes a Planned card in To do/,
  );
});

test("a factory with none of them says nothing about explorations", () => {
  assert.deepEqual(onePagePerStage({ root: rootWith(["exploring"]) }).done, []);
  assert.deepEqual(onePagePerStage({ root: rootWith([]) }).done, []);
});
