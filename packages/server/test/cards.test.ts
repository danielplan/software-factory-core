import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { GIT } from "@software-factory/knowledge-base";

import type { Cli } from "../src/github-cli.ts";
import { planOf, stageNamed, withPlan } from "../src/cards/cards.ts";
import { cardCommand } from "../src/cards/command.ts";
import { githubCards } from "../src/extensions/github/cards.ts";
import { githubAddOn } from "../src/extensions/github/index.ts";
import { BOARD, pretendGitHub } from "./pretend-github.ts";

// The board's cards for the coding agents: listed, shown, moved, made, and
// given the plan the owner agreed to, which moves them to ready for the
// runner. GitHub is a stand-in that remembers what it was told.

// A project with its factory on the stand-in board, and an origin (a bare
// repository here) that has the branch factory/issue-3.
function project(tracker = "github"): string {
  const home = mkdtempSync(join(tmpdir(), "cards-"));
  const origin = join(home, "origin.git");
  const folder = join(home, "shop");
  const git = (cwd: string, ...args: string[]) => {
    const ran = spawnSync(GIT, args, { cwd, encoding: "utf8" });
    assert.equal(ran.status, 0, ran.stderr);
  };
  mkdirSync(origin);
  git(origin, "init", "-q", "--bare");
  mkdirSync(join(folder, "factory"), { recursive: true });
  git(folder, "init", "-q");
  git(folder, "config", "user.email", "o@acme.test");
  git(folder, "config", "user.name", "Owner");
  git(folder, "remote", "add", "origin", origin);
  writeFileSync(
    join(folder, "factory", "factory.json"),
    JSON.stringify({ name: "Acme", tracker }),
  );
  writeFileSync(
    join(folder, "factory", "board.json"),
    JSON.stringify({
      github: BOARD,
    }),
  );
  git(folder, "add", ".");
  git(folder, "commit", "-q", "-m", "Factory");
  git(folder, "push", "-q", "origin", "HEAD:refs/heads/factory/issue-3");
  return folder;
}

async function card(folder: string, cli: Cli, ...args: string[]) {
  const lines: string[] = [];
  const code = await cardCommand(args, [githubAddOn(cli)], folder, (line) =>
    lines.push(line),
  );
  return { code, said: lines.join("\n") };
}

test("the agreed plan sits in the card between its marks, replaced when agreed again", () => {
  const once = withPlan("The request.", "Do A.");
  assert.equal(planOf(once), "## The agreed plan\n\nDo A.");
  const twice = withPlan(once, "Do B.");
  assert.equal(planOf(twice), "## The agreed plan\n\nDo B.");
  assert.ok(twice.startsWith("The request."));
  assert.equal(planOf("No plan here."), null);
  assert.equal(planOf(withPlan("", "Only.")), "## The agreed plan\n\nOnly.");
  assert.equal(stageNamed("Ready"), "todo");
  assert.equal(stageNamed("in progress"), "doing");
  assert.equal(stageNamed("later"), null);
});

test("a coding agent plans a card with the owner and puts it in ready, with its prototype", async () => {
  const github = pretendGitHub();
  const folder = project();
  const list = await card(folder, github.cli, "list");
  assert.equal(
    list.said,
    "#3  Backlog  Invoices in euros  https://github.com/acme/shop/issues/3",
  );
  assert.match(
    (await card(folder, github.cli, "move", "3", "planning")).said,
    /“planning” is not a stage/,
  );
  assert.equal(
    (await card(folder, github.cli, "move", "3", "doing")).said,
    "Moved #3 to In progress.",
  );
  assert.equal(github.issues.get(3)?.column, "In progress");
  const shown = await card(folder, github.cli, "show", "#3");
  assert.match(shown.said, /In progress {2}Invoices in euros/);
  assert.match(
    shown.said,
    /No agreed plan yet\.\n\nAs written\.\n\n— ana:\nEuros only\?/,
  );
  await card(folder, github.cli, "comment", "3", "--body", "Yes, euros only.");
  assert.deepEqual(github.said, ["#3: Yes, euros only."]);

  const plan = join(folder, "plan.md");
  writeFileSync(plan, "Show totals in euros.\n");
  // The prototype must be on the repository first.
  const unpushed = await card(
    folder,
    github.cli,
    "agree",
    "3",
    "--plan-file",
    plan,
    "--prototype",
    "factory/issue-30",
  );
  assert.equal(unpushed.code, 1);
  assert.match(unpushed.said, /not on the repository yet: push it/);
  const agreed = await card(
    folder,
    github.cli,
    "agree",
    "3",
    "--plan-file",
    plan,
    "--prototype",
    "factory/issue-3",
  );
  assert.equal(agreed.code, 0);
  assert.match(agreed.said, /#3 has its agreed plan and is ready/);
  assert.equal(github.issues.get(3)?.column, "Ready");
  const body = github.issues.get(3)?.body ?? "";
  assert.match(
    planOf(body) ?? "",
    /Show totals in euros\.\n\n\*\*Prototype:\*\* branch `factory\/issue-3`, to build on\.\n\*\*Agreed by:\*\* octo, \d{4}-\d\d-\d\d\./,
  );
  assert.match(
    (await card(folder, github.cli, "show", "3")).said,
    /Has an agreed plan\./,
  );
  assert.match(
    (await card(folder, github.cli, "list", "ready")).said,
    /^#3 {2}Ready/,
  );
});

test("a new card lands in the backlog; mistakes are said plainly", async () => {
  const github = pretendGitHub();
  const folder = project();
  assert.match(
    (await card(folder, github.cli, "new", "Export", "to", "CSV")).said,
    /^#9 {2}Backlog {2}Export to CSV/,
  );
  const said = async (...args: string[]) =>
    (await card(folder, github.cli, ...args)).said;
  assert.match(await said("help"), /software-factory card list/);
  assert.match(await said("--help"), /software-factory card list/);
  const fly = await card(folder, github.cli, "fly");
  assert.equal(fly.code, 2);
  assert.match(fly.said, /no card command “fly”/);
  // An option no card command knows, or one without its value: said in a
  // line with the card commands, never Node's own message.
  const colour = await card(folder, github.cli, "list", "--colour");
  assert.equal(colour.code, 2);
  assert.match(
    colour.said,
    /^There is no option “--colour” for software-factory card list\.\n\nsoftware-factory card list \[stage\]/,
  );
  const bare = await card(folder, github.cli, "depends", "3", "--on");
  assert.equal(bare.code, 2);
  assert.match(bare.said, /The option “--on” needs a value/);
  assert.match(await said("show", "x"), /Give the card's number/);
  assert.equal((await card(folder, github.cli, "--colour")).code, 2);

  assert.match(await said("show", "77"), /no card #77/);
  assert.match(await said("move", "3", "later"), /not a stage/);
  assert.match(await said("new"), /Give the card a title/);
  assert.match(await said("agree", "3"), /--plan-file/);
  assert.match(
    (await card(project("none"), github.cli, "list")).said,
    /No board is connected yet/,
  );
  assert.match(
    (await card(mkdtempSync(join(tmpdir(), "none-")), github.cli, "list")).said,
    /no factory here/,
  );
});

test("a new card lands in its column on a board that adds new issues by itself", async () => {
  const github = pretendGitHub({ addsItself: true });
  assert.match(
    (await card(project(), github.cli, "new", "Export", "to", "CSV")).said,
    /^#9 {2}Backlog {2}Export to CSV/,
  );
});

test("cards depend on and replace each other; something noticed becomes a card that links back", async () => {
  const github = pretendGitHub();
  const folder = project();
  github.issues.set(4, {
    title: "Totals per month",
    body: "",
    column: "Ready",
  });
  const said = async (...args: string[]) =>
    (await card(folder, github.cli, ...args)).said;

  assert.equal(
    await said("depends", "4", "--on", "3"),
    "#4 now depends on #3: it is built after it.",
  );
  assert.match(
    await said("list"),
    /#4 {2}Ready {2}Totals per month {2}\(waits for #3\)/,
  );
  assert.match(await said("show", "4"), /Depends on: #3 Invoices in euros/);
  assert.match(await said("show", "3"), /Needed by: #4 Totals per month/);
  assert.match(
    await said("depends", "4", "--on", "4"),
    /can't depend on itself/,
  );

  // Something noticed while working on #3 becomes its own card, linked both ways.
  assert.match(
    await said("new", "Rounding", "is", "off", "--found-while", "3"),
    /^#9 {2}Backlog {2}Rounding is off/,
  );
  assert.ok(github.said.includes("#3: Noticed while working on this: #9."));

  // #3 is replaced by #4: closed, with a note on both, and #4 no longer waits.
  assert.equal(
    await said("replace", "3", "--by", "4"),
    "#3 is closed: #4 does it now. Both say so.",
  );
  assert.ok(github.closed.has(3));
  assert.ok(github.said.includes("#3: Replaced by #4, which does this now."));
  assert.ok(github.said.includes("#4: Replaces #3."));
  assert.doesNotMatch(await said("list"), /waits for/);
  assert.match(
    await said("show", "4"),
    /Depends on: #3 Invoices in euros \(done\)/,
  );
});

test("a card not wanted any more is deleted: closed as not planned and off the board, not while it is being built", async () => {
  const github = pretendGitHub();
  github.issues.set(4, {
    title: "Totals per month",
    body: "",
    column: "In progress",
  });
  const cards = githubCards(github.cli, BOARD);

  // The factory that builds a card assigns the account gh is signed in as.
  await cards.assign?.(4);
  assert.deepEqual(github.assigned.get(4), ["@me"]);
  // Once its build lets go, the account comes off again.
  await cards.unassign?.(4);
  assert.deepEqual(github.assigned.get(4), []);

  await cards.remove?.(3);
  assert.ok(github.closed.has(3));
  assert.ok(github.removed.has(3));
  assert.ok(!(await cards.list()).some((one) => one.number === 3));

  await assert.rejects(
    cards.remove?.(4) ?? Promise.resolve(),
    /builder is on #4/,
  );
  assert.ok(!github.closed.has(4));
  await assert.rejects(cards.remove?.(3) ?? Promise.resolve(), /no card #3/);
});

test("a card closed and taken off the board still shows its text, for a card that was merged into another", async () => {
  const github = pretendGitHub();
  const folder = project();
  const cards = githubCards(github.cli, BOARD);
  await cards.remove?.(3);

  const shown = await card(folder, github.cli, "show", "3");
  assert.equal(shown.code, 0);
  assert.match(
    shown.said,
    /^#3 {2}closed, not on the board {2}Invoices in euros/,
  );
  assert.match(shown.said, /Euros only\?/);
  assert.match(
    (await card(folder, github.cli, "show", "77")).said,
    /no card #77/,
  );
});

test("each card command takes only its own options; --version and --help work with all", async () => {
  const github = pretendGitHub();
  const folder = project();
  // Each call to GitHub, to see that a command given wrongly makes none.
  const calls: string[][] = [];
  const cli: Cli = {
    ...github.cli,
    run: (args) => {
      calls.push(args);
      return github.cli.run(args);
    },
  };
  const run = (...args: string[]) => card(folder, cli, ...args);
  const cases: [string[], RegExp][] = [
    [
      ["list", "--on", "3"],
      /^There is no option “--on” for software-factory card list\./,
    ],
    [
      ["show", "3", "--body", "x"],
      /no option “--body” for software-factory card show/,
    ],
    [
      ["comment", "3", "--by", "4"],
      /no option “--by” for software-factory card comment/,
    ],
    [
      ["new", "Export", "--plan-file", "p.md"],
      /no option “--plan-file” for software-factory card new/,
    ],
    [
      ["agree", "3", "--on", "4"],
      /no option “--on” for software-factory card agree/,
    ],
    [
      ["depends", "3", "--on", "x"],
      /^The option “--on” takes a card's number: --on 7\./,
    ],
    [["replace", "3", "--by=-1"], /^The option “--by” takes a card's number/],
    [
      ["new", "A", "--found-while", "0"],
      /“--found-while” takes a card's number/,
    ],
  ];
  for (const [args, said] of cases) {
    const wrong = await run(...args);
    assert.equal(wrong.code, 2, args.join(" "));
    assert.match(wrong.said, said, args.join(" "));
    assert.match(
      wrong.said,
      /All the card commands: software-factory card help$/,
    );
  }
  assert.deepEqual(calls, [], "GitHub was not asked anything");
  for (const args of [
    ["-v"],
    ["--version"],
    ["list", "-v"],
    ["depends", "--version"],
  ]) {
    const version = await run(...args);
    assert.equal(version.code, 0, args.join(" "));
    assert.match(version.said, /^\d+\.\d+\.\d+$/);
  }
  for (const args of [["show", "-h"], ["help"], []]) {
    const help = await run(...args);
    assert.equal(help.code, 0, args.join(" "));
    assert.match(help.said, /software-factory card agree/);
  }
});

test("a card shown as the board just listed it does not read the whole board again", async () => {
  const github = pretendGitHub();
  let boardReads = 0;
  const cli: Cli = {
    ...github.cli,
    run: (args) => {
      if (args.join(" ").includes("projectV2")) boardReads++;
      return github.cli.run(args);
    },
  };
  const cards = githubCards(cli, BOARD);
  const listed = await cards.list();
  const reads = boardReads;
  const three = listed.find((one) => one.number === 3)!;
  const shown = await cards.show(3, three);
  assert.equal(shown.title, three.title);
  assert.equal(boardReads, reads, "the board was not read again");
  await cards.show(3);
  assert.ok(
    boardReads > reads,
    "without it, the board is read to find the card",
  );
});
