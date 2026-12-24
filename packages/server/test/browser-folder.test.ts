// Where the browser a kobold uses runs, and where it writes its files.

import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { turnBrowser } from "../src/extensions/factory/builder/copy-products.ts";
import {
  browserFolder,
  browserOptions,
  type BrowserWish,
  ownFilesIn,
  withOwnFolder,
} from "../src/kobble/browser.ts";

test("the browser runs in the folder its named files are saved in (the builder's copy, a test's pictures)", () => {
  assert.equal(browserFolder({}), undefined);
  assert.equal(browserFolder({ saveIn: "/copies/build-1" }), "/copies/build-1");
  assert.equal(browserFolder({ shots: "/runs/7/shots" }), "/runs/7/shots");
});

test("a browser asked for without a folder runs in a temporary one, never in the project", () => {
  const made = withOwnFolder({}, () => "/made/factory-browser-1");
  assert.deepEqual(made, {
    wish: { saveIn: "/made/factory-browser-1" },
    own: "/made/factory-browser-1",
  });
  const real = withOwnFolder({});
  assert.ok(real.own?.startsWith(tmpdir()));
  if (real.own) rmSync(real.own, { recursive: true, force: true });
  const shots = { shots: "/runs/7/shots" };
  assert.deepEqual(withOwnFolder(shots), { wish: shots, own: null });
  const copy = { saveIn: "/copies/build-1" };
  assert.deepEqual(withOwnFolder(copy), { wish: copy, own: null });
});

test("the builder's browser writes its unnamed files to the copy's scratch folder, not the project's top", () => {
  const copy = mkdtempSync(join(tmpdir(), "copy-"));
  assert.equal(ownFilesIn(copy), copy);
  mkdirSync(join(copy, "factory"));
  assert.deepEqual(browserOptions({ saveIn: copy }), [
    "--output-dir",
    join(copy, "factory", "scratch", "browser"),
  ]);
  assert.equal(browserFolder({ saveIn: copy }), copy);
  rmSync(copy, { recursive: true, force: true });
});

test("the browser keeps a test's pictures in its folder, in the persona's language and time zone", () => {
  assert.deepEqual(browserOptions({}), []);
  assert.deepEqual(browserOptions({ saveIn: "/copies/build-1" }), [
    "--output-dir",
    "/copies/build-1",
  ]);
  const shots = mkdtempSync(join(tmpdir(), "shots-"));
  const watch = join(shots, "watch-requests.js");
  assert.deepEqual(browserOptions({ shots }), [
    "--output-dir",
    shots,
    "--init-script",
    watch,
  ]);
  assert.ok(readFileSync(watch, "utf8").includes("[kobble:request]"));
  const config = join(shots, "browser.json");
  assert.equal(existsSync(config), false);
  assert.deepEqual(
    browserOptions({ shots, locale: "it-IT", timeZone: "Europe/Rome" }),
    ["--output-dir", shots, "--init-script", watch, "--config", config],
  );
  assert.deepEqual(JSON.parse(readFileSync(config, "utf8")), {
    browser: {
      contextOptions: { locale: "it-IT", timezoneId: "Europe/Rome" },
    },
  });
});

test("only a browser asked for local files opens them: the builder's and the check's", async () => {
  assert.deepEqual(
    browserOptions({ saveIn: "/copies/build-1", localFiles: true }),
    ["--output-dir", "/copies/build-1", "--allow-unrestricted-file-access"],
  );
  assert.ok(
    !browserOptions({ saveIn: "/copies/build-1" }).includes(
      "--allow-unrestricted-file-access",
    ),
  );
  let asked: BrowserWish | undefined;
  await turnBrowser(
    {
      browser: (wish) => {
        asked = wish;
        return Promise.resolve({ url: "", close: () => undefined });
      },
    },
    "/copies/build-1",
    () => undefined,
  );
  // Short picture names go to the run's folder (shot-names.ts).
  assert.deepEqual(asked, {
    saveIn: "/copies/build-1",
    localFiles: true,
    namesIn: join("/copies/build-1", "factory", "runs"),
  });
});
