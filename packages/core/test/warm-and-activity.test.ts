import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { PassThrough } from "node:stream";
import { test } from "node:test";

import {
  agentEnv,
  claudeArgs,
  describeEvent,
  WarmClaude,
} from "../src/index.ts";
import { endGroup } from "../src/agents/warm.ts";
import { base, pretendClaude } from "./pretend-claude.ts";

// Claude Code kept open between turns, and its events as plain lines.

test("one Claude Code process answers every turn of a conversation, streaming the words", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  const texts: string[] = [];
  const first = await warm.run({
    ...base,
    prompt: "Hello",
    session: { id: "s-1", resume: false },
    onText: (t) => texts.push(t),
  });
  assert.deepEqual(first, { ok: true, text: "Sure, number 1", session: "s-1" });
  assert.deepEqual(texts, ["Sure, ", "Sure, number ", "Sure, number 1 "]);
  const second = await warm.run({
    ...base,
    prompt: "And now?",
    session: { id: "s-1", resume: true },
  });
  assert.equal(second.text, "Sure, number 2");
  assert.equal(pretend.started.length, 1);
  const { args, cwd, turns } = pretend.started[0]!;
  assert.deepEqual(turns, ["Hello", "And now?"]);
  assert.equal(cwd, "/work/setup");
  for (const option of [
    "--input-format",
    "stream-json",
    "--include-partial-messages",
    "--model",
    "sonnet",
    "--session-id",
    "s-1",
  ])
    assert.ok(args.includes(option), `missing ${option}`);
  assert.ok(args.includes("Edit"), "read-only: Edit is not allowed");
  warm.stop();
});

test("a message told in the middle of a turn joins that turn; with no turn it is not taken", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start, followMs: 5 });
  assert.equal(warm.tell("s-1", "also blue"), false);
  const turn = warm.run({
    ...base,
    prompt: "Make it (hold)",
    session: { id: "s-1", resume: false },
  });
  assert.equal(warm.tell("s-1", "also blue"), true);
  assert.equal((await turn).text, "Sure, number 2");
  assert.deepEqual(pretend.started[0]?.turns, ["Make it (hold)", "also blue"]);
  assert.equal(warm.tell("s-1", "and green"), false);
  warm.stop();
});

// A pretend Claude Code that answers each message in a turn of its own,
// as the real one does when its answer has only words: an "init", the
// words, a result.
function apartClaude() {
  const start = () => {
    const stdin = new PassThrough();
    const stdout = new PassThrough();
    const child = Object.assign(new EventEmitter(), {
      stdin,
      stdout,
      stderr: new PassThrough(),
      kill() {
        stdout.end();
        setImmediate(() => child.emit("close", null));
        return true;
      },
    });
    const send = (event: object) => stdout.write(`${JSON.stringify(event)}\n`);
    let buffer = "";
    const queue: string[] = [];
    let answering = false;
    const answerNext = () => {
      const next = queue.shift();
      if (next === undefined) {
        answering = false;
        return;
      }
      answering = true;
      send({ type: "system", subtype: "init" });
      setTimeout(() => {
        send({ type: "result", result: `About ${next}.` });
        answerNext();
      }, 20);
    };
    stdin.on("data", (chunk: Buffer) => {
      buffer += chunk.toString();
      for (let at; (at = buffer.indexOf("\n")) !== -1;) {
        const turn = JSON.parse(buffer.slice(0, at)) as {
          message: { content: string };
        };
        buffer = buffer.slice(at + 1);
        queue.push(turn.message.content);
        if (!answering) answerNext();
      }
    });
    return child;
  };
  return { start };
}

test("a message Claude Code answers in a turn of its own is still part of this turn's answer", async () => {
  const warm = new WarmClaude("claude", {
    start: apartClaude().start,
    followMs: 200,
  });
  const turn = warm.run({
    ...base,
    prompt: "the sea",
    session: { id: "s-1", resume: false },
  });
  assert.equal(warm.tell("s-1", "the sky"), true);
  assert.equal((await turn).text, "About the sea.\n\nAbout the sky.");
  const alone = await warm.run({
    ...base,
    prompt: "the moon",
    session: { id: "s-1", resume: true },
  });
  assert.equal(alone.text, "About the moon.");
  warm.stop();
});

test("a stopped turn ends without an answer; the next turn goes on with the conversation", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  assert.equal(warm.interrupt("s-1"), false);
  const turn = warm.run({
    ...base,
    prompt: "Make it (hold)",
    session: { id: "s-1", resume: false },
  });
  assert.equal(warm.interrupt("s-1"), true);
  assert.equal((await turn).ok, false);
  assert.equal(warm.interrupt("s-1"), false);
  const next = await warm.run({
    ...base,
    prompt: "Another way",
    session: { id: "s-1", resume: true },
  });
  assert.equal(next.ok, true);
  assert.equal(pretend.started.length, 2);
  warm.stop();
});

test("it says whether any conversation is in a turn, so a new Kobble waits for it", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  assert.equal(warm.working(), false);
  const answered = await warm.run({
    ...base,
    prompt: "Quick",
    session: { id: "s-1", resume: false },
  });
  assert.equal(answered.ok, true);
  // Open between turns, but in none.
  assert.equal(warm.working(), false);
  const turn = warm.run({
    ...base,
    prompt: "Make it (hold)",
    session: { id: "s-2", resume: false },
  });
  assert.equal(warm.working(), true);
  warm.interrupt("s-2");
  await turn;
  assert.equal(warm.working(), false);
  warm.stop();
});

test("each conversation has its own process; a stopped one starts again and continues", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  await warm.run({ ...base, prompt: "A", session: { id: "a", resume: false } });
  await warm.run({ ...base, prompt: "B", session: { id: "b", resume: false } });
  assert.equal(pretend.started.length, 2);

  const lost = await warm.run({
    ...base,
    prompt: "(stop)",
    session: { id: "a", resume: true },
  });
  assert.equal(lost.ok, false);
  const again = await warm.run({
    ...base,
    prompt: "Still there?",
    session: { id: "a", resume: true },
  });
  assert.equal(again.ok, true);
  assert.equal(pretend.started.length, 3);
  const restarted = pretend.started[2]!.args;
  assert.equal(restarted[restarted.indexOf("--resume") + 1], "a");
  warm.stop();
});

test("a conversation closes after a while without turns", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start, idleMs: 20 });
  await warm.run({ ...base, prompt: "A", session: { id: "a", resume: false } });
  await new Promise((resolve) => setTimeout(resolve, 60));
  await warm.run({ ...base, prompt: "B", session: { id: "a", resume: true } });
  assert.equal(pretend.started.length, 2);
  warm.stop();
});

// A one-off run (a quick look, a judge, a test's day) has no next turn: its
// Claude Code is not kept waiting for one, so no process outlives the run.
test("a one-off run closes its Claude Code as soon as it answers", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  const kept = { ...base, prompt: "A", session: { id: "a", resume: false } };
  assert.equal((await warm.run(kept)).ok, true);
  const once = { ...base, prompt: "B", session: { id: "b", resume: false } };
  assert.equal((await warm.run({ ...once, once: true })).ok, true);
  assert.deepEqual(
    pretend.started.map((one) => one.killed),
    [false, true],
  );
  warm.stop();
  assert.equal(pretend.started[0]!.killed, true);
});

const workspace = "C:\\work\\build";

function toolUse(name: string, input: Record<string, unknown>) {
  return {
    type: "assistant",
    message: { content: [{ type: "tool_use", name, input }] },
  };
}

test("tool calls become short plain descriptions with paths relative to the working copy", () => {
  assert.deepEqual(
    describeEvent(
      toolUse("Read", {
        file_path: "C:\\work\\build\\shop\\src\\Home.tsx",
      }),
      workspace,
    ),
    ["Reading shop/src/Home.tsx"],
  );
  assert.deepEqual(
    describeEvent(
      toolUse("Edit", { file_path: "C:/work/build/orders/src/a.ts" }),
      workspace,
    ),
    ["Editing orders/src/a.ts"],
  );
  assert.deepEqual(
    describeEvent(
      toolUse("Bash", {
        command: "npm run verify",
        description: "Run all checks",
      }),
      workspace,
    ),
    ["Running: Run all checks"],
  );
  assert.deepEqual(
    describeEvent(
      toolUse("mcp__plugin_playwright_playwright__browser_take_screenshot", {}),
      workspace,
    ),
    ["In the browser: take screenshot"],
  );
  assert.deepEqual(
    describeEvent(toolUse("mcp__board__add_note", {}), workspace),
    ["Using add note (board)"],
  );
  // What a tool worked on goes with it: its title, question or text.
  assert.deepEqual(
    describeEvent(
      toolUse("mcp__setup__draw", {
        title: "The thank-you page",
        madeUp: true,
      }),
      workspace,
    ),
    ["Using draw (setup): The thank-you page"],
  );
  // Without a description, the kind of command and what it works on,
  // never the command itself; a "cd" in front only says where it runs.
  for (const [command, words] of [
    [
      "node --experimental-strip-types --test packages/server/test/a.test.ts",
      "Running the tests: a.test.ts",
    ],
    ["npm test", "Running the tests"],
    ["cd /tmp/copy && git status", "Working with git: status"],
    [
      "cd /work/copies/build; git diff main...proto/X-5-e -- packages",
      "Working with git: diff main...proto/X-5-e",
    ],
    [
      "cd /work/copies/build; sed -n 1,80p packages/server/src/github.ts; grep -n x src/signals.ts",
      "Looking through: github.ts, signals.ts",
    ],
    ["cd /work/copies/build; ls", "Looking through files"],
    ["npx eslint src/a.tsx src/b.ts", "Checking the code's style: a.tsx, b.ts"],
    ["npm run build -w @software-factory/dashboard", "Building: dashboard"],
    ["npm ci", "Installing packages"],
    ["make something", "Running a command"],
  ])
    assert.deepEqual(describeEvent(toolUse("Bash", { command }), workspace), [
      words,
    ]);
  assert.deepEqual(
    describeEvent(toolUse("Grep", { pattern: "OrderCard" }), workspace),
    ["Searching for “OrderCard”"],
  );
});

test("Claude's own words are shown shortened, and the final result is reported", () => {
  const long = "a".repeat(300);
  const [line] = describeEvent(
    { type: "assistant", message: { content: [{ type: "text", text: long }] } },
    workspace,
  );
  assert.ok(line && line.length <= 161);
  assert.deepEqual(
    describeEvent(
      {
        type: "result",
        subtype: "success",
        is_error: false,
        duration_ms: 125000,
      },
      workspace,
    ),
    ["Finished in 2 min 5 s"],
  );
  assert.deepEqual(
    describeEvent({ type: "system", subtype: "init" }, workspace),
    ["Getting started"],
  );
  assert.deepEqual(describeEvent({ type: "user" }, workspace), []);
});

test("extra tools can be denied, and instructions last the whole conversation", () => {
  const args = claudeArgs({
    cwd: "/work",
    prompt: "",
    readOnly: true,
    onActivity: () => {},
    deny: ["Read(**/.env*)"],
    instructions: "Be brief.",
  });
  assert.ok(args.includes("Read(**/.env*)"));
  const file = args[args.indexOf("--append-system-prompt-file") + 1] ?? "";
  assert.equal(readFileSync(file, "utf8"), "Be brief.");
  assert.ok(!args.includes("Be brief."));
});

test("long instructions stay out of the command, which Windows keeps under 32,767 characters", () => {
  const guide = "Think it through with the team. ".repeat(2000);
  const args = claudeArgs({
    cwd: "/work",
    prompt: "",
    readOnly: false,
    onActivity: () => {},
    instructions: guide,
  });
  assert.ok(args.join(" ").length < 4000);
  const file = args[args.indexOf("--append-system-prompt-file") + 1] ?? "";
  assert.equal(readFileSync(file, "utf8"), guide);
  // The same instructions, the same file: every turn finds it unchanged.
  const again = claudeArgs({
    cwd: "/work",
    prompt: "",
    readOnly: false,
    onActivity: () => {},
    instructions: guide,
  });
  assert.equal(again[again.indexOf("--append-system-prompt-file") + 1], file);
});

test("while Claude thinks before its words, the activity says so once", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  const activity: string[] = [];
  const texts: string[] = [];
  const done = await warm.run({
    ...base,
    effort: "high",
    prompt: "Plan it (think)",
    session: { id: "s-9", resume: false },
    onActivity: (line) => activity.push(line),
    onText: (t) => texts.push(t),
  });
  assert.equal(done.text, "Sure, number 1");
  assert.deepEqual(
    activity.filter((line) => line === "Thinking it through"),
    ["Thinking it through"],
  );
  assert.equal(texts.at(-1), "Sure, number 1 ");
  const { args } = pretend.started[0]!;
  assert.equal(args[args.indexOf("--effort") + 1], "high");
  warm.stop();
});

// A background command ending woke the conversation after its turn was
// answered: the agent went on in a copy the next step already worked in.
test("a conversation that starts answering with no turn asked is closed", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  const done = await warm.run({
    ...base,
    prompt: "A",
    session: { id: "a", resume: false },
  });
  assert.equal(done.ok, true);
  assert.equal(pretend.started[0]!.killed, false);
  pretend.wake(0);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(pretend.started[0]!.killed, true);
  warm.stop();
});

test("factory agents run without background tasks", () => {
  const env = agentEnv({ PATH: "/bin" });
  assert.equal(env.CLAUDE_CODE_DISABLE_BACKGROUND_TASKS, "1");
  assert.equal(env.PATH, "/bin");
});

// Issue #406: a builder's session went on working after its answer, while
// the next step already ran in its copy.
test("a conversation that goes on working after its answer, with no turn asked, is closed", async () => {
  const pretend = pretendClaude();
  const warm = new WarmClaude("claude", { start: pretend.start });
  await warm.run({ ...base, prompt: "A", session: { id: "a", resume: false } });
  assert.equal(pretend.started[0]!.killed, false);
  pretend.work(0);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(pretend.started[0]!.killed, true);
  warm.stop();
});

test("closing Claude Code ends what it started too: its whole process group", async (t) => {
  if (process.platform === "win32") {
    t.skip("no process groups");
    return;
  }
  const shell = spawn("/bin/sh", ["-c", "sleep 30 & echo $!; wait"], {
    detached: true,
  });
  const sleeping = await new Promise<number>((resolve) => {
    shell.stdout.once("data", (chunk: Buffer) => {
      resolve(Number(chunk.toString().trim()));
    });
  });
  const closed = new Promise((resolve) => shell.on("close", resolve));
  assert.equal(endGroup(shell), true);
  await closed;
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.throws(() => process.kill(sleeping, 0));
});
