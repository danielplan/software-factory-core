import assert from "node:assert/strict";
import { test } from "node:test";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";

import {
  heardFrom,
  notWhileMade,
  runsAt,
} from "../src/extensions/explorations/looks.ts";
import {
  cutOffIn,
  cutRun,
  markedIn,
  opensIn,
  shownAddress,
} from "../src/extensions/explorations/versions.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A new exploration opened at once, and a prototype with variants, switched
// outside the app, opened on the page the change is on.

test("New exploration opens a fresh one at once, waits for the idea, and opens the untouched one again", async () => {
  const factory = await explorationsFactory();
  try {
    const first = (await factory.press("/fresh")).body.exploration as {
      id: string;
      status: string;
      idea: string;
      title: string;
    };
    assert.equal(first.status, "exploring");
    assert.equal(first.idea, "");
    assert.equal(first.title, "New idea");
    await factory.press("/start", { id: first.id });
    assert.equal(factory.seen.length, 0);
    const again = (await factory.press("/fresh")).body.exploration as {
      id: string;
    };
    assert.equal(again.id, first.id);
  } finally {
    await factory.close();
  }
});

test("the page a prototype opens on and the variant shown make its address", () => {
  assert.equal(opensIn("Done.\n\nOpens at: /fuel/planner"), "/fuel/planner");
  assert.equal(opensIn("Opens at: somewhere"), undefined);
  assert.equal(opensIn("no line"), undefined);
  const made = {
    opens: "#build",
    variant: "B",
    variants: [
      { key: "A", name: "a", difference: "" },
      { key: "B", name: "b", difference: "" },
    ],
  } as never;
  assert.equal(
    shownAddress("http://127.0.0.1:5301/", made),
    "http://127.0.0.1:5301/?variant=B#build",
  );
  assert.equal(
    shownAddress("http://127.0.0.1:5301/x", null),
    "http://127.0.0.1:5301/x",
  );
});

test("a choice marks the option the kobold recommends, and only one it has", () => {
  const empty = { things: [], links: [] };
  const made = applyAct(
    empty,
    {
      act: "choice",
      title: "Where?",
      options: [
        { name: "Top", difference: "Seen first" },
        { name: "Bottom", difference: "Near the thumb" },
        { name: "Floating", difference: "Always in reach" },
      ],
      recommended: "b",
    },
    "kobold",
  ).board;
  const choice = made.things[0];
  assert.ok(choice?.kind === "choice");
  assert.equal(choice.recommended, "B");
  assert.throws(
    () =>
      applyAct(
        made,
        { act: "change", id: "choice-1", recommended: "Z" },
        "kobold",
      ),
    /no option Z to recommend/,
  );
  assert.throws(
    () =>
      applyAct(
        made,
        { act: "change", id: "choice-1", removeOptions: ["B", "C"] },
        "kobold",
      ),
    /2 or 3 ways, not 1/,
  );
  const changed = applyAct(
    made,
    { act: "change", id: "choice-1", removeOptions: ["B"] },
    "kobold",
  ).board.things[0];
  assert.ok(changed?.kind === "choice");
  assert.equal(changed.recommended, undefined);
  const again = applyAct(
    made,
    { act: "change", id: "choice-1", recommended: "A" },
    "kobold",
  ).board.things[0];
  assert.ok(again?.kind === "choice");
  assert.equal(again.recommended, "A");
});

test("a prototype the factory closed on while it was being made says so", () => {
  const made = {
    id: "prototype-a",
    kind: "prototype" as const,
    agreed: false,
    place: null,
    by: "kobold" as const,
    key: "A",
    name: "One",
    difference: "",
    branch: "proto/X-1-a",
    tests: [],
  };
  const board = { things: [made], links: [] };
  const marked = markedIn(board, "A", { making: true });
  assert.ok(marked);
  assert.deepEqual([...cutOffIn(marked, () => false)], ["A"]);
  assert.deepEqual([...cutOffIn(marked, () => true)], []);
  const done = markedIn(marked, "A", { opens: "#build" });
  assert.ok(done);
  assert.deepEqual([...cutOffIn(done, () => false)], []);
  assert.equal(markedIn(board, "Z", {}), null);
  const run = cutRun({
    idea: "X-1",
    version: "A",
    state: "running",
    url: "https://x.test",
    problem: null,
  } as never);
  assert.equal(run.state, "failed");
  assert.match(run.problem ?? "", /stopped while being made/);
});

test("a prototype made is a short path: its last words are heard, it is only checked to start, and the team is handed it to try", async () => {
  const pages: string[] = [];
  const states: string[][] = [];
  heardFrom("Made it.\n\nStates: empty, problem\nOpens at: #signals", {
    opens: (page) => pages.push(page),
    states: (named) => states.push(named),
  });
  assert.deepEqual(pages, ["#signals"]);
  assert.deepEqual(states, [["empty", "problem"]]);
  const made = { key: "A", opens: "#signals" } as never;
  // What the prototype's run was asked: started or stopped.
  const asked: string[] = [];
  const mode = (state: "running" | "failed") =>
    ({
      start: () => Promise.resolve(asked.push("start")),
      stop: () => Promise.resolve(asked.push("stop")),
      runOf: () =>
        state === "running"
          ? { state, url: "http://localhost:5200/" }
          : { state, url: null, problem: "It stopped: no server here" },
    }) as never;
  // Still running and answering once Doodle is done: not started again.
  const runs = await runsAt({
    mode: mode("running"),
    exploration: "X-1",
    made,
    answer: () => Promise.resolve(true),
  });
  assert.deepEqual(runs, {
    page: "http://localhost:5200/#signals",
    problem: null,
  });
  assert.deepEqual(asked, []);
  // Running but not answering any more: started again.
  const silent = await runsAt({
    mode: mode("running"),
    exploration: "X-1",
    made,
    answer: () => Promise.resolve(false),
    within: 0,
  });
  assert.equal(silent.page, null);
  assert.match(silent.problem ?? "", /nothing answered/);
  assert.deepEqual(asked, ["stop", "start"]);
  // Crashed: started again, and why it does not start.
  asked.length = 0;
  const down = await runsAt({ mode: mode("failed"), exploration: "X-1", made });
  assert.match(down.problem ?? "", /no server here/);
  assert.deepEqual(asked, ["start"]);
  assert.throws(() => {
    notWhileMade({ version: "A", making: true } as never);
  }, /still being made/);
});
