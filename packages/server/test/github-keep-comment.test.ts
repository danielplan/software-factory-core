import assert from "node:assert/strict";
import { test } from "node:test";

import { githubCards } from "../src/extensions/github/cards.ts";
import type { Cli } from "../src/github-cli.ts";
import { BOARD } from "./pretend-github.ts";

// A comment kept up to date on GitHub: edited in place through its id,
// found once, added only when there is none.

function cliWith(comments: { id: string; body: string }[]) {
  const calls: string[][] = [];
  const cli = {
    run: (args: string[]) => {
      calls.push(args);
      const out =
        args[0] === "issue" && args[1] === "view"
          ? JSON.stringify({
              comments: comments.map((c) => ({
                ...c,
                author: { login: "me" },
                createdAt: "2026-12-12T10:00:00Z",
              })),
            })
          : "{}";
      return Promise.resolve({ code: 0, out, err: "" });
    },
  } as unknown as Cli;
  return { cli, calls };
}

const isStatus = (body: string) => body.startsWith("status");

test("it edits the last matching comment in place, and finds it only once", async () => {
  const { cli, calls } = cliWith([
    { id: "IC_1", body: "status one" },
    { id: "IC_2", body: "someone's words" },
    { id: "IC_3", body: "status two" },
  ]);
  const cards = githubCards(cli, BOARD);
  await cards.keepComment?.(3, "status three", isStatus);
  await cards.keepComment?.(3, "status four", isStatus);

  const reads = calls.filter((c) => c[1] === "view");
  const edits = calls.filter((c) => c[0] === "api" && c[1] === "graphql");
  assert.equal(reads.length, 1);
  assert.equal(edits.length, 2);
  assert.ok(edits[0]?.includes("id=IC_3"));
  assert.ok(edits[1]?.includes("body=status four"));
  assert.equal(calls.filter((c) => c[1] === "comment").length, 0);
});

test("with no such comment it adds one", async () => {
  const { cli, calls } = cliWith([{ id: "IC_2", body: "someone's words" }]);
  await githubCards(cli, BOARD).keepComment?.(3, "status one", isStatus);
  const added = calls.filter((c) => c[0] === "issue" && c[1] === "comment");
  assert.equal(added.length, 1);
  assert.ok(added[0]?.includes("status one"));
});

test("it deletes the last matching comment through its id, and edits none after", async () => {
  const { cli, calls } = cliWith([
    { id: "IC_1", body: "status one" },
    { id: "IC_2", body: "someone's words" },
    { id: "IC_3", body: "status two" },
  ]);
  const cards = githubCards(cli, BOARD);
  await cards.keepComment?.(3, "status three", isStatus);
  await cards.deleteComment?.(3, isStatus);

  const graphql = calls.filter((c) => c[0] === "api" && c[1] === "graphql");
  assert.equal(graphql.length, 2);
  assert.ok(
    graphql[1]?.some((a) =>
      a.startsWith("query=mutation($id: ID!) { deleteIssueComment"),
    ),
  );
  assert.ok(graphql[1]?.includes("id=IC_3"));
});

test("deleting with no such comment does nothing", async () => {
  const { cli, calls } = cliWith([{ id: "IC_2", body: "someone's words" }]);
  await githubCards(cli, BOARD).deleteComment?.(3, isStatus);
  assert.equal(calls.filter((c) => c[0] === "api").length, 0);
});
