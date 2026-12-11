import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { CORE_VERSION } from "@software-factory/core";

import { cacheOf, pageBuild } from "../src/app/page-build.ts";
import { stage } from "./stage.ts";

// After a factory update the browser never keeps the old page: index.html
// is asked for again each time, the hashed files are kept for good, and
// the stream of changes says which build is served, so an open page on an
// older one reloads itself (decision 0039).

test("index.html is asked for again; the hashed files are kept for good", () => {
  const page = "/factory/page";
  assert.equal(cacheOf(page, join(page, "index.html")), "no-cache");
  assert.equal(cacheOf(page, join(page, "favicon.svg")), "no-cache");
  assert.match(cacheOf(page, join(page, "assets", "index-a1.js")), /immutable/);
  assert.equal(pageBuild(null), null);
});

test("the page is served with its cache rules, and the stream says its build", async () => {
  const staged = await stage();
  const page = join(staged.home, "page");
  writeFileSync(
    join(page, "index.html"),
    '<script type="module" crossorigin src="/assets/index-new1.js"></script>',
  );
  mkdirSync(join(page, "assets"));
  writeFileSync(join(page, "assets", "index-new1.js"), "");
  try {
    const home = await fetch(`${staged.base}/explore/X-1`);
    assert.equal(home.headers.get("cache-control"), "no-cache");
    await home.text();
    const code = await fetch(`${staged.base}/assets/index-new1.js`);
    assert.match(code.headers.get("cache-control") ?? "", /immutable/);
    await code.text();
    assert.equal(pageBuild(page), "/assets/index-new1.js");

    const stop = new AbortController();
    const events = await fetch(`${staged.base}/api/events`, {
      signal: stop.signal,
    });
    const reader = events.body?.getReader();
    assert.ok(reader);
    let said = "";
    while (!said.includes("data: /assets/index-new1.js")) {
      const { value, done } = await reader.read();
      if (done) break;
      said += new TextDecoder().decode(value);
    }
    assert.match(said, /event: page\ndata: \/assets\/index-new1.js/);
    stop.abort();
  } finally {
    staged.session.close();
    staged.server.close();
  }
});

// A page of another Kobble than the server's can then say the factory
// needs to start again, instead of "cannot read" (issue #403).
test("every answer of the API says which Kobble the server runs", async () => {
  const staged = await stage();
  try {
    const answer = await fetch(`${staged.base}/api/state`);
    await answer.text();
    assert.equal(answer.headers.get("x-kobble-core"), CORE_VERSION);
  } finally {
    staged.session.close();
    staged.server.close();
  }
});
