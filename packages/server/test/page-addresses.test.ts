import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { stage } from "./stage.ts";

// Every page has a normal address (/explore/X-17): the server sends the
// page for it, and the page decides whether it knows it. /api and files
// answer as they always did.

test("a deep address answers with the page; /api and files answer as before", async () => {
  const staged = await stage();
  const page = join(staged.home, "page");
  const index = '<div id="root"></div>';
  writeFileSync(join(page, "index.html"), index);
  mkdirSync(join(page, "assets"));
  writeFileSync(join(page, "assets", "index-a1.js"), "console.log(1);");
  try {
    for (const address of [
      "/explore/X-17",
      "/build",
      "/personas/mia/tests",
      "/team/board",
      "/nowhere/at/all",
      "/explore/X-999",
    ]) {
      const answer = await fetch(`${staged.base}${address}`);
      assert.equal(answer.status, 200, address);
      assert.match(answer.headers.get("content-type") ?? "", /text\/html/);
      assert.equal(await answer.text(), index, address);
    }

    const file = await fetch(`${staged.base}/assets/index-a1.js`);
    assert.equal(file.status, 200);
    assert.equal(await file.text(), "console.log(1);");

    const api = await fetch(`${staged.base}/api/nothing-here`);
    assert.equal(api.status, 404);
    const { error } = (await api.json()) as { error: string };
    assert.match(error, /nothing here/i);
  } finally {
    staged.session.close();
    staged.server.close();
  }
});
