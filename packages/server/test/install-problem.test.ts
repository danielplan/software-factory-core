import assert from "node:assert/strict";
import { test } from "node:test";

import { installProblem } from "../src/extensions/factory/builder/install.ts";

// A failed install on a card says npm's reason, not npm's usage text.

test("a refused npm ci says why, without its usage text", () => {
  const output = [
    "npm warn EBADENGINE Unsupported engine {",
    "npm error code EUSAGE",
    "npm error `npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync.",
    "npm error Missing: content-type@1.0.5 from lock file",
    "npm error Clean install a project",
    "npm error Usage:",
    "npm error npm ci",
    "npm error   --ignore-scripts",
  ].join("\n");
  const said = installProblem(output);
  assert.match(said, /Missing: content-type@1\.0\.5 from lock file/);
  assert.doesNotMatch(said, /Clean install|ignore-scripts|EBADENGINE/);
});

test("any other failure keeps its end", () => {
  assert.equal(
    installProblem("x\nnpm error network down\n"),
    "x\nnpm error network down",
  );
});
