import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import { withPlan } from "../src/cards/cards.ts";
import { fileOnBranch } from "../src/extensions/local/home.ts";
import { localCodeHost } from "../src/extensions/local/code-host.ts";
import { KobbleStore } from "@software-factory/core";
import {
  type Kept,
  linkedCommit,
  now,
  origin,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { isBuild, isTry } from "./step-prompts.ts";

// A link to a file the factory wrote names a commit, not the card's branch:
// the branch is deleted once its pull request is merged (card #654).

test("built again with a changed picture, the first description keeps the old one and the new comment shows the new one, each from a commit that outlives the branch", async () => {
  const { copy, folder } = await project();
  const kept = new Map<number, Kept>([
    [
      2,
      {
        title: "A greeting",
        stage: "todo",
        body: withPlan("Say hello.", "Add a picture."),
        comments: [],
      },
    ],
  ]);
  const { claude } = pretendClaude((options) => {
    // Only the build steps write; the line's later steps just pass.
    const write = (text: string) => {
      writeFileSync(join(options.cwd, "app", "greeting.png"), text);
    };
    if (options.prompt.includes("asked for a change")) write("a new picture");
    else if (isBuild(options.prompt)) write("a picture");
    // Try it's page is the card's, pictures and all.
    if (isTry(options.prompt))
      return "![the greeting](app/greeting.png)\nSTATUS: done";
    return "Done.\nSTATUS: done";
  });
  const { work, prs } = setUp(kept, claude, copy, [true, true]);
  work.switch("build", true);
  await settled(work);

  const pr = prs.made[0];
  assert.ok(pr);
  const first = linkedCommit(pr.body, "app/greeting.png");
  assert.ok(first, "the screenshot is shown from a commit");
  const firstBody = pr.body;

  const card = kept.get(2);
  assert.ok(card);
  card.comments.push({
    author: "owner",
    body: "Change the picture",
    at: now(),
    where: "card",
  });
  card.stage = "todo";
  await work.refresh();
  await settled(work);

  assert.equal(pr.body, firstBody);
  const newer = linkedCommit(pr.thread.at(-1)?.body ?? "", "app/greeting.png");
  assert.ok(newer);
  assert.notEqual(newer, first);
  const held = origin(folder);
  await held.deleteBranch("factory/issue-2");
  assert.equal(await held.showNow(first, "app/greeting.png"), "a picture");
  assert.equal(await held.showNow(newer, "app/greeting.png"), "a new picture");
  work.stop();
});

test("on this computer, a link by commit still finds the file once the branch is deleted", () => {
  const home = mkdtempSync(join(tmpdir(), "file-links-"));
  const git = (...args: string[]) => {
    const ran = spawnSync(GIT, ["-C", home, ...args], { encoding: "utf8" });
    assert.equal(ran.status, 0, ran.stderr);
    return ran.stdout.trim();
  };
  git("init", "-q", "-b", "main");
  git("config", "user.email", "t@example.test");
  git("config", "user.name", "T");
  git("commit", "-q", "--allow-empty", "-m", "start");
  git("checkout", "-q", "-b", "factory/issue-4");
  writeFileSync(join(home, "shot.png"), "png");
  git("add", ".");
  git("commit", "-q", "-m", "A picture");
  const commit = git("rev-parse", "HEAD");
  git("checkout", "-q", "main");
  git("branch", "-D", "factory/issue-4");

  const host = localCodeHost(home, () => new KobbleStore(home));
  const link = new URL(host.fileLink(commit, "shot.png"), "https://x.test");
  const found = fileOnBranch(
    home,
    link.searchParams.get("branch") ?? "",
    link.searchParams.get("path") ?? "",
  );
  assert.ok(found);
  assert.equal(readFileSync(found.file, "utf8"), "png");
});
