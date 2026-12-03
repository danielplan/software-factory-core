import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

// What Doodle is told about Tinker: a member of the exploration's chat,
// named "Tinker" to the team, handed work in one line with roughly how long
// it takes, and no turn of Doodle's after it.

test("Doodle names Tinker, a member of the chat, and hands it work in one line with how long it takes", () => {
  const guide = readFileSync(
    join(guidesFolder, "exploration-coach.md"),
    "utf8",
  );
  assert.match(guide, /\*\*Tinker\*\*, your helper kobold/);
  assert.match(guide, /\*\*Tinker is a member of\s+this chat\*\*/);
  assert.match(guide, /name it "Tinker"/);
  assert.match(guide, /never "the maker"/);
  assert.doesNotMatch(guide, /"my helper"/);
  assert.match(guide, /Hand it to Tinker in one line/);
  assert.match(guide, /about 30 s/i);
  assert.match(guide, /a few minutes/);
  assert.match(guide, /You take\s+no turn for it/);
  assert.match(guide, /next in line/);
});
