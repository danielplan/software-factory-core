// What a card or a try-out may say of a signal: its words, where it came
// from, and the moment of a test it was found in.

import {
  type KobbleSignal,
  type PersonaTest,
  reproText,
} from "@software-factory/core";

// Where a test found it: how to reproduce it, when it was recorded (the
// exact values, what the app answered); else what the persona did,
// expected and said there.
export function momentOf(
  signal: KobbleSignal,
  test: PersonaTest | null,
): string {
  const step = signal.step;
  if (!step) return "";
  if (signal.repro) return reproText(signal.repro);
  const moment = test?.steps[step.number - 1];
  return [
    `Where it happened (test ${step.test}, moment ${String(step.number)}):`,
    `- They did: ${step.did}`,
    ...(moment
      ? [
          `- They expected: ${moment.expected}`,
          ...(moment.note ? [`- They said: ${moment.note}`] : []),
        ]
      : []),
  ].join("\n");
}

// What a card may say a signal said. An interview's signal says Sieve's
// summary and that it is from an interview: never the person's words, and
// no name.
export function cardWords(signal: KobbleSignal): string {
  return signal.source === "interview"
    ? (signal.summary ?? "Something came up in an interview.")
    : signal.text;
}

// Where a card says a signal comes from.
export function cardSource(signal: KobbleSignal): string {
  if (signal.source === "interview") return "an interview";
  return signal.source === "app" ? "the app" : signal.source;
}

// A signal, and the test it came from when a test found it.
export type Heard = { signal: KobbleSignal; test: PersonaTest | null };
