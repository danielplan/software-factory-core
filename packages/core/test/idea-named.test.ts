import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "../src/index.ts";
import { ACME } from "./stand-ins.ts";

// Explorations from before the idea card still open: their `problem` is read
// as the idea, and their Problem card as the Idea card, arrows and all.

function acmeStore(): KobbleStore {
  const project = join(mkdtempSync(join(tmpdir(), "kobble-acme-")), "acme");
  cpSync(join(ACME, ".."), project, { recursive: true });
  return new KobbleStore(join(project, "factory"));
}

test("an exploration with a problem and a Problem card reads as its idea", () => {
  const store = acmeStore();
  const folder = join(store.root, "explorations", "X-2");
  const { idea, ...record } = JSON.parse(
    readFileSync(join(folder, "exploration.json"), "utf8"),
  ) as Record<string, unknown>;
  assert.equal(typeof idea, "string");
  writeFileSync(
    join(folder, "exploration.json"),
    JSON.stringify({ ...record, problem: "Pay once a month, not per order." }),
  );
  const fresh = { agreed: false, place: { x: 10, y: 20 }, by: "kobold" };
  writeFileSync(
    join(folder, "board.json"),
    JSON.stringify({
      things: [
        { id: "problem", kind: "problem", ...fresh },
        { id: "note-1", kind: "note", ...fresh, text: "Keep it short" },
      ],
      links: [{ id: "l-1", from: "problem", to: "note-1", label: "so" }],
    }),
  );
  const exploration = store.get("explorations", "X-2");
  assert.ok(exploration);
  assert.equal(exploration.idea, "Pay once a month, not per order.");
  assert.equal("problem" in exploration, false);
  const board = store.board("X-2");
  assert.deepEqual(
    board.things.map((thing) => [thing.id, thing.kind, thing.place]),
    [
      ["idea", "idea", { x: 10, y: 20 }],
      ["note-1", "note", { x: 10, y: 20 }],
    ],
  );
  assert.deepEqual(
    board.links.map((link) => [link.from, link.to, link.label]),
    [["idea", "note-1", "so"]],
  );
  // Saved again, it is written the new way.
  store.put("explorations", exploration);
  const saved = JSON.parse(
    readFileSync(join(folder, "exploration.json"), "utf8"),
  ) as Record<string, unknown>;
  assert.equal(saved.idea, "Pay once a month, not per order.");
  assert.equal("problem" in saved, false);
});
