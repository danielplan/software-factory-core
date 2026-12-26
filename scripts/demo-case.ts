// `npm run demo:case -- <name>`: sets up a case to try in this copy's demo,
// the one beside it that the demo server or `npm run acme` made: a card, a
// pretended failure, or a real GitHub project. `-- end` ends the failures and
// the GitHub run and takes the interrupted cards away. With no name, or an
// unknown one, it lists the cases.

import { basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { realCli } from "../packages/server/src/github-cli.ts";
import { Refused } from "../packages/server/src/refused.ts";
import { CASES } from "./demo-case/cases.ts";
import { type Mark, readMark } from "./demo-case/demo.ts";
import { endInterrupted, makeCase } from "./demo-case/make.ts";
import { endPretending, FAILURES, pretend } from "./demo-case/pretend.ts";
import {
  clearRealGitHub,
  connectRealGitHub,
  NAMED,
  type RealGitHub,
} from "./demo-case/real-github.ts";

const repo = dirname(dirname(fileURLToPath(import.meta.url)));

const say = (line: string) => process.stdout.write(`${line}\n`);

function list(): void {
  say("Cases to try: npm run demo:case -- <name>");
  const cases = [...CASES, ...FAILURES, ...MORE];
  const wide = Math.max(...cases.map((one) => one.name.length));
  for (const one of cases) say(`  ${one.name.padEnd(wide)}  ${one.about}`);
}

const MORE = [
  {
    name: "real-github",
    about:
      "the demo connected to the real GitHub project this computer's settings name",
  },
  { name: "end", about: "ends the failures and the GitHub run" },
];

const real: RealGitHub = {
  cli: realCli(),
  settings: NAMED,
  remote: (repository) => `https://github.com/${repository}.git`,
};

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

async function card(
  demo: { folder: string; mark: Mark },
  name: string,
): Promise<void> {
  const { number, title, stage } = await makeCase(demo.folder, name);
  const column = stage === "review" ? "Review" : "Building";
  const made = `Made #${String(number)} “${title}”: in ${column} on the demo's Factory page`;
  if (await shown(demo.mark)) {
    say(`${made}, ${demo.mark.url ?? ""}factory`);
  } else {
    say(
      `${made}. No demo answered, so it shows when one is running on ${demo.folder}.`,
    );
  }
}

async function end({ folder, mark }: { folder: string; mark: Mark }) {
  const said = [
    endPretending(folder)
      ? "Ended the pretended failure: a card waiting for it carries on at the time it names, or sooner with Carry on now."
      : null,
    await clearRealGitHub(folder, real),
  ];
  const numbers = await endInterrupted(folder).catch((error: unknown) => {
    // A demo on GitHub holds no cards of its own.
    if (error instanceof Refused) return [];
    throw error;
  });
  if (numbers.length > 0)
    said.push(`Took away #${numbers.join(", #")}, cut off in the middle.`);
  const done = said.filter(Boolean);
  say(done.length > 0 ? done.join(" ") : "Nothing was on, nothing to end.");
  await shown(mark);
}

async function main(name?: string, asked?: string): Promise<number> {
  const failure = FAILURES.find((one) => one.name === name);
  const known = [...CASES, ...FAILURES, ...MORE].some(
    (one) => one.name === name,
  );
  if (!name || !known) {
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
  if (name === "end") await end(demo);
  else if (name === "real-github") {
    say(await connectRealGitHub(demo.folder, real, asked));
    await shown(demo.mark);
  } else if (failure) {
    pretend(demo.folder, failure);
    say(
      `On: ${failure.about}. ${failure.then} End it with \`npm run demo:case -- end\`.`,
    );
  } else await card(demo, name);
  return 0;
}

try {
  process.exitCode = await main(process.argv[2], process.argv[3]);
} catch (error) {
  if (!(error instanceof Refused)) throw error;
  say(error.message);
  process.exitCode = 1;
}
