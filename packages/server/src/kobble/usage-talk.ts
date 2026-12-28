// What was said in an exploration, for the usage log: each line once, as soon
// as it is said (also while Doodle still answers), each quick question shown,
// and what became of a point of the Expert's. What the log has already is
// remembered by content, not by place: the talk is reordered while a turn
// runs. Pure, so the rules have tests.

import type { Said } from "@software-factory/core";

import type { UsageEvent } from "./usage-log.ts";

export type Heard = {
  said: Map<string, number>;
  asks: Set<string>;
  points: Map<string, string>;
};

// The words without the marks of the steps kept among them.
const words = (message: Said) =>
  message.text.replaceAll(/<!-- step: [^>]*? -->/g, "").trim();

const keyOf = (message: Said) =>
  [message.from, message.point?.id ?? "", words(message)].join("\n");

// Nothing to write yet: an answer that so far is only its steps.
const silent = (message: Said) =>
  !words(message) && !message.pictures && !message.ask && !message.sending;

export function heardIn(messages: Said[]): Heard {
  const heard: Heard = {
    said: new Map(),
    asks: new Set(),
    points: new Map(),
  };
  talkEvents(heard, messages);
  return heard;
}

// What of these messages the log does not have yet, and remembered as had.
// `whole`: they are the whole talk as saved, so a line taken back is
// forgotten (said again, it is logged again).
export function talkEvents(
  heard: Heard,
  messages: Said[],
  whole = false,
): UsageEvent[] {
  const count = new Map<string, number>();
  const events: UsageEvent[] = [];
  for (const message of messages) {
    if (silent(message)) continue;
    const key = keyOf(message);
    const nth = (count.get(key) ?? 0) + 1;
    count.set(key, nth);
    if (nth > (heard.said.get(key) ?? 0)) events.push(saidEvent(message));
    events.push(...askEvents(heard, message), ...pointEvents(heard, message));
  }
  remember(heard, count, whole);
  return events;
}

function remember(
  heard: Heard,
  count: Map<string, number>,
  whole: boolean,
): void {
  if (whole) heard.said.clear();
  for (const [key, nth] of count)
    heard.said.set(key, Math.max(nth, heard.said.get(key) ?? 0));
}

function saidEvent(message: Said): UsageEvent {
  const { from, text, point, question, pictures, reply, sending, note } =
    message;
  return {
    event: `${from}-said`,
    text,
    ...(point ? { point } : {}),
    ...(question ? { question } : {}),
    ...(pictures ? { pictures } : {}),
    ...(reply ? { reply } : {}),
    ...(sending ? { sending } : {}),
    ...(note ? { note } : {}),
  };
}

function askEvents(heard: Heard, { ask }: Said): UsageEvent[] {
  if (!ask || heard.asks.has(ask.id)) return [];
  heard.asks.add(ask.id);
  return [{ event: "ask-shown", ask }];
}

function pointEvents(heard: Heard, { point }: Said): UsageEvent[] {
  if (!point) return [];
  const before = heard.points.get(point.id);
  heard.points.set(point.id, point.state);
  if (before === undefined || before === point.state) return [];
  return [
    {
      event: "point-state",
      point: point.id,
      state: point.state,
      ...(point.work ? { work: point.work } : {}),
    },
  ];
}
