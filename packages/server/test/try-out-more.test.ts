import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import type { KobbleSignal } from "@software-factory/core";

import { group, setup, tryOutOf } from "./try-out-fixture.ts";

test("Stop takes a waiting one out of the line and ends one at work, each showing what it showed before", async () => {
  const sessions: string[] = [];
  const stopping = setup({
    groups: [group(), group({ id: "G-2" })],
    interrupt: (session) => {
      sessions.push(session);
      release();
      return true;
    },
    run: async () => {
      await held;
      throw new Error("interrupted");
    },
  });
  let release: () => void = () => undefined;
  const held = new Promise<void>((done) => {
    release = done;
  });
  stopping.tries.start("G-1");
  stopping.tries.start("G-2");
  await new Promise((done) => setTimeout(done, 20));
  stopping.tries.stop("G-2");
  assert.equal(stopping.thing("G-2")?.tryOut, null);
  stopping.tries.stop("G-1");
  await stopping.tries.settled();
  assert.equal(sessions.length, 1);
  assert.equal(stopping.thing("G-1")?.tryOut, null);
  assert.equal(stopping.runs.length, 1);

  // Asked again after a result, Stop gives the result back.
  const again = setup({ busy: () => true });
  again.tries.start("G-1");
  again.tries.stop("G-1");
  await again.tries.settled();
  assert.equal(again.thing()?.tryOut, null);
});

test("at the time limit, Sieve is asked once for what it has", async () => {
  const { tries, runs, thing } = setup({
    limitMs: 1234,
    run: (run) => {
      if (!run.session?.resume) {
        run.onActivity("Time limit reached, stopping Claude");
        return Promise.reject(new Error("Claude stopped"));
      }
      return Promise.resolve(
        JSON.stringify({ result: "not-seen", tried: ["Went round twice"] }),
      );
    },
  });
  tries.start("G-1");
  await tries.settled();
  const [first, second] = runs;
  assert.equal(runs.length, 2);
  assert.ok(first?.session && second?.session);
  assert.equal(first.timeLimitMs, 1234);
  assert.equal(second.session.resume, true);
  assert.equal(second.session.id, first.session.id);
  assert.match(second.prompt, /Time is up/);
  assert.equal(thing()?.tryOut?.state, "not-seen");
  assert.deepEqual(thing()?.tryOut?.tried, ["Went round twice"]);
});

test("only new bugs from people's own words are tried by itself", async () => {
  const { tries, store, runs, thing } = setup({
    groups: [
      group(),
      group({ id: "G-2", signals: ["S-0003"] }),
      group({ id: "G-3", signals: ["S-0003"] }),
      group({ id: "G-4", tryOut: tryOutOf("not-seen") }),
    ],
  });
  const quote = (id: string) => store.get("signals", id) as KobbleSignal;
  store.put("signals", { ...quote("S-0003"), source: "interview" });
  tries.auto(["G-1", "G-2", "G-4"]);
  await tries.settled();
  // G-1 is tried; G-2 is only from an interview; G-3 was not new in the
  // run; G-4 was tried before.
  assert.deepEqual(
    ["G-1", "G-2", "G-3", "G-4"].map((id) => thing(id)?.tryOut?.state ?? null),
    ["seen", null, null, "not-seen"],
  );
  assert.equal(runs.length, 1);
});

test("a clear bug is tried whoever said it, also one that was there before", async () => {
  const { tries, store, thing } = setup({
    groups: [group({ id: "G-2", signals: ["S-0003"], way: "clear" })],
  });
  const said = store.get("signals", "S-0003") as KobbleSignal;
  store.put("signals", { ...said, source: "interview" });
  tries.auto([]);
  await tries.settled();
  assert.equal(thing("G-2")?.tryOut?.state, "seen");
});

test("a bug found on the way becomes a signal only when the team adds it, and is not tried by itself", async () => {
  const { tries, store, reported, thing } = setup();
  tries.start("G-1");
  await tries.settled();
  assert.equal(reported.length, 0);
  const signal = tries.add("G-1", "O-1");
  assert.equal(signal.type, "bug");
  assert.equal(signal.source, "note");
  assert.equal(signal.foundBy, "sieve");
  assert.match(signal.text, /The total ignores the discount/);
  assert.match(signal.text, /Found by Sieve/);
  assert.equal(thing()?.tryOut?.others[0]?.added, true);
  assert.throws(() => tries.add("G-1", "O-1"), /added already/);
  assert.throws(() => tries.add("G-1", "O-7"), /no such bug/);
  // It is among the signals Sieve will sort, but it is not tried by itself.
  store.saveSorting({
    ...store.sorting(),
    groups: [group({ id: "G-5", signals: [signal.id] })],
  });
  tries.auto(["G-5"]);
  assert.equal(store.sorting().groups[0]?.tryOut, null);
});

test("a try-out left running when the factory stopped says so", () => {
  const { tries, thing } = setup({
    groups: [group({ tryOut: { ...tryOutOf("not-seen"), state: "running" } })],
  });
  tries.recover();
  assert.equal(thing()?.tryOut?.state, "could-not");
  assert.match(thing()?.tryOut?.why ?? "", /factory stopped/);
});

test("the picture folder of a try-out is emptied when it is tried again", async () => {
  const { tries, store, thing } = setup({
    run: (_run, copy) => {
      writeFileSync(join(copy.shots, "before.png"), "x");
      return Promise.resolve(
        JSON.stringify({
          result: "not-seen",
          tried: ["Tried"],
          pictures: ["before.png"],
        }),
      );
    },
  });
  const folder = join(store.root, "signals", "tryouts", "G-1");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "old.png"), "old");
  tries.start("G-1");
  await tries.settled();
  assert.deepEqual(thing()?.tryOut?.pictures, ["before.png"]);
  assert.equal(existsSync(join(folder, "old.png")), false);
  assert.equal(readFileSync(join(folder, "before.png"), "utf8"), "x");
});
