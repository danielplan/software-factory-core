import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  DOODLE_COLOR,
  DOODLE_FACE,
} from "../../core/src/kobble/drawing-notes.ts";
import { memberOf } from "../src/lib/kobolds.ts";

// Doodle's notes are drawn where no React runs (a sketch's frame, a picture),
// so the core keeps the face as a drawing of its own: the same as KoboldHead's.

test("the face on Doodle's notes is the dashboard's Doodle", () => {
  const source = readFileSync(
    new URL("../src/components/kobold-face.tsx", import.meta.url),
    "utf8",
  );
  const paths = [...DOODLE_FACE.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(paths.length, 3);
  for (const d of paths) assert.ok(source.includes(`d="${d ?? ""}"`), d);
  assert.ok(source.includes("cx={21} cy={18.5} rx={12.5} ry={4.4}"));
  assert.equal(memberOf("explorer").hat, "beret");
  assert.equal(memberOf("explorer").color, DOODLE_COLOR);
});
