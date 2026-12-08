import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { after, test } from "node:test";

import type { Claude, KobbleSignal, RunOptions } from "@software-factory/core";

import type { NewSignal, SignalsPlug } from "../src/plugs/signals.ts";
import { readFindings } from "../src/extensions/retrospectives/look-back.ts";
import {
  scrubbed,
  type TeamWords,
  teamsIn,
  teamWordsOf,
} from "../src/extensions/retrospectives/public-text.ts";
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
// findings become signals, the factory's go to Kobble's public board by
// themselves (unless the team switched that off) in general words only, and
// a problem seen again is counted, never sent twice.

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

test("a run's sessions are the ones on its card's branch, not the card before it nor a card beside it", () => {
  const home = folder("claude-home-branches");
  const copies = folder("shop-factory-copies-branches");
  mkdirSync(join(copies, "build"));
  mkdirSync(join(copies, "build-2"));
  const build = sessionsFolderOf(join(copies, "build"), home);
  const beside = sessionsFolderOf(join(copies, "build-2"), home);
  for (const made of [build, beside]) mkdirSync(made, { recursive: true });
  const onBranch = (branch: string, from: number, to: number) =>
    session([{ tool: "Bash", input: { command: "ls" }, from, to }])
      .split("\n")
      .map((line) =>
        line.trim()
          ? JSON.stringify({
              ...(JSON.parse(line) as object),
              gitBranch: branch,
            })
          : line,
      )
      .join("\n");
  const mine = join(build, "mine.jsonl");
  const before = join(build, "card-before.jsonl");
  const other = join(beside, "card-beside.jsonl");
  const unnamed = join(build, "no-branch.jsonl");
  writeFileSync(mine, onBranch("factory/issue-7", 10, 11));
  writeFileSync(before, onBranch("factory/issue-6", 6, 8));
  writeFileSync(other, onBranch("factory/issue-9", 12, 13));
  writeFileSync(
    unnamed,
    session([{ tool: "Bash", input: { command: "ls" }, from: 14, to: 15 }]),
  );
  for (const file of [mine, other, unnamed])
    utimesSync(file, new Date(at(15)), new Date(at(15)));
  utimesSync(before, new Date(at(8)), new Date(at(8)));
  const run: Run = { card: 7, started: at(9), ended: at(30), steps: [] };
  assert.deepEqual(
    sessionsOf(run, [build, beside], Date.parse(at(59))).sort((a, b) =>
      a.localeCompare(b),
    ),
    [mine, unnamed].sort((a, b) => a.localeCompare(b)),
  );
});

test("a run does not count the card before it: its sessions ended just before the run, in the same copy, and one later switched to this card's branch", () => {
  const home = folder("claude-home-replay");
  const copies = folder("shop-factory-copies-replay");
  mkdirSync(join(copies, "build"));
  const build = sessionsFolderOf(join(copies, "build"), home);
  mkdirSync(build, { recursive: true });
  const written = (
    name: string,
    branches: string[],
    from: number,
    to: number,
  ) => {
    const file = join(build, name);
    const lines = session([
      { tool: "Bash", input: { command: "npm run verify" }, from, to },
    ])
      .split("\n")
      .filter((line) => line.trim())
      .map((line, n) =>
        JSON.stringify({
          ...(JSON.parse(line) as object),
          gitBranch: branches[Math.min(n, branches.length - 1)],
        }),
      );
    writeFileSync(file, lines.join("\n"));
    utimesSync(file, new Date(at(to)), new Date(at(to)));
    return file;
  };
  // The card before: ends one minute before the run, so within the old room.
  const unnamed = join(build, "before-no-branch.jsonl");
  writeFileSync(
    unnamed,
    session([
      { tool: "Bash", input: { command: "npm run verify" }, from: 2, to: 7 },
    ]),
  );
  utimesSync(unnamed, new Date(at(8)), new Date(at(8)));
  // It named this card's branch only at its end, after switching.
  written(
    "before-switched.jsonl",
    ["factory/issue-6", "factory/issue-7"],
    3,
    8,
  );
  const mine = written("mine.jsonl", ["factory/issue-7"], 10, 11);
  const run: Run = { card: 7, started: at(9), ended: at(30), steps: [] };
  assert.deepEqual(sessionsOf(run, [build], Date.parse(at(59))), [mine]);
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

// The made-up team's words, as its factory gives them.
const TEAM: TeamWords = {
  names: ["Acme", "Garden Shop", "garden-shop", "app"],
  paths: ["/work/acme", "apps/garden-shop"],
};

function world(
  options: { signals?: boolean; replies?: string[]; kept?: object } = {},
) {
  const root = folder("retro");
  const file = join(root, "factory", "settings", "retrospectives.json");
  if (options.kept) {
    mkdirSync(join(root, "factory", "settings"), { recursive: true });
    writeFileSync(file, JSON.stringify(options.kept));
  }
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
    file,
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
    teamWords: () => TEAM,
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

test("a look back finds what went oddly: the app's become signals, the factory's go to Kobble by themselves", async () => {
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
    ["verify-hangs", "sent", "kobble"],
  ]);
  assert.equal(w.reported[0]?.source, "errors");
  assert.equal(w.reported[0].sourceId, "retrospective:slow-test");
  assert.match(w.reported[0].text, /Evidence slow-test/);
  assert.equal(w.posted.length, 1);
  assert.equal(w.retrospectives.view().waiting, 0);
  assert.ok(w.changes() > 0);
});

test("sending to Kobble is on from the start, and the trace's lines stay on this computer", async () => {
  const w = world({ replies: [answer(finding("verify-hangs", "factory"))] });
  assert.equal(w.retrospectives.view().sendToKobble, true);
  w.runs.push(run(7, 0));
  await w.retrospectives.lookBack();
  assert.equal(w.posted[0]?.title, "Title verify-hangs");
  assert.match(w.posted[0].body, /What verify-hangs/);
  assert.match(w.posted[0].body, /Why it is Kobble's/);
  assert.match(w.posted[0].body, /Kobble 0\.15\.3/);
  assert.doesNotMatch(w.posted[0].body, /Evidence|From the trace|```/);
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

test("a factory from before, whose switch was never touched, sends by itself too", async () => {
  // Cores up to 0.15.6 wrote "sendToKobble": false on every save.
  const w = world({
    kept: { looked: [], findings: [], sendToKobble: false, lastLook: null },
    replies: [answer(finding("verify-hangs", "factory"))],
  });
  assert.equal(w.retrospectives.view().sendToKobble, true);
  w.runs.push(run(7, 0));
  await w.retrospectives.lookBack();
  assert.equal(w.posted.length, 1);
});

test("switched off by the team, the factory's findings wait, and stay waiting after a restart", async () => {
  const w = world({ replies: [answer(finding("verify-hangs", "factory"))] });
  w.retrospectives.setSendToKobble(false);
  assert.equal(w.retrospectives.view().sendToKobble, false);
  w.runs.push(run(7, 0));
  await w.retrospectives.lookBack();
  assert.equal(w.posted.length, 0);
  assert.deepEqual(looked(w), [["verify-hangs", "new", null]]);
  const again = world({
    kept: { looked: [], findings: [], toKobble: "off" },
  });
  assert.equal(again.retrospectives.view().sendToKobble, false);
  again.retrospectives.setSendToKobble(true);
  assert.equal(again.retrospectives.view().sendToKobble, true);
});

test("a factory finding that names something of the team's waits; sent by the team, that is taken out", async () => {
  const named = (key: string, title: string, what: string) => ({
    ...finding(key, "factory"),
    title,
    what,
  });
  const w = world({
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
  await w.retrospectives.lookBack();
  assert.deepEqual(
    w.posted.map((post) => post.title),
    ["The verify step has no time limit"],
  );
  const waiting = w.retrospectives
    .view()
    .findings.filter((one) => one.status === "new");
  assert.equal(waiting.length, 5);
  for (const one of waiting) await w.retrospectives.send(one.id, "factory");
  const all = w.posted.map((post) => `${post.title}\n${post.body}`).join("\n");
  for (const leak of [
    /Acme/,
    /Garden Shop/i,
    /\/work\/acme/,
    /garden-shop/,
    /mario@example\.com/,
    /const token/,
    /```/,
    /Evidence/,
  ])
    assert.doesNotMatch(all, leak);
  assert.match(all, /\[taken out\]'s verify hangs/);
});

test("what of a text is the team's, and what is left once it is taken out", () => {
  assert.deepEqual(teamsIn("The verify step hung in the app.", TEAM), []);
  assert.deepEqual(teamsIn("acme's hook, see https://acme.example/x", TEAM), [
    "a name of the company or its products",
    "a web address",
  ]);
  assert.deepEqual(teamsIn("Read ~/notes and C:\\work\\x", TEAM), [
    "a path on this computer",
  ]);
  // A name inside another word is not the name.
  assert.deepEqual(teamsIn("Acmeish tools", TEAM), []);
  assert.equal(
    scrubbed("Mail ops@acme.io from /Users/mario/x about Acme.", TEAM),
    "Mail [taken out] from [taken out] about [taken out].",
  );
});

test("the team's words come from its factory: the company, its products, the project", () => {
  const project = folder("garden");
  const factory = join(project, "factory");
  mkdirSync(join(project, "apps", "shop"), { recursive: true });
  mkdirSync(factory, { recursive: true });
  writeFileSync(
    join(factory, "factory.json"),
    JSON.stringify({
      name: "Acme",
      products: ["apps/shop"],
      brand: { factory: "Acme Works" },
    }),
  );
  writeFileSync(
    join(project, "apps", "shop", "product.json"),
    JSON.stringify({ id: "garden-shop", name: "Garden Shop", kind: "web-app" }),
  );
  const words = teamWordsOf(project, factory);
  for (const name of ["Acme", "Acme Works", "Garden Shop", "garden-shop"])
    assert.ok(words.names.includes(name), name);
  assert.ok(words.names.includes(basename(project)));
  for (const path of [project, "apps/shop", join(project, "apps", "shop")])
    assert.ok(words.paths.includes(path), path);
});
