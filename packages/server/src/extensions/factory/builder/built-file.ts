// What the builder said it built, with its pictures and what it did not
// prove, kept beside the card's run file and committed on its branch
// (`issue-<card>-built.md`), so a job that goes on later, or on another
// computer, opens the pull request with all of it. The factory owns the file
// and writes it whole.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import { headOf } from "../../../push.ts";
import { commitTurn } from "./branches.ts";
import { changedFiles } from "./checks.ts";
import { runsFolderOf } from "./copy-products.ts";
import { keptBlock, readKept } from "./kept-block.ts";
import { PICTURE } from "./pictures.ts";

const BUILT = z.object({
  description: z.string(),
  notProven: z.array(z.string()),
  pictures: z.array(PICTURE),
  // The commit this round's Implement started from.
  since: z.string().optional(),
});

export type Built = z.infer<typeof BUILT>;

export const builtFileName = (card: number) => `issue-${String(card)}-built.md`;

const fileOf = (copy: string, card: number) =>
  join(runsFolderOf(copy), builtFileName(card));

export function readBuilt(copy: string, card: number): Built | null {
  return readKept(fileOf(copy, card), "built", BUILT);
}

function writeBuilt(copy: string, card: number, built: Built): void {
  mkdirSync(runsFolderOf(copy), { recursive: true });
  const page = [
    `# What was built for card #${String(card)}`,
    "The factory writes this file for the pull request. Do not edit it.",
    keptBlock("built", built),
  ];
  writeFileSync(fileOf(copy, card), `${page.join("\n\n")}\n`);
}

// Written and committed on the card's branch; not for a branch that changes
// nothing, which gets no pull request. Keeping it is not building, so a check
// that passed before the factory restarted still stands: the commit
// Implement started from moves along when nothing else did (given back).
export async function keepBuilt(
  tools: {
    card: { number: number; title: string };
    at: { build: () => Promise<{ path: string }> };
    codeHost: { baseBranch: () => Promise<string> };
    onActivity: (line: string) => void;
  },
  built: Built,
  builtFrom: string | undefined,
): Promise<string | undefined> {
  const copy = (await tools.at.build()).path;
  const base = await tools.codeHost.baseBranch();
  if ((await changedFiles(copy, base)).length === 0) return builtFrom;
  const before = await headOf(copy);
  writeBuilt(copy, tools.card.number, built);
  await commitTurn(copy, tools.card, tools.onActivity);
  return before === builtFrom ? await headOf(copy) : builtFrom;
}
