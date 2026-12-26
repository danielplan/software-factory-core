import assert from "node:assert/strict";
import { Email, RealEmail } from "../src/outside/email.js";
import { buildTestApp, inject } from "./helpers.js";

test("the real product sends real email and has no page of made-up ones", async () => {
  const app = await buildTestApp({ end: async () => {} });
  onTestFinished(() => app.close());
  assert.ok(app.get(Email, { strict: false }) instanceof RealEmail);
  assert.equal((await inject(app, "/api/outside")).statusCode, 404);
});
