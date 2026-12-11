import assert from "node:assert/strict";
import { test } from "node:test";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";
import type { Claude, RunOptions } from "@software-factory/core";

import {
  askerFor,
  MakerDesk,
} from "../src/extensions/explorations/maker-desk.ts";
import { lookedWords } from "../src/extensions/explorations/maker-tools.ts";
import {
  heardFrom,
  notWhileMade,
  runsAt,
} from "../src/extensions/explorations/looks.ts";
import { madeNote } from "../src/extensions/explorations/made.ts";
import {
  cutOffIn,
  cutRun,
  markedIn,
  opensIn,
  shownAddress,
} from "../src/extensions/explorations/versions.ts";
import { choicePrototype } from "../src/extensions/explorations/versions.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { inGit } from "./git-project.ts";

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

test("a choice's options are the variants of one prototype, switched outside the app; another way adds one", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "add_choice",
          {
            title: "Where does the button sit?",
            options: [{ name: "Top" }, { name: "Bottom" }],
          },
        ],
        [
          "make_prototype",
          { choice: "choice-2", start: "src/build.ts: where the button is" },
        ],
      ],
      reply: "Making it.",
    },
    {
      // The maker looks at its prototype with its own tool.
      calls: [["look_at_prototype", { variant: "B" }]],
      reply: "Moved the button.\n\n**Opens at:** `#build`",
    },
    // Doodle follows up once Tinker is done.
    { calls: [], reply: "Is the button where you want it?" },
    // The team's next words.
    {
      calls: [
        [
          "change_prototype",
          {
            prototype: "A2",
            change: "It floats",
            newIdea: true,
            idea: "Floating",
          },
        ],
      ],
      reply: "Adding another.",
    },
    { calls: [], reply: "Added D." },
  ]);
  try {
    inGit(factory.project);
    await factory.press("/say", { id: "X-1", text: "Where should it go?" });
    const made = () => {
      const thing = factory.store
        .board("X-1")
        .things.find((t) => t.kind === "prototype" && t.key === "A2");
      assert.ok(thing?.kind === "prototype");
      return thing;
    };
    // Tinker says in the chat that it is done; Doodle follows up once.
    const tinkerDone = async () =>
      (await factory.settled("X-1")).talk.messages.find(
        (one) => one.from === "tinker" && one.job?.state !== "working",
      );
    while (!(await tinkerDone()))
      await new Promise((resolve) => setTimeout(resolve, 20));
    const said = await tinkerDone();
    assert.equal(said?.job?.state, "down");
    assert.equal(said.job.act, "make");
    assert.equal(said.text, "Moved the button.");
    while (factory.seen.length < 3)
      await new Promise((resolve) => setTimeout(resolve, 20));
    await factory.settled("X-1");
    await factory.press("/say", { id: "X-1", text: "And a floating one?" });
    while (factory.seen.length < 5 || made().variants?.length !== 3)
      await new Promise((resolve) => setTimeout(resolve, 20));
    const prototype = made();
    assert.deepEqual(
      prototype.variants?.map((one) => one.key),
      ["A", "B", "D"],
    );
    assert.equal(prototype.variant, "A");
    assert.equal(prototype.opens, "#build");
    const prompt = factory.seen[1]?.prompt ?? "";
    assert.match(prompt, /\?variant=A/);
    // The maker starts where the explorer said, without reading again.
    assert.match(prompt, /src\/build\.ts: where the button is/);
    assert.equal(factory.seen[1]?.mcp?.name, "prototype");
    assert.match(
      factory.answers[1]?.[0] ?? "",
      /could not be looked at: .*no server here/,
    );
    // Doodle hears what Tinker did in its follow-up.
    assert.match(
      factory.seen[2]?.prompt ?? "",
      /Since you last spoke, Tinker finished prototype A2 .*it does not start \(.*no server here/,
    );
    assert.match(factory.seen[2]?.prompt ?? "", /Tinker is done and nobody/);
    assert.match(factory.seen[4]?.prompt ?? "", /Add variant D \(“Floating”\)/);
    await factory.press("/board", {
      id: "X-1",
      do: { act: "show", id: "prototype-a2", variant: "B" },
    });
    assert.equal(made().variant, "B");
    assert.match(
      (
        await factory.press("/board", {
          id: "X-1",
          do: { act: "show", id: "prototype-a2", variant: "Z" },
        })
      ).body.error as string,
      /no variant Z/,
    );
    // Agreed with a named variant: that variant is shown and agreed.
    await factory.press("/board", {
      id: "X-1",
      do: { act: "agree", id: "prototype-a2", agreed: true, variant: "A" },
    });
    assert.equal(made().variant, "A");
    assert.equal(made().agreed, true);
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
      options: [{ name: "Top" }, { name: "Bottom" }],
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
  // Still running and answering once Tinker is done: not started again.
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
  const report = { name: "Bigger", thing: "t-1", said: "Made it." };
  const ready = madeNote("A", { ...report, runs });
  assert.match(ready, /starts and its page answers/);
  assert.match(ready, /told the team in the chat/);
  assert.match(ready, /its last words: Made it\./);
  assert.match(
    madeNote("A", { ...report, said: "", runs: down }),
    /does not start \(.*no server here\); offer to have it fixed/,
  );
  assert.throws(() => {
    notWhileMade({ version: "A", making: true } as never);
  }, /still being made/);
});

test("changes asked while the maker works wait, and come as one request once it is done", () => {
  const desk = new MakerDesk();
  assert.equal(desk.waiting("X-1", "A"), null);
  desk.wait("X-1", "A", "Bigger tabs");
  assert.equal(desk.waiting("X-1", "A"), "Bigger tabs");
  assert.equal(desk.waiting("X-1", "A"), null);
  desk.wait("X-1", "A", "Bigger tabs");
  desk.wait("X-1", "A", " Bold when chosen ");
  assert.equal(desk.waiting("X-1", "A"), "1. Bigger tabs\n2. Bold when chosen");
  assert.equal(desk.mcpFor("X-1", "A"), undefined);
  assert.throws(
    () => desk.tools("X-1", "B", () => Promise.reject(new Error())),
    /Nobody makes/,
  );
});

test("a prototype's makers go on in one conversation", () => {
  const desk = new MakerDesk();
  const first = desk.sessionFor("X-1", "A");
  assert.equal(first.resume, false);
  desk.done("X-1", "A");
  assert.deepEqual(desk.sessionFor("X-1", "A"), { id: first.id, resume: true });
  desk.use("X-1", "A", "fresh");
  desk.done("X-1", "A");
  assert.deepEqual(desk.sessionFor("X-1", "A"), { id: "fresh", resume: true });
});

test("the maker continues its conversation with its own tool only, and starts anew when it cannot", async () => {
  const runs: RunOptions[] = [];
  const fresh: string[] = [];
  const claude: Claude = {
    run: (options) => {
      runs.push(options);
      return Promise.resolve(
        options.session?.resume
          ? { ok: false, text: "", error: "No conversation found" }
          : { ok: true, text: "Made it." },
      );
    },
  };
  const ask = askerFor({
    claude,
    folder: "/copy",
    model: "sonnet",
    session: { id: "old", resume: true },
    mcp: { name: "prototype", url: "https://x/mcp", headers: {} },
    onStep: () => undefined,
    onFresh: (session) => fresh.push(session),
  });
  const answer = await ask("Make it", false);
  assert.equal(answer.text, "Made it.");
  const [tried, again] = runs;
  assert.ok(tried && again);
  assert.equal(tried.session?.id, "old");
  assert.equal(tried.model, "sonnet");
  assert.equal(tried.mcp?.name, "prototype");
  assert.equal(tried.alsoMcp, undefined);
  assert.notEqual(again.session?.id, "old");
  assert.equal(again.session?.resume, false);
  assert.deepEqual(fresh, [again.session.id]);
});

test("what the maker is told it looked at: the pictures, never a browser to click through", () => {
  const words = lookedWords({ pictures: ["/looks/A-A.png"], problem: null });
  assert.match(words, /\/looks\/A-A\.png/);
  assert.doesNotMatch(words, /browser|click/);
  assert.match(
    lookedWords({ pictures: [], problem: "no picture" }),
    /could not be looked at/,
  );
});

test("a new question in an exploration with a prototype becomes its variants, in the same copy, on the variant shown so far", () => {
  const two = (title: string) => ({
    act: "choice" as const,
    title,
    options: [{ name: "One way" }, { name: "Another way" }],
  });
  let board = applyAct(
    { things: [], links: [] },
    two("Where?"),
    "kobold",
  ).board;
  const first = choicePrototype(board, "X-9", "choice-1", []);
  board = first.board;
  const made = board.things.find((t) => t.kind === "prototype");
  assert.ok(made?.kind === "prototype");
  board = {
    ...board,
    things: board.things.map((t) =>
      t.id === made.id
        ? {
            ...t,
            variant: "B",
            changes: ["Move the button up"],
            states: ["empty", "many"],
            tests: ["the button is up"],
          }
        : t,
    ),
  };
  board = applyAct(board, two("What does it say?"), "kobold").board;
  const second = choicePrototype(board, "X-9", "choice-2", []);
  assert.equal(second.key, first.key);
  const prototypes = second.board.things.filter((t) => t.kind === "prototype");
  assert.equal(prototypes.length, 1);
  const now = prototypes[0];
  assert.ok(now?.kind === "prototype");
  assert.deepEqual(
    now.variants?.map((one) => one.key),
    ["A", "B"],
  );
  assert.equal(now.variant, "A");
  assert.equal(now.name, "What does it say?");
  // The old question's changes, data states and tests stay behind.
  assert.equal(now.changes, undefined);
  assert.equal(now.states, undefined);
  assert.deepEqual(now.tests, []);
  assert.match(second.change ?? "", /new question: “What does it say\?”/);
  assert.match(
    second.change ?? "",
    /variant B \(“Another way”\) shows as the prototype's base/,
  );
  assert.ok(
    second.board.links.some((l) => l.from === "choice-2" && l.to === made.id),
  );
});
