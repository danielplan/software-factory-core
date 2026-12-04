import assert from "node:assert/strict";
import { test } from "node:test";

import type { FactoryState } from "../src/api/client.ts";
import { boardOf, elsewhereOf } from "../src/lib/board-place.ts";

// The board's place follows the tracker: a board elsewhere has an address
// to open it on its site; one kept on this computer has none (the Factory
// page is the board), so no "Open on GitHub" leads anywhere.

const stages = { todo: "To do", doing: "", review: "", done: "" };

function stateWith(tracker: string, board: object): FactoryState {
  return { company: { tracker }, board } as unknown as FactoryState;
}

test("a GitHub board opens on GitHub, a Jira project on Jira", () => {
  const github = stateWith("github", {
    github: { repository: "o/r", board: 3, label: "*", stages },
  });
  assert.deepEqual(elsewhereOf(github), {
    href: "https://github.com/o/r/projects",
    site: "GitHub",
  });
  const jira = stateWith("jira", {
    jira: { site: "acme.atlassian.net", project: "SHOP", label: "*", stages },
  });
  assert.deepEqual(elsewhereOf(jira), {
    href: "https://acme.atlassian.net/browse/SHOP",
    site: "Jira",
  });
});

test("a board kept on this computer is connected but has no address elsewhere", () => {
  const local = stateWith("local", {
    local: { home: "/h", label: "*", stages },
  });
  assert.equal(boardOf(local)?.site, "This computer");
  assert.equal(elsewhereOf(local), null);
});

test("no board without a tracker, or with none written yet", () => {
  assert.equal(boardOf(stateWith("none", {})), null);
  assert.equal(boardOf(stateWith("local", {})), null);
  assert.equal(elsewhereOf(stateWith("none", {})), null);
});
