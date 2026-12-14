import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { test } from "node:test";

import type { SignalsView } from "../src/extensions/signals/views.ts";
import { EXPORT, kobbleFactory } from "./kobble-factory.ts";

// Connecting Kobble to the live app: the address and the token are checked
// once, kept in .env and never shown.

test("Connect checks the address with the token once, keeps both in .env, and never shows the token", async () => {
  const tokens: (string | undefined)[] = [];
  const live = createServer((request, response) => {
    tokens.push(request.headers.authorization);
    const right = request.headers.authorization === "Bearer s3cret-token";
    response.writeHead(right ? 200 : 401, {
      "content-type": "application/json",
    });
    response.end(right ? readFileSync(EXPORT, "utf8") : "{}");
  });
  await new Promise<void>((done) => live.listen(0, "127.0.0.1", done));
  const address = live.address();
  assert.ok(address && typeof address === "object");
  const url = `http://127.0.0.1:${String(address.port)}/api/kobble/export`;
  const factory = await kobbleFactory();
  try {
    const wrong = await factory.press("/api/kobble/connect", {
      url,
      token: "nope",
    });
    assert.equal(wrong.status, 409);
    assert.match(String(wrong.body.error), /does not accept the token/);
    assert.equal(existsSync(join(factory.project, ".env")), false);
    assert.match(
      String(
        (
          await factory.press("/api/kobble/connect", {
            url: "http://127.0.0.1:9/export",
            token: "x",
          })
        ).body.error,
      ),
      /cannot be reached at 127\.0\.0\.1:9: check the address/,
    );
    assert.equal(
      (await factory.press("/api/kobble/connect", { url: "", token: "x" })).body
        .error,
      "Say the address of the export.",
    );
    assert.equal(
      (
        await factory.press("/api/kobble/connect", {
          url: "file:///x.json",
          token: "x",
        })
      ).body.error,
      "Use the web address of your app's export.",
    );
    const right = await factory.press("/api/kobble/connect", {
      url,
      token: "s3cret-token",
    });
    assert.equal(right.status, 200);
    assert.equal(right.body.ignored, true);
    assert.doesNotMatch(JSON.stringify(right.body), /s3cret-token/);
    assert.match(
      readFileSync(join(factory.project, ".env"), "utf8"),
      /KOBBLE_LIVE_URL=http:\/\/127\.0\.0\.1:\d+\/api\/kobble\/export\nKOBBLE_LIVE_TOKEN=s3cret-token\n/,
    );
    assert.match(
      readFileSync(join(factory.project, ".gitignore"), "utf8"),
      /^\.env$/m,
    );
    // It reads at once, and says when it reads next.
    let view = await factory.read<SignalsView>("/api/kobble/signals");
    while (view.counts.new < 15)
      view = await factory.read<SignalsView>("/api/kobble/signals");
    assert.equal(view.sync.address, url);
    assert.ok(view.sync.next);
    assert.doesNotMatch(JSON.stringify(view), /s3cret-token/);
    assert.deepEqual(tokens.slice(0, 2), [
      "Bearer nope",
      "Bearer s3cret-token",
    ]);
    // Connecting again leaves .gitignore as it is.
    assert.equal(
      (
        await factory.press("/api/kobble/connect", {
          url,
          token: "s3cret-token",
        })
      ).body.ignored,
      false,
    );
    await factory.press("/api/kobble/signals/dismiss", { id: "S-0019" });
    const handled = await factory.read<{
      signals: { id: string; status: string }[];
    }>("/api/kobble/handled");
    assert.deepEqual(
      handled.signals
        .filter((s) => s.id === "S-0019")
        .map((s) => [s.id, s.status]),
      [["S-0019", "dismissed"]],
    );
    // Disconnect takes both lines out of .env.
    const off = await factory.press("/api/kobble/disconnect");
    assert.equal((off.body.sync as { connected: boolean }).connected, false);
    assert.doesNotMatch(
      readFileSync(join(factory.project, ".env"), "utf8"),
      /KOBBLE_LIVE/,
    );
  } finally {
    factory.close();
    live.close();
  }
});
