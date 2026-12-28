import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { hostname, tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { databaseOf } from "../src/extensions/factory/builder/database-kind.ts";
import {
  pageText,
  withoutTryMark,
  writeAgentPage,
  writeUntestedDatabase,
} from "../src/extensions/factory/builder/page-file.ts";
import {
  sweepTestDatabases,
  TestDatabases,
} from "../src/extensions/factory/builder/test-database.ts";
import { type Container, pretendDocker } from "./pretend-docker.ts";

const folder = () => mkdtempSync(join(tmpdir(), "test-database-"));
const postgres = { kind: "postgres", image: "postgres:17-alpine" } as const;

const theirs = (): Container => ({ id: "theirs", labels: {}, args: [] });

const compose = (images: string[]) => {
  const at = folder();
  const services = images
    .map((image, n) => `  s${String(n)}:\n    image: ${image}\n`)
    .join("");
  writeFileSync(join(at, "compose.yaml"), `services:\n${services}`);
  return at;
};

test("the database's kind is read from the project's compose file", () => {
  assert.deepEqual(databaseOf([compose(["postgres:17-alpine"])]), postgres);
});

test("a kind that cannot be told is never guessed", () => {
  for (const at of [
    folder(),
    compose(["nginx:1"]),
    // Not the official image: never run.
    compose(["evil.example/postgres:17"]),
    compose(["postgres:17", "mongo:8"]),
  ])
    assert.ok("problem" in databaseOf([at]));
});

test("a started database is marked, reachable on this computer only, and goes when the step ends; others stay", async () => {
  const docker = pretendDocker({ containers: [theirs()] });
  const given = new TestDatabases({ copy: folder(), docker: docker.docker });
  const got = await given.start(postgres);
  assert.ok("address" in got);
  assert.match(got.address, /^postgres:\/\/postgres:\w+@127\.0\.0\.1:49153\//);
  const made = docker.containers.find((one) => one.id !== "theirs");
  assert.ok(made);
  assert.ok("kobble.test-database" in made.labels);
  assert.ok(made.args.includes("127.0.0.1::5432"));
  await given.close();
  assert.deepEqual(
    docker.containers.map((one) => one.id),
    ["theirs"],
  );
});

test("one that never answers is removed at once, and said", async () => {
  const docker = pretendDocker({ answers: false });
  const given = new TestDatabases({
    copy: folder(),
    docker: docker.docker,
    readyWithinMs: 1,
    wait: () => Promise.resolve(),
  });
  assert.ok("problem" in (await given.start(postgres)));
  assert.equal(docker.containers.length, 0);
  assert.match(given.outcome().problem ?? "", /did not answer/);
});

test("without Docker none is started, and the step says why", async () => {
  const given = new TestDatabases({
    copy: folder(),
    docker: pretendDocker({ installed: false }).docker,
  });
  assert.deepEqual(await given.start(postgres), {
    problem: "Docker is not installed or not running",
  });
});

test("at a start, only marked databases of a Kobble that runs no more on this computer go", async () => {
  const marked = (id: string, pid: number, host = hostname()): Container => ({
    id,
    args: [],
    labels: {
      "kobble.test-database": "",
      "kobble.host": host,
      "kobble.pid": String(pid),
    },
  });
  const docker = pretendDocker({
    containers: [
      theirs(),
      marked("left", 1001),
      marked("running", 1002),
      marked("elsewhere", 1001, "another-computer"),
    ],
  });
  const gone = await sweepTestDatabases(docker.docker, (pid) => pid === 1002);
  assert.equal(gone, 1);
  assert.deepEqual(
    docker.containers.map((one) => one.id),
    ["theirs", "running", "elsewhere"],
  );
});

test("the page keeps Kobble's line that the database was not tested, whatever the agent writes", () => {
  const copy = folder();
  writeAgentPage(copy, 7, "# Done");
  writeUntestedDatabase(copy, 7, "Docker is not installed or not running");
  writeAgentPage(copy, 7, "# Tried");
  assert.match(pageText(copy, 7), /# Tried[\s\S]*database part was not tested/);
  // A step that gets one takes it off.
  writeUntestedDatabase(copy, 7, null);
  assert.equal(withoutTryMark(pageText(copy, 7)), "# Tried");
});
