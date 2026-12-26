import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { createFactoryFolder, startMemory } from "../src/index.ts";

const temp = mkdtempSync(join(tmpdir(), "memory-start-"));
after(() => {
  rmSync(temp, { recursive: true, force: true });
});

test("a new project's memory has the three folders, the README and no more", () => {
  const factory = join(temp, "factory");
  createFactoryFolder(
    factory,
    { name: "Acme" },
    {
      knowledgeBase: join(import.meta.dirname, "../../knowledge-base/template"),
      agents: join(import.meta.dirname, "../../skills/templates/AGENTS.md"),
    },
  );
  const memory = join(factory, "memory");
  const made = readdirSync(memory);
  assert.equal(made.length, 4);
  for (const name of ["README.md", "facts", "rules", "taste"])
    assert.ok(made.includes(name));
  for (const folder of ["facts", "rules", "taste"])
    assert.deepEqual(readdirSync(join(memory, folder)), [".gitkeep"]);
});

test("a memory that is there is never changed", () => {
  const factory = join(temp, "kept");
  assert.equal(startMemory(factory), true);
  rmSync(join(factory, "memory", "facts"), { recursive: true });
  writeFileSync(join(factory, "memory", "README.md"), "Ours.\n");
  assert.equal(startMemory(factory), false);
  assert.equal(existsSync(join(factory, "memory", "facts")), false);
  assert.equal(
    readFileSync(join(factory, "memory", "README.md"), "utf8"),
    "Ours.\n",
  );
});
