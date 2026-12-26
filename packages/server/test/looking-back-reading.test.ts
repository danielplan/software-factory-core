import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { test } from "node:test";

import { readFindings } from "../src/extensions/factory/looking-back/look-back.ts";
import { scrubbed, teamsIn, teamWordsOf } from "../src/feedback/team-words.ts";
import {
  sessionDigest,
  sleptIn,
} from "../src/extensions/factory/looking-back/traces.ts";
import { at, folder, TEAM } from "./looking-back-world.ts";

// What looking back reads: a run's trace as a digest (the long calls, the
// errors, what was done again and again, the computer's sleep), the kobold's
// answer, and the team's own words.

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
