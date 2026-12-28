import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { KobbleStore } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { demoAt } from "../../../scripts/demo-case/demo.ts";
import { endInterrupted, makeCase } from "../../../scripts/demo-case/make.ts";
import {
  endPretending,
  FAILURES,
  pretend,
  pretendEnv,
} from "../../../scripts/demo-case/pretend.ts";
import {
  clearRealGitHub,
  connectRealGitHub,
  type RealGitHub,
} from "../../../scripts/demo-case/real-github.ts";
import { unreachable } from "../src/extensions/factory/builder/usage-limit.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import { freeOn } from "../src/disk-room.ts";
import { readBoard } from "../src/connect/board-file.ts";
import type { Cli, Ran } from "../src/github-cli.ts";
import { localCards } from "../src/extensions/local/cards.ts";

// The cases of `demo:case` besides the cards in Review: failures on command,
// the card cut off in the middle, and the real GitHub project (here a folder
// and a pretend GitHub CLI).

const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const parent = mkdtempSync(join(tmpdir(), "demo-pretend-test-"));
const project = join(parent, "project");

const git = (folder: string, ...args: string[]) =>
  execFileSync(GIT, ["-C", folder, ...args], { encoding: "utf8" }).trim();

before(() => {
  execFileSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--disable-warning=ExperimentalWarning",
      join(repo, "scripts", "make-environment.ts"),
      project,
    ],
    { cwd: repo, stdio: "ignore" },
  );
});

after(() => {
  rmSync(parent, { recursive: true, force: true });
});

const failure = (name: string) => {
  const found = FAILURES.find((one) => one.name === name);
  assert.ok(found);
  return found;
};

// The demo's `claude` run with what the demo's Kobble is started with; the
// computer's own is a stand-in that says it ran.
function claude(args = ["-p"]) {
  const env = { ...process.env, ...pretendEnv(project) };
  const real = join(parent, "real-claude.mjs");
  writeFileSync(real, "#!/usr/bin/env node\nconsole.log('real');\n", {
    mode: 0o755,
  });
  const ran = spawnSync(env.CLAUDE_PATH ?? "", args, {
    env: { ...env, KOBBLE_REAL_CLAUDE: real },
    encoding: "utf8",
  });
  return { ok: ran.status === 0, out: ran.stdout, err: ran.stderr };
}

test("a demo reached through a link is still a demo", async () => {
  const link = join(parent, "link");
  symlinkSync(project, link, "junction");
  assert.equal((await demoAt(link)).project, link);
});

test("no internet and a failing step: Claude ends that way until ended", () => {
  assert.equal(claude().out, "real\n");
  pretend(project, failure("no-internet"));
  assert.equal(claude().ok, false);
  assert.equal(claude(["--version"]).out, "real\n");
  assert.ok(unreachable(claude().err));
  pretend(project, failure("failing-step"));
  assert.match(claude().err, /made this step fail/);
  assert.equal(unreachable(claude().err), false);
  assert.equal(endPretending(project), true);
  assert.equal(claude().out, "real\n");
  assert.equal(endPretending(project), false);
});

test("a full disk: little room until ended", () => {
  const file = pretendEnv(project).KOBBLE_FREE_BYTES_FILE ?? "";
  process.env.KOBBLE_FREE_BYTES_FILE = file;
  try {
    const usual = freeOn(project)();
    pretend(project, failure("full-disk"));
    assert.equal(freeOn(project)(), 1024 ** 3);
    endPretending(project);
    assert.equal(freeOn(project)(), usual);
  } finally {
    delete process.env.KOBBLE_FREE_BYTES_FILE;
  }
});

test("a card cut off in the middle: in progress, not held, and taken away", async () => {
  const store = () => new KobbleStore(join(project, "factory"));
  const { number } = await makeCase(project, "interrupted");
  const card = await localCards(store).show(number);
  assert.equal(card.stage, "doing");
  assert.deepEqual(
    card.comments.map((one) => readNote(one.body)),
    ["started"],
  );
  const copy = join(`${project}-factory-copies`, `card-${String(number)}`);
  assert.ok(existsSync(copy));
  assert.deepEqual(await endInterrupted(project), [number]);
  assert.equal(existsSync(copy), false);
  assert.equal(
    store()
      .all("cards")
      .some((one) => one.number === number),
    false,
  );
});

// A GitHub of one repository, "made/trial": its code is a bare folder, its
// labels and cards are here.
function pretendGitHub({ isPrivate = true } = {}) {
  const code = mkdtempSync(join(parent, "github-"));
  git(code, "init", "--quiet", "--bare", "-b", "main");
  const labels = new Set<string>();
  const issues = new Set<number>();
  const columns = ["Backlog", "To do", "In progress", "Review", "Done"];
  const said = (out: unknown): Ran => ({
    code: 0,
    out: typeof out === "string" ? out : JSON.stringify(out),
    err: "",
  });
  const run = (args: string[]): Ran => {
    const [first, second, third = ""] = args;
    if (first === "api" && second === "graphql")
      return said({
        data: {
          repositoryOwner: {
            projectV2: {
              field: {
                id: "F",
                options: columns.map((name) => ({ id: name, name })),
              },
            },
          },
        },
      });
    if (first === "api") return said({ private: isPrivate });
    if (first === "label" && second === "list")
      return said([...labels].map((name) => ({ name })));
    if (first === "label" && second === "create") labels.add(third);
    if (first === "label" && second === "delete") labels.delete(third);
    if (first === "issue" && second === "list")
      return said([...issues].map((number) => ({ number })));
    if (first === "issue" && second === "delete") issues.delete(Number(third));
    if (first === "pr" && second === "list") return said([]);
    return said("");
  };
  const cli = {
    run: (args: string[]) => Promise.resolve(run(args)),
  } as unknown as Cli;
  const real: RealGitHub = {
    cli,
    named: () => "made/trial:1",
    remote: () => code,
  };
  const heads = () =>
    git(code, "for-each-ref", "--format=%(refname)", "refs/heads");
  return { code, real, labels, issues, heads };
}

const tracker = () => readBoard(join(project, "factory"));

test("real GitHub: refused without a named project, or any other one", async () => {
  const { real } = pretendGitHub();
  const none = { ...real, named: () => undefined };
  await assert.rejects(connectRealGitHub(project, none), /No GitHub project/);
  await assert.rejects(
    connectRealGitHub(project, real, "made/other"),
    /not the project named/,
  );
  await assert.rejects(
    connectRealGitHub(project, pretendGitHub({ isPrivate: false }).real),
    /not private/,
  );
  const full = pretendGitHub();
  git(project, "push", "--quiet", full.code, "HEAD:main");
  await assert.rejects(connectRealGitHub(project, full.real), /not a demo's/);
  assert.equal(tracker().github, undefined);
});

test("real GitHub: connected, then only what the run made is cleared", async () => {
  const github = pretendGitHub();
  const head = git(project, "rev-parse", "HEAD");
  const origin = git(project, "config", "--get", "remote.origin.url");
  // Twice: an empty repository, then one an earlier run left its main in.
  for (const before of [null, "earlier"]) {
    const main = before
      ? git(github.code, "rev-parse", "refs/heads/main")
      : null;
    await connectRealGitHub(project, github.real);
    assert.equal(github.labels.size, 1);
    assert.ok(tracker().github);
    assert.match(
      git(project, "config", "--get", "remote.origin.url"),
      /github\.com\/made\/trial/,
    );
    await assert.rejects(
      connectRealGitHub(project, github.real),
      /connected already/,
    );
    // A card the run made, and a branch that is someone else's.
    github.issues.add(5);
    git(github.code, "branch", "factory/issue-5", "main");
    git(github.code, "branch", "-f", "factory/issue-15", "main");
    assert.match(
      (await clearRealGitHub(project, github.real)) ?? "",
      /Cleared 1 card/,
    );
    assert.equal(github.labels.size, 0);
    assert.equal(github.issues.size, 0);
    assert.doesNotMatch(github.heads(), /issue-5$/m);
    assert.match(github.heads(), /issue-15/);
    if (main)
      assert.equal(git(github.code, "rev-parse", "refs/heads/main"), main);
    assert.equal(git(project, "rev-parse", "HEAD"), head);
    assert.equal(git(project, "config", "--get", "remote.origin.url"), origin);
  }
  assert.equal(await clearRealGitHub(project, github.real), null);
});
