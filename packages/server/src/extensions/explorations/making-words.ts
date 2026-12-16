// What is said about building a prototype: its commit, why Doodle stopped
// and where its work is, when the team cannot open it, Doodle's last words,
// and what Doodle is told of the prototypes it builds and those that do not
// start.

import type { Board } from "@software-factory/core";

type Made = Extract<Board["things"][number], { kind: "prototype" }>;

// Why Doodle's turn stopped, and where its work is.
export function stopped(
  error: string | undefined,
  branch: string,
  unshared: string | null,
): string {
  return [
    `Doodle stopped: ${error ?? "Claude Code stopped"}. What it did so far is on ${branch}.`,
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

// The version's commit: which prototype, made or what was changed, and
// Doodle's last words.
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
        `(Prototypes that do not start now, each with what its start printed:\n${troubles.join("\n\n")}\nWhen it matters for what the team asks, say in plain words what is wrong (no code, no log lines), and offer to fix it (prototype, start again, then build).)`,
      ]
    : [];
}

// What Doodle is told of situations at each turn: every exploration has a
// made-up world, so its guide's "The made-up world" applies, except for a
// product whose project names situations for the prototype's own demo. A
// product with no situations of its own has a world Doodle makes from the
// product's data (`make_world`), then adds the states it finds.
export function situationsNote(situations: {
  kind: "world" | "own";
  names: { key: string }[];
  blank: boolean;
}): string {
  const { kind } = situations;
  const names = situations.names.map((one) => one.key);
  const guide = '"The made-up world" of your guide';
  if (kind === "world" && situations.blank)
    return [
      `(Situations: this product has no made-up world yet, and ${guide} applies:`,
      "make it now with `make_world`, from the product's own data, before you build a prototype,",
      "offering only the general states this change handles;",
      "then add the states you find while thinking the idea through with `add_state`.)",
    ].join(" ");
  if (kind === "world")
    return [
      `(Situations: this exploration has a made-up world, so ${guide} applies.`,
      `The team can switch the prototype between its states: ${names.join(", ")}.`,
      "A data set shows on the frame only when you name it in `data` of the `states` action, because this feature looks different with it:",
      "after you add them, open each and compare it with the everyday one; `drop_state` one that looks the same.)",
    ].join(" ");
  return [
    "(Situations: this product has no made-up world to change;",
    "its prototype has its own demo, which the team can switch to",
    `${names.join(", ")}. ${guide} does not apply,`,
    "and you cannot change that data. It shows on the frame only when you name it in `data` of the `states` action,",
    "because this feature looks different with it (a list, a dashboard); otherwise the team sees the feature's own states.)",
  ].join(" ");
}
