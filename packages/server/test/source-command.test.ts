import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// `npx software-factory` in Kobble's own repository must be the release the
// repository pins, never the source: the workspace's server and the release
// both once declared that command, and which one npm linked decided what
// Kobble's own factory ran (#636). The source has a command of its own.

const root = join(import.meta.dirname, "..", "..", "..");
const read = (file: string) =>
  JSON.parse(readFileSync(join(root, file), "utf8")) as {
    bin?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

test("the workspace's server declares only the command that runs the source", () => {
  assert.deepEqual(read("packages/server/package.json").bin, {
    "software-factory-source": "./bin/software-factory.ts",
  });
});

test("the repository pins the release that software-factory is", () => {
  assert.match(
    read("package.json").devDependencies?.["software-factory"] ?? "",
    /#release-\d+\.\d+\.\d+$/,
  );
});
