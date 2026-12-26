import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { Phones } from "../src/extensions/factory/phone/phones.ts";
import { takeTurn } from "../src/extensions/factory/phone/turn.ts";
import { computerWith, deviceOf, folderOf, soon } from "./phone-fixtures.ts";

// Phone apps are tried on a simulator, one at a time, a person first (#996).

test("one simulator at a time: the second waits for the first", async () => {
  const folder = folderOf();
  const ask = { folder, person: false, pollMs: 5 };
  const first = await takeTurn(ask);
  let waited = 0;
  const second = takeTurn({ ...ask, onWait: () => waited++ });
  await soon(() => waited === 1);
  first?.release();
  (await second)?.release();
  assert.equal(waited, 1);
});

test("a person goes first, and an agent that holds it hears so", async () => {
  const folder = folderOf();
  const ask = { folder, pollMs: 5 };
  const holder = await takeTurn({ ...ask, person: false });
  assert.ok(holder);
  const got: string[] = [];
  const agent = takeTurn({ ...ask, person: false }).then((turn) => {
    got.push("agent");
    return turn;
  });
  const person = takeTurn({ ...ask, person: true }).then((turn) => {
    got.push("person");
    return turn;
  });
  await soon(() => holder.wanted());
  holder.release();
  const theirs = await person;
  assert.deepEqual(got, ["person"]);
  assert.ok(theirs);
  assert.equal(theirs.wanted(), false);
  theirs.release();
  (await agent)?.release();
});

test("given up while waiting, it takes nothing", async () => {
  const folder = folderOf();
  const first = await takeTurn({ folder, person: false, pollMs: 5 });
  const second = await takeTurn({
    folder,
    person: false,
    pollMs: 5,
    cancelled: () => true,
  });
  assert.equal(second, null);
  first?.release();
});

const app = { port: 1, ports: [1] };

test("closes a phone an agent holds once a person wants it", async () => {
  const folder = folderOf();
  const closed: string[] = [];
  const phones = new Phones({
    folder,
    computer: computerWith("linux"),
    pollMs: 5,
    start: () => Promise.resolve(deviceOf(closed)),
  });
  const agent = await phones.open({
    platform: "android",
    app,
    person: false,
  });
  const person = await phones.open({ platform: "android", app, person: true });
  assert.equal(agent?.alive(), false);
  assert.deepEqual(closed, ["closed"]);
  await phones.closeAll();
  assert.equal(person?.alive(), false);
  assert.deepEqual(closed, ["closed", "closed"]);
});

test("a start that fails gives the turn back and says what is wrong", async () => {
  const folder = folderOf();
  let fails = true;
  const phones = new Phones({
    folder,
    computer: computerWith("linux"),
    pollMs: 5,
    start: () =>
      fails
        ? Promise.reject(new Error("no permission"))
        : Promise.resolve(deviceOf([])),
  });
  await assert.rejects(
    phones.open({ platform: "android", app, person: false }),
  );
  assert.deepEqual(phones.status().platforms[0], {
    platform: "android",
    state: "broken",
    missing: [],
    why: "other",
    detail: "no permission",
  });
  assert.deepEqual(phones.usable(), { why: "setup" });
  fails = false;
  await phones.check("android");
  assert.equal(phones.status().platforms[0]?.state, "ready");
});

test("too little memory or nothing set up: the browser is used", () => {
  const of = (computer = computerWith("linux"), memory = 64 * 1024 ** 3) =>
    new Phones({ folder: folderOf(), computer, memory: () => memory });
  assert.deepEqual(of().usable(), { platform: "android" });
  assert.deepEqual(of(undefined, 1024 ** 3).usable(), { why: "memory" });
  assert.deepEqual(of(computerWith("linux", [])).usable(), { why: "setup" });
});

test("asks for no iPhone simulator on a PC, and both kinds on a Mac", () => {
  const kinds = (platform: NodeJS.Platform) =>
    new Phones({ folder: folderOf(), computer: computerWith(platform, []) })
      .status()
      .platforms.map((one) => [one.platform, one.missing]);
  assert.deepEqual(kinds("win32"), [["android", ["sdk", "avd"]]]);
  assert.deepEqual(kinds("linux"), [["android", ["sdk", "avd", "kvm"]]]);
  assert.deepEqual(kinds("darwin"), [
    ["ios", ["xcode"]],
    ["android", ["sdk", "avd"]],
  ]);
});

test("Not on this computer stays, for this computer", () => {
  const folder = mkdtempSync(join(tmpdir(), "phone-kept-"));
  new Phones({ folder, computer: computerWith("linux") }).dismiss();
  const again = new Phones({ folder, computer: computerWith("linux") });
  assert.equal(again.status().dismissed, true);
});
