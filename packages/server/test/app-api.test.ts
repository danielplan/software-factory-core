import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, statSync, writeFileSync } from "node:fs";
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  KobbleStore,
  type KobbleSignal,
  lineLabel,
  lineOf,
} from "@software-factory/core";

import type { CardView, WorkView } from "../src/api.ts";
import { answerAppApi, type AppReach } from "../src/app/app-api.ts";
import { APP_TOKEN_FILE, appToken } from "../src/app-token.ts";
import { AppEvents, cardEvents } from "../src/app/app-events.ts";
import { PAGE_HEADER } from "../src/app/server.ts";
import type { Card, Cards } from "../src/cards/cards.ts";
import type { WorkPlug } from "../src/plugs/work.ts";
import { localCards } from "../src/extensions/local/cards.ts";
import { Refused } from "../src/refused.ts";
import { topCommand } from "../src/top-commands.ts";
import { kobbleFactory } from "./kobble-factory.ts";

// The factory's API for another program on this computer: its token, the
// cards and signals it reads and makes, and the stream of what happens.

function aFactory(): string {
  const project = mkdtempSync(join(tmpdir(), "app-api-"));
  const factory = join(project, "factory");
  mkdirSync(factory, { recursive: true });
  writeFileSync(join(factory, "factory.json"), "{}");
  return factory;
}

async function said(args: string[], from: string) {
  const lines: string[] = [];
  const code = await topCommand(args, from, (line) => lines.push(line));
  return { code, said: lines.join("\n") };
}

test("app-token makes the token once, keeps it for the owner only, and makes a new one when asked", async () => {
  const outside = await said(
    ["app-token"],
    mkdtempSync(join(tmpdir(), "none-")),
  );
  assert.equal(outside.code, 1);
  assert.match(outside.said, /no factory here/);

  const factory = aFactory();
  const first = await said(["app-token"], factory);
  assert.equal(first.code, 0);
  assert.match(first.said, /^[\w-]{43}$/);
  assert.equal((await said(["app-token"], factory)).said, first.said);
  assert.equal(statSync(join(factory, APP_TOKEN_FILE)).mode & 0o777, 0o600);
  const fresh = await said(["app-token", "--new"], factory);
  assert.notEqual(fresh.said, first.said);
  assert.equal(appToken(factory), fresh.said);
  assert.match((await said(["help"], factory)).said, /app-token/);
});

const card = (number: number, more: Partial<CardView> = {}): CardView => ({
  number,
  title: `Card ${String(number)}`,
  stage: "todo",
  column: "To do",
  url: `https://example.com/${String(number)}`,
  pullRequest: null,
  closed: false,
  asks: false,
  ...more,
});

function viewOf(cards: CardView[], working: number[] = []): WorkView {
  const at = (number: number) => ({
    number,
    title: `Card ${String(number)}`,
    what: "feature",
    activity: null,
    steps: [],
  });
  const [first, ...also] = working;
  return {
    cards,
    problem: null,
    read: "2026-12-01T10:00:00.000Z",
    builder: {
      on: true,
      working: first === undefined ? null : at(first),
      also: also.map(at),
      activity: null,
      steps: [],
      problem: null,
    },
    coach: { on: false, working: null, also: [], steps: [] },
  };
}

test("between two looks, each card's start, review, merge, stuck and done are told once", () => {
  const before = viewOf([card(1), card(2), card(3)]);
  const after = viewOf(
    [
      card(1, { stage: "doing" }),
      card(2, { stage: "review", pullRequestState: "open" }),
      card(3, { stage: "done", pullRequestState: "merged", stuck: false }),
      card(4, { stage: "backlog", stuck: true }),
    ],
    [1],
  );
  assert.deepEqual(
    cardEvents(before, after).map((one) => `${String(one.number)} ${one.what}`),
    ["1 started", "2 review-ready", "3 merged", "3 done", "4 stuck"],
  );
  const reverted = viewOf([
    card(3, { stage: "done", pullRequestState: "merged", reverted: true }),
  ]);
  assert.deepEqual(
    cardEvents(after, reverted).map(
      (one) => `${String(one.number)} ${one.what}`,
    ),
    ["3 reverted"],
  );
  assert.deepEqual(cardEvents(after, after), []);
  assert.deepEqual(cardEvents(after, null), []);
});

// A response that keeps what was written to it.
function listener() {
  const written: string[] = [];
  let close = () => {};
  const response = {
    writeHead: () => response,
    write: (text: string) => {
      written.push(text);
      return true;
    },
    on: (_event: string, done: () => void) => {
      close = done;
      return response;
    },
  };
  return {
    response: response as unknown as ServerResponse,
    written,
    close: () => {
      close();
    },
  };
}

const signal = (id: string): KobbleSignal => ({
  id,
  type: "request",
  source: "usage",
  sourceId: null,
  customer: null,
  persona: null,
  at: "2026-12-01T10:00:00.000Z",
  text: `Signal ${id}`,
  status: "new",
  to: null,
  already: null,
});

test("the stream tells only what happens after a program began listening, and looks only while one does", () => {
  let work = viewOf([card(1)]);
  let signals = [signal("S-0001")];
  let looks = 0;
  const events = new AppEvents(() => {
    looks += 1;
    return { work, signals };
  });
  events.look();
  assert.equal(looks, 0);
  const one = listener();
  events.watch(one.response);
  work = viewOf([card(1)], [1]);
  signals = [...signals, signal("S-0002")];
  events.look();
  assert.deepEqual(one.written, [
    ": connected\n\n",
    `event: card\ndata: ${JSON.stringify({ number: 1, title: "Card 1", what: "started" })}\n\n`,
    `event: signal\ndata: ${JSON.stringify({ id: "S-0002", type: "request", source: "usage", text: "Signal S-0002" })}\n\n`,
  ]);
  one.close();
  const counted = looks;
  events.look();
  assert.equal(looks, counted);
});

// The API alone, on a server of its own, with stand-ins for the plugs and
// the board's cards.
async function served(reach: AppReach, fromHere = true) {
  const server = createServer((incoming, response) => {
    const url = new URL(incoming.url ?? "/", "http://localhost");
    void answerAppApi(incoming, response, url, reach, fromHere);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return { server, base: `http://127.0.0.1:${String(port)}/api/app` };
}

// Puts a new card through the API.
function maker(base: string, auth: Record<string, string>) {
  return (body: unknown) =>
    fetch(`${base}/cards`, {
      method: "POST",
      headers: auth,
      body: JSON.stringify(body),
    });
}

function standIns(factory: string) {
  const made: { title: string; body: string; stage: string | undefined }[] = [];
  let refreshed = 0;
  let changed: string[] = [];
  const answers: { number: number; text: string }[] = [];
  const work = {
    view: () => ({
      ...viewOf([card(7, { stage: "doing" }), card(8)], [7]),
      stuck: [
        {
          number: 8,
          title: "Card 8",
          url: "https://example.com/8",
          text: "Verify is red on main. May I loosen the checks?",
          note: "asked",
          since: "2026-12-02T09:58:00.000Z",
          ask: null,
        },
      ],
    }),
    refresh: () => {
      refreshed += 1;
    },
    answer: (number: number, text: string) => {
      answers.push({ number, text });
      return Promise.resolve();
    },
  } as unknown as WorkPlug;
  const cards = {
    create: (title: string, body: string, stage?: Card["stage"]) => {
      made.push({ title, body, stage: stage ?? undefined });
      return Promise.resolve({
        number: 9,
        title,
        stage: stage ?? "backlog",
        column: "Backlog",
        url: "https://example.com/9",
        labels: [],
        closed: false,
        waitsFor: [],
      });
    },
  } as unknown as Cards;
  const reach: AppReach = {
    factory: () => factory,
    work: () => work,
    signals: () => null,
    cards: () => cards,
    changed: (what) => {
      changed = [...changed, what];
    },
    events: new AppEvents(() => ({ work: null, signals: [] })),
  };
  return {
    reach,
    made,
    refreshed: () => refreshed,
    changed: () => changed,
    answers,
  };
}

test("with the token, a program reads the board's cards and puts a new one in Backlog or To do", async () => {
  const factory = aFactory();
  const token = appToken(factory);
  const stand = standIns(factory);
  const { server, base } = await served(stand.reach);
  const auth = { authorization: `Bearer ${token}` };
  try {
    const listed = (await (
      await fetch(`${base}/cards`, { headers: auth })
    ).json()) as { cards: { number: number; working: boolean }[] };
    assert.deepEqual(
      listed.cards.map((one) => [one.number, one.working]),
      [
        [7, true],
        [8, false],
      ],
    );
    const one = await fetch(`${base}/cards/8`, { headers: auth });
    assert.equal(((await one.json()) as { title: string }).title, "Card 8");
    assert.equal(
      (await fetch(`${base}/cards/99`, { headers: auth })).status,
      404,
    );

    const make = maker(base, auth);
    const created = await make({
      title: " Add a desk ",
      body: "Why",
      stage: "todo",
    });
    assert.equal(created.status, 200);
    assert.deepEqual(await created.json(), {
      number: 9,
      title: "Add a desk",
      url: "https://example.com/9",
      stage: "todo",
      labels: [],
    });
    await make({ title: "Later" });
    assert.deepEqual(stand.made, [
      { title: "Add a desk", body: "Why", stage: "todo" },
      { title: "Later", body: "", stage: "backlog" },
    ]);
    assert.equal(stand.refreshed(), 2);
    assert.equal((await make({ title: "x", stage: "done" })).status, 400);
    assert.equal((await make({ body: "no title" })).status, 400);
    assert.equal((await make({ title: 3 })).status, 400);
    assert.equal(
      (await fetch(`${base}/signals`, { headers: auth })).status,
      409,
    );
    assert.equal(
      (await fetch(`${base}/nothing`, { headers: auth })).status,
      404,
    );
    assert.equal(
      (await fetch(`${base}/cards/8/more`, { headers: auth })).status,
      404,
    );
  } finally {
    server.close();
  }
});

test("without the token, with a wrong one, or from another computer, the API answers nothing", async () => {
  const factory = aFactory();
  const stand = standIns(factory);
  const before = await served(stand.reach);
  try {
    // No token made yet: nothing is let in.
    const none = await fetch(`${before.base}/cards`, {
      headers: { authorization: "Bearer " },
    });
    assert.equal(none.status, 401);
  } finally {
    before.server.close();
  }
  const token = appToken(factory);
  const { server, base } = await served(stand.reach);
  const far = await served(stand.reach, false);
  try {
    const tries: Record<string, string>[] = [
      {},
      { authorization: "Bearer wrong" },
      { authorization: token },
      { [PAGE_HEADER]: "1" },
    ];
    for (const headers of tries)
      assert.equal((await fetch(`${base}/cards`, { headers })).status, 401);
    const away = await fetch(`${far.base}/cards`, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(away.status, 403);
    const fresh = appToken(factory, true);
    const old = await fetch(`${base}/cards`, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(old.status, 401);
    const now = await fetch(`${base}/cards`, {
      headers: { authorization: `Bearer ${fresh}` },
    });
    assert.equal(now.status, 200);
  } finally {
    server.close();
    far.server.close();
  }
});

test("a broken board says what went wrong", async () => {
  const factory = aFactory();
  const token = appToken(factory);
  const stand = standIns(factory);
  const broken: AppReach = {
    ...stand.reach,
    work: () => null,
    cards: () => {
      throw new Refused("No GitHub board is connected yet.");
    },
  };
  const failing: AppReach = {
    ...stand.reach,
    cards: () => {
      throw new Error("The tracker fell over.");
    },
  };
  const one = await served(broken);
  const two = await served(failing);
  const auth = { authorization: `Bearer ${token}` };
  const post = { method: "POST", headers: auth, body: '{"title":"A"}' };
  try {
    assert.equal(
      (await fetch(`${one.base}/cards`, { headers: auth })).status,
      409,
    );
    assert.equal((await fetch(`${one.base}/cards`, post)).status, 409);
    const fell = await fetch(`${two.base}/cards`, post);
    assert.equal(fell.status, 500);
    assert.deepEqual(await fell.json(), { error: "The tracker fell over." });
  } finally {
    one.server.close();
    two.server.close();
  }
});

test("in a running factory, a program reports a signal, reads it back and hears it on the stream", async () => {
  const factory = await kobbleFactory();
  const token = appToken(factory.root);
  const base = `${factory.base}/api/app`;
  const auth = { authorization: `Bearer ${token}` };
  const stream = new AbortController();
  try {
    assert.equal(
      (await fetch(`${base}/signals`, { headers: { [PAGE_HEADER]: "1" } }))
        .status,
      401,
    );
    const listening = await fetch(`${base}/events`, {
      headers: auth,
      signal: stream.signal,
    });
    assert.equal(listening.status, 200);
    const reader = listening.body?.getReader();
    assert.ok(reader);

    const report = (body: unknown) =>
      fetch(`${base}/signals`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify(body),
      });
    const reported = await report({
      type: "request",
      text: "The invoices desk cannot send a reminder.",
      sourceId: "desk-1",
    });
    assert.equal(reported.status, 200);
    const kept = (await reported.json()) as KobbleSignal;
    assert.match(kept.id, /^S-\d{4,}$/);
    assert.equal(kept.source, "usage");
    assert.equal(kept.status, "new");
    assert.equal(kept.sourceId, "desk-1");

    let heard = "";
    while (!heard.includes("event: signal")) {
      const { value } = await reader.read();
      heard += new TextDecoder().decode(value);
    }
    assert.match(heard, new RegExp(`"id":"${kept.id}"`));

    const all = (await (
      await fetch(`${base}/signals`, { headers: auth })
    ).json()) as {
      signals: KobbleSignal[];
    };
    assert.ok(all.signals.some((one) => one.id === kept.id));
    const again = await fetch(`${base}/signals/${kept.id}`, { headers: auth });
    assert.equal(((await again.json()) as KobbleSignal).text, kept.text);
    assert.equal(
      (await fetch(`${base}/signals/S-9999`, { headers: auth })).status,
      404,
    );
    assert.equal((await report({ type: "rumour", text: "x" })).status, 400);
    assert.equal(
      (await report({ type: "bug", text: "x", source: "test" })).status,
      400,
    );
    assert.equal((await report({ type: "bug" })).status, 400);
    assert.equal((await fetch(`${base}/cards`, { headers: auth })).status, 409);
  } finally {
    stream.abort();
    factory.close();
  }
});

test("a new card carries the labels a program asks for, so it walks the build line they name", async () => {
  const factory = aFactory();
  const token = appToken(factory);
  const cards = localCards(() => new KobbleStore(factory));
  const stand = standIns(factory);
  const { server, base } = await served({ ...stand.reach, cards: () => cards });
  const auth = { authorization: `Bearer ${token}` };
  const make = maker(base, auth);
  try {
    const created = await make({
      title: "Add a customer",
      stage: "todo",
      labels: [" line: short ", "line: short", "desk: sales"],
    });
    assert.equal(created.status, 200);
    const answer = (await created.json()) as {
      number: number;
      stage: string;
      labels: string[];
    };
    assert.equal(answer.stage, "todo");
    assert.deepEqual(answer.labels, ["line: short", "desk: sales"]);
    const card = await cards.show(answer.number);
    assert.equal(card.stage, "todo");
    assert.deepEqual(card.labels, ["line: short", "desk: sales"]);
    const short = {
      id: "short",
      name: "Short",
      about: "Small changes.",
      leaveOut: ["refactor"],
    };
    assert.equal(lineOf(card.labels, [short])?.id, "short");
    assert.equal(lineLabel("short"), "line: short");

    assert.equal(
      (await make({ title: "x", labels: "line: short" })).status,
      400,
    );
    assert.equal((await make({ title: "x", labels: [""] })).status, 400);
    assert.equal(
      (await make({ title: "x", labels: ["a".repeat(51)] })).status,
      400,
    );
  } finally {
    server.close();
  }
});

test("a board that can't carry labels refuses a labelled card instead of dropping them", async () => {
  const factory = aFactory();
  const token = appToken(factory);
  const stand = standIns(factory);
  const { server, base } = await served(stand.reach);
  try {
    const refused = await fetch(`${base}/cards`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: JSON.stringify({ title: "x", labels: ["line: short"] }),
    });
    assert.equal(refused.status, 409);
    assert.match(
      ((await refused.json()) as { error: string }).error,
      /can't carry labels/,
    );
    assert.deepEqual(stand.made, []);
  } finally {
    server.close();
  }
});

test("a program reads what the builder asks on a stuck card and answers it for the owner", async () => {
  const factory = aFactory();
  const token = appToken(factory);
  const stand = standIns(factory);
  const { server, base } = await served(stand.reach);
  const auth = {
    authorization: `Bearer ${token}`,
    "content-type": "application/json",
  };
  try {
    const stuck = (await (
      await fetch(`${base}/cards/8`, { headers: auth })
    ).json()) as { question: { text: string } | null };
    assert.equal(
      stuck.question?.text,
      "Verify is red on main. May I loosen the checks?",
    );
    const free = (await (
      await fetch(`${base}/cards/7`, { headers: auth })
    ).json()) as { question: unknown };
    assert.equal(free.question, null);
    const answer = (number: number, body: unknown) =>
      fetch(`${base}/cards/${String(number)}/answer`, {
        method: "POST",
        headers: auth,
        body: JSON.stringify(body),
      });
    const answered = await answer(8, { text: " Yes, go ahead " });
    assert.equal(answered.status, 200);
    assert.deepEqual(await answered.json(), { answered: 8 });
    assert.deepEqual(stand.answers, [{ number: 8, text: "Yes, go ahead" }]);
    assert.equal((await answer(7, { text: "Yes" })).status, 409);
    assert.equal((await answer(8, { text: " " })).status, 400);
  } finally {
    server.close();
  }
});
