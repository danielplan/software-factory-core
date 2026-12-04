// A prototype's history as ideas (decision 0037): the board shows ideas,
// not every change. A small change (a fix, a word, a colour) changes the
// idea the team is on, in place: it counts among the idea's changes. A new
// box only for a new idea, a different answer to compare: two ideas side
// by side, both running, are the prototype's variants. Keeping one drops
// the others; when the one kept is new, the idea it was compared with
// stays behind it on the path. Going back to an older idea is undo: every
// idea after it goes. So the board shows the path the team is on and the
// ideas compared now. Old histories, where every version was a box, read
// the same way: consecutive versions with the same variants are one idea.
// Plain rules, so they are checked; the lane draws them (lane.ts).

import type { HistoryRow } from "./history-rows.ts";

export type Idea = {
  // Where it began and which variant it is: unique on the board.
  id: string;
  // Its variant's letter ("" while there is one way).
  key: string;
  // Its versions, oldest first: the first is where it began, the others
  // its changes.
  rows: [HistoryRow, ...HistoryRow[]];
  // The choice that kept it over the others.
  picked: HistoryRow | null;
};

export type Ideas = {
  // The ideas the team went on from, oldest first.
  path: Idea[];
  // The ideas live now: one, or those compared side by side.
  now: Idea[];
};

type State = Ideas & {
  // While ideas are compared: the one the team was on before.
  base: Idea | null;
};

const keysOf = (row: HistoryRow): string[] => {
  const keys = (row.version.variants ?? []).map((one) => one.key);
  return keys.length > 1 ? keys : [];
};

// The letter of a version with one way, when it has one.
const oneWay = (row: HistoryRow): string =>
  row.version.variants?.[0]?.key ?? row.version.variant ?? "";

const ideaOf = (key: string, row: HistoryRow): Idea => ({
  id: `${row.version.commit ?? row.version.at}:${key}`,
  key,
  rows: [row],
  picked: null,
});

// The history (oldest first) as ideas.
export function ideasOf(history: HistoryRow[]): Ideas {
  const state: State = { path: [], now: [], base: null };
  for (const row of history) {
    if (row.version.kind === "chose") kept(state, row);
    else if (row.number !== null) {
      if (row.version.kind === "back") undone(state, row.version.from);
      if (row.version.kind === "made" && state.now.length > 0) {
        state.path.push(...state.now);
        state.now = [];
      }
      changed(state, row);
    }
  }
  return { path: state.path, now: state.now };
}

// A version on the ideas live now: a change of them, or a new idea (or
// several) beside the one the team is on.
function changed(state: State, row: HistoryRow): void {
  const keys = keysOf(row);
  const { now } = state;
  if (keys.length === 0) {
    const [one] = now;
    if (now.length === 1 && one) one.rows.push(row);
    else if (now.length > 1) kept(state, row, oneWay(row));
    else state.now = [ideaOf(oneWay(row), row)];
    return;
  }
  const [only] = now;
  // The idea the team was on continues as its variant, or as the first.
  if (now.length === 1 && only) {
    state.base = only;
    if (!keys.includes(only.key)) only.key = keys[0] ?? "";
  }
  const before = new Map(state.now.map((one) => [one.key, one]));
  state.now = keys.map((key) => {
    const idea = before.get(key);
    if (!idea) return ideaOf(key, row);
    idea.rows.push(row);
    return idea;
  });
}

// One idea kept over the others: by the team's choice (its note), or by a
// version with one way left. A new idea kept goes on from the one it was
// compared with, which stays on the path.
function kept(state: State, row: HistoryRow, key?: string): void {
  const keep = key ?? row.version.kept?.key;
  const idea = state.now.find((one) => one.key === keep) ?? state.now[0];
  if (!idea) return;
  if (state.base && state.base !== idea) state.path.push(state.base);
  if (row.number === null) idea.picked = row;
  else idea.rows.push(row);
  state.now = [idea];
  state.base = null;
}

// Going back to a version: on an idea of the path, every idea after it
// goes (undo); on an idea live now, nothing moves.
function undone(state: State, commit: string | undefined): void {
  const has = (idea: Idea) =>
    idea.rows.some((row) => row.version.commit === commit);
  if (state.now.some(has)) return;
  const at = state.path.findIndex(has);
  const idea = state.path[at];
  if (!idea) return;
  state.path = state.path.slice(0, at);
  state.now = [idea];
  state.base = null;
}

// How many changes an idea had after it began.
export const changesOf = (idea: Idea): number => idea.rows.length - 1;

// Its newest version.
export const newestOf = (idea: Idea): HistoryRow =>
  idea.rows.at(-1) ?? idea.rows[0];

// What going back to an idea brings back: its newest version on its own,
// not one it was compared on with others (that would bring them back too).
export const backTo = (idea: Idea): HistoryRow =>
  idea.rows.findLast((row) => keysOf(row).length === 0) ?? newestOf(idea);
