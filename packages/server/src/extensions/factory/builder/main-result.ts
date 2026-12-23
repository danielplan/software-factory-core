// What a check says on main, kept once for every card built on this
// computer: one file per main commit and check in the computer's temporary
// folder (the same place the checks' turn is kept). The first card that needs
// an answer claims it and runs the check; the others wait for the file
// instead of running the same check themselves. A claim is a file (job-claims.ts),
// taken over when the process that made it is gone.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { claimFile } from "./job-claims.ts";

// The tests keep theirs in a folder of their own (KOBBLE_MAIN_CHECKS).
const folderOf = () =>
  process.env.KOBBLE_MAIN_CHECKS ?? join(tmpdir(), "kobble-main-checks");
const POLL_MS = 1_000;

// What main said to one check, as much as the cards need.
export type MainResult = {
  ok: boolean;
  // The files the failure names; what a card's failure is compared with.
  files: string[];
  // What the check said (its failing lines and last lines).
  shown: string;
  // The card that tells the owner main fails it, when one was filed or found.
  card?: number;
};

export type Wait = { folder?: string; pollMs?: number; onWait?: () => void };

// The answer for this commit and check: the kept one, else the one made by
// `make` (run by this caller alone, however many ask at once). Never throws
// for what is stored; `make` failing gives its claim back and throws.
export async function mainResultOf(
  commit: string,
  check: string,
  make: () => Promise<MainResult>,
  wait: Wait = {},
): Promise<MainResult> {
  const folder = wait.folder ?? folderOf();
  const stem = join(folder, `${commit}-${slug(check)}`);
  await mkdir(folder, { recursive: true });
  let waited = false;
  for (;;) {
    const kept = await read(`${stem}.json`);
    if (kept) return kept;
    const claim = claimFile(`${stem}.claim`);
    if (claim) {
      try {
        const made = await make();
        await writeFile(`${stem}.json`, JSON.stringify(made));
        return made;
      } finally {
        claim.release();
      }
    }
    if (!waited) wait.onWait?.();
    waited = true;
    await new Promise((done) => setTimeout(done, wait.pollMs ?? POLL_MS));
  }
}

const slug = (name: string) => name.replace(/[^A-Za-z0-9._-]+/g, "_");

async function read(file: string): Promise<MainResult | null> {
  const text = await readFile(file, "utf8").catch(() => null);
  if (text === null) return null;
  try {
    return JSON.parse(text) as MainResult;
  } catch {
    return null;
  }
}
