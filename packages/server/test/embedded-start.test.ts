import assert from "node:assert/strict";
import { createServer } from "node:net";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { defineExtension, defineKit } from "@software-factory/core";

import { startWith } from "../src/app/start.ts";
import type { FactoryStart } from "../src/app/index.ts";
import { checksFor } from "../src/extensions/factory/builder/checks.ts";
import type { ExtensionModule, Host } from "../src/plugs/extension.ts";

// Another app embeds the factory: it starts it with kits and extension
// modules of its own, says which extensions run, and leaves the page out.

const noteKit = defineKit({
  id: "note-kit",
  name: "Note kit",
  about: "A made-up kind of product: a folder of notes.",
  kind: "note-folder",
  commands: { verify: "node -e 0" },
});

let stopped = 0;
// What the factory's extensions are given: the builder's checks read the
// kits from it.
let given: Host | null = null;
const notes: ExtensionModule = {
  extension: defineExtension({
    id: "notes",
    name: "Notes",
    about: "A made-up extension of the embedding app.",
  }),
  serve: (host) => {
    given = host;
    return {
      routes: { "GET /api/notes": () => ({ notes: ["first"] }) },
      stop: () => {
        stopped += 1;
      },
    };
  },
};

const standIns = {
  cli: {
    run: () => Promise.resolve({ code: 1, out: "", err: "" }),
    start: () => ({ answer: () => {}, done: Promise.resolve(1) }),
  },
};
const claude = { run: () => Promise.resolve({ ok: true, text: "" }) };

// A project whose factory uses the made-up kit and extension.
function project(company: Record<string, unknown> = {}): string {
  const folder = mkdtempSync(join(tmpdir(), "embedded-"));
  mkdirSync(join(folder, "factory"));
  writeFileSync(
    join(folder, "factory", "factory.json"),
    JSON.stringify({
      name: "Embedded",
      kits: ["note-kit"],
      extensions: ["notes"],
      products: ["notes-app"],
      ...company,
    }),
  );
  mkdirSync(join(folder, "notes-app"));
  writeFileSync(
    join(folder, "notes-app", "product.json"),
    JSON.stringify({
      id: "notes-app",
      name: "Notes app",
      kind: "note-folder",
      about: "Notes.",
    }),
  );
  writeFileSync(join(folder, "notes-app", "BLUEPRINT.md"), "# Notes app\n");
  return folder;
}

const start = (options: Partial<FactoryStart> & { project: string }) =>
  startWith(
    {
      port: 0,
      headless: true,
      kits: [noteKit],
      extensions: [notes],
      claude,
      ...options,
    },
    standIns,
  );

test("an embedded factory starts headless with the app's own kit and extension, and stops", async () => {
  const folder = project();
  const started = await start({ project: folder });
  assert.ok(started.ok, JSON.stringify(started));
  const root = await fetch(started.address);
  assert.match(await root.text(), /runs headless/);
  const answered = await fetch(`${started.address}/api/notes`);
  assert.deepEqual(await answered.json(), { notes: ["first"] });
  const state = (await (
    await fetch(`${started.address}/api/state`)
  ).json()) as {
    mode: string;
    kits: { id: string }[];
    products: { id: string; kit: string }[];
  };
  assert.equal(state.mode, "factory");
  // The app's kit is asked first; Kobble's are still there.
  assert.equal(state.kits[0]?.id, "note-kit");
  assert.ok(state.kits.some((kit) => kit.id === "react-web-app"));
  assert.deepEqual(
    state.products.map((p) => [p.id, p.kit]),
    [["notes-app", "note-kit"]],
  );
  // The app's API answers with the token it is given, and only with it.
  const signals = await fetch(`${started.address}/api/app/signals`, {
    headers: { authorization: `Bearer ${started.token}` },
  });
  assert.equal(signals.status, 200);
  const refused = await fetch(`${started.address}/api/app/signals`);
  assert.equal(refused.status, 401);
  // The builder's checks run the app's kit's verify for its products.
  assert.ok(given);
  const { available } = given;
  assert.deepEqual(
    checksFor(folder, available, ["notes-app/today.md"]).map((c) => c.command),
    ["node -e 0"],
  );
  await started.stop();
  assert.equal(stopped, 1);
  await assert.rejects(fetch(started.address));
});

test("only the extensions named run, whatever the company file says", async () => {
  const started = await start({ project: project(), only: ["signals"] });
  assert.ok(started.ok, JSON.stringify(started));
  const off = await fetch(`${started.address}/api/notes`);
  assert.equal(off.status, 409);
  await started.stop();
});

test("a setting the installed Kobble does not know is dropped, said, and the factory still starts", async () => {
  const folder = project({
    prototype: { start: "npm start", situationz: [] },
  });
  const started = await start({ project: folder });
  assert.ok(started.ok, JSON.stringify(started));
  assert.deepEqual(started.unknownSettings, ["prototype.situationz"]);
  const state = (await (
    await fetch(`${started.address}/api/state`)
  ).json()) as { unknownSettings: string[]; problems: string[] };
  assert.deepEqual(state.unknownSettings, ["prototype.situationz"]);
  assert.deepEqual(state.problems, []);
  await started.stop();
  // Spelt right, or removed: nothing is said.
  const fine = await start({ project: project() });
  assert.ok(fine.ok, JSON.stringify(fine));
  assert.deepEqual(fine.unknownSettings, []);
  await fine.stop();
});

test("what keeps an embedded factory from starting comes back in plain words", async () => {
  const empty = mkdtempSync(join(tmpdir(), "embedded-"));
  const none = await start({ project: empty });
  assert.deepEqual(none, {
    ok: false,
    problems: [
      `There is no factory in ${empty} yet: set it up with its page first (software-factory, there).`,
    ],
  });
  const unknown = await start({ project: project(), only: ["telepathy"] });
  assert.deepEqual(unknown, {
    ok: false,
    problems: ['there is no extension "telepathy"'],
  });
  const twice = await start({
    project: project(),
    extensions: [notes, notes],
  });
  assert.deepEqual(twice, {
    ok: false,
    problems: ['there are two extensions "notes"'],
  });
  const unreadable = project();
  writeFileSync(join(unreadable, "factory", "factory.json"), "{");
  const broken = await start({ project: unreadable });
  assert.equal(broken.ok, false);
});

test("a port already taken is said, and nothing is left running", async () => {
  const taken = createServer();
  await new Promise<void>((resolve) => {
    taken.listen(0, "127.0.0.1", resolve);
  });
  const address = taken.address();
  assert.ok(address && typeof address === "object");
  const started = await start({ project: project(), port: address.port });
  assert.ok(!started.ok);
  assert.match(started.problems.join("\n"), /cannot listen: .*EADDRINUSE/);
  taken.close();
});
