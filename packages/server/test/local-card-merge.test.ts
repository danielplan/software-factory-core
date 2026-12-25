import { readPage } from "../src/extensions/factory/builder/page.ts";
import { markComment } from "../src/extensions/factory/builder/protocol.ts";
import { pageMark } from "../src/extensions/factory/builder/review-note.ts";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { test } from "node:test";

import { KobbleStore } from "@software-factory/core";

import {
  BuildRun,
  runsFileIn,
} from "../src/extensions/factory/builder/build-runs.ts";
import { codeOf } from "../src/extensions/factory/builder/kept.ts";
import { copiesFolder } from "../src/extensions/factory/builder/work-for.ts";
import { factoryCardRoutes } from "../src/extensions/factory/factory-card.ts";
import { localCards } from "../src/extensions/local/cards.ts";
import {
  localCodeHost,
  requestUrl,
} from "../src/extensions/local/code-host.ts";
import { localAddOn } from "../src/extensions/local/index.ts";
import { slotFillers } from "../src/plugs/extension.ts";
import { build, hostOf, project } from "./local-stage.ts";
import { pretendQueue } from "./merge-stage.ts";

test("where Kobble merges itself, the card's panel offers Merge and it merges", async () => {
  const { folder, factory } = project();
  const { told, call } = hostOf(folder, factory);
  await call("POST /api/add-ons/local/connect");
  const { home } = told.entry as { home: string };
  const host = localCodeHost(home, () => new KobbleStore(factory));
  const cards = localCards(() => new KobbleStore(factory));
  await cards.create("Change the notes", "", "review");
  build(folder, "factory/issue-1", "notes.md", "two\n");
  // All tests passed on this code, so Merge merges it as it is.
  mkdirSync(copiesFolder(folder), { recursive: true });
  new BuildRun(runsFileIn(copiesFolder(folder)), 1).keep({
    tested: await codeOf(folder, "factory/issue-1"),
  });
  const { queue, take } = pretendQueue();
  const merges = () => ({ queue, take });
  const routes = factoryCardRoutes(
    factory,
    slotFillers([localAddOn()]).tasks,
    () => host,
    undefined,
    { merges },
  );
  const panel = async () =>
    (await routes["GET /api/kobble/factory/card"]?.(
      {},
      new URL("http://kobble.test/x?number=1"),
    )) as { pullRequest: { canMerge: boolean; state: string } | null };
  const merge = (body: unknown) =>
    Promise.resolve().then(() =>
      routes["POST /api/kobble/factory/merge"]?.(
        body,
        new URL("http://kobble.test/x"),
      ),
    );
  assert.equal((await panel()).pullRequest, null);
  await assert.rejects(merge({ number: 1 }), /no pull request ready/);
  await assert.rejects(merge({}), /Say which card/);
  await host.open({
    branch: "factory/issue-1",
    base: "main",
    title: "Change the notes",
    body: "",
    draft: true,
  });
  assert.equal((await panel()).pullRequest?.canMerge, false);
  await assert.rejects(merge({ number: 1 }), /no pull request ready/);
  await host.update(1, null, false);
  assert.equal((await panel()).pullRequest?.canMerge, true);
  assert.deepEqual(await merge({ number: 1 }), { merged: 1 });
  assert.deepEqual((await panel()).pullRequest, {
    url: requestUrl(1),
    state: "MERGED",
    draft: false,
    canMerge: false,
  });

  // Where people merge on the host's own page, there is no Merge.
  const elsewhere = { ...host, merge: undefined };
  const github = factoryCardRoutes(
    factory,
    slotFillers([localAddOn()]).tasks,
    () => elsewhere,
    undefined,
    { merges },
  );
  await assert.rejects(
    Promise.resolve().then(() =>
      github["POST /api/kobble/factory/merge"]?.(
        { number: 1 },
        new URL("http://kobble.test/x"),
      ),
    ),
    /where the code lives/,
  );
});

test("a Done card's panel still shows its page", async () => {
  const { folder, factory } = project();
  const { call } = hostOf(folder, factory);
  await call("POST /api/add-ons/local/connect");
  const cards = localCards(() => new KobbleStore(factory));
  await cards.create("Change the notes", "", "done");
  const page = readPage("The notes are changed.\n\n- [x] Read them.");
  await cards.comment(
    1,
    markComment(pageMark({ page, word: "works" }), "review-ready"),
  );
  const routes = factoryCardRoutes(
    factory,
    slotFillers([localAddOn()]).tasks,
    () => localCodeHost(folder, () => new KobbleStore(factory)),
  );
  const panel = (await routes["GET /api/kobble/factory/card"]?.(
    {},
    new URL("http://kobble.test/x?number=1"),
  )) as { page: { intro: string } | null };
  assert.equal(panel.page?.intro, "The notes are changed.");
});
