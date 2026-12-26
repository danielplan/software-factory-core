import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";

import { sharedMemory } from "../src/upgrade/shared-memory.ts";

const root = mkdtempSync(join(tmpdir(), "upgrade-memory-"));
after(() => {
  rmSync(root, { recursive: true, force: true });
});

const read = (path: string) => readFileSync(join(root, path), "utf8");
function write(path: string, text: string) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

test("an upgrade adds the memory, carries over what was learned once, and leaves it alone after", () => {
  write(
    "kobble/reviewers/house-rules.json",
    JSON.stringify({
      rules: [
        { text: "Phone first", state: "confirmed" },
        { text: "Never said", state: "rejected" },
      ],
    }),
  );
  write(
    "sieve/docs/our-way.md",
    "# Our way\n\n<!-- For example:\n- Three sentences.\n-->\n\n- Write in Italian.\n\n- Short texts.\n",
  );
  const done = sharedMemory({ root }).done;
  assert.equal(done.length, 3);
  assert.match(read("memory/rules/house-rules.md"), /- Phone first\n$/);
  assert.doesNotMatch(read("memory/rules/house-rules.md"), /Never said/);
  assert.match(
    read("memory/taste/signals.md"),
    /- Write in Italian\.\n- Short texts\.\n$/,
  );
  assert.equal(
    read("sieve/docs/our-way.md"),
    "# Our way\n\n<!-- For example:\n- Three sentences.\n-->\n",
  );
  assert.ok(existsSync(join(root, "memory/facts")));

  write("memory/rules/house-rules.md", "# Ours\n");
  rmSync(join(root, "memory/facts"), { recursive: true });
  assert.deepEqual(sharedMemory({ root }), { done: [], left: [] });
  assert.equal(read("memory/rules/house-rules.md"), "# Ours\n");
  assert.equal(existsSync(join(root, "memory/facts")), false);
});
