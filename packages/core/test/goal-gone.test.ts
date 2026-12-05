import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "../src/index.ts";
import { ACME } from "./stand-ins.ts";

// Explorations from the short-lived goal-first shape still open: their
// `goal` and their Goal card are left off when read.

function acmeStore(): KobbleStore {
  const project = join(mkdtempSync(join(tmpdir(), "kobble-acme-")), "acme");
  cpSync(join(ACME, ".."), project, { recursive: true });
  return new KobbleStore(join(project, "factory"));
}

test("an exploration with a goal and a Goal card is read without them", () => {
  const store = acmeStore();
  const folder = join(store.root, "explorations", "X-2");
  const record = JSON.parse(
    readFileSync(join(folder, "exploration.json"), "utf8"),
  ) as Record<string, unknown>;
  writeFileSync(
    join(folder, "exploration.json"),
    JSON.stringify({ ...record, goal: { text: "Faster", agreed: true } }),
  );
  const fresh = { agreed: false, place: null, by: "kobold" };
  writeFileSync(
    join(folder, "board.json"),
    JSON.stringify({
      things: [
        { id: "problem", kind: "problem", ...fresh },
        { id: "goal", kind: "goal", ...fresh },
        { id: "note-1", kind: "note", ...fresh, text: "Keep it short" },
      ],
      links: [
        { id: "l-1", from: "problem", to: "goal", label: "" },
        { id: "l-2", from: "problem", to: "note-1", label: "" },
      ],
    }),
  );
  const exploration = store.get("explorations", "X-2");
  assert.ok(exploration);
  assert.equal("goal" in exploration, false);
  const board = store.board("X-2");
  assert.deepEqual(
    board.things.map((thing) => thing.id),
    ["problem", "note-1"],
  );
  assert.deepEqual(
    board.links.map((link) => link.id),
    ["l-2"],
  );
});
