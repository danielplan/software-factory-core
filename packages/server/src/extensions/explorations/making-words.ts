// What is said about making a prototype: what the maker is asked, its
// commit, why the kobold stopped and where its work is, when the team
// cannot open it, the kobold's last words, and the question an option
// answers.

import type { Board, Exploration } from "@software-factory/core";

import { CARRY_ON } from "./cut-off.ts";
import type { ChangeStart } from "./prototypes.ts";

type Made = Extract<Board["things"][number], { kind: "prototype" }>;

// Why the kobold stopped making it, and where its work is.
export function stopped(
  error: string | undefined,
  branch: string,
  unshared: string | null,
): string {
  return [
    `The kobold stopped: ${error ?? "Claude Code stopped"}. What it did so far is on ${branch}.`,
    unshared,
  ]
    .filter(Boolean)
    .join(" ");
}

// What the board says of a prototype the team cannot open; none when it was
// pushed.
export function notShared(why: string | null): string | null {
  return why
    ? `Only on this computer: it could not be shared with the team (${why}).`
    : null;
}

// The kobold's last words: the last paragraph of its answer, whole when it
// fits, else cut where a line or a sentence ends, never inside a word or a
// bold pair.
export function lastWords(text: string, most = 1500): string {
  const paragraphs = text.trim().split(/\n\s*\n/);
  return cutCleanly((paragraphs.at(-1) ?? "").trim(), most);
}

function cutCleanly(text: string, most: number): string {
  if (text.length <= most) return text;
  const head = text.slice(0, most);
  const kept = head.slice(0, cutAt(head)).trimEnd();
  // A bold pair the cut opened and never closed would show its stars.
  const open = (kept.match(/\*\*/g) ?? []).length % 2 === 1;
  return `${open ? kept.slice(0, kept.lastIndexOf("**")).trimEnd() : kept} …`;
}

// Where to cut: at a line's end in the second half, else after a sentence,
// else at any line's end, else before the last word.
function cutAt(head: string): number {
  const line = head.lastIndexOf("\n");
  if (line > head.length / 2) return line;
  const sentence = Math.max(
    head.lastIndexOf(". "),
    head.lastIndexOf("! "),
    head.lastIndexOf("? "),
  );
  if (sentence > 0) return sentence + 1;
  if (line > 0) return line;
  const space = head.lastIndexOf(" ");
  return space > 0 ? space : head.length;
}

// The question of the choice an option belongs to.
export function questionOf(board: Board, key: string): string {
  for (const thing of board.things)
    if (thing.kind === "choice" && thing.options.some((one) => one.key === key))
      return thing.title;
  return "not on the board";
}

// Who builds it: Doodle itself, the kobold who plans with the team. Its
// last words show in the chat as Doodle's, so they are in the first person.
const VOICE =
  'You are Doodle, the kobold who plans this with the team, now building it yourself. Your last words show in the chat as yours: write them in the first person ("I made the orders page open on the late ones …"), never about someone else building it.';

// What the maker is asked: to make the prototype, or to change it as the
// team asked, with the idea, the question and the code maps. A change in
// the conversation the maker had for it (`continued`) is only the change:
// the maker knows the rest, and the prompt stays short.
export function askFor(
  exploration: Exploration,
  board: Board,
  made: Made,
  more: {
    change: string | undefined;
    resumed?: boolean;
    maps: string;
    start?: string;
    // What went wrong when it last started, when it does not start now.
    notStarting?: string;
    // The maker's own conversation goes on.
    continued?: boolean;
    // Where the project keeps the demo every prototype starts from.
    demo?: string;
  },
): string {
  const { key, branch } = made;
  const known = Boolean(more.change && more.continued);
  return [
    more.resumed ? CARRY_ON : "",
    more.change
      ? `Change prototype ${key} of the exploration “${exploration.title}”, as the explore skill says, in this copy of the code (on the branch ${branch}, where it is already made). The change: ${more.change}. Keep what works; change what is asked.`
      : `Make prototype ${key} of the exploration “${exploration.title}”, as the explore skill says, in this copy of the code (on the branch ${branch}).`,
    known ? "" : VOICE,
    known ? "" : `The idea, in the team's words: ${exploration.idea}`,
    known ? "" : `The question it answers: ${questionOf(board, key)}`,
    known ? "" : `This prototype: ${made.name}. ${made.difference}`,
    variantsWords(made),
    more.start
      ? `Where to start, from what you already read of the code while planning it with the team: go straight to these places, without reading around them again.\n${more.start}`
      : "",
    more.notStarting
      ? `It does not start now: ${more.notStarting}\nFix that too, as part of this, so it starts again.`
      : "",
    known ? "" : demoWords(more.demo),
    known ? "" : more.maps,
  ]
    .filter(Boolean)
    .join("\n\n");
}

// Where what the change needs goes: into the demo every prototype starts
// from, when the project keeps one, so the next prototype has it too.
function demoWords(demo: string | undefined): string {
  return demo
    ? `Every prototype starts from the demo kept in \`${demo}\`. When the change needs a part of the app set up or made-up rows that the demo lacks, add them there (in this copy), so this prototype shows them and the next one starts with them; the build carries them. Only what the change needs, made up and saying so.`
    : "";
}

// A prototype's variants, all in this one copy, and how the one shown is
// chosen: outside the app, by the page address.
function variantsWords(made: Made): string {
  const variants = made.variants ?? [];
  if (variants.length < 2) return "";
  return [
    "Its variants, all in this one copy of the code:",
    ...variants.map((one) => `- ${one.key}. ${one.name}: ${one.difference}`),
    `Which one shows is chosen outside the app, by the page address: \`?variant=${variants[0]?.key ?? "A"}\` (the first one without it). Read it from the address and keep it there: every move inside the app carries \`?variant=\` (and \`?state=\`) along, so a reload comes back on the same variant. Never keep it in sessionStorage or localStorage: the board's frames share one tab and one address, so the variants would mix. Nothing in the app shows or switches the variants. Share everything that is the same; only where the variants differ does the code ask which one shows.`,
  ].join("\n");
}

// The version's commit: which prototype, made or what was changed, and the
// kobold's last words.
export function commitWords(
  exploration: string,
  made: Made,
  change: string | undefined,
  answer: string,
): string {
  const title = change
    ? `Prototype ${made.key} of ${exploration}, changed: ${change}`
    : `Prototype ${made.key} of ${exploration}: ${made.name}`;
  return [title, lastWords(answer)].filter(Boolean).join("\n\n");
}

// What Doodle is told once it has started building: its own build message
// in the chat shows what it does and when it is done, and the chat waits
// meanwhile, so Doodle says in one line what it builds and roughly how long
// it takes.
export const HANDED_OVER =
  "You are building it now, yourself, in its own copy of the code: your build message in the chat shows what you do, a clock, and says when it is ready. The chat waits until it is ready: the team cannot write meanwhile. Say in one line what you are building and roughly how long it takes: about 30 s for a small change (a word, a colour, a button moved), a few minutes for a new screen or flow, and end your answer there: no question while you build. Do not say now that it is done or what it shows: your build message does, once it is ready.";

// What the kobold is told of a change it asked for.
export const CHANGE_WORDS: Record<ChangeStart, (prototype: string) => string> =
  {
    now: (p) => `You are changing prototype ${p}. ${HANDED_OVER}`,
    waits: (p) =>
      `You are still building prototype ${p}: the change is next in line and starts by itself once that build is done (your build message in the chat shows it waiting). Say so in one line.`,
    inLine: (p) =>
      `You are building another prototype of this exploration right now, and you build one at a time: prototype ${p} is next in line and starts by itself once that one is ready. Say so in one line, with no question.`,
    afterTest: (p) =>
      `A persona is testing prototype ${p} right now: the change waits and starts by itself once the test is done, so it is not changed under them. Say so.`,
  };

// What the kobold is told when making a variant, or digging deeper, does not
// start now (it waits for another build or a persona's test); nothing when
// it does.
export function notNowWords(start: ChangeStart, prototype: string): string {
  return start === "now" ? "" : CHANGE_WORDS[start](prototype);
}

// What the kobold is told when making a prototype or a variant starts.
export function startedWords(start: ChangeStart, prototype: string): string {
  return notNowWords(start, prototype) || HANDED_OVER;
}

// The line the kobold reads with its turn about the prototypes being made
// now, or nothing when none is.
export function makingNow(making: string[]): string[] {
  return making.length > 0
    ? ["", `(Prototypes you are building now: ${making.join("; ")}.)`]
    : [];
}

// The prototypes that do not start now, with what went wrong: Doodle says
// it in plain words and offers to fix it.
export function notStartingNow(troubles: string[]): string[] {
  return troubles.length > 0
    ? [
        "",
        `(Prototypes that do not start now, each with what its start printed:\n${troubles.join("\n\n")}\nWhen it matters for what the team asks, say in plain words what is wrong (no code, no log lines), and offer to fix it (change_prototype).)`,
      ]
    : [];
}
