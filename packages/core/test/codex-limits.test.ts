import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";

import { codexProgramFolders } from "../src/agents/codex-limits.ts";

// A fresh folder, by its real path (macOS's temporary folder is a link).
function scratch(): string {
  return realpathSync(mkdtempSync(join(tmpdir(), "codex-program-")));
}

function program(folder: string, name = "codex"): string {
  mkdirSync(folder, { recursive: true });
  const file = join(folder, name);
  writeFileSync(file, "program", { mode: 0o700 });
  return file;
}

test("a linked install is read through every folder that holds a link to it", () => {
  const root = scratch();
  const installs = join(root, "packages");
  const release = join(installs, "releases", "1.0.0");
  program(join(release, "bin"));
  writeFileSync(join(release, "codex-package.json"), "{}");
  symlinkSync(release, join(installs, "current"));
  const bin = join(root, "bin");
  mkdirSync(bin);
  symlinkSync(join(installs, "current", "bin", "codex"), join(bin, "codex"));

  const folders = codexProgramFolders("codex", {
    path: [join(root, "nowhere"), bin].join(delimiter),
    home: join(root, "person"),
  });

  assert.deepEqual(new Set(folders), new Set([bin, installs, release]));
});

test("a plain program is read from its own folder, not from the one above", () => {
  const root = scratch();
  const bin = join(root, ".tools", "bin");
  const file = program(bin);

  assert.deepEqual(codexProgramFolders(file, { home: root }), [bin]);
});

test("a program never opens the home folder or a folder around it", () => {
  const home = scratch();
  const file = program(home);
  const linked = join(home, "also-codex");
  symlinkSync(file, linked);

  assert.deepEqual(
    new Set(codexProgramFolders(linked, { home })),
    new Set([file, linked]),
  );
});

test("a program that is not there adds nothing", () => {
  assert.deepEqual(codexProgramFolders("codex", { path: scratch() }), []);
});
