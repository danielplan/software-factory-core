// Before the builder takes a card from To do: two things the board's rules
// do not see from a card's column, read from its thread, its pull request
// and its branch. A card whose pull request is merged already, or whose work
// is all on main, with nothing asked since, is finished: building it again only merges main into its own
// earlier work. A card the owner's last words say was merged into another
// card is not built here: the builder asks instead of taking it.

import type { PullRequests } from "../../../code-host.ts";
import { changedFiles } from "./checks.ts";
import { type CodeHostCall, directly } from "../../../code-host-calls.ts";
import { branchOf, type Cards } from "../../../cards/cards.ts";
import type { BoardCard } from "./decide.ts";
import type { Note } from "./protocol.ts";
import { readNote } from "./protocol.ts";
import { builtFiles } from "./run-folder.ts";
import { MERGE_ASK, RESOLVE_ASK } from "./pull-requests.ts";
import type { Outcome } from "./walk.ts";

type Guarding = {
  card: BoardCard;
  cards: Pick<Cards, "move">;
  codeHost: Pick<PullRequests, "find">;
  at: {
    build: () => Promise<{
      path: string;
      workOnMain: (branch: string) => Promise<boolean>;
    }>;
  };
  say: (text: string, note: Note) => Promise<void>;
  // Each call to the code host or the board, tried again when GitHub fails
  // for a moment.
  call?: CodeHostCall;
};

// How the card ends before it is taken; null: it is taken.
export async function beforeTaking(tools: Guarding): Promise<Outcome | null> {
  const { card } = tools;
  const said = ownerSince(card.thread);
  const into = mergedInto(said.at(-1)?.body ?? "", card.number);
  if (into !== null)
    return {
      kind: "stop",
      note: "question",
      text: `Your last comment says this card was merged into #${String(into)}, so the builder leaves it. Close it if that card covers it; to build it here after all, say so in a comment and move it to **To do**.`,
    };
  const asked = said.filter(
    (m) => m.body.trim() !== RESOLVE_ASK && m.body.trim() !== MERGE_ASK,
  );
  if (asked.length > 0) return null;
  const call = tools.call ?? directly;
  const why = await finished(tools, call);
  if (why === null) return null;
  await call(() => tools.say(why, "nothing-to-change"));
  await call(() => tools.cards.move(card.number, "done"));
  return { kind: "end", to: "done" };
}

// Why a card with no new request is finished already: its own pull request
// is merged, or (built before) all its work is on main some other way.
async function finished(
  tools: Guarding,
  call: CodeHostCall,
): Promise<string | null> {
  const branch = branchOf(tools.card.number);
  const made = await call(() => tools.codeHost.find(branch));
  if (made?.state === "MERGED")
    return `Its pull request ${made.url} is merged into main already, and nothing was asked on the card since: there is nothing more to build. The card goes to Done.`;
  if (!tools.card.thread.some((m) => readNote(m.body) === "started"))
    return null;
  const copy = await tools.at.build();
  if (!(await call(() => copy.workOnMain(branch)))) return null;
  return `All the work on its branch ${branch} is on main already, and nothing was asked on the card since: there is nothing more to build. The card goes to Done. If something is still missing, say what in a comment and move the card to **To do**.`;
}

// What the owner wrote since the factory's last note on the card (all of
// it when the factory never wrote there).
function ownerSince(thread: BoardCard["thread"]): BoardCard["thread"] {
  const last = thread.findLastIndex((m) => readNote(m.body) !== null);
  return thread.slice(last + 1).filter((m) => readNote(m.body) === null);
}

// "Merged into #12", "folded into #12", "duplicate of #12", "superseded by
// #12": the other card's number, when it is not this one.
const INTO = [
  /\b(?:merged|folded|combined)\b[^#\n]{0,20}?\bin(?:to)?\s+(?:card |issue )?#(\d+)/i,
  /\bduplicate of\s+(?:card |issue )?#(\d+)/i,
  /\bsuperseded by\s+(?:card |issue )?#(\d+)/i,
];

export function mergedInto(words: string, self: number): number | null {
  for (const into of INTO) {
    const found = into.exec(words)?.[1];
    if (found !== undefined && Number(found) !== self) return Number(found);
  }
  return null;
}

// The builder's word that the card's problem no longer happens, or its
// feature is there already, on the newest main: the implement skill's
// first look, before anything is built (#397).
export const ALREADY_DONE = "already-done";

// The card ends without a pull request when the builder found it done
// already and its branch changes nothing; null when the branch has work on
// it, which goes on as built.
export async function doneAlready(
  tools: Guarding & {
    codeHost: Pick<PullRequests, "baseBranch">;
  },
  text: string,
): Promise<Outcome | null> {
  const base = await tools.codeHost.baseBranch();
  const copy = (await tools.at.build()).path;
  const changed = await changedFiles(copy, base);
  if (builtFiles(changed, tools.card.number).length > 0) return null;
  const why = `${text.trim()}\n\nThe builder found nothing to build, so there is no pull request, and the card goes to Done. If it still happens for you, say how in a comment and move the card to **To do**.`;
  await tools.say(why, "nothing-to-change");
  await tools.cards.move(tools.card.number, "done");
  return { kind: "end", to: "done" };
}
