import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { Cli } from "../src/github-cli.ts";
import { STUCK_LABEL, type Cards } from "../src/cards/cards.ts";
import { cardCommand } from "../src/cards/command.ts";
import { ownerCheck } from "../src/cards/readiness.ts";
import {
  readAsk,
  readNote,
} from "../src/extensions/factory/builder/protocol.ts";
import { handOff } from "../src/extensions/explorations/actions.ts";
import { finishedCards } from "../src/extensions/explorations/hand-off-cards.ts";
import { handOffAnswer } from "../src/extensions/explorations/later.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { githubAddOn } from "../src/extensions/github/index.ts";
import { BOARD, pretendGitHub } from "./pretend-github.ts";
import { standIn } from "./pretend-claude.ts";

// A card is Ready only when no owner decision is left: when a plan is
// agreed (card agree, or a hand-off), a small judgement reads it, and ends
// with READY or OWNER: <question>. A question goes on the card, which waits
// in the backlog, stuck, for the owner's answer.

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
  assert.equal(await check(CLOSED_PLAN), "Euros or dollars?");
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
      assert.equal(handed.later, false);
      assert.deepEqual(
        done,
        asked
          ? ["#52 asks Which currency?", "#52 to backlog"]
          : ["#52 to todo"],
      );
      const said = handOffAnswer(handed, 60);
      if (asked) {
        assert.match(said, /not in To do/);
        assert.match(said, /#52 asks: Which currency\?/);
      } else assert.match(said, /in To do: the builder takes it from there/);
      assert.equal(
        factory.store.get("explorations", "X-1")?.status,
        "handed-off",
      );
    } finally {
      await factory.close();
    }
  }
});
