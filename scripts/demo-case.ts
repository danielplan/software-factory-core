// `npm run demo:case -- <name>`: sets up a case to try in this copy's demo,
// the one beside it that the demo server or `npm run acme` made. With no
// name, or an unknown one, it lists the cases.

import { basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { Refused } from "../packages/server/src/refused.ts";
import { CASES } from "./demo-case/cases.ts";
import { type Mark, readMark } from "./demo-case/demo.ts";
import { makeCase } from "./demo-case/make.ts";

const repo = dirname(dirname(fileURLToPath(import.meta.url)));

const say = (line: string) => process.stdout.write(`${line}\n`);

function list(): void {
  say("Cases to try: npm run demo:case -- <name>");
  const wide = Math.max(...CASES.map((one) => one.name.length));
  for (const one of CASES) say(`  ${one.name.padEnd(wide)}  ${one.about}`);
}

// Asks the running demo to read its board now; false when none answers.
async function shown({ url, project }: Mark): Promise<boolean> {
  if (!url) return false;
  const address = new URL("/api/work/refresh", url);
  if (project) address.searchParams.set("project", project);
  try {
    const answer = await fetch(address, {
      method: "POST",
      headers: { "x-software-factory": "1" },
      signal: AbortSignal.timeout(20_000),
    });
    return answer.ok;
  } catch {
    return false;
  }
}

// The demo of this copy: the one whose Kobble answers, when there are two.
async function demoHere(): Promise<{ folder: string; mark: Mark } | null> {
  const found = [`${repo}-demo-server`, `${repo}-demo`].flatMap((folder) => {
    const mark = readMark(folder);
    return mark ? [{ folder, mark }] : [];
  });
  for (const one of found) if (await shown(one.mark)) return one;
  return found[0] ?? null;
}

async function main(name: string | undefined): Promise<number> {
  if (!name || !CASES.some((one) => one.name === name)) {
    if (name) say(`There is no case “${name}”.`);
    list();
    return name ? 1 : 0;
  }
  const demo = await demoHere();
  if (!demo) {
    say(
      `There is no demo beside ${basename(repo)}, so nothing was changed. Start one first: \`npm run acme\`.`,
    );
    return 1;
  }
  const { number, title, stage, movedMain } = await makeCase(demo.folder, name);
  const column = stage === "review" ? "Review" : "Building";
  const made = `Made #${String(number)} “${title}”: in ${column} on the demo's Factory page`;
  if (await shown(demo.mark)) {
    say(`${made}, ${demo.mark.url ?? ""}factory`);
  } else {
    say(
      `${made}. No demo answered, so it shows when one is running on ${demo.folder}.`,
    );
  }
  if (movedMain)
    say(
      "Main has new work now: Merge sends a card made before this one back to To do, to bring it in first.",
    );
  return 0;
}

try {
  process.exitCode = await main(process.argv[2]);
} catch (error) {
  if (!(error instanceof Refused)) throw error;
  say(error.message);
  process.exitCode = 1;
}
