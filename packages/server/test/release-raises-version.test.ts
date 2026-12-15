import assert from "node:assert/strict";
import { test } from "node:test";

import { empty, request, routesOf, type World } from "./releases-world.ts";

// A core whose CORE_VERSION was not raised since its last release: Release
// raises it first, through a pull request, and tags what that merged.
const RAISED_LAST = "0.15.37";
const CORE_FILE = "packages/core/src/version.ts";
const kept = (): World => ({
  ...empty(),
  tags: [`v${RAISED_LAST}`],
  requests: [request(5)],
  after: ["sha5"],
  files: { [CORE_FILE]: `export const CORE_VERSION = "${RAISED_LAST}";\n` },
});
const said = { act: false, why: "Only fixes" };
const target = (asked: string[][]) =>
  asked.find((args) => args[0] === "release")?.[
    (asked.find((args) => args[0] === "release")?.indexOf("--target") ?? -2) + 1
  ];

test("a code that still says the last release: Release raises the version through a pull request first and tags its merge", async () => {
  const world = kept();
  const { get, post, prepare, asked, told } = routesOf(world, said);
  const during: unknown[] = [];
  world.during = async () => {
    const view = await get();
    during.push(view.connected && view.raising);
  };
  const answer = await prepare();
  assert.equal(
    answer.next,
    "0.15.38",
    "the kobold's number: the code says none",
  );
  assert.equal(answer.declared, null);
  assert.deepEqual(await post("0.15.38"), { number: "0.15.38" });
  const create = asked.find((args) => args[0] === "pr" && args[1] === "create");
  assert.ok(create, "a pull request was opened");
  assert.equal(create[create.indexOf("--title") + 1], "Version 0.15.38");
  assert.equal(create[create.indexOf("--base") + 1], "main");
  assert.equal(
    world.branches?.["version-0.15.38"]?.[CORE_FILE],
    'export const CORE_VERSION = "0.15.38";\n',
  );
  assert.equal(world.pulls?.[0]?.state, "MERGED");
  assert.equal(target(asked), "merge-sha", "tagged on the merge, not on main");
  assert.deepEqual(
    during,
    ["0.15.38"],
    "the page is told while it goes through",
  );
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.raising, null);
  assert.ok(told.length >= 3, "the page is told when it starts and ends");
});

test("when the version pull request cannot be merged, Release is refused in plain words and nothing is tagged", async () => {
  const world = { ...kept(), refuseMerge: "merge blocked by a rule" };
  const { post, prepare, asked } = routesOf(world, said);
  await prepare();
  await assert.rejects(
    post("0.15.38"),
    /The code still says 0\.15\.37\. Raise CORE_VERSION to 0\.15\.38 first\. .*merge blocked by a rule/,
  );
  assert.ok(!asked.some((args) => args[0] === "release"));
  assert.ok(!world.tags.includes("v0.15.38"));
});

test("when main does not say the new version after the merge, nothing is tagged either", async () => {
  const world = { ...kept(), stale: true };
  const { post, prepare, asked, get } = routesOf(world, said);
  await prepare();
  await assert.rejects(
    post("0.15.38"),
    /The code still says 0\.15\.37\. Raise CORE_VERSION to 0\.15\.38 first\./,
  );
  assert.ok(!asked.some((args) => args[0] === "release"));
  const view = await get();
  assert.ok(view.connected);
  assert.equal(view.raising, null, "not left saying it is raising");
});

test("a version pull request left by an earlier try is used again", async () => {
  const world: World = {
    ...kept(),
    branches: { "version-0.15.38": {} },
    pulls: [{ number: 600, branch: "version-0.15.38", state: "OPEN" }],
  };
  const { post, prepare, asked } = routesOf(world, said);
  await prepare();
  await post("0.15.38");
  assert.deepEqual(world.pulls, [
    { number: 600, branch: "version-0.15.38", state: "MERGED" },
  ]);
  assert.equal(
    world.branches?.["version-0.15.38"]?.[CORE_FILE],
    'export const CORE_VERSION = "0.15.38";\n',
    "the branch was made again from main",
  );
  assert.equal(target(asked), "merge-sha");
});

test("a code already ahead of the last release makes no version pull request, as before", async () => {
  const world: World = {
    ...kept(),
    files: { [CORE_FILE]: 'export const CORE_VERSION = "0.15.38";\n' },
  };
  const { post, prepare, asked } = routesOf(world, said);
  await prepare();
  await post("0.15.38");
  assert.ok(!asked.some((args) => args[0] === "pr" && args[1] === "create"));
  assert.equal(target(asked), "main");
});

test("a product without CORE_VERSION is tagged on main as before", async () => {
  const world: World = { ...kept(), files: {} };
  const { post, prepare, asked } = routesOf(world, said);
  await prepare();
  await post("0.15.38");
  assert.ok(!asked.some((args) => args[0] === "pr" && args[1] === "create"));
  assert.equal(target(asked), "main");
});
