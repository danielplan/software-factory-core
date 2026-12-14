// Makes a recording of a real agent run for the tests to replay (decision
// 0083). Start Kobble's own factory with FACTORY_RECORD=<folder>, let an
// agent (Doodle, the Expert, the support kobold) do its turn, then:
//
//   npm run record -- <folder> <name>
//
// writes packages/server/test/recorded/<name>.json with the tool calls it
// really made, one turn for the calls close together. It refuses when
// anything in them looks private (an address, a key, a folder in a person's
// home): the recordings go into a public repository.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { whyPrivate } from "../packages/server/src/record-calls.ts";

const [folder, name] = process.argv.slice(2);
if (!folder || !name || !/^[a-z][a-z0-9-]*$/.test(name)) {
  process.stderr.write("Usage: npm run record -- <folder> <name>\n");
  process.exit(2);
}

type Line = {
  at: string;
  agent: string;
  tool: string;
  arguments: Record<string, unknown>;
};
const lines = readFileSync(join(folder, "calls.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line) as Line);
if (lines.length === 0) {
  process.stderr.write("No tool call was recorded there.\n");
  process.exit(1);
}

// A new turn when the next call comes more than 30 seconds after the last.
const turns: { calls: [string, Record<string, unknown>][]; reply: string }[] =
  [];
let last = 0;
for (const line of lines) {
  const at = Date.parse(line.at);
  if (turns.length === 0 || at - last > 30_000)
    turns.push({ calls: [], reply: "Done." });
  turns.at(-1)?.calls.push([line.tool, line.arguments]);
  last = at;
}
const recording = {
  origin: "recorded",
  agent: lines[0]?.agent ?? "",
  turns,
};
const text = `${JSON.stringify(recording, null, 2)}\n`;
const why = whyPrivate(text);
if (why) {
  process.stderr.write(
    `Not kept: it holds ${why}. Take it out of the run and record again.\n`,
  );
  process.exit(1);
}
const file = join("packages", "server", "test", "recorded", `${name}.json`);
writeFileSync(file, text);
process.stdout.write(`Recorded ${String(turns.length)} turn(s) in ${file}.\n`);
