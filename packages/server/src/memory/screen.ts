// What never leaves this computer with the memory: the names Kobble knows
// from signals, interviews and personas (asked of the plugs that own them), email and street addresses, and
// keys. A file that holds one is not shared until it is taken out.

import { holdsEmail, holdsSecret } from "../feedback/team-words.ts";
import type { PersonasPlug } from "../plugs/personas.ts";
import type { SignalsPlug } from "../plugs/signals.ts";

// "12 Baker Street", "Hauptstraße 5", "Via Roma 12".
const STREETS = [
  /\b\d{1,5}[a-z]? (?:\p{Lu}[\p{L}'-]{1,30} )?\p{Lu}[\p{L}'-]{1,30} (?:Street|Road|Rd\b|Avenue|Lane|Drive|Boulevard|Square)/u,
  /\p{L}(?:straße|strasse|gasse|platz|allee) ?\d{1,4}/u,
  /\b(?:Via|Viale|Piazza|Corso) (?:\p{Lu}[\p{L}']{1,30} )?\p{Lu}[\p{L}']{1,30},? \d{1,4}\b/u,
];

// Words before a colon that label a line of a transcript and name nobody.
const LABELS = new Set(
  "interviewer speaker question answer me you we team note notes summary goal problem host guest customer user client date time topic title idea next action".split(
    " ",
  ),
);

const NAME = String.raw`\p{Lu}\p{Ll}+(?: \p{Lu}[\p{Ll}'-]+)?`;
const SPEAKER = new RegExp(`^\\s*(${NAME})\\s*:`, "gmu");
const WITH = new RegExp(`\\b(?:with|mit|con) (${NAME})`, "gu");

function speakersIn(title: string, text: string): string[] {
  return [
    ...[...text.matchAll(SPEAKER)].map((one) => one[1] ?? ""),
    ...[...title.matchAll(WITH)].map((one) => one[1] ?? ""),
  ];
}

function read<T>(all: () => T[]): T[] {
  try {
    return all();
  } catch {
    return [];
  }
}

// The names of people the team's records know.
export function namesIn(
  signals: SignalsPlug | null,
  personas: PersonasPlug | null,
): string[] {
  const names = [
    ...read(() => personas?.all() ?? []).map((one) => one.name),
    ...read(() => signals?.all() ?? []).flatMap((one) =>
      one.customer ? [one.customer] : [],
    ),
    ...read(() => signals?.interviews() ?? []).flatMap((one) =>
      speakersIn(one.title, one.text),
    ),
  ];
  // A full name is also known by its first.
  return [...new Set(names.flatMap((name) => [name, name.split(" ")[0] ?? ""]))]
    .map((name) => name.trim())
    .filter((name) => name.length >= 3 && !LABELS.has(name.toLowerCase()));
}

const named = (text: string, name: string): boolean =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`,
    "u",
  ).test(text);

// Why this text stays on this computer, in words that do not repeat what was
// found; null when it may be shared.
export function privateIn(text: string, names: string[]): string | null {
  if (holdsSecret(text)) return "a key or password";
  if (holdsEmail(text)) return "an email address";
  if (STREETS.some((street) => street.test(text))) return "a street address";
  if (names.some((name) => named(text, name))) return "a person's name";
  return null;
}
