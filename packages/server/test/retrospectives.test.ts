import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import type { Claude, KobbleSignal, RunOptions } from "@software-factory/core";

import type { NewSignal, SignalsPlug } from "../src/plugs/signals.ts";
import { readFindings } from "../src/extensions/retrospectives/look-back.ts";
import { Retrospectives } from "../src/extensions/retrospectives/retrospectives.ts";
import {
  type Run,
  sessionDigest,
  sessionFolders,
  sessionsFolderOf,
  sessionsOf,
  sleptIn,
} from "../src/extensions/retrospectives/traces.ts";

// Retrospectives: a run's trace read into a digest (the long calls, the
// errors, what was done again and again, the computer's sleep), and the
// look back with a stand-in kobold, Signals and Kobble's board: the app's
// findings become signals, the factory's wait for the team unless it
// switched sending on, and a problem seen again is counted, never sent
// twice.

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

function folder(name: string): string {
  const path = mkdtempSync(join(tmpdir(), `${name}-`));
  made.push(path);
  return path;
}

const at = (minute: number) =>
  new Date(Date.UTC(2026, 11, 3, 9, minute)).toISOString();

// A session as Claude Code writes it: a call and its answer, each a line.
function session(
  calls: {
    tool: string;
    input: object;
    from: number;
    to: number;
    error?: string;
  }[],
  words = "",
) {
  const lines = calls.flatMap((call, n) => [
    {
      type: "assistant",
      timestamp: at(call.from),
      message: {
        content: [
          {
            type: "tool_use",
            id: `t${String(n)}`,
            name: call.tool,
            input: call.input,
          },
        ],
      },
    },
    {
      type: "user",
      timestamp: at(call.to),
      message: {
        content: [
          {
            type: "tool_result",
            tool_use_id: `t${String(n)}`,
            content: call.error ?? "ok",
            is_error: Boolean(call.error),
          },
        ],
      },
    },
  ]);
  if (words)
    lines.push({
      type: "assistant",
      timestamp: at(59),
      message: { content: [{ type: "text", text: words }] } as never,
    });
  return lines.map((line) => JSON.stringify(line)).join("\n");
}

test("a session's digest names the long calls, the errors, what was done again and again, and its last words", () => {
  const digest = sessionDigest(
    "abc",
    session(
      [
        { tool: "Bash", input: { command: "npm run verify" }, from: 0, to: 40 },
        {
          tool: "Skill",
          input: { skill: "resolve-conflicts" },
          from: 41,
          to: 41,
          error: "Unknown skill: resolve-conflicts",
        },
        { tool: "Bash", input: { command: "npm test" }, from: 42, to: 42 },
        { tool: "Bash", input: { command: "npm test" }, from: 43, to: 43 },
        { tool: "Bash", input: { command: "npm test" }, from: 44, to: 44 },
      ],
      "STATUS: done",
    ),
  );
  assert.match(digest, /Session abc: 5 tool calls/);
  assert.match(digest, /Long: Bash `npm run verify` took 40 min/);
  assert.match(
    digest,
    /Error: Skill `resolve-conflicts`: Unknown skill: resolve-conflicts/,
  );
  assert.match(digest, /Again and again: Bash `npm test`, 3 times/);
  assert.match(digest, /Last words: STATUS: done/);
});

test("a call that never got its answer is named", () => {
  const text = JSON.stringify({
    type: "assistant",
    timestamp: at(0),
    message: {
      content: [
        {
          type: "tool_use",
          id: "t0",
          name: "Bash",
          input: { command: "npm run verify" },
        },
      ],
    },
  });
  assert.match(
    sessionDigest("x", text),
    /Never answered: Bash `npm run verify`/,
  );
});

test("the computer's sleep comes from the power log, from each Sleep to the next wake, within the run", () => {
  const log = [
    "2026-12-03 09:55:50 +0100 Sleep               \tEntering Sleep state due to 'Clamshell Sleep'",
    "2026-12-03 10:05:45 +0100 DarkWake            \tDarkWake from Deep Idle",
    "2026-12-03 10:05:54 +0100 Sleep               \tEntering Sleep state due to 'Maintenance Sleep'",
    "2026-12-03 10:28:07 +0100 Wake                \tWake from Deep Idle",
    "2026-12-03 12:00:00 +0100 Sleep               \tlater",
    "2026-12-03 12:30:00 +0100 Wake                \tlater",
  ].join("\n");
  assert.deepEqual(
    sleptIn(log, "2026-12-03T08:53:00Z", "2026-12-03T09:40:00Z"),
    [
      { from: "2026-12-03T08:55:50.000Z", to: "2026-12-03T09:05:45.000Z" },
      { from: "2026-12-03T09:05:54.000Z", to: "2026-12-03T09:28:07.000Z" },
    ],
  );
});

test("a run's sessions are the ones its copies wrote while it lasted", () => {
  const home = folder("claude-home");
  const copies = folder("shop-factory-copies");
  mkdirSync(join(copies, "build"));
  const sessions = sessionsFolderOf(join(copies, "build"), home);
  mkdirSync(sessions, { recursive: true });
  const during = join(sessions, "during.jsonl");
  const before = join(sessions, "before.jsonl");
  writeFileSync(
    during,
    session([{ tool: "Bash", input: { command: "ls" }, from: 10, to: 11 }]),
  );
  writeFileSync(
    before,
    session([{ tool: "Bash", input: { command: "ls" }, from: 0, to: 1 }]),
  );
  utimesSync(before, new Date(at(1)), new Date(at(1)));
  const run: Run = { card: 7, started: at(9), ended: at(30), steps: [] };
  assert.deepEqual(sessionFolders(copies, home), [sessions]);
  assert.deepEqual(sessionsOf(run, [sessions], Date.parse(at(59))), [during]);
});

test("the kobold's answer is read, a finding that does not read is left out, and no answer is none", () => {
  const read = readFindings(
    'Here: {"findings": [{"key": "Verify hangs after sleep", "card": 7, "title": "Verify waits forever", "what": "It hung.", "evidence": "Long: …", "where": "factory", "why": "The runner."}, {"title": "no key"}]}',
  );
  assert.deepEqual(
    read?.map((one) => one.key),
    ["verify-hangs-after-sleep"],
  );
  assert.equal(readFindings("I could not tell."), null);
});

type World = ReturnType<typeof world>;

function world(options: { signals?: boolean; replies?: string[] } = {}) {
  const root = folder("retro");
  const runs: Run[] = [];
  const asked: RunOptions[] = [];
  const replies = [...(options.replies ?? [])];
  const claude: Claude = {
    run(run) {
      asked.push(run);
      const reply = replies.shift();
      return Promise.resolve(
        reply === undefined
          ? { ok: false, text: "", error: "gone" }
          : { ok: true, text: reply },
      );
    },
  };
  const reported: NewSignal[] = [];
  const signals: SignalsPlug = {
    all: () => [],
    get: () => null,
    report: (signals) => {
      reported.push(...signals);
      return signals.map((signal, n): KobbleSignal => ({
        ...signal,
        id: `S-000${String(n + 1)}`,
        already: null,
      }));
    },
    change: (signal) => signal,
  };
  const posted: { title: string; body: string }[] = [];
  let changes = 0;
  const retrospectives = new Retrospectives({
    file: join(root, "factory", "settings", "retrospectives.json"),
    runs: () => runs,
    folders: () => [],
    slept: () => Promise.resolve([{ from: at(10), to: at(20) }]),
    claude,
    cwd: root,
    signals: () => (options.signals === false ? null : signals),
    kobble: {
      send: (title, body) => {
        posted.push({ title, body });
        return Promise.resolve({
          number: 140 + posted.length,
          url: `https://github.com/k/k/issues/${String(140 + posted.length)}`,
        });
      },
    },
    version: "0.15.3",
    changed: () => {
      changes++;
    },
    now: () => new Date(at(59)),
  });
  return {
    retrospectives,
    runs,
    asked,
    reported,
    posted,
    changes: () => changes,
  };
}

const finding = (key: string, where: string, card = 7) => ({
  key,
  card,
  title: `Title ${key}`,
  what: `What ${key}`,
  evidence: `Evidence ${key}`,
  where,
  why: `Why ${key}`,
});

const answer = (...findings: object[]) => JSON.stringify({ findings });

const run = (card: number, minute: number): Run => ({
  card,
  started: at(minute),
  ended: at(minute + 5),
  steps: [
    {
      step: "checks",
      outcome: "failed",
      at: at(minute + 4),
      note: "test timed out",
    },
  ],
});

const byKey = (a: unknown[], b: unknown[]) =>
  String(a[0]).localeCompare(String(b[0]));

function looked(w: World) {
  return w.retrospectives
    .view()
    .findings.map((one) => [one.key, one.status, one.sent?.to ?? null]);
}

test("a look back finds what went oddly: the app's become signals, the factory's wait for the team", async () => {
  const w = world({
    replies: [
      answer(
        finding("slow-test", "app"),
        finding("verify-hangs", "factory"),
        finding("odd", "unsure"),
      ),
    ],
  });
  w.runs.push(run(7, 0));
  assert.equal(w.retrospectives.view().waiting, 1);
  assert.equal(await w.retrospectives.lookBack(), 3);
  // The kobold read the run's steps and the computer's sleep.
  assert.match(w.asked[0]?.prompt ?? "", /Card #7/);
  assert.match(w.asked[0]?.prompt ?? "", /checks: failed .*test timed out/);
  assert.match(w.asked[0]?.prompt ?? "", /The computer slept/);
  assert.equal(w.asked[0]?.readOnly, true);
  assert.deepEqual(looked(w).sort(byKey), [
    ["odd", "new", null],
    ["slow-test", "sent", "signals"],
    ["verify-hangs", "new", null],
  ]);
  assert.equal(w.reported[0]?.source, "errors");
  assert.equal(w.reported[0].sourceId, "retrospective:slow-test");
  assert.match(w.reported[0].text, /Evidence slow-test/);
  assert.equal(w.posted.length, 0);
  assert.equal(w.retrospectives.view().waiting, 0);
  assert.ok(w.changes() > 0);
});

test("with sending switched on, the factory's findings go to Kobble's board by themselves", async () => {
  const w = world({ replies: [answer(finding("verify-hangs", "factory"))] });
  w.retrospectives.setSendToKobble(true);
  w.runs.push(run(7, 0));
  await w.retrospectives.lookBack();
  assert.equal(w.posted[0]?.title, "Title verify-hangs");
  assert.match(w.posted[0].body, /Why it is Kobble's/);
  assert.match(w.posted[0].body, /Kobble 0\.15\.3/);
  const [one] = w.retrospectives.view().findings;
  assert.deepEqual(one?.sent, {
    to: "kobble",
    ref: "#141",
    url: "https://github.com/k/k/issues/141",
  });
});

test("the team sends a finding where it says, once, and can dismiss one and bring it back", async () => {
  const w = world({
    replies: [answer(finding("odd", "unsure"), finding("other", "unsure"))],
  });
  w.runs.push(run(7, 0));
  await w.retrospectives.lookBack();
  const [first, second] = w.retrospectives
    .view()
    .findings.map((one) => one.id)
    .sort((a, b) => a.localeCompare(b));
  const sent = await w.retrospectives.send(first ?? "", "factory");
  assert.equal(sent.where, "factory");
  assert.equal(sent.sent?.to, "kobble");
  await assert.rejects(
    w.retrospectives.send(first ?? "", "app"),
    /sent already/,
  );
  assert.equal(w.retrospectives.dismiss(second ?? "").status, "dismissed");
  assert.equal(w.retrospectives.restore(second ?? "").status, "new");
  assert.throws(() => w.retrospectives.dismiss("R-9999"), /no such finding/);
});

test("the same problem seen again is counted on its finding, not sent again, and stays dismissed", async () => {
  const w = world({
    replies: [
      answer(finding("slow-test", "app"), finding("noise", "unsure")),
      answer(finding("slow-test", "app", 8), finding("noise", "unsure", 8)),
    ],
  });
  w.runs.push(run(7, 0));
  await w.retrospectives.lookBack();
  const noise = w.retrospectives
    .view()
    .findings.find((one) => one.key === "noise");
  w.retrospectives.dismiss(noise?.id ?? "");
  w.runs.push(run(8, 20));
  assert.equal(await w.retrospectives.lookBack(), 0);
  assert.equal(w.reported.length, 1);
  const kept = w.retrospectives.view().findings;
  assert.deepEqual(
    kept.map((one) => [one.key, one.times, one.status]).sort(byKey),
    [
      ["noise", 2, "dismissed"],
      ["slow-test", 2, "sent"],
    ],
  );
});

test("only the newest runs are looked at in one go, and the older ones waiting are passed over", async () => {
  const w = world({ replies: [answer()] });
  for (const card of [1, 2, 3, 4, 5]) w.runs.push(run(card, card * 5));
  w.runs.push({ card: 6, started: at(40), ended: null, steps: [] });
  assert.equal(w.retrospectives.view().waiting, 5);
  await w.retrospectives.lookBack();
  const prompt = w.asked[0]?.prompt ?? "";
  assert.deepEqual(
    [...prompt.matchAll(/Card #(\d)/g)].map((m) => m[1]),
    ["5", "4", "3"],
  );
  // The run still going waits for its end.
  assert.equal(w.retrospectives.view().waiting, 0);
});

test("when the kobold cannot answer, it says so and the same runs are looked at next time", async () => {
  const w = world({ replies: [] });
  w.runs.push(run(7, 0));
  assert.equal(await w.retrospectives.lookBack(), 0);
  const view = w.retrospectives.view();
  assert.match(view.problem ?? "", /could not look back/);
  assert.equal(view.waiting, 1);
});

test("without Signals the app's findings wait, and sending one there is refused plainly", async () => {
  const w = world({
    signals: false,
    replies: [answer(finding("slow-test", "app"))],
  });
  w.runs.push(run(7, 0));
  await w.retrospectives.lookBack();
  const view = w.retrospectives.view();
  assert.equal(view.signals, false);
  assert.equal(view.findings[0]?.status, "new");
  await assert.rejects(
    w.retrospectives.send(view.findings[0].id, "app"),
    /Signals is not installed/,
  );
});

test("one look at a time: asked again while looking, it is the same look", async () => {
  const w = world({ replies: [answer(finding("a", "unsure"))] });
  w.runs.push(run(7, 0));
  const one = w.retrospectives.lookBack();
  assert.equal(w.retrospectives.view().looking, true);
  const two = w.retrospectives.lookBack();
  assert.equal(one, two);
  await one;
  assert.equal(w.asked.length, 1);
  assert.equal(w.retrospectives.view().looking, false);
});
