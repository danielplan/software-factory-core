import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import type { Cli } from "../src/github-cli.ts";
import { STUCK_LABEL, type Cards } from "../src/cards/cards.ts";
import { cardCommand } from "../src/cards/command.ts";
import {
  type ReadyCheck,
  readyCheck,
  readyOrHold,
} from "../src/cards/readiness.ts";
import { overtakenAsked } from "../src/cards/overtaken.ts";
import type { ToKobble } from "../src/feedback/sender.ts";
import {
  readAsk,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import { handOff } from "../src/extensions/explorations/actions.ts";
import { finishedCards } from "../src/extensions/explorations/hand-off-cards.ts";
import { outcomeOf } from "../src/extensions/explorations/hand-off-result.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { githubAddOn } from "../src/extensions/github/index.ts";
import { BOARD, pretendGitHub } from "./pretend-github.ts";
import { standIn } from "./pretend-claude.ts";

// A card is Ready only when no owner decision is left: when a plan is
// agreed (card agree, or a hand-off), a small judgement reads it, and ends
// with READY or OWNER: <question>. A question goes on the card, which waits
// in the backlog, stuck, for the owner's answer.

const nothingSent: ToKobble = () => Promise.resolve(null);
const ownerCheck = (
  claude: ReturnType<typeof standIn>["claude"],
  cwd: string,
): ReadyCheck => readyCheck({ claude, cwd, toKobble: nothingSent });

const OPEN_PLAN = "Step 1: the owner decides which currency to show.\n";
const CLOSED_PLAN = "Show the totals in euros.\n";

function project(): string {
  const folder = mkdtempSync(join(tmpdir(), "readiness-"));
  mkdirSync(join(folder, "factory"), { recursive: true });
  writeFileSync(
    join(folder, "factory", "factory.json"),
    JSON.stringify({ name: "Acme", tracker: "github" }),
  );
  writeFileSync(
    join(folder, "factory", "board.json"),
    JSON.stringify({ github: BOARD }),
  );
  writeFileSync(join(folder, "plan.md"), OPEN_PLAN);
  return folder;
}

async function agree(
  folder: string,
  cli: Cli,
  claude: ReturnType<typeof standIn>["claude"] | null,
) {
  const lines: string[] = [];
  const code = await cardCommand(
    ["agree", "3", "--plan-file", join(folder, "plan.md")],
    [githubAddOn(cli)],
    folder,
    (line) => lines.push(line),
    claude,
  );
  return { code, said: lines.join("\n") };
}

test("card agree: a plan that leaves a decision to the owner does not reach Ready; the question goes on the card", async () => {
  const github = pretendGitHub();
  const folder = project();
  const { claude, seen } = standIn([
    "The first step is the owner's call.\nOWNER: Which currency should the totals show?",
  ]);
  const agreed = await agree(folder, github.cli, claude);
  assert.equal(agreed.code, 0);
  assert.match(agreed.said, /Which currency should the totals show\?/);
  assert.match(agreed.said, /not ready/i);
  const [first] = seen;
  assert.ok(first);
  assert.equal(first.readOnly, true);
  assert.match(first.prompt, /the owner decides which currency/);
  const issue = github.issues.get(3);
  assert.equal(issue?.column, "Backlog");
  assert.match(issue.body, /the owner decides which currency/);
  assert.ok(github.labels.get(3)?.includes(STUCK_LABEL));
  const said = github.said.at(0) ?? "";
  assert.match(said, /^#3: .*Which currency should the totals show\?/s);
  const body = said.replace(/^#3: /, "");
  assert.equal(readNote(body), "question");
  assert.equal(
    readAsk(body)?.question,
    "Which currency should the totals show?",
  );
});

test("card agree: a plan with no owner decision goes to Ready, and so does one the check could not read", async () => {
  for (const reply of ["Nothing is open.\nREADY", "I cannot tell.", null]) {
    const github = pretendGitHub();
    const folder = project();
    writeFileSync(join(folder, "plan.md"), CLOSED_PLAN);
    const { claude } = standIn([reply]);
    const agreed = await agree(folder, github.cli, claude);
    assert.equal(agreed.code, 0);
    assert.match(agreed.said, /#3 has its agreed plan and is ready/);
    assert.equal(github.issues.get(3)?.column, "Ready");
    assert.deepEqual(github.said, []);
    assert.ok(!github.labels.get(3)?.includes(STUCK_LABEL));
  }
});

test("the check reads the answer's last line only", async () => {
  const { claude } = standIn([
    "OWNER: is the word the owner decides in an old line\nREADY",
    "READY\nOWNER: Euros or dollars?",
    "OWNER:   ",
  ]);
  const check = ownerCheck(claude, "/tmp");
  assert.equal(await check(CLOSED_PLAN), null);
  assert.deepEqual(await check(CLOSED_PLAN), {
    question: "Euros or dollars?",
  });
  assert.equal(await check(CLOSED_PLAN), null);
});

test("a hand-off holds the card with an owner decision in the backlog and moves the others to To do", async () => {
  const done: string[] = [];
  const cards = {
    move: (number: number, stage: string) => {
      done.push(`#${String(number)} to ${stage}`);
      return Promise.resolve();
    },
    comment: (number: number, text: string) => {
      done.push(`#${String(number)} says ${readAsk(text)?.question ?? "?"}`);
      return Promise.resolve();
    },
    markStuck: (number: number, stuck: boolean) => {
      done.push(`#${String(number)} stuck ${String(stuck)}`);
      return Promise.resolve();
    },
    removeLabels: (number: number) => {
      done.push(`#${String(number)} mark off`);
      return Promise.resolve();
    },
  } as unknown as Cards;
  const { claude } = standIn(["OWNER: Which currency?", "READY"]);
  const waits = await finishedCards(
    cards,
    [
      { number: 7, text: OPEN_PLAN },
      { number: 8, text: CLOSED_PLAN },
    ],
    ownerCheck(claude, "/tmp"),
  );
  assert.deepEqual(waits, [{ number: 7, question: "Which currency?" }]);
  assert.deepEqual(done, [
    "#7 says Which currency?",
    "#7 stuck true",
    "#7 to backlog",
    "#8 to todo",
    "#7 mark off",
    "#8 mark off",
  ]);
});

test("a hand-off leaves a card the builder already took where it is", async () => {
  const moved: string[] = [];
  const cards = {
    show: (number: number) =>
      Promise.resolve({ number, stage: number === 9 ? "doing" : "todo" }),
    move: (number: number, stage: string) => {
      moved.push(`#${String(number)} to ${stage}`);
      return Promise.resolve();
    },
    removeLabels: () => Promise.resolve(),
  } as unknown as Cards;
  await finishedCards(cards, [
    { number: 9, text: CLOSED_PLAN },
    { number: 10, text: CLOSED_PLAN },
  ]);
  assert.deepEqual(moved, ["#10 to todo"]);
});

test("handing off an idea whose plan leaves a decision: the card is in the backlog with the question, and Doodle says so", async () => {
  for (const [reply, asked] of [
    ["OWNER: Which currency?", true],
    ["READY", false],
  ] as const) {
    const factory = await explorationsFactory();
    try {
      const board = factory.store.board("X-1");
      factory.store.saveBoard("X-1", {
        ...board,
        things: board.things
          .filter((one) => one.kind !== "prototype")
          .map((one) =>
            one.kind === "choice"
              ? { ...one, agreed: true, chosen: one.options[0]?.key ?? null }
              : one,
          ),
      });
      const done: string[] = [];
      const cards = {
        create: () =>
          Promise.resolve({ number: 52, url: "https://example.com/52" }),
        move: (number: number, stage: string) => {
          done.push(`#${String(number)} to ${stage}`);
          return Promise.resolve();
        },
        comment: (number: number, text: string) => {
          done.push(
            `#${String(number)} asks ${readAsk(text)?.question ?? "?"}`,
          );
          return Promise.resolve();
        },
        markStuck: () => Promise.resolve(),
      } as unknown as Cards;
      const { claude } = standIn([reply]);
      const handed = await handOff(
        factory.store,
        "X-1",
        () => cards,
        () => Promise.resolve(null),
        { ready: ownerCheck(claude, "/tmp") },
      );
      assert.deepEqual(
        done,
        asked
          ? ["#52 asks Which currency?", "#52 to backlog"]
          : ["#52 to todo"],
      );
      assert.deepEqual(
        outcomeOf(handed),
        asked
          ? { state: "question", card: 52, question: "Which currency?" }
          : { state: "done", card: 52 },
      );
      assert.equal(
        factory.store.get("explorations", "X-1")?.status,
        "handed-off",
      );
    } finally {
      await factory.close();
    }
  }
});

// A project whose main got a decision on 2026-12-10.
function decided(): string {
  const folder = project();
  const git = (...args: string[]) =>
    execFileSync(GIT, ["-C", folder, ...args], {
      stdio: "pipe",
      env: {
        ...process.env,
        GIT_AUTHOR_DATE: "2026-12-10T12:00:00Z",
        GIT_COMMITTER_DATE: "2026-12-10T12:00:00Z",
      },
    });
  git("init", "--initial-branch=main");
  git("config", "user.name", "Acme");
  git("config", "user.email", "acme@example.com");
  mkdirSync(join(folder, "shop"), { recursive: true });
  writeFileSync(
    join(folder, "shop", "BLUEPRINT.md"),
    "## What must always work\n\n- A customer pays in euros only.\n",
  );
  writeFileSync(join(folder, "shop", "notes.md"), "Not a decision.\n");
  git("add", "shop");
  git("commit", "-m", "Only euros");
  return folder;
}

const BEFORE = "2026-12-05T09:00:00Z";
const OVERTAKES = `OVERTAKEN: ${JSON.stringify({
  question: "Since 10 December only euros are taken. What should happen?",
  why: "The card asks for dollars.",
  more: "shop/BLUEPRINT.md",
})}`;

// A board with one card, made before the decision.
function boardWithCard() {
  const done: string[] = [];
  const comments: { body: string; at: string }[] = [];
  const cards = {
    show: (number: number) =>
      Promise.resolve({
        number,
        stage: "backlog",
        createdAt: BEFORE,
        comments,
      }),
    move: (number: number, stage: string) => {
      done.push(`#${String(number)} to ${stage}`);
      return Promise.resolve();
    },
    comment: (_number: number, body: string) => {
      comments.push({ body, at: "2026-12-12T09:00:00Z" });
      return Promise.resolve();
    },
    markStuck: () => Promise.resolve(),
    removeLabels: () => Promise.resolve(),
  } as unknown as Cards;
  return { cards, done, comments };
}

test("a card a newer decision overtook waits in the backlog with the answers, and is not asked about it again", async () => {
  const folder = decided();
  const board = boardWithCard();
  const { claude, seen } = standIn([OVERTAKES, "READY"]);
  const check = ownerCheck(claude, folder);
  const held = await readyOrHold(board.cards, 7, "Take dollars.", check);
  assert.ok(held && "question" in held && held.overtaken);
  assert.match(seen[0]?.prompt ?? "", /pays in euros only/);
  assert.doesNotMatch(seen[0]?.prompt ?? "", /Not a decision/);
  assert.deepEqual(board.done, ["#7 to backlog"]);
  const note = board.comments[0]?.body ?? "";
  assert.equal(readNote(note), "question");
  const ask = readAsk(note);
  assert.equal(ask?.overtaken, true);
  assert.equal(ask.suggested, "match");
  assert.deepEqual(
    ask.answers.map((one) => one.key),
    ["match", "written"],
  );
  // What Sprocket says of it: a question, not "in To do".
  assert.equal(await overtakenAsked(board.cards, 7), ask.question);
  // Sent again after the owner's answer: that decision is old news.
  await readyOrHold(board.cards, 7, "Take dollars.", check);
  assert.doesNotMatch(seen[1]?.prompt ?? "", /pays in euros only/);
  assert.equal(board.done.at(-1), "#7 to todo");
});

test("nothing written since the card's text: no run for it; no answer: the card goes on", async () => {
  const folder = decided();
  const quiet = standIn([OVERTAKES]);
  const sorting = readyCheck({
    claude: quiet.claude,
    cwd: folder,
    toKobble: nothingSent,
    owner: false,
  });
  // Added to a card: only the newer decision is asked about.
  assert.equal(
    await sorting("Take dollars.", {
      since: "2026-12-11T00:00:00Z",
      onlyOvertaken: true,
    }),
    null,
  );
  assert.equal(quiet.seen.length, 0);

  const board = boardWithCard();
  const { claude } = standIn([null]);
  assert.equal(
    await readyOrHold(
      board.cards,
      7,
      "Take dollars.",
      ownerCheck(claude, folder),
    ),
    null,
  );
  assert.deepEqual(board.done, ["#7 to todo"]);
});
