// A merge job tried out: cards built and waiting in Review, a code host that
// merges for real, and a place to hold any step of the job still.

import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  type Claude,
  run,
  firstGoing,
  GOES_FIRST,
} from "@software-factory/core";

import { readRuns } from "../src/extensions/factory/builder/build-runs.ts";
import { readNote } from "../src/extensions/factory/builder/protocol.ts";
import { Jobs } from "../src/extensions/factory/builder/jobs.ts";
import {
  BoardWork,
  type BoardWorkOptions,
} from "../src/extensions/factory/builder/board-work.ts";
import { cardCopyName } from "../src/extensions/factory/builder/card-folders.ts";
import type { JobsOptions } from "../src/extensions/factory/builder/jobs-options.ts";
import {
  available,
  type Kept,
  pretendClaude,
  project,
  settled,
  setUp,
} from "./builder-stage.ts";
import { aCard, merging, writesHello } from "./merge-stage.ts";
import { copiesOf, copyProject } from "./copied-project.ts";
import { finishing } from "./pretend-finish.ts";
import { isRedTests, isClash } from "./step-prompts.ts";

// Where a step of the job can be held: the agent settling a clash or fixing
// red tests, the tests, and the merge itself.
export type Point = "settle" | "fix" | "tests" | "merge";

export class Gates {
  private readonly held = new Map<Point, () => void>();
  private readonly closed = new Set<Point>();
  private readonly reached = new Map<Point, () => void>();

  close(point: Point): Promise<void> {
    this.closed.add(point);
    return new Promise((done) => this.reached.set(point, done));
  }

  async pass(point: Point): Promise<void> {
    if (!this.closed.delete(point)) return;
    await new Promise<void>((open) => {
      this.held.set(point, open);
      this.reached.get(point)?.();
    });
  }

  open(point: Point): void {
    this.held.get(point)?.();
  }
}

// What the tests ran on, and whether they were red.
export type Checks = { trees: string[]; red: (run: number) => boolean };

// The agent: builds a greeting, settles a clash keeping both, fixes red
// tests with a file of its own. `cannotSettle` asks instead.
function agent(gates: Gates, stage: StageOptions) {
  const cannotSettle = stage.cannotSettle ?? false;
  const { claude } = writesHello();
  const prompts: string[] = [];
  const own = pretendClaude((options) => {
    if (isClash(options.prompt)) {
      if (cannotSettle !== false) {
        const said =
          cannotSettle === true ? "Both change the greeting." : cannotSettle;
        return `${said}\nSTATUS: blocked`;
      }
      const card = /card-(\d+)$/.exec(options.cwd)?.[1] ?? "";
      writeFileSync(
        join(options.cwd, "app", `HELLO-${card}.md`),
        "Hello, both",
      );
      return "Kept both greetings.\nSTATUS: done";
    }
    return null;
  });
  let fixes = 0;
  const wrapped: Claude = {
    run: async (options) => {
      prompts.push(options.prompt);
      const { prompt } = options;
      if (isClash(prompt)) await gates.pass("settle");
      if (isRedTests(prompt)) {
        await gates.pass("fix");
        if (!stage.fixesNothing)
          writeFileSync(
            join(options.cwd, "app", `FIX-${String(++fixes)}.md`),
            "",
          );
      }
      if (isClash(prompt)) {
        const settled = await own.claude.run(options);
        if (cannotSettle === false) await commitMerge(options.cwd);
        return settled;
      }
      return claude.run(options);
    },
  };
  return { claude: wrapped, prompts };
}

async function commitMerge(folder: string): Promise<void> {
  await run("git", ["-C", folder, "add", "."]);
  await run("git", ["-C", folder, "commit", "--quiet", "--no-edit"]);
}

export type StageOptions = {
  cards?: number[];
  // Tests run number `n` (from 1, after the cards were built) is red.
  red?: (n: number) => boolean;
  // Or red by what the copy holds.
  redIn?: (cwd: string) => boolean;
  // What a red test run says.
  says?: string;
  cannotSettle?: boolean | string;
  // The code host cannot merge, so the card has Resolve instead of Merge.
  cannotMerge?: boolean;
  // Bolt changes nothing when the tests are red.
  fixesNothing?: boolean;
  // The product's own commands (product.json), and what each other than its
  // tests says when it fails in a copy.
  commands?: Record<string, unknown>;
  fails?: (cwd: string, command: string) => string | null;
  // Runs as each of those test runs does (main moving, say).
  during?: (n: number, folder: string) => Promise<void>;
  more?: Partial<JobsOptions>;
  places?: number;
  // What the board work tells, as the page's stream would hear it.
  told?: Partial<BoardWorkOptions>;
};

// What building the cards leaves behind: the folders, the board, the pull
// requests and the runs.
type Built = {
  folder: string;
  kept: Map<number, Kept>;
  made: ReturnType<typeof merging>["prs"]["made"];
  runs: string | null;
};

// The cards are built once for a test file, and each test begins with a copy.
// How cards are built is not what these tests are about (builder.test.ts is).
const built = new Map<string, Promise<Built>>();

// Cards built and waiting in Review, the builder switched off again.
export async function inReview(options: StageOptions = {}) {
  const { cards = [2], commands = {} } = options;
  const same = JSON.stringify([cards, commands]);
  const once =
    built.get(same) ?? buildOnce({ cards, commands, places: cards.length });
  built.set(same, once);
  return await stageOf(options, await once);
}

async function buildOnce(options: StageOptions): Promise<Built> {
  const { folder, kept, host, runs } = await stageOf(options, null);
  return {
    folder,
    kept,
    made: host.prs.made,
    runs: existsSync(runs) ? readFileSync(runs, "utf8") : null,
  };
}

async function stageOf(options: StageOptions, from: Built | null) {
  const { copy, folder } = from
    ? copied(from)
    : await project(options.commands);
  const numbers = options.cards ?? [2];
  const kept = from ? structuredClone(from.kept) : aCard(...numbers);
  const gates = new Gates();
  const { claude, prompts } = agent(gates, options);
  const host = merging(folder);
  host.prs.made.push(...structuredClone(from?.made ?? []));
  const { merge, ...others } = host.codeHost;
  const codeHost = options.cannotMerge
    ? others
    : {
        ...others,
        merge: async (number: number) => {
          await gates.pass("merge");
          return await merge(number);
        },
      };
  let armed = false;
  let runs = 0;
  const trees: string[] = [];
  // Of each of those runs: whether it went first on the computer.
  const firsts: boolean[] = [];
  const shell = async (
    cwd: string,
    command: string,
    env?: Record<string, string>,
  ) => {
    const said = armed ? (options.fails?.(cwd, command) ?? null) : null;
    if (said !== null) return { ok: false, output: said };
    if (command !== "npm test") return { ok: true, output: "" };
    if (!armed) return { ok: true, output: "" };
    const n = ++runs;
    trees.push(await treeOf(cwd, "HEAD"));
    firsts.push(env?.[GOES_FIRST] === "1" && firstGoing());
    await options.during?.(n, folder);
    await gates.pass("tests");
    const failed = Boolean(options.red?.(n) || options.redIn?.(cwd));
    return { ok: !failed, output: options.says ?? "1 test failed" };
  };
  const stage = setUp(
    kept,
    claude,
    copy,
    [],
    options.places ?? 1,
    {
      codeHost,
      shell,
      ...options.more,
    },
    options.told,
  );
  if (from) {
    if (from.runs !== null) writeFileSync(stage.runs, from.runs);
    await stage.work.refresh();
  } else {
    stage.work.switch("build", true, "by the test");
    await settled(stage.work);
    stage.work.switch("build", false, "by the test");
  }
  armed = true;
  prompts.length = 0;

  // The same Kobble started anew: the board, the runs and the copies stay.
  const restart = () => {
    stage.work.stop();
    const jobs = new Jobs({
      cards: stage.board.cards,
      codeHost,
      claude: finishing(claude),
      available,
      runs: stage.runs,
      copies: { build: (number) => copy(cardCopyName(number)) },
      shell,
      ...options.more,
    });
    const work = new BoardWork({
      cards: stage.board.cards,
      pullRequests: codeHost,
      jobs,
      onChange: () => undefined,
    });
    work.merges.resume();
    return work;
  };

  return {
    ...stage,
    kept,
    folder,
    gates,
    prompts,
    host,
    trees,
    firsts,
    restart,
  };
}

function copied(from: Built) {
  const folder = mkdtempSync(join(tmpdir(), "builder-"));
  copyProject(from.folder, folder);
  return { folder, copy: copiesOf(folder) };
}

export async function treeOf(folder: string, ref: string): Promise<string> {
  return (
    await run("git", ["-C", folder, "rev-parse", `${ref}^{tree}`])
  ).trim();
}

// The newest main, as a clone of origin has it: its tree.
export async function mainTree(folder: string): Promise<string> {
  return (
    await run("git", [
      "-C",
      join(folder, "origin.git"),
      "rev-parse",
      "main^{tree}",
    ])
  ).trim();
}

export const notesOf = (card: Kept | undefined) =>
  (card?.comments ?? []).map((one) => readNote(one.body));
export const lastOf = (card: Kept | undefined) =>
  card?.comments.at(-1)?.body ?? "";

// The steps of the card's merge runs.
export const mergeSteps = (runs: string, card = 2) =>
  readRuns(runs)
    .filter((one) => one.card === card && one.merge)
    .flatMap((one) => one.steps)
    .map((one) => one.step);
