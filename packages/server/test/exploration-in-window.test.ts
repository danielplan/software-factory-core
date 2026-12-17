import assert from "node:assert/strict";
import { test } from "node:test";

import { inEnvironment } from "./environment.ts";
import { pretendClaude } from "./pretend-claude.ts";

// An exploration a page started (New exploration, Explore on a signal) is
// planned in Sprocket's window: Doodle hears where the team is, takes its
// first look in the window's words, and hears the canvas again once the
// team is on it.

type Page = { talk: { writing: unknown; messages: unknown[] } };

async function idle(
  read: <T>(path: string) => Promise<T>,
  id: string,
): Promise<Page> {
  let page = await read<Page>(`/api/kobble/exploration?id=${id}`);
  while (page.talk.writing !== null) {
    await new Promise((done) => setTimeout(done, 10));
    page = await read<Page>(`/api/kobble/exploration?id=${id}`);
  }
  return page;
}

test("in the window, Doodle starts from the window's words and knows where the team is", async () => {
  const pretend = pretendClaude([{ calls: [], reply: "What matters most?" }]);
  const env = await inEnvironment(pretend.claude);
  try {
    const joined = await env.press("/api/kobble/explorations/in-window", {
      id: "X-3",
    });
    assert.equal(joined.status, 200);
    await idle(env.read, "X-3");
    assert.match(
      pretend.seen[0]?.prompt ?? "",
      /start this exploration in Sprocket's window/,
    );
    assert.match(pretend.seen[0]?.instructions ?? "", /in Sprocket's window/);
  } finally {
    await env.close();
  }
});

test("opened on its canvas, Doodle hears the canvas again", async () => {
  const pretend = pretendClaude([{ calls: [], reply: "Here." }]);
  const env = await inEnvironment(pretend.claude);
  try {
    await env.press("/api/kobble/explorations/in-window", { id: "X-3" });
    await env.press("/api/kobble/explorations/on-canvas", { id: "X-3" });
    await env.press("/api/kobble/explorations/say", {
      id: "X-3",
      text: "Go on",
      attached: [],
    });
    await idle(env.read, "X-3");
    const last = pretend.seen.at(-1);
    assert.match(last?.instructions ?? "", /They are on the canvas/);
  } finally {
    await env.close();
  }
});
