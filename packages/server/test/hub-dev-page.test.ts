import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import { aHome, aProject, hub } from "./hub-helpers.ts";

const PAGE = fileURLToPath(new URL("../../dashboard", import.meta.url));

// A prototype is one process at one address: the page is served from its
// sources inside the server (KOBBLE_DEV_PAGE), beside the API.
test("a prototype serves its page from the sources, and the API, on one port", async () => {
  process.env.KOBBLE_DEV_PAGE = PAGE;
  const project = aProject("shop", ["Show pick-up points"]);
  const home = aHome();
  const started = await hub({ home, open: project });
  const base = `http://127.0.0.1:${String(started.port)}`;
  try {
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /\/@vite\/client/);
    const client = await fetch(`${base}/@vite/client`);
    assert.equal(client.status, 200);
    const api = await fetch(`${base}/api/projects`);
    assert.equal(api.status, 200);
    assert.ok(Array.isArray(((await api.json()) as { projects: [] }).projects));
  } finally {
    delete process.env.KOBBLE_DEV_PAGE;
    // Stopping ends the page's watcher too: it does not hang.
    await started.stop();
  }
  await assert.rejects(fetch(`${base}/`));
});
