import assert from "node:assert/strict";
import { test } from "node:test";

import {
  afterFailedFile,
  onStaleNotice,
  staleNoticeShown,
  watchFailedFiles,
} from "../src/api/stale-build.ts";

// A page left open while Kobble rebuilt itself: a file it asks for later is
// gone, so it reloads once per build, then says Kobble was updated.

test("the first failed file of a build reloads, the next says so", () => {
  assert.equal(afterFailedFile("/assets/index-a.js", null), "reload");
  assert.equal(
    afterFailedFile("/assets/index-a.js", "/assets/index-a.js"),
    "notice",
  );
  // Reloaded from an older build: this is another build, one reload again.
  assert.equal(
    afterFailedFile("/assets/index-b.js", "/assets/index-a.js"),
    "reload",
  );
});

function page(build: string | null, stored: Record<string, string> = {}) {
  const heard: ((event: Event) => void)[] = [];
  const reloads: number[] = [];
  const noticed: number[] = [];
  const stop = onStaleNotice(() => noticed.push(1));
  watchFailedFiles({
    events: {
      addEventListener: (_type, listener) =>
        heard.push(listener as (event: Event) => void),
    },
    storage: {
      getItem: (key) => stored[key] ?? null,
      setItem: (key, value) => {
        stored[key] = value;
      },
    },
    build: () => build,
    reload: () => reloads.push(1),
  });
  const fail = () => {
    const event = new Event("vite:preloadError", { cancelable: true });
    for (const listen of heard) listen(event);
    return event;
  };
  return { fail, reloads, noticed, stop };
}

test("a failed dynamic import reloads once per build id, then shows the notice", () => {
  const tab = {};
  const { fail, reloads, stop } = page("/assets/index-a.js", tab);
  try {
    const first = fail();
    assert.equal(reloads.length, 1);
    assert.equal(first.defaultPrevented, true);
    assert.equal(staleNoticeShown(), false);
  } finally {
    stop();
  }
  // The reload brought the same build, still failing (the tab remembers).
  const again = page("/assets/index-a.js", tab);
  try {
    const second = again.fail();
    assert.equal(again.reloads.length, 0);
    assert.equal(second.defaultPrevented, false);
    assert.equal(again.noticed.length, 1);
    assert.equal(staleNoticeShown(), true);
  } finally {
    again.stop();
  }
});

test("files failing together reload once and show no notice meanwhile", () => {
  const { fail, reloads, noticed, stop } = page("/assets/index-c.js");
  try {
    fail();
    const second = fail();
    assert.equal(reloads.length, 1);
    assert.equal(second.defaultPrevented, true);
    assert.equal(noticed.length, 0);
  } finally {
    stop();
  }
});

test("a tab that cannot remember its reload only says so", () => {
  const heard: ((event: Event) => void)[] = [];
  let reloads = 0;
  watchFailedFiles({
    events: {
      addEventListener: (_type, listener) => heard.push(listener as never),
    },
    storage: {
      getItem: () => {
        throw new Error("no storage");
      },
      setItem: () => undefined,
    },
    build: () => null,
    reload: () => (reloads += 1),
  });
  for (const listen of heard)
    listen(new Event("vite:preloadError", { cancelable: true }));
  assert.equal(reloads, 0);
});
