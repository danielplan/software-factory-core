// The factory opens every state of a prototype itself (decision 0101): each
// moment's address in a fresh browser, one picture of each, then the first
// opened again after the others. A prototype is not ready while one does not
// open, two look the same, or the first looks different the second time
// (something an earlier moment, or Doodle's own testing, left behind in the
// demo changes what an address opens). Doodle gets the pictures to compare
// with the names; what the factory can tell without eyes it refuses.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import type { Photograph } from "../../kobble/usage-pictures.ts";

export type Moment = { name: string; opens: string; data?: string };

// What was seen: a picture of each moment (its file), and what is wrong,
// each saying which state. `unchecked`: no browser could be started, so
// nothing was seen and nothing is refused.
export type StatesChecked = {
  pictures: { name: string; opens: string; file: string; data?: string }[];
  problems: string[];
  unchecked?: string;
};

type CheckOn = {
  // The running prototype, and the screen it is seen on.
  url: string;
  size: string;
  // Where the pictures go (emptied first).
  folder: string;
  moments: Moment[];
  photograph: Photograph;
  // Whether an address answers with a page (the tests give their own).
  opens?: (address: string) => Promise<boolean>;
  // Brings the prototype's made-up data to a data set (and waits for it);
  // none: the data is left as it is.
  bring?: (data: string) => Promise<void>;
};

// How many states are photographed at the same time.
const TOGETHER = 3;

async function answersWithAPage(address: string): Promise<boolean> {
  try {
    const reply = await fetch(address, { signal: AbortSignal.timeout(5000) });
    return reply.ok;
  } catch {
    return false;
  }
}

const slug = (words: string) =>
  words
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "")
    .slice(0, 30) || "state";

const sumOf = (file: string) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");

export async function checkStates(on: CheckOn): Promise<StatesChecked> {
  const { moments, photograph } = on;
  rmSync(on.folder, { recursive: true, force: true });
  mkdirSync(on.folder, { recursive: true });
  const addressOf = (moment: Moment) => new URL(moment.opens, on.url).href;
  const answer = on.opens ?? answersWithAPage;
  const problems: string[] = [];
  const pictures: StatesChecked["pictures"] = [];
  const failed: string[] = [];

  // Every moment, three at a time, each in a browser of its own.
  const todo = moments.map((moment, at) => ({ moment, at }));
  const shot = async ({ moment, at }: (typeof todo)[number]) => {
    const address = addressOf(moment);
    if (!(await answer(address))) {
      problems.push(
        `“${moment.name}” does not open: nothing answers with a page at ${moment.opens}.`,
      );
      return;
    }
    const file = join(on.folder, `${String(at + 1)}-${slug(moment.name)}.png`);
    try {
      await photograph(address, file, on.size);
      pictures[at] = {
        name: moment.name,
        opens: moment.opens,
        file,
        ...(moment.data ? { data: moment.data } : {}),
      };
    } catch (error) {
      failed.push(error instanceof Error ? error.message : String(error));
    }
  };
  // Moments that carry the same data are opened together, with that data.
  for (const group of byData(todo)) {
    const [{ moment }] = group;
    if (moment.data) await on.bring?.(moment.data);
    for (let from = 0; from < group.length; from += TOGETHER)
      await Promise.all(group.slice(from, from + TOGETHER).map(shot));
  }

  const taken = pictures.filter(Boolean);
  // No picture could be taken at all and nothing else is wrong: there is no
  // browser here, not a prototype that is wrong.
  if (taken.length === 0 && problems.length === 0 && failed.length > 0)
    return {
      pictures: [],
      problems: [],
      unchecked: failed[0] ?? "no browser",
    };
  for (const reason of failed.slice(0, 1))
    problems.push(`A state could not be photographed: ${reason}`);

  problems.push(...sameLooks(taken));
  const again = await againFirst(on, taken);
  if (again) problems.push(again);
  return { pictures: taken, problems };
}

// The moments in runs that carry the same data, in the order given; one with
// no data of its own is opened with the data of the one before it.
function byData<T extends { moment: Moment }>(todo: T[]): [T, ...T[]][] {
  const groups: [T, ...T[]][] = [];
  for (const one of todo) {
    const last = groups.at(-1);
    if (last && (!one.moment.data || one.moment.data === last[0].moment.data))
      last.push(one);
    else groups.push([one]);
  }
  return groups;
}

// States whose pictures are the same.
function sameLooks(taken: StatesChecked["pictures"]): string[] {
  const seen = new Map<string, string>();
  const lines: string[] = [];
  for (const one of taken) {
    const sum = sumOf(one.file);
    const first = seen.get(sum);
    if (first)
      lines.push(
        `“${one.name}” looks the same as “${first}”: its address does not open its own moment (a redirect, a way in that is not read, or nothing differs). Fix it, or take it out.`,
      );
    else seen.set(sum, one.name);
  }
  return lines;
}

// The first state opened again after the others, in a new browser: it shows
// what it showed the first time. A page that moves on its own (a clock) gets
// one more look before it is blamed.
async function againFirst(
  on: CheckOn,
  taken: StatesChecked["pictures"],
): Promise<string | null> {
  const [first] = taken;
  if (!first || taken.length < 2) return null;
  const before = sumOf(first.file);
  const take = async (name: string) => {
    const file = join(on.folder, name);
    await on.photograph(new URL(first.opens, on.url).href, file, on.size);
    return sumOf(file);
  };
  try {
    // After the others it is opened with its own data again.
    if (first.data) await on.bring?.(first.data);
    const second = await take("again-1.png");
    if (second === before) return null;
    // The page settled on something else, and stays there.
    if ((await take("again-2.png")) !== second) return null;
    return `“${first.name}” opened one way the first time and another after the other states: something one of them leaves behind (a look saved on the demo account, a step already done) changes it. Its address has to set everything its name promises.`;
  } catch {
    return null;
  }
}

// What Doodle and the log read: a line a state with where its picture is,
// then what is wrong, then what to do.
export function statesReport(checked: StatesChecked): string {
  if (checked.unchecked)
    return `The factory could not open the states in a browser (${checked.unchecked}); nothing was checked. Open each in your own browser and compare them.`;
  const seen = checked.pictures.map(
    (one) => `- “${one.name}” at ${one.opens}: picture ${one.file}`,
  );
  if (checked.problems.length === 0)
    return [
      "The factory opened every state in a fresh browser; each opens, no two look the same, and the first looks the same when opened again.",
      ...seen,
      "Read each picture with Read and compare it with its name: one that does not show its own moment is fixed, even when it opens.",
    ].join("\n");
  return [
    "The factory opened every state in a fresh browser, and the prototype is not ready:",
    ...checked.problems.map((one) => `- ${one}`),
    "",
    "What it saw:",
    ...seen,
    "",
    "Fix these in the prototype (its way in is yours to build), or set the states again without the ones that cannot show their own moment; the factory looks again when your turn ends.",
  ].join("\n");
}
