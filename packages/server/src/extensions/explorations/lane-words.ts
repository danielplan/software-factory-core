// A prototype's ideas on the board, in the short words Doodle and the
// Expert read (decision 0037). The board shows ideas, not every change: a
// small change counts on the idea the team is on; a new idea is made
// beside it and both run, compared side by side; keeping one drops the
// others, and a new one kept goes on from the one it was compared with;
// going back to an older idea drops every idea after it, like undo. Old
// histories read the same way. The page draws the same rules (ideas.ts).

import { type Numbered, numbered } from "./history.ts";
import type { Made } from "./versions.ts";

type Idea = { key: string; name: string; versions: Numbered[] };

type Walk = { path: Idea[]; now: Idea[]; was: Idea | null };

const waysOf = (one: Numbered) => one.version.variants ?? [];

function named(one: Numbered, key: string): string {
  const way = waysOf(one).find((it) => it.key === key);
  return way ? `${key} · ${way.name}` : (one.version.name ?? one.version.what);
}

// A choice, or a version with one way left: the idea kept.
function keep(walk: Walk, key: string | undefined, one: Numbered | null) {
  const idea = walk.now.find((it) => it.key === key) ?? walk.now[0];
  if (!idea) return;
  if (walk.was && walk.was !== idea) walk.path.push(walk.was);
  if (one) idea.versions.push(one);
  walk.now = [idea];
  walk.was = null;
}

// Going back: to an idea on the path, the ideas after it go.
function back(walk: Walk, commit: string | undefined) {
  const has = (idea: Idea) =>
    idea.versions.some((it) => it.version.commit === commit);
  if (walk.now.some(has)) return;
  const at = walk.path.findIndex(has);
  const idea = walk.path[at];
  if (!idea) return;
  walk.path = walk.path.slice(0, at);
  walk.now = [idea];
  walk.was = null;
}

// A version with one way: a change of the idea live, or the one kept of
// those compared, or the first idea.
function oneWay(walk: Walk, one: Numbered) {
  const key = waysOf(one)[0]?.key ?? one.version.variant ?? "";
  if (walk.now.length > 1) keep(walk, key, one);
  else if (walk.now[0]) walk.now[0].versions.push(one);
  else walk.now = [{ key, name: named(one, key), versions: [one] }];
}

// A version on the ideas live: a change, or new ideas beside them.
function step(walk: Walk, one: Numbered) {
  const keys = waysOf(one).map((it) => it.key);
  if (keys.length < 2) {
    oneWay(walk, one);
    return;
  }
  const lone = walk.now.length === 1 ? walk.now[0] : undefined;
  if (lone) {
    walk.was = lone;
    if (!keys.includes(lone.key)) lone.key = keys[0] ?? "";
  }
  const had = new Map(walk.now.map((idea) => [idea.key, idea]));
  walk.now = keys.map((key) => {
    const idea = had.get(key) ?? { key, name: "", versions: [] };
    idea.versions.push(one);
    idea.name = named(one, key);
    return idea;
  });
}

export function ideasOf(made: Made): { path: Idea[]; now: Idea[] } {
  const walk: Walk = { path: [], now: [], was: null };
  for (const one of numbered(made)) {
    const { kind } = one.version;
    if (kind === "chose") keep(walk, one.version.kept?.key, null);
    else if (one.number !== null) {
      if (kind === "back") back(walk, one.version.from);
      step(walk, one);
    }
  }
  return { path: walk.path, now: walk.now };
}

const line = (idea: Idea) => {
  const changes = idea.versions.length - 1;
  return `${idea.name} (${String(changes)} ${changes === 1 ? "change" : "changes"}, now version ${String(idea.versions.at(-1)?.number)})`;
};

export function laneWords(made: Made): string {
  const { path, now } = ideasOf(made);
  if (now.length === 0) return "";
  const went = path.map((idea, at) => `    ${String(at + 1)}. ${line(idea)}`);
  const live =
    now.length > 1
      ? `    now compared side by side, each running, the team keeps one ("Choose this one") and the others go: ${now.map(line).join("; ")}`
      : `    now: ${line(now[0] ?? { key: "", name: "", versions: [] })}, running`;
  return [
    "; ideas on the board (a small change counts on its idea; going back to an older idea drops the ideas after it):",
    ...went,
    live,
  ].join("\n");
}
