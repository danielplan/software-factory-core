import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { cardsFor } from "../src/cards/cards-for.ts";
import { codeHostFor } from "../src/code-host.ts";
import { saveBoard } from "../src/connect/board-file.ts";
import { localCards } from "../src/extensions/local/cards.ts";
import {
  localCodeHost,
  NO_RELEASES,
  requestUrl,
} from "../src/extensions/local/code-host.ts";
import { fileOnBranch, makeHome } from "../src/extensions/local/home.ts";
import { localAddOn } from "../src/extensions/local/index.ts";
import { FileAnswer, type Route } from "../src/http.ts";
import type { Host } from "../src/plugs/extension.ts";
import { slotFillers } from "../src/plugs/extension.ts";
import { KOBBLE_EXTENSIONS } from "../src/app/modules.ts";
import { factoryCardRoutes } from "../src/extensions/factory/factory-card.ts";

// A factory with no service at all: its cards in its own records, its code
// in a home repository on this computer, a merge request in place of a pull
// request, merged and taken back there.

function git(cwd: string, ...args: string[]): string {
  const ran = spawnSync(GIT, args, { cwd, encoding: "utf8" });
  assert.equal(ran.status, 0, ran.stderr);
  return ran.stdout.trim();
}

// A project in git on main, with a factory folder that tracks work here.
function project(): { folder: string; factory: string } {
  const folder = join(mkdtempSync(join(tmpdir(), "local-")), "shop");
  const factory = join(folder, "factory");
  mkdirSync(factory, { recursive: true });
  writeFileSync(
    join(factory, "factory.json"),
    JSON.stringify({ name: "Acme", tracker: "local" }),
  );
  writeFileSync(join(folder, "notes.md"), "one\n");
  git(folder, "init", "-q", "--initial-branch=main");
  git(folder, "config", "user.email", "o@acme.test");
  git(folder, "config", "user.name", "Owner");
  git(folder, "add", ".");
  git(folder, "commit", "-q", "-m", "Start");
  return { folder, factory };
}

// A copy of the project on the card's branch with one change, pushed to
// the home, as the builder does.
function build(folder: string, branch: string, file: string, text: string) {
  const copy = `${folder}-copy-${branch.replace(/\W/g, "-")}`;
  git(folder, "worktree", "add", "-q", "-b", branch, copy, "origin/main");
  writeFileSync(join(copy, file), text);
  git(copy, "add", ".");
  git(copy, "commit", "-q", "-m", `Work on ${file}`);
  git(copy, "push", "-q", "origin", `HEAD:refs/heads/${branch}`);
  return copy;
}

function hostOf(folder: string, factory: string) {
  const told: { entry: unknown; changed: number } = { entry: null, changed: 0 };
  const host = {
    project: folder,
    factory,
    store: () => new KobbleStore(factory),
    connect: (entry: { label: string }) => {
      told.entry = entry;
      saveBoard(factory, { local: entry as never });
    },
    stateChanged: () => {
      told.changed += 1;
    },
  } as unknown as Host;
  const served = localAddOn().serve?.(host);
  const routes = served?.routes ?? {};
  const call = (key: string, body: unknown = {}, query = "") => {
    const route: Route | undefined = routes[key];
    assert.ok(route, key);
    return route(body, new URL(`http://kobble.test/x${query}`));
  };
  return { told, call };
}

test("a home is refused outside git, before a first commit and when the code goes elsewhere", async () => {
  const bare = mkdtempSync(join(tmpdir(), "local-bare-"));
  await assert.rejects(makeHome(bare), /not in git yet/);
  git(bare, "init", "-q", "--initial-branch=main");
  await assert.rejects(makeHome(bare), /no commit/);
  const { folder } = project();
  git(folder, "remote", "add", "origin", "https://github.com/acme/shop.git");
  await assert.rejects(makeHome(folder), /already sends its code to/);
});

test("connecting makes the home the project's origin and keeps the board on this computer", async () => {
  const { folder, factory } = project();
  const { told, call } = hostOf(folder, factory);
  await assert.rejects(
    Promise.resolve().then(() =>
      call("POST /api/add-ons/local/merge", { number: 1 }),
    ),
    /not kept on this computer yet/,
  );
  const answer = (await call("POST /api/add-ons/local/connect")) as {
    message: string;
  };
  assert.match(answer.message, /this computer/);
  const entry = told.entry as { home: string; label: string; stages: object };
  assert.equal(entry.label, "*");
  assert.deepEqual(entry.stages, {
    backlog: "Backlog",
    todo: "To do",
    doing: "In progress",
    review: "Review",
    done: "Done",
  });
  assert.equal(git(folder, "config", "remote.origin.url"), entry.home);
  assert.equal(
    git(folder, "symbolic-ref", "refs/remotes/origin/HEAD"),
    "refs/remotes/origin/main",
  );
  assert.equal(
    git(entry.home, "rev-parse", "main"),
    git(folder, "rev-parse", "main"),
  );
  // Connecting again changes nothing.
  assert.equal(await makeHome(folder), entry.home);

  // The slots find the board and the code host from the factory's files.
  const fillers = slotFillers([localAddOn()]);
  const found = cardsFor(factory, fillers.tasks);
  assert.ok(!("problem" in found));
  assert.equal(found.repository, entry.home);
  const extensions = [...KOBBLE_EXTENSIONS, localAddOn().extension];
  const host = codeHostFor(factory, extensions, fillers.code, found.repository);
  assert.ok(!("problem" in host));
  assert.equal(host.name, "This computer");
  assert.equal(await host.baseBranch(), "main");
});

test("a local board keeps its cards in the records, out of git", async () => {
  const { factory } = project();
  const cards = localCards(() => new KobbleStore(factory));
  const told: number[] = [];
  const one = await cards.create(
    "Add a menu",
    "People want a menu.",
    undefined,
    (made) => {
      told.push(made.number);
    },
  );
  assert.deepEqual(told, [1]);
  assert.equal(one.stage, "backlog");
  assert.equal(one.column, "Backlog");
  const two = await cards.create("Add prices", "", "todo");
  assert.equal(two.number, 2);
  await cards.move(1, "todo");
  await cards.comment(1, "Go ahead.");
  await cards.writePlan(1, "Do A.");
  await cards.keepWork?.(1, null, "test");
  await cards.keepWork?.(1, null, null);
  await cards.keepWork?.(1, null, "test");
  await cards.setType?.(1, "feature");
  await cards.setType?.(1, "bug");
  await cards.markStuck?.(1, true);
  await cards.dependOn(2, 1);
  await cards.dependOn(2, 1);
  await assert.rejects(cards.dependOn(2, 2), /depend on itself/);
  await cards.bring(1);
  await assert.rejects(cards.bring(9), /no card #9/);

  const shown = await cards.show(1);
  assert.equal(shown.stage, "todo");
  assert.equal(shown.agreed, true);
  assert.equal(shown.kept, null);
  assert.deepEqual(shown.labels, [
    "stage: test",
    "type: bug",
    "factory: stuck",
  ]);
  assert.equal(shown.comments[0]?.body, "Go ahead.");
  assert.deepEqual(
    shown.neededBy.map((c) => c.number),
    [2],
  );
  assert.deepEqual(
    (await cards.show(2)).dependsOn.map((c) => c.number),
    [1],
  );
  assert.deepEqual(
    (await cards.list()).find((c) => c.number === 2)?.waitsFor,
    [1],
  );
  await cards.markStuck?.(1, false);

  // A replaced card is closed, and what it waited for no longer holds it.
  await assert.rejects(cards.replace(1, 1), /replace itself/);
  await cards.replace(1, 2);
  assert.equal((await cards.show(1)).closed, true);
  assert.deepEqual(
    (await cards.list()).find((c) => c.number === 2)?.waitsFor,
    [],
  );

  // Deleted: off the board, its number never given again.
  await cards.move(2, "doing");
  await assert.rejects(
    cards.remove?.(2) ?? Promise.resolve(),
    /builder is on #2/,
  );
  await cards.move(2, "todo");
  await cards.remove?.(2);
  assert.deepEqual(
    (await cards.list()).map((c) => c.number),
    [1],
  );
  assert.equal((await cards.create("Next", "")).number, 3);
  assert.match(
    readFileSync(join(factory, ".gitignore"), "utf8"),
    /kobble\/cards\//,
  );
});

test("a merge request is opened, merged into main in the home, and taken back", async () => {
  const { folder, factory } = project();
  const { told, call } = hostOf(folder, factory);
  await call("POST /api/add-ons/local/connect");
  const { home } = told.entry as { home: string };
  const cards = localCards(() => new KobbleStore(factory));
  await cards.create("Change the notes", "", "doing");
  const copy = build(folder, "factory/issue-1", "notes.md", "two\n");
  const host = localCodeHost(home, () => new KobbleStore(factory));

  assert.equal(await host.originProblem(copy), null);
  assert.equal(await host.find("factory/issue-1"), null);
  const opened = await host.open({
    branch: "factory/issue-1",
    base: "main",
    title: "Change the notes",
    body: "What changed.",
    draft: true,
  });
  assert.deepEqual(opened, {
    number: 1,
    url: requestUrl(1),
    state: "OPEN",
    draft: true,
    conflicting: false,
  });
  await host.update(1, null, false);
  await host.update(1, "Now ready.", false);
  await host.comment(1, "Looks right.");
  assert.deepEqual(
    (await host.said(1)).map((m) => [m.body, m.where]),
    [["Looks right.", "pull request"]],
  );
  const page = (await call(
    "GET /api/add-ons/local/request",
    {},
    "?number=1",
  )) as {
    body: string;
    commits: string[];
    files: string[];
  };
  assert.equal(page.body, "Now ready.");
  assert.match(page.commits[0] ?? "", /Work on notes.md/);
  await assert.rejects(
    Promise.resolve().then(() =>
      call("GET /api/add-ons/local/request", {}, "?number=7"),
    ),
    /no merge request #7/,
  );

  await call("POST /api/add-ons/local/merge", { number: 1 });
  assert.equal(told.changed, 1);
  assert.equal(git(home, "show", "main:notes.md"), "two");
  assert.equal(
    git(home, "rev-list", "--parents", "-n", "1", "main").split(" ").length,
    3,
  );
  assert.equal((await host.find("factory/issue-1"))?.state, "MERGED");
  const card = await cards.show(1);
  assert.equal(card.stage, "done");
  assert.equal(card.closed, true);
  await assert.rejects(host.merge(1), /not open/);

  await call("POST /api/add-ons/local/revert", { number: 1 });
  assert.equal(git(home, "show", "main:notes.md"), "one");
  await assert.rejects(host.revert(1), /taken back already/);
  await assert.rejects(
    Promise.resolve().then(() =>
      call("POST /api/add-ons/local/revert", { number: "x" }),
    ),
    /Say which merge request/,
  );
  await assert.rejects(host.update(5, null, false), /no merge request #5/);
});

test("a branch that clashes with main is shown as clashing and not merged", async () => {
  const { folder, factory } = project();
  const { told, call } = hostOf(folder, factory);
  await call("POST /api/add-ons/local/connect");
  const { home } = told.entry as { home: string };
  const host = localCodeHost(home, () => new KobbleStore(factory));
  build(folder, "factory/issue-1", "notes.md", "from one\n");
  build(folder, "factory/issue-2", "notes.md", "from two\n");
  const opening = (branch: string) => ({
    branch,
    base: "main",
    title: branch,
    body: "",
    draft: false,
  });
  await host.open(opening("factory/issue-1"));
  await host.open(opening("factory/issue-2"));
  await host.merge(1);
  assert.equal((await host.find("factory/issue-2"))?.conflicting, true);
  await assert.rejects(host.merge(2), /clashes with main/);
  await assert.rejects(host.revert(2), /not merged/);
  // Later work that builds on the merge keeps it from being taken back.
  const later = `${folder}-later`;
  git(folder, "fetch", "-q", "origin");
  git(folder, "worktree", "add", "-q", "-b", "later", later, "origin/main");
  writeFileSync(join(later, "notes.md"), "from one, and more\n");
  git(later, "commit", "-q", "-am", "More");
  git(later, "push", "-q", "origin", "HEAD:refs/heads/main");
  await assert.rejects(host.revert(1), /cannot be taken back by itself/);
});

test("a copy that pushes elsewhere, files on a branch and releases are said plainly", async () => {
  const { folder, factory } = project();
  const { told, call } = hostOf(folder, factory);
  await call("POST /api/add-ons/local/connect");
  const { home } = told.entry as { home: string };
  const host = localCodeHost(home, () => new KobbleStore(factory));
  const other = project().folder;
  assert.match((await host.originProblem(other)) ?? "", /no origin/);
  git(other, "remote", "add", "origin", "https://example.test/x.git");
  assert.match((await host.originProblem(other)) ?? "", /example\.test/);

  build(folder, "factory/issue-4", "shot.png", "png");
  const link = host.fileLink("factory/issue-4", "shot.png");
  assert.equal(
    link,
    "/api/add-ons/local/file?branch=factory%2Fissue-4&path=shot.png",
  );
  const answer = await call(
    "GET /api/add-ons/local/file",
    {},
    "?branch=factory/issue-4&path=shot.png",
  );
  assert.ok(answer instanceof FileAnswer);
  assert.equal(answer.type, "image/png");
  assert.equal(readFileSync(answer.file, "utf8"), "png");
  assert.equal(
    fileOnBranch(home, "factory/issue-4", "notes.md")?.type,
    "text/plain; charset=utf-8",
  );
  assert.equal(fileOnBranch(home, "factory/issue-4", "../x"), null);
  await assert.rejects(
    Promise.resolve().then(() =>
      call("GET /api/add-ons/local/file", {}, "?branch=main&path=none.md"),
    ),
    /no such file/,
  );

  git(home, "tag", "v1.0.0", "main");
  assert.deepEqual(await host.releases.tags("v"), ["v1.0.0"]);
  assert.deepEqual(await host.releases.list(), []);
  assert.deepEqual(await host.releases.mergedSince(null), []);
  await assert.rejects(
    host.releases.create({ tag: "v1.1.0", title: "", body: "" }),
    (error: Error) => error.message === NO_RELEASES,
  );
});

test("where Kobble merges itself, the card's panel offers Merge and it merges", async () => {
  const { folder, factory } = project();
  const { told, call } = hostOf(folder, factory);
  await call("POST /api/add-ons/local/connect");
  const { home } = told.entry as { home: string };
  const host = localCodeHost(home, () => new KobbleStore(factory));
  const cards = localCards(() => new KobbleStore(factory));
  await cards.create("Change the notes", "", "review");
  build(folder, "factory/issue-1", "notes.md", "two\n");
  const routes = factoryCardRoutes(
    factory,
    slotFillers([localAddOn()]).tasks,
    () => host,
  );
  const panel = async () =>
    (await routes["GET /api/kobble/factory/card"]?.(
      {},
      new URL("http://kobble.test/x?number=1"),
    )) as { pullRequest: { canMerge: boolean; state: string } | null };
  const merge = (body: unknown) =>
    Promise.resolve().then(() =>
      routes["POST /api/kobble/factory/merge"]?.(
        body,
        new URL("http://kobble.test/x"),
      ),
    );
  assert.equal((await panel()).pullRequest, null);
  await assert.rejects(merge({ number: 1 }), /no pull request ready/);
  await assert.rejects(merge({}), /Say which card/);
  await host.open({
    branch: "factory/issue-1",
    base: "main",
    title: "Change the notes",
    body: "",
    draft: true,
  });
  assert.equal((await panel()).pullRequest?.canMerge, false);
  await assert.rejects(merge({ number: 1 }), /no pull request ready/);
  await host.update(1, null, false);
  assert.equal((await panel()).pullRequest?.canMerge, true);
  assert.deepEqual(await merge({ number: 1 }), { merged: 1 });
  assert.deepEqual((await panel()).pullRequest, {
    url: requestUrl(1),
    state: "MERGED",
    draft: false,
    canMerge: false,
  });

  // Where people merge on the host's own page, there is no Merge.
  const elsewhere = { ...host, merge: undefined };
  const github = factoryCardRoutes(
    factory,
    slotFillers([localAddOn()]).tasks,
    () => elsewhere,
  );
  await assert.rejects(
    Promise.resolve().then(() =>
      github["POST /api/kobble/factory/merge"]?.(
        { number: 1 },
        new URL("http://kobble.test/x"),
      ),
    ),
    /where the code lives/,
  );
});
