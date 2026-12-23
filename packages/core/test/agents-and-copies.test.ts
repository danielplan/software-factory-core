import assert from "node:assert/strict";
import {
  existsSync,
  lstatSync,
  readdirSync,
  rmSync,
  readFileSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  addsText,
  claudeArgs,
  readEvent,
  replySoFar,
  resultOf,
  retryWhileLocked,
  run,
  stageAllButSettings,
  Workspace,
} from "../src/index.ts";

const base = { cwd: "/copy", prompt: "", onActivity: () => {} };

test("an agent never pushes or uses gh; read-only it edits nothing, or only its one folder", () => {
  const writer = claudeArgs({ ...base, readOnly: false });
  const after = (args: string[]) =>
    args.slice(args.indexOf("--disallowedTools") + 1);
  assert.ok(after(writer).includes("Bash(git push *)"));
  assert.ok(!after(writer).includes("Edit"));
  assert.ok(after(claudeArgs({ ...base, readOnly: true })).includes("Edit"));
  const one = claudeArgs({ ...base, readOnly: true, editFolder: "/proto" });
  assert.equal(one[one.indexOf("--add-dir") + 1], "/proto");
  assert.ok(after(one).includes("Edit(//copy/**)"));
  assert.ok(!after(one).includes("Edit"));
});

test("an agent's tools, model, board tools and conversation are passed on", () => {
  const args = claudeArgs(
    {
      ...base,
      readOnly: true,
      tools: ["Read"],
      model: "sonnet",
      session: { id: "s-1", resume: true },
      onText: () => {},
      mcp: { name: "board", url: "http://127.0.0.1:1/mcp", headers: {} },
    },
    true,
  );
  for (const expected of [
    "--input-format",
    "--include-partial-messages",
    "--strict-mcp-config",
  ])
    assert.ok(args.includes(expected), expected);
  assert.equal(args[args.indexOf("--tools") + 1], "Read");
  assert.equal(args[args.indexOf("--model") + 1], "sonnet");
  assert.equal(args[args.indexOf("--resume") + 1], "s-1");
  assert.equal(args[args.indexOf("--allowedTools") + 1], "mcp__board");
  const two = claudeArgs({
    ...base,
    readOnly: false,
    mcp: { name: "prototype", url: "http://127.0.0.1:1/mcp", headers: {} },
    alsoMcp: [{ name: "browser", url: "http://127.0.0.1:2/mcp", headers: {} }],
  });
  assert.equal(
    two[two.indexOf("--allowedTools") + 1],
    "mcp__prototype,mcp__browser",
  );
  assert.deepEqual(
    Object.keys(
      (
        JSON.parse(two[two.indexOf("--mcp-config") + 1] ?? "{}") as {
          mcpServers: object;
        }
      ).mcpServers,
    ),
    ["prototype", "browser"],
  );
  const fresh = claudeArgs({
    ...base,
    readOnly: false,
    tools: ["Read"],
    session: { id: "s-2", resume: false },
  });
  assert.equal(fresh[fresh.indexOf("--session-id") + 1], "s-2");
  assert.ok(fresh.includes("--strict-mcp-config"));
});

test("Claude Code's lines: the reply as it is written, and the result", () => {
  assert.equal(readEvent("not json"), null);
  const start = readEvent('{"event":{"type":"message_start"}}');
  const words = readEvent(
    '{"event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"Hi"}}}',
  );
  assert.ok(start && words);
  assert.equal(replySoFar(start, "old"), "");
  assert.equal(replySoFar(words, "Say "), "Say Hi");
  assert.equal(addsText(words), true);
  assert.equal(addsText(start), false);
  assert.deepEqual(resultOf({ result: "Done", session_id: "s" }), {
    ok: true,
    text: "Done",
    session: "s",
  });
  assert.deepEqual(
    resultOf({ is_error: true, subtype: "error_max_turns" }, " x "),
    {
      ok: false,
      text: "",
      error: "error_max_turns x",
      session: undefined,
    },
  );
});

test("a copy is made from the base branch, never takes settings files, and links what git does not keep", async () => {
  const folder = mkdtempSync(join(tmpdir(), "copies-"));
  const git = (...args: string[]) => run("git", args);
  const origin = join(folder, "origin.git");
  const source = join(folder, "source");
  await git("init", "--quiet", "--bare", "-b", "main", origin);
  await git("clone", "--quiet", origin, source);
  mkdirSync(join(source, "app"));
  writeFileSync(join(source, "app", "README.md"), "An app");
  writeFileSync(join(source, "app", ".env.example"), "PORT=3000\n");
  writeFileSync(join(source, "app", ".env.test.example"), "PORT=3001\n");
  await git("-C", source, "add", ".");
  await git(
    "-C",
    source,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "x",
  );
  await git("-C", source, "push", "--quiet", "origin", "HEAD:main");
  writeFileSync(join(source, "app", ".env"), "SECRET=1\n");
  mkdirSync(join(source, "app", "pictures"));

  const copy = new Workspace(
    {
      source,
      workspaces: join(folder, "copies"),
      baseBranch: "main",
      linked: ["app/pictures", "app/gone"],
    },
    "plans",
  );
  await copy.prepareReadOnly();
  assert.equal(existsSync(join(copy.path, "app", "README.md")), true);
  // The owner's settings never come in; the copy's own start from the
  // project's example, which stays as it is.
  assert.equal(
    readFileSync(join(copy.path, "app", ".env"), "utf8"),
    "PORT=3000\n",
  );
  assert.equal(existsSync(join(copy.path, "app", ".env.example")), true);
  // Every example stays, and gives its own settings file.
  assert.equal(
    readFileSync(join(copy.path, "app", ".env.test"), "utf8"),
    "PORT=3001\n",
  );
  assert.equal(existsSync(join(copy.path, "app", ".env.test.example")), true);
  assert.equal(
    lstatSync(join(copy.path, "app", "pictures")).isSymbolicLink(),
    true,
  );
  // One left from before is taken out; a branch of its own, committed.
  writeFileSync(join(copy.path, "app", ".env.local"), "SECRET=2\n");
  await copy.prepareLocalBranch("draft/one");
  assert.equal(existsSync(join(copy.path, "app", ".env.local")), false);
  writeFileSync(join(copy.path, "app", "NOTE.md"), "A change");
  const commit = await copy.commitAll("A draft");
  // The example is not deleted in what the copy commits.
  assert.equal(
    await git("-C", copy.path, "show", "--name-status", "--format=", commit),
    "A\tapp/NOTE.md\nA\tapp/pictures\n",
  );
  assert.match(commit, /^[0-9a-f]{40}$/);

  // A card's build on GitHub is continued from there by another copy; a
  // branch GitHub does not have starts from main.
  await copy.pushCommit(commit, "factory/card-1");
  const builds = new Workspace(
    { source, workspaces: join(folder, "copies"), baseBranch: "main" },
    "builds",
  );
  await builds.prepareSharedBranch("factory/card-1");
  assert.equal(existsSync(join(builds.path, "app", "NOTE.md")), true);
  await builds.prepareSharedBranch("factory/card-2");
  assert.equal(existsSync(join(builds.path, "app", "NOTE.md")), false);

  // A build stopped before its first push carries on as it was.
  writeFileSync(join(builds.path, "app", "STARTED.md"), "Begun");
  await builds.prepareSharedBranch("factory/card-2");
  assert.equal(existsSync(join(builds.path, "app", "STARTED.md")), true);

  // Work GitHub has not yet, committed or not, is continued after a restart.
  await builds.prepareSharedBranch("factory/card-1");
  assert.equal(existsSync(join(builds.path, "app", "NOTE.md")), true);
  const own = await builds.commitAll("Not pushed yet");
  writeFileSync(join(builds.path, "app", "HALF.md"), "Not committed");
  await builds.prepareSharedBranch("factory/card-1");
  assert.equal((await git("-C", builds.path, "rev-parse", "HEAD")).trim(), own);
  assert.equal(existsSync(join(builds.path, "app", "HALF.md")), true);

  // When GitHub's branch went another way, GitHub's is taken and the copy's
  // own work stays on a branch of its own (snapshot.test.ts).
  writeFileSync(join(copy.path, "app", "OTHER.md"), "From elsewhere");
  await copy.pushCommit(await copy.commitAll("Elsewhere"), "factory/card-1");
  await builds.prepareSharedBranch("factory/card-1");
  assert.equal(existsSync(join(builds.path, "app", "HALF.md")), false);
  assert.equal(existsSync(join(builds.path, "app", "OTHER.md")), true);
  const kept = `factory/card-1-kept-${own.slice(0, 7)}`;
  await git("-C", builds.path, "merge-base", "--is-ancestor", own, kept);

  assert.throws(
    () =>
      new Workspace(
        { source, workspaces: folder, baseBranch: "main" },
        "Bad Name",
      ),
    /cannot name/,
  );
});

test("a prototype's branch is pushed, and a teammate's computer starts from it", async () => {
  const folder = mkdtempSync(join(tmpdir(), "shared-"));
  const git = (...args: string[]) => run("git", args);
  const origin = join(folder, "origin.git");
  await git("init", "--quiet", "--bare", "-b", "main", origin);
  const [mine, theirs] = [join(folder, "mine"), join(folder, "theirs")];
  await git("clone", "--quiet", origin, mine);
  writeFileSync(join(mine, "README.md"), "An app");
  await git("-C", mine, "add", ".");
  await git(
    "-C",
    mine,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "x",
  );
  await git("-C", mine, "push", "--quiet", "origin", "HEAD:main");
  await git("clone", "--quiet", origin, theirs);
  const copyOf = (source: string) =>
    new Workspace(
      {
        source,
        workspaces: `${source}-copies`,
        baseBranch: "main",
      },
      "proto",
    );

  const made = copyOf(mine);
  await made.prepareLocalBranch("proto/X-1-a");
  writeFileSync(join(made.path, "PROTOTYPE.md"), "Option A");
  await made.commitAll("Prototype A");
  assert.equal(await made.pushBranch("proto/X-1-a"), null);

  // On the teammate's computer the branch is not there: origin's is taken.
  const opened = copyOf(theirs);
  await opened.prepareLocalBranch("proto/X-1-a");
  assert.equal(
    readFileSync(join(opened.path, "PROTOTYPE.md"), "utf8"),
    "Option A",
  );
  // A branch nobody pushed starts from main.
  await opened.prepareLocalBranch("proto/X-1-b");
  assert.equal(existsSync(join(opened.path, "PROTOTYPE.md")), false);

  // A push never goes over a teammate's work; it says why instead.
  await made.commitAll("Mine again");
  await made.pushBranch("proto/X-1-a");
  await opened.prepareLocalBranch("proto/X-1-a");
  await opened.commitAll("Theirs");
  assert.match((await opened.pushBranch("proto/X-1-a")) ?? "", /rejected/);

  // Without an origin there is nothing to share it through.
  const alone = new Workspace(
    { source: mine, workspaces: join(folder, "alone"), baseBranch: "main" },
    "proto",
  );
  await git("init", "--quiet", alone.path);
  assert.match((await alone.pushBranch("x")) ?? "", /no origin/);
});

test("a git lock is waited for, a few times; anything else is not", async () => {
  const waits: number[] = [];
  let tries = 0;
  const done = await retryWhileLocked(
    async () => {
      tries += 1;
      if (tries < 3)
        throw new Error("cannot lock ref 'refs/remotes/origin/main'");
      return "fetched";
    },
    async (ms) => {
      waits.push(ms);
    },
  );
  assert.equal(done, "fetched");
  assert.deepEqual(waits, [2000, 4000]);
  await assert.rejects(
    retryWhileLocked(
      async () => {
        throw new Error("could not read from remote");
      },
      async () => {},
    ),
    /could not read/,
  );
  await assert.rejects(
    run("git", ["no-such-command"]),
    /git no-such-command failed/,
  );
});

test("settings files are never staged, whether the project ignores them or not", async () => {
  const folder = mkdtempSync(join(tmpdir(), "stage-"));
  await run("git", ["init", "--quiet", folder]);
  writeFileSync(join(folder, ".gitignore"), "/.env\n");
  writeFileSync(join(folder, ".env"), "SECRET=1\n");
  mkdirSync(join(folder, "app"));
  writeFileSync(join(folder, "app", "README.md"), "The app\n");
  writeFileSync(join(folder, "app", ".env.example"), "PORT=3000\n");
  // The project ignores only the top one: this one is not ignored.
  writeFileSync(join(folder, "app", ".env"), "SECRET=2\n");
  await stageAllButSettings(folder);
  const staged = await run("git", [
    "-C",
    folder,
    "diff",
    "--cached",
    "--name-only",
  ]);
  assert.deepEqual(
    staged
      .trim()
      .split("\n")
      .sort((a, b) => a.localeCompare(b)),
    [".gitignore", "app/.env.example", "app/README.md"],
  );
});

test("a copy that lost its link to git is remade, its old folder kept, and a healthy one is left alone", async () => {
  const folder = mkdtempSync(join(tmpdir(), "copies-"));
  const git = (...args: string[]) => run("git", args);
  const origin = join(folder, "origin.git");
  const source = join(folder, "source");
  await git("init", "--quiet", "--bare", "-b", "main", origin);
  await git("clone", "--quiet", origin, source);
  writeFileSync(join(source, "README.md"), "An app");
  await git("-C", source, "add", ".");
  await git(
    "-C",
    source,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-qm",
    "x",
  );
  await git("-C", source, "push", "--quiet", "origin", "HEAD:main");
  const settings = {
    source,
    workspaces: join(folder, "copies"),
    baseBranch: "main",
  };
  const builds = new Workspace(settings, "builds");
  const kept = () => {
    const place = join(folder, "copies", "kept");
    return existsSync(place) ? readdirSync(place) : [];
  };

  // Not there yet: made as before.
  await builds.prepareSharedBranch("factory/card-1");
  const copyIsListedOnce = async () =>
    (await git("-C", source, "worktree", "list")).split(builds.path).length ===
    2;

  // A committed change on the branch, and an uncommitted file.
  writeFileSync(join(builds.path, "DONE.md"), "Committed");
  const tip = await builds.commitAll("Work");
  writeFileSync(join(builds.path, "HALF.md"), "Not committed");

  // Healthy: untouched.
  await builds.prepareSharedBranch("factory/card-1");
  assert.equal(existsSync(join(builds.path, "HALF.md")), true);
  assert.deepEqual(kept(), []);

  // Git's own folder for the copy is gone.
  rmSync(join(source, ".git", "worktrees", "builds"), { recursive: true });
  await builds.prepareSharedBranch("factory/card-1");
  assert.equal(
    (await git("-C", builds.path, "branch", "--show-current")).trim(),
    "factory/card-1",
  );
  assert.equal(await copyIsListedOnce(), true);
  assert.equal(existsSync(join(builds.path, "HALF.md")), false);
  assert.equal(
    (await git("-C", source, "rev-parse", "factory/card-1")).trim(),
    tip,
  );
  assert.equal(kept().length, 1);
  assert.equal(
    readFileSync(
      join(folder, "copies", "kept", kept()[0] ?? "", "HALF.md"),
      "utf8",
    ),
    "Not committed",
  );

  // The .git file points nowhere.
  writeFileSync(join(builds.path, "LOST.md"), "Also kept");
  writeFileSync(join(builds.path, ".git"), "gitdir: /nowhere\n");
  await builds.prepareSharedBranch("factory/card-1");
  assert.equal(await copyIsListedOnce(), true);
  assert.equal(existsSync(join(builds.path, "LOST.md")), false);
  assert.equal(kept().length, 2);
});

test("a project with no origin yet makes its copies from its own branches", async () => {
  const folder = mkdtempSync(join(tmpdir(), "no-origin-"));
  const git = (...args: string[]) => run("git", args);
  const source = join(folder, "project");
  await git("init", "--quiet", "-b", "main", source);
  writeFileSync(join(source, "app.txt"), "first\n");
  await git("-C", source, "add", "app.txt");
  await git(
    "-C",
    source,
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "--quiet",
    "-m",
    "First",
  );
  const copy = new Workspace(
    { source, workspaces: join(folder, "copies"), baseBranch: "main" },
    "proto",
  );
  await copy.prepareLocalBranch("proto/X-1-a");
  assert.equal(readFileSync(join(copy.path, "app.txt"), "utf8"), "first\n");
  assert.equal(
    (await run("git", ["-C", copy.path, "branch", "--show-current"])).trim(),
    "proto/X-1-a",
  );
  // Made again, it carries on with the same branch.
  await copy.prepareLocalBranch("proto/X-1-a");
  rmSync(folder, { recursive: true, force: true });
});
