import assert from "node:assert/strict";
import { test } from "node:test";

import {
  type BuildStatus,
  NO_SIGN_AFTER_MS,
  readStatus,
  statusComment,
} from "../src/extensions/factory/builder/build-status.ts";
import { signOf } from "../src/extensions/factory/builder/build-sign.ts";
import { withBuilder } from "../src/extensions/factory/builder/claim.ts";
import type { BoardCard } from "../src/extensions/factory/builder/decide.ts";
import {
  markComment,
  pausedComment,
  type Note,
} from "../src/extensions/factory/builder/protocol.ts";
import type { Message } from "../src/code-host.ts";

// The status sign on a card in Building, from its thread and the builder's
// status comment (build-status.ts, build-sign.ts).

const NOW = new Date("2026-12-12T15:00:00Z");
const minutesAgo = (n: number) =>
  new Date(NOW.getTime() - n * 60_000).toISOString();

const say = (body: string, at: string, author = "owner"): Message => ({
  author,
  body,
  at,
  where: "card",
});
const note = (text: string, kind: Note, at = minutesAgo(50)) =>
  say(markComment(text, kind), at, "factory-bot");
const started = (builder: string, at = minutesAgo(60)) =>
  say(
    markComment(
      withBuilder("The builder started on this card.", builder),
      "started",
    ),
    at,
    "SebastianoDruda",
  );

const status = (over: Partial<BuildStatus> = {}): BuildStatus => ({
  builder: "B",
  computer: "Michele's Mac",
  step: "Checks",
  session: null,
  since: minutesAgo(5),
  last: minutesAgo(2),
  ...over,
});

function card(thread: Message[], over: Partial<BoardCard> = {}): BoardCard {
  return {
    number: 7,
    title: "Invoices",
    url: "u",
    body: "",
    stage: "doing",
    closed: false,
    agreedInText: false,
    waitsFor: [],
    thread,
    pullRequest: null,
    awaitsAnswer: false,
    labels: [],
    stuck: false,
    ...over,
  };
}

test("the status comment is read back, and its name cannot close the hidden part", () => {
  const written = status({ computer: "a --> b", session: { n: 2, of: 3 } });
  const body = statusComment(written);
  assert.match(body, /^Building on a --> b: Checks 2\/3, since 14:55 UTC/);
  assert.deepEqual(readStatus(body), written);
  assert.equal(readStatus("Building on the Mac"), null);
  assert.equal(readStatus(markComment("x", "started")), null);
});

test("built here: the step comes from this factory's own run", () => {
  const sign = signOf(card([started("A")]), {
    me: "A",
    now: NOW,
    local: {
      step: "Implement",
      session: { n: 2, of: 3 },
      since: minutesAgo(9),
    },
  });
  assert.equal(sign?.state, "building");
  assert.equal(sign.here, true);
  assert.equal(sign.step, "Implement");
  assert.deepEqual(sign.session, { n: 2, of: 3 });
  assert.equal(sign.computer, null);
});

test("built elsewhere: the step and computer come from the status comment", () => {
  const sign = signOf(card([started("B")], { statuses: [status()] }), {
    me: "A",
    now: NOW,
  });
  assert.equal(sign?.state, "building");
  assert.equal(sign.here, false);
  assert.equal(sign.step, "Checks");
  assert.equal(sign.computer, "Michele's Mac");
  assert.equal(sign.account, "SebastianoDruda");
});

test("another factory's status is not this card's", () => {
  const sign = signOf(
    card([started("B")], { statuses: [status({ builder: "C", step: "Old" })] }),
    { me: "A", now: NOW },
  );
  assert.equal(sign?.step, null);
});

test("built elsewhere, no sign for 30 minutes: no sign", () => {
  const quiet = status({ last: minutesAgo(NO_SIGN_AFTER_MS / 60_000 + 1) });
  const sign = signOf(card([started("B")], { statuses: [quiet] }), {
    me: "A",
    now: NOW,
  });
  assert.equal(sign?.state, "no-sign");
  assert.equal(sign.last, quiet.last);
});

test("built elsewhere by an older factory with no status: the start is its last sign", () => {
  const fresh = signOf(card([started("B", minutesAgo(3))]), {
    me: "A",
    now: NOW,
  });
  assert.equal(fresh?.state, "building");
  const old = signOf(card([started("B", minutesAgo(90))]), {
    me: "A",
    now: NOW,
  });
  assert.equal(old?.state, "no-sign");
});

test("built here, a quiet status is never 'no sign'", () => {
  const sign = signOf(
    card([started("A", minutesAgo(300))], {
      statuses: [status({ builder: "A", last: minutesAgo(200) })],
    }),
    { me: "A", now: NOW },
  );
  assert.equal(sign?.state, "building");
});

test("held, paused, asking and stuck are read from the thread", () => {
  const held = signOf(card([started("A"), note("Paused.", "held")]), {
    me: "A",
    now: NOW,
  });
  assert.equal(held?.state, "held");

  const until = new Date(NOW.getTime() + 3_600_000);
  const paused = signOf(
    card([
      started("A"),
      say(pausedComment("Usage limit.", until), minutesAgo(10)),
    ]),
    { me: "A", now: NOW },
  );
  assert.equal(paused?.state, "paused");
  assert.equal(paused.until, until.toISOString());

  const asks = signOf(card([started("A"), note("Which?", "blocked")]), {
    me: "A",
    now: NOW,
  });
  assert.equal(asks?.state, "asks");

  const stuck = signOf(card([started("A"), note("Gave up.", "failed")]), {
    me: "A",
    now: NOW,
  });
  assert.equal(stuck?.state, "stuck");

  const labelled = signOf(card([started("A")], { stuck: true }), {
    me: "A",
    now: NOW,
  });
  assert.equal(labelled?.state, "stuck");
});

test("a pause carries its reason and time; an old pause without a reason carries none", () => {
  const until = new Date(NOW.getTime() + 3_600_000);
  const signFor = (body: string) =>
    signOf(card([started("A"), say(body, minutesAgo(10))]), {
      me: "A",
      now: NOW,
    });
  for (const reason of [
    "usage-limit",
    "github-slow",
    "github-limit",
    "claude-unreachable",
    "disk-full",
    "folder-busy",
  ] as const) {
    const sign = signFor(pausedComment("Paused.", until, reason));
    assert.equal(sign?.state, "paused");
    assert.equal(sign.reason, reason);
    assert.equal(sign.until, until.toISOString());
  }
  const old = signFor(pausedComment("Paused.", until));
  assert.equal(old?.state, "paused");
  assert.equal(old.reason, null);
  assert.equal(old.until, until.toISOString());
});

test("the owner's word after a question is not 'asks' any more", () => {
  const answered = signOf(
    card([
      started("A"),
      note("Which?", "blocked", minutesAgo(30)),
      say("Use euros.", minutesAgo(5)),
    ]),
    { me: "A", now: NOW },
  );
  assert.equal(answered?.state, "building");
});

test("a pause that is over shows the card as building (elsewhere: by its sign)", () => {
  const over = new Date(NOW.getTime() - 60_000);
  const sign = signOf(
    card([started("B"), say(pausedComment("Limit.", over), minutesAgo(40))]),
    { me: "A", now: NOW },
  );
  assert.equal(sign?.state, "no-sign");
});

test("only cards in Building have a sign", () => {
  for (const stage of ["todo", "review", "done", "backlog"] as const)
    assert.equal(
      signOf(card([started("A")], { stage }), { me: "A", now: NOW }),
      null,
    );
  assert.equal(
    signOf(card([started("A")], { closed: true }), { me: "A", now: NOW }),
    null,
  );
});
