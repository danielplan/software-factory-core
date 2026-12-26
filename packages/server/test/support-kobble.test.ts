import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { githubCodeHost } from "../src/extensions/github/code-host.ts";
import type { Kind, Post } from "../src/feedback/board.ts";
import { feedbackRoutes } from "../src/feedback/routes.ts";
import type { Cli } from "../src/github-cli.ts";
import { pretendClaude } from "./pretend-claude.ts";
import { report, type ReportBoard } from "../src/feedback/report.ts";
import type { TeamWords } from "../src/feedback/team-words.ts";
import type { Press } from "../src/kobble/support-buttons.ts";
import { sendToKobble } from "../src/kobble/support-kobble.ts";

// Sprocket sends what is wrong with Kobble itself to Kobble's feedback board:
// a post with its kind and mark, a 👍 on a post that says the same, nothing
// of the team's in it, and a question first when the team switched sending
// off.

const WORDS: TeamWords = {
  names: ["Acme", "Garden Shop"],
  paths: ["/Users/ana/acme"],
};

const post = (
  number: number,
  title: string,
  more: Partial<Post> = {},
): Post => ({
  number,
  kind: "bug",
  title,
  body: "",
  thumbs: 1,
  state: "sent",
  at: "2026-12-01T10:00:00Z",
  url: `https://example.test/${String(number)}`,
  by: "someone",
  ...more,
});

// A board with these posts, remembering what was sent and thumbed.
function boardWith(posts: Post[]) {
  const sent: { kind: Kind; title: string; body: string }[] = [];
  const thumbed: number[] = [];
  const board: ReportBoard = {
    posts: () => Promise.resolve(posts),
    send: (kind, title, body) => {
      sent.push({ kind, title, body });
      return Promise.resolve(post(90, title, { kind, body }));
    },
    thumb: (number) => {
      thumbed.push(number);
      return Promise.resolve();
    },
  };
  return { board, sent, thumbed };
}

test("a report is a post with its kind, what happened and what was expected, and Kobble's version", async () => {
  const { board, sent, thumbed } = boardWith([
    post(5, "The dark look is wrong"),
  ]);
  const done = await report(board, WORDS, "1.2.3", {
    kind: "bug",
    title: "A step passes when it should fail",
    what: "The check step shows green although its command exited with an error.",
    expected: "The step turns red.",
  });
  assert.equal(done.thumbed, false);
  assert.equal(done.number, 90);
  assert.deepEqual(thumbed, []);
  assert.equal(sent.length, 1);
  const [one] = sent;
  assert.ok(one);
  assert.equal(one.kind, "bug");
  assert.equal(one.title, "A step passes when it should fail");
  assert.match(one.body, /exited with an error/);
  assert.match(one.body, /\*\*Expected:\*\* The step turns red\./);
  assert.match(one.body, /on Kobble 1\.2\.3\. Sent by Sprocket\./);
});

test("a post that says the same gets a 👍 instead of a second post", async () => {
  const { board, sent, thumbed } = boardWith([
    post(5, "The dark look is wrong"),
    post(6, "A check step passes when its command fails"),
    post(7, "A check step passes when its command fails", { state: "done" }),
  ]);
  const done = await report(board, WORDS, "1.2.3", {
    kind: "bug",
    title: "Check step passes although its command fails",
    what: "It is green.",
    expected: "",
  });
  assert.deepEqual(thumbed, [6]);
  assert.deepEqual(sent, []);
  assert.equal(done.thumbed, true);
  assert.equal(done.number, 6);
  assert.equal(done.url, "https://example.test/6");
});

test("what is the team's or a secret is taken out before anything is sent", async () => {
  const { board, sent } = boardWith([]);
  const done = await report(board, WORDS, "1.2.3", {
    kind: "wish",
    title: "Garden Shop's page is slow",
    what: "On Acme's board, /Users/ana/acme/app fails with token=abcd1234 for ana@acme.test; see https://acme.test/x.\n```\nconst x = 1;\n```",
    expected: "Works, key sk-abcdefghijklmnop.",
  });
  const [one] = sent;
  assert.ok(one);
  const said = `${one.title}\n${one.body}`;
  for (const leak of [
    "Garden Shop",
    "Acme",
    "/Users/ana",
    "abcd1234",
    "ana@acme.test",
    "https://acme.test",
    "const x",
    "sk-abcdef",
  ])
    assert.ok(!said.includes(leak), leak);
  assert.match(said, /\[taken out\]/);
  assert.equal(done.takenOut, true);
});

function pressing(on: boolean | null) {
  const pressed: { route: string; body: unknown }[] = [];
  const press: Press = (route, body) => {
    pressed.push({ route, body });
    if (route === "GET /api/kobble/looking-back")
      return on === null
        ? Promise.reject(new Error("not there"))
        : Promise.resolve({ sendToKobble: on });
    return Promise.resolve({
      number: 90,
      url: "https://example.test/90",
      title: "T",
      thumbed: false,
      takenOut: false,
    });
  };
  return { press, pressed };
}

const input = {
  kind: "bug" as const,
  title: "A button does the wrong thing",
  what: "Stop stops the wrong part.",
  expected: "",
};

test("Sprocket sends on its own only while sending is on, and says where", async () => {
  const unknown = pressing(null);
  const held = await sendToKobble(unknown.press).run({
    ...input,
    asked: false,
  });
  assert.match(held.said, /switched off/);
  {
    const { press, pressed } = pressing(true);
    const done = await sendToKobble(press).run({ ...input, asked: false });
    assert.match(done.said, /Sent to Kobble as #90/);
    assert.match(done.said, /https:\/\/example\.test\/90/);
    assert.equal(pressed.at(-1)?.route, "POST /api/feedback/report");
  }
});

test("with sending off, Sprocket asks first, and sends once the person asked or said yes", async () => {
  const { press, pressed } = pressing(false);
  const hand = sendToKobble(press);
  const held = await hand.run({ ...input, asked: false });
  assert.match(held.said, /switched off/);
  assert.ok(!pressed.some((one) => one.route.startsWith("POST")));
  const sent = await hand.run({ ...input, asked: true });
  assert.match(sent.said, /Sent to Kobble as #90/);
  assert.ok(pressed.some((one) => one.route === "POST /api/feedback/report"));
});

test("a 👍 on a post already there is said as such", async () => {
  const press: Press = (route) =>
    Promise.resolve(
      route.startsWith("GET")
        ? { sendToKobble: true }
        : {
            number: 6,
            url: "https://example.test/6",
            title: "Same thing",
            thumbed: true,
            takenOut: true,
          },
    );
  const done = await sendToKobble(press).run({ ...input, asked: true });
  assert.match(done.said, /already on the board as #6/);
  assert.match(done.said, /👍/);
  assert.match(done.said, /taken out/);
});

test("the report route reads the board, then posts on the core's repository with the mark and Kobble's version", async () => {
  const project = mkdtempSync(join(tmpdir(), "report-"));
  try {
    mkdirSync(join(project, "factory"));
    const asked: string[][] = [];
    const cli: Cli = {
      run: (args) => {
        asked.push(args);
        const out = args.includes("--method")
          ? {
              number: 91,
              title: "x",
              body: "",
              state: "open",
              created_at: "2026-12-01T10:00:00Z",
              html_url: "https://example.test/91",
              user: { login: "me" },
              labels: [],
              reactions: { "+1": 0 },
            }
          : [];
        return Promise.resolve({ code: 0, out: JSON.stringify(out), err: "" });
      },
      start: () => ({ answer: () => undefined, done: Promise.resolve(0) }),
    };
    const { routes } = feedbackRoutes({
      project,
      hosts: { github: (repository) => githubCodeHost(cli, repository) },
      claude: pretendClaude([]).claude,
      signals: () => null,
      personas: () => null,
      changed: () => undefined,
      onSignals: () => undefined,
      source: "github:acme/software-factory-core",
    });
    const route = routes["POST /api/feedback/report"];
    assert.ok(route);
    const done = (await route(
      {
        kind: "bug",
        title: "Stop stops the wrong part",
        what: "Pressed Stop with key sk-abcdefghijklmnop.",
      },
      new URL("https://localhost/"),
    )) as { number: number; takenOut: boolean };
    assert.equal(done.number, 91);
    assert.equal(done.takenOut, true);
    const opened = asked.find((args) => args.includes("--method"));
    assert.ok(opened);
    assert.ok(opened.includes("repos/acme/software-factory-core/issues"));
    assert.ok(opened.includes("labels[]=bug"));
    const body = opened.find((one) => one.startsWith("body=")) ?? "";
    assert.ok(!body.includes("sk-abcdef"));
    assert.match(body, /Sent with Kobble feedback · bug/);
    await assert.rejects(
      async () =>
        route({ kind: "praise", title: "x", what: "y" }, new URL("https://l/")),
      { message: /bug or a wish/ },
    );
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test("a long title is cut, and that is not something taken out", async () => {
  const { board, sent } = boardWith([]);
  const done = await report(board, WORDS, "1.2.3", {
    kind: "bug",
    title: "A very long title ".repeat(20),
    what: "It is long.",
    expected: "",
  });
  assert.equal(sent[0]?.title.length, 200);
  assert.equal(done.takenOut, false);
});
