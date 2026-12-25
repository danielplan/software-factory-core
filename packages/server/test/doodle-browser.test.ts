// Doodle's browser: one for each exploration, kept between turns, none for
// a turn when it does not start in time, and closed when the extension
// stops; Doodle's turn gets it beside the board's tools.

import assert from "node:assert/strict";
import { test } from "node:test";

import { DoodleBrowsers } from "../src/extensions/explorations/doodle-browser.ts";
import { explorationsFactory } from "./explorations-factory.ts";

function pretendBrowsers() {
  const started: string[] = [];
  const closed: string[] = [];
  const start = () => {
    const url = `http://localhost:${String(started.length + 1)}/mcp`;
    started.push(url);
    return Promise.resolve({
      url,
      close: () => {
        closed.push(url);
      },
    });
  };
  return { started, closed, start };
}

test("an exploration keeps its one browser between turns; another gets its own", async () => {
  const pretend = pretendBrowsers();
  const browsers = new DoodleBrowsers(pretend.start);
  const first = await browsers.forTurn("X-1");
  const again = await browsers.forTurn("X-1");
  const other = await browsers.forTurn("X-2");
  assert.deepEqual(first, {
    name: "browser",
    url: "http://localhost:1/mcp",
    headers: {},
    alwaysLoad: true,
  });
  assert.deepEqual(again, first);
  assert.equal(other?.url, "http://localhost:2/mcp");
  browsers.close();
  assert.deepEqual(new Set(pretend.closed), new Set(pretend.started));
});

test("a browser that does not start leaves the turn without one, and the next turn tries again", async () => {
  let tries = 0;
  const browsers = new DoodleBrowsers(() => {
    tries += 1;
    return Promise.reject(new Error("no npx"));
  });
  assert.equal(await browsers.forTurn("X-1"), null);
  assert.equal(await browsers.forTurn("X-1"), null);
  assert.equal(tries, 2);
});

test("a turn does not wait long for a slow browser; it is there for the next one", async () => {
  let ready = (_: { url: string; close: () => void }) => {};
  const browsers = new DoodleBrowsers(
    () =>
      new Promise((done) => {
        ready = done;
      }),
    { waitMs: 5 },
  );
  assert.equal(await browsers.forTurn("X-1"), null);
  ready({ url: "http://localhost:9/mcp", close: () => {} });
  assert.equal((await browsers.forTurn("X-1"))?.url, "http://localhost:9/mcp");
  browsers.close();
});

test("a quiet exploration's browser closes", async () => {
  const pretend = pretendBrowsers();
  const browsers = new DoodleBrowsers(pretend.start, { quietMs: 5 });
  await browsers.forTurn("X-1");
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(pretend.closed, ["http://localhost:1/mcp"]);
});

test("Doodle's turn refuses to start a prototype that is not on the board; with no browser it reads as before", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        ["run_app", { action: "start", card: "prototype-z", change: "x" }],
      ],
      reply: "I read it in the code.",
    },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "What happens now?" });
    await factory.settled("X-3");
    assert.match(
      factory.answers[0]?.[0] ?? "",
      /prototype-z does not run the app/,
    );
    assert.equal(factory.seen[0]?.alsoMcp, undefined);
  } finally {
    await factory.close();
  }
});
