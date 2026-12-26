// Shared by the Expert's tests: wait until something is so, and the chat of
// the first exploration as it is now.

import type { Said } from "@software-factory/core";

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

export const said = async (factory: Factory) =>
  (await factory.settled("X-1")).talk.messages;

export const experts = (messages: Said[]) =>
  messages.filter((one) => one.from === "expert");
