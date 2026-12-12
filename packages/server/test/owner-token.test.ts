import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { appToken, OWNER_TOKEN_FILE } from "../src/app-token.ts";
import { topCommand } from "../src/top-commands.ts";
import { kobbleFactory } from "./kobble-factory.ts";

// The owner's own assistant presses the page's buttons with the owner
// token: not with the app token, not from another web page, and never a
// release.

test("the owner token presses the page's buttons, the app token does not, and a release stays the page's", async () => {
  const factory = await kobbleFactory();
  const post = (path: string, headers: Record<string, string>) =>
    fetch(`${factory.base}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({ title: "Bigger buttons", idea: "Bigger." }),
    });
  try {
    const lines: string[] = [];
    assert.equal(
      await topCommand(["owner-token"], factory.root, (line) =>
        lines.push(line),
      ),
      0,
    );
    const owner = lines.join("");
    assert.equal(
      statSync(join(factory.root, OWNER_TOKEN_FILE)).mode & 0o777,
      0o600,
    );
    const app = appToken(factory.root);
    assert.notEqual(owner, app);

    const explorations = "/api/kobble/explorations";
    assert.equal((await post(explorations, {})).status, 403);
    for (const wrong of [app, "wrong"])
      assert.equal(
        (await post(explorations, { authorization: `Bearer ${wrong}` })).status,
        403,
      );
    const made = await post(explorations, { authorization: `Bearer ${owner}` });
    assert.equal(made.status, 200);
    const { exploration } = (await made.json()) as {
      exploration: { id: string; title: string };
    };
    assert.equal(
      factory.store.get("explorations", exploration.id)?.title,
      "Bigger buttons",
    );

    const release = await post("/api/releases/prepare", {
      authorization: `Bearer ${owner}`,
    });
    assert.equal(release.status, 403);
  } finally {
    factory.close();
  }
});
