import assert from "node:assert/strict";
import { test } from "node:test";

import {
  at,
  world,
  finding,
  answer,
  run,
  byKey,
  looked,
  switchedOn,
} from "./looking-back-world.ts";

// Looking back: a run's trace read into a digest (the long calls, the
// errors, what was done again and again, the computer's sleep), and the
// look back with a stand-in kobold, Signals and Kobble's board: what is
// Kobble's goes to its public board when the switch is on, in general words
// only; everything else becomes a signal; a problem seen again is counted,
// never sent twice.

test("switched on, what is Kobble's goes to its makers and the rest becomes signals", async () => {
  const w = world({
    ...switchedOn,
    replies: [
      answer(
        finding("slow-test", "app"),
        finding("verify-hangs", "factory"),
        finding("odd", "unsure"),
      ),
    ],
  });
  w.runs.push(run(7, 0));
  assert.equal(await w.lookingBack.lookBack(), 3);
  // The kobold read the run's steps and the computer's sleep.
  assert.match(w.asked[0]?.prompt ?? "", /Card #7/);
  assert.match(w.asked[0]?.prompt ?? "", /checks: failed .*test timed out/);
  assert.match(w.asked[0]?.prompt ?? "", /The computer slept/);
  assert.equal(w.asked[0]?.readOnly, true);
  assert.deepEqual(looked(w).sort(byKey), [
    ["odd", "sent", "signals"],
    ["slow-test", "sent", "signals"],
    ["verify-hangs", "sent", "kobble"],
  ]);
  assert.equal(w.reported[0]?.source, "errors");
  assert.equal(w.reported[0].sourceId, "retrospective:slow-test");
  assert.match(w.reported[0].text, /Evidence slow-test/);
  assert.equal(w.posted[0]?.title, "Title verify-hangs");
  assert.match(w.posted[0].body, /Why it is Kobble's/);
  assert.match(w.posted[0].body, /Kobble 0\.15\.3/);
  assert.doesNotMatch(w.posted[0].body, /Evidence|From the trace|```/);
  assert.ok(w.changes() > 0);
});

test("a project that never had Retrospectives has the switch off: Kobble's findings become signals", async () => {
  const w = world({ replies: [answer(finding("verify-hangs", "factory"))] });
  assert.equal(w.lookingBack.sends(), false);
  w.runs.push(run(7, 0));
  await w.lookingBack.lookBack();
  assert.equal(w.posted.length, 0);
  assert.deepEqual(looked(w), [["verify-hangs", "sent", "signals"]]);
});

test("a project keeps the switch as it has it: this computer's choice, else the team's", () => {
  assert.equal(
    world({ team: { sendToKobble: true } }).lookingBack.sends(),
    true,
  );
  const off = world({
    team: { sendToKobble: true },
    kept: { looked: [], findings: [], toKobble: "off" },
  });
  assert.equal(off.lookingBack.sends(), false);
  off.lookingBack.setSends(true);
  assert.equal(off.lookingBack.sends(), true);
});

test("findings still waiting from the old page become signals once, a dismissed one stays", async () => {
  const waiting = (id: string, key: string, status: string) => ({
    ...finding(key, "app"),
    id,
    at: at(0),
    last: at(0),
    times: 1,
    status,
    sent: null,
  });
  const w = world({
    kept: {
      looked: [],
      findings: [
        waiting("R-0001", "slow-test", "new"),
        waiting("R-0002", "noise", "dismissed"),
      ],
    },
  });
  await Promise.all([w.lookingBack.settle(), w.lookingBack.settle()]);
  assert.equal(w.reported.length, 1);
  assert.deepEqual(looked(w), [
    ["slow-test", "sent", "signals"],
    ["noise", "dismissed", null],
  ]);
});

test("the same problem seen again is counted on its finding, not sent again, and shows on both cards", async () => {
  const w = world({
    replies: [
      answer(finding("slow-test", "app")),
      answer(finding("slow-test", "app", 8)),
    ],
  });
  w.runs.push(run(7, 0));
  await w.lookingBack.lookBack();
  w.runs.push(run(8, 20));
  assert.equal(await w.lookingBack.lookBack(), 0);
  assert.equal(w.reported.length, 1);
  assert.equal(w.kept()[0]?.times, 2);
  for (const card of [7, 8])
    assert.deepEqual(w.lookingBack.view(card).findings, [
      {
        id: "R-0001",
        title: "Title slow-test",
        what: "What slow-test",
        sent: { to: "signals", ref: "S-0001", url: null },
      },
    ]);
  assert.deepEqual(w.lookingBack.view(9).findings, []);
  assert.deepEqual(w.lookingBack.view(null).findings, []);
});

test("only the newest runs are looked at in one go, and the older ones waiting are passed over", async () => {
  const w = world({ replies: [answer()] });
  for (const card of [1, 2, 3, 4, 5]) w.runs.push(run(card, card * 5));
  w.runs.push({ card: 6, started: at(40), ended: null, steps: [] });
  await w.lookingBack.lookBack();
  const prompt = w.asked[0]?.prompt ?? "";
  assert.deepEqual(
    [...prompt.matchAll(/Card #(\d)/g)].map((m) => m[1]),
    ["5", "4", "3"],
  );
  await w.lookingBack.lookBack();
  assert.equal(w.asked.length, 1);
});

test("when the kobold cannot answer, the same runs are looked at next time", async () => {
  const w = world({ replies: [] });
  w.runs.push(run(7, 0));
  assert.equal(await w.lookingBack.lookBack(), 0);
  assert.equal(await w.lookingBack.lookBack(), 0);
  assert.equal(w.asked.length, 2);
});

test("without Signals the findings wait, and go once it is there", async () => {
  const w = world({
    signals: false,
    replies: [answer(finding("slow-test", "app"))],
  });
  w.runs.push(run(7, 0));
  await w.lookingBack.lookBack();
  assert.deepEqual(looked(w), [["slow-test", "new", null]]);
});

test("one look at a time: asked again while looking, it is the same look", async () => {
  const w = world({ replies: [answer(finding("a", "unsure"))] });
  w.runs.push(run(7, 0));
  const one = w.lookingBack.lookBack();
  const two = w.lookingBack.lookBack();
  assert.equal(one, two);
  await one;
  assert.equal(w.asked.length, 1);
});

test("a finding that names something of the team's is never sent to Kobble: it becomes a signal", async () => {
  const named = (key: string, title: string, what: string) => ({
    ...finding(key, "factory"),
    title,
    what,
  });
  const w = world({
    ...switchedOn,
    replies: [
      answer(
        named("by-company", "Acme's verify hangs", "The hook hung."),
        named(
          "by-product",
          "The check timed out",
          "The Garden Shop tests ran past the time limit.",
        ),
        named(
          "by-path",
          "A guide was missing",
          "It looked in /work/acme/apps/garden-shop/AGENTS.md.",
        ),
        named(
          "by-email",
          "The hook asked who",
          "git asked for an author; mario@example.com was used.",
        ),
        named(
          "by-code",
          "The hook failed",
          "It printed:\n```\nconst token = read()\n```",
        ),
        named(
          "general",
          "The verify step has no time limit",
          "A test of the product hung, and the build line waited an hour.",
        ),
      ),
    ],
  });
  w.runs.push(run(7, 0));
  await w.lookingBack.lookBack();
  assert.deepEqual(
    w.posted.map((post) => post.title),
    ["The verify step has no time limit"],
  );
  assert.equal(w.reported.length, 5);
});
