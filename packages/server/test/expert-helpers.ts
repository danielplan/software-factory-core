// Shared by the Expert's tests: a finding, what it answers with, Doodle's
// calls that ask it, and waiting until something is so.

import type { Ask, Said } from "@software-factory/core";

import type { explorationsFactory } from "./explorations-factory.ts";
import { waitTime } from "./waiting.ts";

export type Factory = Awaited<ReturnType<typeof explorationsFactory>>;

export async function until<T>(
  read: () => Promise<T>,
  done: (value: T) => boolean,
) {
  for (const inTime = waitTime(); inTime();) {
    const value = await read();
    if (done(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error("It never got there.");
}

export const GAP = {
  kind: "product" as const,
  title: "The old picture can pass for the new one",
  what: "If a new picture fails, the agent could take the old one for it.",
  todo: "I would say there is no new picture.",
  bolt: "What the agent gets when a new picture fails is open.",
  why: "<p>If nothing changes</p>",
};

export const found = (
  finding?: typeof GAP,
  say?: { title: string; what: string },
) =>
  `\`\`\`json\n${JSON.stringify({ findings: finding ? [finding] : [], say: say ?? null })}\n\`\`\``;

export const answersAsk = (
  finding: string,
): [string, Record<string, unknown>] => [
  "ask",
  {
    kind: "answers",
    finding,
    question: "What should the agent get then?",
    chips: [{ label: "No new picture" }, { label: "The old one" }],
  },
];

export const readyCall = (
  settled?: { finding: string; how: string }[],
): [string, Record<string, unknown>] => [
  "ask",
  {
    kind: "ready",
    lines: ["A picture each time", "A line when it fails"],
    ...(settled ? { settled } : {}),
  },
];

export const lastAsk = (messages: Said[]): Ask | undefined =>
  messages.findLast((one) => one.ask)?.ask;
