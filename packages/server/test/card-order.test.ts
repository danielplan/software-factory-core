import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import { cardCommand } from "../src/cards/command.ts";
import type { Cards } from "../src/cards/cards.ts";
import { orderCard } from "../src/cards/order.ts";
import { saveBoard } from "../src/connect/board-file.ts";
import { githubAddOn } from "../src/extensions/github/index.ts";
import { githubCards } from "../src/extensions/github/cards.ts";
import { localCards } from "../src/extensions/local/cards.ts";
import { localAddOn } from "../src/extensions/local/index.ts";
import { BOARD, pretendGitHub } from "./pretend-github.ts";

// To do has one order, the one Bolt builds in: a card is put on top or right
// after another, on the board itself.

// Three cards in To do (1, 2, 3) and one building (4), on this computer.
async function localBoard(): Promise<{ cards: Cards; folder: string }> {
  const folder = mkdtempSync(join(tmpdir(), "order-"));
  const factory = join(folder, "factory");
  mkdirSync(factory, { recursive: true });
  writeFileSync(
    join(factory, "factory.json"),
    JSON.stringify({ name: "Acme", tracker: "local" }),
  );
  saveBoard(factory, {
    local: {
      home: join(folder, "home"),
      label: "*",
      stages: {
        backlog: "Backlog",
        todo: "To do",
        doing: "In progress",
        review: "Review",
        done: "Done",
      },
    },
  });
  const cards = localCards(() => new KobbleStore(factory));
  for (const title of ["One", "Two", "Three"])
    await cards.create(title, "", "todo");
  await cards.create("Four", "", "doing");
  return { cards, folder };
}

const todo = async (cards: Cards) =>
  (await cards.list())
    .filter((card) => card.stage === "todo")
    .map((card) => card.number);

test("a card goes on top or right after another, and new cards come last", async () => {
  const { cards } = await localBoard();

  await orderCard(cards, 3, null);
  assert.deepEqual(await todo(cards), [3, 1, 2]);
  await orderCard(cards, 3, 1);
  assert.deepEqual(await todo(cards), [1, 3, 2]);
  await orderCard(cards, 1, 2);
  assert.deepEqual(await todo(cards), [3, 2, 1]);

  const next = await cards.create("Five", "", "todo");
  assert.deepEqual(await todo(cards), [3, 2, 1, next.number]);
});

test("only a card in To do is moved, and only after one that is in To do", async () => {
  const { cards } = await localBoard();

  await assert.rejects(orderCard(cards, 4, null), /#4 is not in To do/);
  await assert.rejects(orderCard(cards, 1, 4), /#4 is not in To do/);
  await assert.rejects(orderCard(cards, 1, 9), /#9 is not in To do/);
  await assert.rejects(orderCard(cards, 2, 2), /after itself/);
  await assert.rejects(
    orderCard({ ...cards, place: undefined }, 1, null),
    /cannot be put in order/,
  );
  assert.deepEqual(await todo(cards), [1, 2, 3]);
});

test("card order puts a card first or after another, and card list ready shows it", async () => {
  const { cards, folder } = await localBoard();
  const lines: string[] = [];
  const run = async (...args: string[]) => {
    lines.length = 0;
    return await cardCommand(args, [localAddOn()], folder, (line) => {
      lines.push(line);
    });
  };

  assert.equal(await run("order", "3", "--first"), 0);
  assert.match(lines[0] ?? "", /#3 is now first in Ready/);
  assert.equal(await run("order", "1", "--after", "2"), 0);
  assert.match(lines[0] ?? "", /#1 is now after #2 in Ready/);
  assert.deepEqual(await todo(cards), [3, 2, 1]);

  assert.equal(await run("list", "ready"), 0);
  assert.deepEqual(lines.join("\n").match(/^#\d+/gm), ["#3", "#2", "#1"]);

  for (const wrong of [
    ["order", "3"],
    ["order", "3", "--first", "--after", "1"],
    ["order", "3", "--after", "soon"],
  ])
    assert.notEqual(await run(...wrong), 0, wrong.join(" "));
  assert.equal(await run("order", "4", "--first"), 1);
  assert.match(lines[0] ?? "", /#4 is not in To do/);
  assert.deepEqual(await todo(cards), [3, 2, 1]);
});

test("on GitHub the card is moved on the board itself", async () => {
  const github = pretendGitHub();
  for (const [number, title] of [
    [5, "Five"],
    [6, "Six"],
    [7, "Seven"],
  ] as const)
    github.issues.set(number, { title, body: "", column: "Ready" });
  const cards = githubCards(github.cli, BOARD);

  await orderCard(cards, 7, null);
  assert.deepEqual(await todo(cards), [7, 5, 6]);
  await orderCard(cards, 7, 5);
  assert.deepEqual(await todo(cards), [5, 7, 6]);
});

test("when GitHub does not answer, the card stays and the command says why", async () => {
  const github = pretendGitHub();
  github.issues.set(5, { title: "Five", body: "", column: "Ready" });
  github.issues.set(6, { title: "Six", body: "", column: "Ready" });
  const silent = {
    ...github.cli,
    run: async (args: string[], options?: { cwd?: string }) =>
      (args[3] ?? "").includes("updateProjectV2ItemPosition")
        ? { code: 1, out: "", err: "GitHub did not answer" }
        : await github.cli.run(args, options),
  };
  const folder = mkdtempSync(join(tmpdir(), "order-"));
  mkdirSync(join(folder, "factory"), { recursive: true });
  writeFileSync(
    join(folder, "factory", "factory.json"),
    JSON.stringify({ name: "Acme", tracker: "github" }),
  );
  saveBoard(join(folder, "factory"), { github: BOARD });
  const lines: string[] = [];

  const code = await cardCommand(
    ["order", "6", "--first"],
    [githubAddOn(silent)],
    folder,
    (line) => {
      lines.push(line);
    },
  );

  assert.equal(code, 1);
  assert.match(lines.join("\n"), /GitHub did not answer/);
  assert.deepEqual(await todo(githubCards(github.cli, BOARD)), [5, 6]);
});
