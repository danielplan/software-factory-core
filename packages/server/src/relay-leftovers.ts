// The GitHub relays an earlier Kobble left running: `gh webhook forward`
// and the gh-webhook extension it starts. One whose Kobble is gone keeps
// forwarding to a port nobody listens on, or, worse, to a port a newer
// Kobble took, which then hears every event twice. Cleared before a
// project's relay starts: a relay for the same repository (or the same
// organisation's board) that this Kobble did not start is stopped when
// its address nobody answers at any more, or when no program started it
// any more (its parent is gone: the system holds it now).

import { basename } from "node:path";

import {
  answers,
  itsOwn,
  listPrograms,
  stopPrograms,
  type Program,
} from "./processes.ts";

// What a relay is for: a repository, or an organisation's board.
export type RelayScope = { repository: string; organisation: boolean };

type Relay = { pid: number; parent: number; scope: string; url: string };

// The program every program without a parent is handed to.
const SYSTEM = 1;

// The relays in a list of programs: gh (webhook forward) or the extension
// it runs (forward), with what they forward and where.
export function relaysIn(programs: Program[]): Relay[] {
  const found: Relay[] = [];
  for (const one of programs) {
    const words = one.command.split(/\s+/);
    const name = basename(words[0] ?? "");
    const at = words.indexOf("forward");
    const forwards =
      at > 0 &&
      (name === "gh-webhook" || (name === "gh" && words[at - 1] === "webhook"));
    const scope = words
      .find((word) => /^--(repo|org)=/.test(word))
      ?.toLowerCase();
    const url = words.find((word) => word.startsWith("--url="))?.slice(6);
    if (forwards && scope && url)
      found.push({ pid: one.pid, parent: one.parent, url, scope });
  }
  return found;
}

// How the scope appears among a relay's arguments.
const scopeOf = (scope: RelayScope): string => {
  const owner = scope.repository.split("/")[0] ?? "";
  return (
    scope.organisation ? `--org=${owner}` : `--repo=${scope.repository}`
  ).toLowerCase();
};

// The relays for this scope that were not started from `own`, and that
// nobody answers for (`answered`) or no program started any more.
export async function staleRelays(
  programs: Program[],
  scope: RelayScope,
  own: Set<number>,
  answered: (url: string) => Promise<boolean>,
): Promise<number[]> {
  const wanted = scopeOf(scope);
  const asked = new Map<string, Promise<boolean>>();
  const stale: number[] = [];
  for (const relay of relaysIn(programs)) {
    if (relay.scope !== wanted || own.has(relay.pid)) continue;
    if (!asked.has(relay.url)) asked.set(relay.url, answered(relay.url));
    if (relay.parent === SYSTEM || !(await asked.get(relay.url)))
      stale.push(relay.pid);
  }
  return stale;
}

// Stops the stale relays for this scope; says how many it stopped.
export async function stopStaleRelays(
  scope: RelayScope,
  pid = process.pid,
): Promise<number> {
  const programs = await listPrograms();
  const stale = await staleRelays(
    programs,
    scope,
    itsOwn(programs, pid),
    answers,
  );
  await stopPrograms(stale);
  return stale.length;
}
