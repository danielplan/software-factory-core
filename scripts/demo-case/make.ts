// Sets up one case (cases.ts) in a demo project, with the parts the factory
// itself uses: the board and the code host on this computer, a card's copy
// and claim, the page and notes of a card in Review. Merge and the build
// line then treat the card as any other. The card shows only once all of it
// is there; when a step fails, what was made is taken back.

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { computerName, KobbleStore, run } from "@software-factory/core";

import { branchOf } from "../../packages/server/src/cards/cards.ts";
import {
  builderIdIn,
  withBuilder,
} from "../../packages/server/src/extensions/factory/builder/claim.ts";
import { Claims } from "../../packages/server/src/extensions/factory/builder/claims.ts";
import { heldText } from "../../packages/server/src/extensions/factory/builder/holds.ts";
import { linkedPage } from "../../packages/server/src/extensions/factory/builder/hand-over.ts";
import { writePage } from "../../packages/server/src/extensions/factory/builder/page-file.ts";
import { readPage } from "../../packages/server/src/extensions/factory/builder/page.ts";
import { markComment } from "../../packages/server/src/extensions/factory/builder/protocol.ts";
import { pageMark } from "../../packages/server/src/extensions/factory/builder/review-note.ts";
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
  return { number, title, stage: one.stage };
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
  if (!one.old) {
    writePage(clone, number, pageFor(number, title));
    write(clone, { [`factory/runs/${pictureOf(number)}`]: PICTURE });
    await git(clone, "add", "--", "factory/runs");
  }
  await commit(clone, one.work(number), `#${String(number)} ${title}`);
  const host = localCodeHost(demo.home, () => store);
  // The pictures linked in the commit, as the build line links them.
  const page = one.old ? "" : await linkedPage(clone, number, host);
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
  const said = one.old
    ? OLD_PROOF
    : `${page}\n\n${pageMark({ page: readPage(page), word: "works" })}`;
  putCard(making, {
    stage: "review",
    comments: [
      markComment(
        `Built, and every check passes: ${request.url} is ready for your review.\n\n${said}`,
        "review-ready",
      ),
    ],
  });
}

const pictureOf = (card: number) => `issue-${String(card)}-days.svg`;

const PICTURE = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="200" viewBox="0 0 640 200">
<rect width="640" height="200" fill="#f4f5f8"/>
<rect x="40" y="50" width="560" height="100" rx="12" fill="#fff" stroke="#d2d4dc"/>
<text x="72" y="108" font-family="sans-serif" font-size="28" fill="#141824">Your order arrives in 2 days</text>
</svg>
`;

const pageFor = (card: number, title: string) =>
  `![What the shopper reads](${pictureOf(card)})\n\n- [x] ${title}\n\n  Made up for the demo: nobody checked it.`;

// What a note from before pages kept, hidden in the comment.
const OLD_PROOF = `<!-- software-factory:proof ${encodeURIComponent(
  JSON.stringify({
    promises: [
      {
        promise: "An order arrives in two days.",
        verdict: "proven",
        why: "",
        tryIt: "Made up for the demo: nobody checked it.",
      },
      {
        promise: "The shopper reads the day in the basket.",
        verdict: "not proven",
        why: "The demo has no basket.",
        tryIt: "Read the change in the pull request.",
      },
    ],
  }),
)} -->`;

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
      ...(one.interrupted
        ? []
        : [markComment(heldText(number, "Build"), "held")]),
    ],
  });
  if (one.interrupted) keepMade(project, number);
}

// The interrupted cards made, so `end` can take them away again.
const madeFile = (project: string) =>
  join(project, ".git", "kobble-demo-made.json");

const madeIn = (project: string): number[] =>
  existsSync(madeFile(project))
    ? (JSON.parse(readFileSync(madeFile(project), "utf8")) as number[])
    : [];

function keepMade(project: string, number: number): void {
  writeFileSync(
    madeFile(project),
    JSON.stringify([...madeIn(project), number]),
  );
}

// Takes the interrupted cards away, with their copies and claims.
export async function endInterrupted(project: string): Promise<number[]> {
  const { home } = await demoAt(project);
  const store = new KobbleStore(join(project, "factory"));
  const copies = copiesFolder(project);
  const builder = builderIdIn(copies);
  const claims = new Claims(project, () => ({
    builder,
    computer: computerName(join(project, "factory")),
  }));
  const numbers = madeIn(project);
  for (const number of numbers) {
    const copy = await copyMaker(
      project,
      copies,
      localCodeHost(home, () => store),
    )(`card-${String(number)}`);
    rmSync(copy.path, { recursive: true, force: true });
    await git(project, "worktree", "prune");
    await git(project, "branch", "--quiet", "-D", branchOf(number)).catch(
      () => "",
    );
    await claims.release(number);
    store.remove("cards", String(number));
  }
  rmSync(madeFile(project), { force: true });
  return numbers;
}
