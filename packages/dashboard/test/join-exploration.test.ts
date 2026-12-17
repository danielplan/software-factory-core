import assert from "node:assert/strict";
import { test } from "node:test";

import {
  joinExploration,
  onJoinExploration,
} from "../src/lib/join-exploration.ts";

// A page starts an exploration (New exploration, Explore on a signal or a
// waiting idea) and Sprocket's window takes it in, as a chat.

test("the window hears which exploration joined it", () => {
  Object.assign(globalThis, { window: new EventTarget() });
  const heard: string[] = [];
  const stop = onJoinExploration((id) => heard.push(id));
  joinExploration("X-7");
  stop();
  joinExploration("X-8");
  assert.deepEqual(heard, ["X-7"]);
});
