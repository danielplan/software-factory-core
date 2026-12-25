// Sets up one case (cases.ts) in a demo project, with the parts the factory
// itself uses: the board and the code host on this computer, a card's copy
// and claim, the proof and notes of a card in Review. Merge and the build
// line then treat the card as any other. The card shows only once all of it
// is there; when a step fails, what was made is taken back.

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { computerName, KobbleStore, run } from "@software-factory/core";

import { branchOf } from "../../packages/server/src/cards/cards.ts";
import { writeCheck } from "../../packages/server/src/extensions/factory/builder/check-file.ts";
import {
  builderIdIn,
  withBuilder,
} from "../../packages/server/src/extensions/factory/builder/claim.ts";
import { Claims } from "../../packages/server/src/extensions/factory/builder/claims.ts";
import { heldText } from "../../packages/server/src/extensions/factory/builder/holds.ts";
import {
  markComment,
  type Proof,
  proofMark,
} from "../../packages/server/src/extensions/factory/builder/protocol.ts";
import {
  copiesFolder,
  copyMaker,
} from "../../packages/server/src/extensions/factory/builder/work-for.ts";
import { said } from "../../packages/server/src/extensions/local/cards.ts";
import { localCodeHost } from "../../packages/server/src/extensions/local/code-host.ts";
import { Refused } from "../../packages/server/src/refused.ts";
import { type Case, CASES, type Files } from "./cases.ts";
import { type Demo, demoAt, TILL } from "./demo.ts";

export type Made = {
  number: number;
  title: string;
  stage: Case["stage"];
  // Main has new work now, so the branches made before are behind it.
  movedMain: boolean;
};

type Undo = (() => unknown)[];

type Making = {
  demo: Demo;
  store: KobbleStore;
  number: number;
  title: string;
  // Each step adds how it is taken back; run last first.
  undo: Undo;
  // A folder of the command's own, removed when it ends: commits are made
  // in a clone there, so the demo project's folder is never touched.
  scratch: string;
};

const git = (folder: string, ...args: string[]) =>
  run("git", [
    "-C",
    folder,
    "-c",
    "user.name=Kobble",
    "-c",
    "user.email=kobble@localhost",
    "-c",
    "commit.gpgsign=false",
    ...args,
  ]);

function write(folder: string, files: Files): void {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(folder, file)), { recursive: true });
    writeFileSync(join(folder, file), text);
  }
}

async function commit(folder: string, files: Files, message: string) {
  write(folder, files);
  await git(folder, "add", "--", ...Object.keys(files));
  await git(folder, "commit", "--quiet", "-m", message);
}

export async function makeCase(project: string, name: string): Promise<Made> {
  const one = CASES.find((found) => found.name === name);
  if (!one) throw new Refused(`There is no case “${name}”.`);
  const demo = await demoAt(project);
  if (!existsSync(join(project, TILL, "product.json")))
    throw new Refused(
      `The demo in ${project} was made before there were cases. Start the demo anew, then try again.`,
    );
  const store = new KobbleStore(join(project, "factory"));
  const number = Number(store.nextId("cards"));
  const title = `${one.title} (${one.name.replaceAll("-", " ")})`;
  const scratch = mkdtempSync(join(tmpdir(), "demo-case-"));
  const making: Making = { demo, store, number, title, undo: [], scratch };
  try {
    // The number is taken first, off the board until the case is whole.
    putCard(making, { stage: "backlog", comments: [], onBoard: false });
    making.undo.push(() => {
      store.remove("cards", String(number));
    });
    if (one.stage === "review") await inReview(making, one);
    else await unfinished(making, one);
  } catch (error) {
    await takeBack(making.undo);
    const why = error instanceof Error ? error.message : String(error);
    throw new Refused(
      `The case “${name}” could not be made, and nothing of it was left: ${why}`,
    );
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
  const movedMain = one.stage === "review" && Boolean(one.before ?? one.after);
  return { number, title, stage: one.stage, movedMain };
}

async function takeBack(undo: Undo): Promise<void> {
  for (const step of undo.reverse())
    try {
      await step();
    } catch (error) {
      process.stderr.write(`Could not take a step back: ${String(error)}\n`);
    }
}

function putCard(
  { store, number, title }: Making,
  card: {
    stage: "backlog" | "doing" | "review";
    comments: string[];
    onBoard?: boolean;
  },
): void {
  store.put("cards", {
    id: String(number),
    number,
    title,
    body: "A made-up card with real code, made by `npm run demo:case`.",
    stage: card.stage,
    labels: [],
    closed: false,
    onBoard: card.onBoard ?? true,
    waitsFor: [],
    comments: card.comments.map(said),
    at: new Date().toISOString(),
  });
}

async function inReview(
  making: Making,
  one: Extract<Case, { stage: "review" }>,
): Promise<void> {
  const { demo, store, number, title, undo, scratch: clone } = making;
  const branch = branchOf(number);
  await run("git", ["clone", "--quiet", demo.home, clone]);
  const base = (await git(clone, "branch", "--show-current")).trim();
  const was = (await git(clone, "rev-parse", "HEAD")).trim();
  await git(clone, "cat-file", "-e", `HEAD:${TILL}/product.json`);
  if (one.before)
    await commit(clone, one.before(number), `Before card #${String(number)}`);
  await git(clone, "checkout", "--quiet", "-b", branch);
  const proof = proofFor(title);
  writeCheck(clone, number, {
    promises: proof.promises.map(({ promise, why }) => ({
      promise,
      verdict: "proven" as const,
      saw: why,
    })),
  });
  await git(clone, "add", "--", "factory/runs");
  await commit(clone, one.work(number), `#${String(number)} ${title}`);
  await git(clone, "checkout", "--quiet", base);
  if (one.after)
    await commit(
      clone,
      one.after(number),
      `Newer work than #${String(number)}`,
    );
  const now = (await git(clone, "rev-parse", "HEAD")).trim();
  // Both or neither: main's commits and the card's branch.
  await git(clone, "push", "--quiet", "--atomic", "origin", base, branch);
  undo.push(() =>
    git(
      clone,
      "push",
      "--quiet",
      "--atomic",
      `--force-with-lease=${base}:${now}`,
      "origin",
      `${was}:refs/heads/${base}`,
      `:refs/heads/${branch}`,
    ),
  );
  const host = localCodeHost(demo.home, () => store);
  const request = await host.open({
    branch,
    base,
    title,
    body: `Closes #${String(number)}.`,
    draft: false,
  });
  undo.push(() => {
    store.remove("requests", String(request.number));
  });
  putCard(making, {
    stage: "review",
    comments: [
      markComment(
        `Built, and every check passes: ${request.url} is ready for your review.\n\n${proofMark(proof)}`,
        "review-ready",
      ),
    ],
  });
}

const proofFor = (title: string): Proof => ({
  promises: [
    {
      promise: title,
      verdict: "proven",
      why: "made up for the demo: nobody checked it",
      short: "",
      tryIt: "",
      screenshots: [],
    },
  ],
});

async function unfinished(
  making: Making,
  one: Extract<Case, { stage: "doing" }>,
): Promise<void> {
  const { demo, store, number, title, undo } = making;
  const { project, home } = demo;
  const copies = copiesFolder(project);
  const builder = builderIdIn(copies);
  const branch = branchOf(number);
  const claims = new Claims(project, () => ({
    builder,
    computer: computerName(join(project, "factory")),
  }));
  const elsewhere = await claims.take(number, true);
  if (elsewhere !== null)
    throw new Refused(`${elsewhere} has card #${String(number)}.`);
  undo.push(() => claims.release(number));
  const copy = await copyMaker(
    project,
    copies,
    localCodeHost(home, () => store),
  )(`card-${String(number)}`);
  undo.push(async () => {
    rmSync(copy.path, { recursive: true, force: true });
    await git(project, "worktree", "prune");
    await git(project, "branch", "--quiet", "-D", branch).catch(() => "");
  });
  await copy.prepareSharedBranch(branch);
  await commit(copy.path, one.commit(number), `#${String(number)} ${title}`);
  write(copy.path, one.leave(number));
  putCard(making, {
    stage: "doing",
    comments: [
      markComment(
        withBuilder("The builder started on this card.", builder),
        "started",
      ),
      markComment(heldText(number, "Build"), "held"),
    ],
  });
}
