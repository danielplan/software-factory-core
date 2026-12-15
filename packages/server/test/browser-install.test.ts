// A browser is installed before the factory hands one to a kobold: the
// system's Chrome when there is one, otherwise Playwright's own Chromium,
// installed once (#606).

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  chromeInstalled,
  TestProblem,
  usableBrowser,
} from "../src/kobble/browser.ts";

test("Chrome is looked for where each system keeps it", () => {
  const at = (path: string) => (file: string) => file === path;
  const mac = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  assert.ok(chromeInstalled("darwin", {}, "/Users/ann", at(mac)));
  assert.ok(
    chromeInstalled(
      "darwin",
      {},
      "/Users/ann",
      at(
        "/Users/ann/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      ),
    ),
  );
  assert.ok(
    chromeInstalled("linux", {}, "/home/ann", at("/opt/google/chrome/chrome")),
  );
  assert.ok(
    chromeInstalled(
      "win32",
      { PROGRAMFILES: "C:\\Program Files" },
      "C:\\Users\\ann",
      (file) =>
        file.startsWith("C:\\Program Files") && file.endsWith("chrome.exe"),
    ),
  );
  assert.equal(
    chromeInstalled("linux", {}, "/home/ann", () => false),
    false,
  );
});

test("with Chrome on the computer nothing is installed and the browser is left as it is", async () => {
  let installs = 0;
  const args = await usableBrowser({
    chrome: () => true,
    install: () => {
      installs++;
      return Promise.resolve();
    },
  });
  assert.deepEqual(args, []);
  assert.equal(installs, 0);
});

test("without Chrome the factory installs Playwright's Chromium and the browser uses it", async () => {
  let installs = 0;
  const args = await usableBrowser({
    chrome: () => false,
    install: () => {
      installs++;
      return Promise.resolve();
    },
  });
  assert.deepEqual(args, ["--browser", "chromium"]);
  assert.equal(installs, 1);
});

test("an install that fails says so in plain words, with the command to run", async () => {
  await assert.rejects(
    usableBrowser({
      chrome: () => false,
      install: () => Promise.reject(new Error("no network")),
    }),
    (error: unknown) => {
      assert.ok(error instanceof TestProblem);
      assert.match(error.message, /no Chrome/);
      assert.match(error.message, /no network/);
      assert.match(error.message, /install-browser chromium/);
      return true;
    },
  );
});
