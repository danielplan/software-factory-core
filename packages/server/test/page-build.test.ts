import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { CORE_VERSION } from "@software-factory/core";

import { announcingIn, cacheOf, PageFiles } from "../src/app/page-build.ts";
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
});

const OLD =
  '<script type="module" crossorigin src="/assets/index-old1.js"></script>';
const NEW =
  '<script type="module" crossorigin src="/assets/index-new1.js"></script>';

async function heard(base: string, wanted: string): Promise<string> {
  const stop = new AbortController();
  const events = await fetch(`${base}/api/events`, { signal: stop.signal });
  const reader = events.body?.getReader();
  assert.ok(reader);
  let said = "";
  while (!said.includes(wanted)) {
    const { value, done } = await reader.read();
    if (done) break;
    said += new TextDecoder().decode(value);
  }
  stop.abort();
  return said;
}

test("the page is served with its cache rules, and the stream says its build", async () => {
  const staged = await stage(
    undefined,
    {},
    undefined,
    [],
    undefined,
    false,
    undefined,
    {
      "index.html": NEW,
      "assets/index-new1.js": "new code",
    },
  );
  const page = join(staged.home, "page");
  try {
    const home = await fetch(`${staged.base}/explore/X-1`);
    assert.equal(home.headers.get("cache-control"), "no-cache");
    await home.text();
    const code = await fetch(`${staged.base}/assets/index-new1.js`);
    assert.match(code.headers.get("cache-control") ?? "", /immutable/);
    assert.equal(await code.text(), "new code");
    assert.equal(new PageFiles(page).build(), "/assets/index-new1.js");
    const said = await heard(staged.base, "data: /assets/index-new1.js");
    assert.match(said, /event: page\ndata: \/assets\/index-new1.js/);
  } finally {
    staged.session.close();
    staged.server.close();
  }
});

// An update replaces the page's files before the factory starts again; the
// factory that runs still serves, and announces, the page it started with,
// so an open page never talks to an older server (issue #561).
test("files replaced under a running server do not change the page it serves", async () => {
  const staged = await stage(
    undefined,
    {},
    undefined,
    [],
    undefined,
    false,
    undefined,
    {
      "index.html": OLD,
      "assets/index-old1.js": "old code",
    },
  );
  const page = join(staged.home, "page");
  try {
    writeFileSync(join(page, "index.html"), NEW);
    rmSync(join(page, "assets", "index-old1.js"));
    writeFileSync(join(page, "assets", "index-new1.js"), "new code");
    const home = await fetch(`${staged.base}/explore/X-1`);
    assert.equal(await home.text(), OLD);
    const code = await fetch(`${staged.base}/assets/index-old1.js`);
    assert.equal(await code.text(), "old code");
    const said = await heard(staged.base, "data: /assets/index-old1.js");
    assert.match(said, /data: \/assets\/index-old1.js/);
    assert.doesNotMatch(said, /index-new1/);
  } finally {
    staged.session.close();
    staged.server.close();
  }
});

test("a page built after the server started is served once it is there", async () => {
  const staged = await stage(
    undefined,
    {},
    undefined,
    [],
    undefined,
    false,
    undefined,
    {},
  );
  try {
    const before = await fetch(`${staged.base}/`);
    assert.equal(before.status, 503);
    await before.text();
    writeFileSync(join(staged.home, "page", "index.html"), NEW);
    const after = await fetch(`${staged.base}/`);
    assert.equal(await after.text(), NEW);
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

test("every open page hears that the factory starts again, before it does", async () => {
  const said: string[] = [];
  const options = announcingIn(
    {
      restartFactory: (resume: string[]) => {
        said.push(`restart ${resume.join(",")}`);
        return Promise.resolve();
      },
    },
    (event) => said.push(event),
  );
  await options.restartFactory(["web"]);
  assert.deepEqual(said, ["event: updating\ndata: now\n\n", "restart web"]);
  // No way to start again (the tests): nothing to announce.
  assert.deepEqual(
    announcingIn({}, () => {}),
    {},
  );
});

test("a factory with no built page still says so when the stream connects", async () => {
  const staged = await stage(
    undefined,
    {},
    undefined,
    [],
    undefined,
    false,
    undefined,
    {},
  );
  try {
    const said = await heard(staged.base, "event: page\ndata: \n\n");
    assert.match(said, /event: page\ndata: \n\n/);
  } finally {
    staged.session.close();
    staged.server.close();
  }
});

test("a page that is not built has no build", () => {
  assert.equal(new PageFiles("/no/such/page").build(), null);
});
