import assert from "node:assert/strict";
import { createServer } from "node:net";
import { createInterface } from "node:readline";
import { MadeUpEmail, RealEmail } from "../src/outside/email.js";

// A trial copy: the factory's two settings, before the app reads them.
process.env.FACTORY_OUTSIDE = "made-up";
process.env.FACTORY_COPY = "/a/copy";
const { buildTestApp, inject } = await import("./helpers.js");
const { Email } = await import("../src/outside/email.js");

const mail = { to: "ada@example.com", subject: "Hi <you>", text: "Order 7" };

/** A mail server on this computer that keeps what it is told. */
async function mailServer() {
  const heard: string[] = [];
  const server = createServer((socket) => {
    let body = false;
    socket.write("220 here\r\n");
    createInterface({ input: socket }).on("line", (line) => {
      heard.push(line);
      if (body && line !== ".") return;
      body = line === "DATA";
      socket.write(body ? "354 go\r\n" : "250 ok\r\n");
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as { port: number };
  onTestFinished(() => {
    server.close();
  });
  return { heard, url: `smtp://127.0.0.1:${port}?requireTLS=false` };
}

test("the real email goes to the mail server the settings name", async () => {
  const { heard, url } = await mailServer();
  await new RealEmail(url, "shop@example.com").send(mail);
  assert.ok(heard.includes("RCPT TO:<ada@example.com>"));
  assert.ok(heard.includes("Order 7"));
});

test("a missing setting is an error, never a quiet nothing", async () => {
  await assert.rejects(new RealEmail(undefined, undefined).send(mail), /SMTP/);
});

test("in a copy the email is made up, and can be read on one page", async () => {
  const app = await buildTestApp({ end: async () => {} });
  onTestFinished(() => app.close());
  assert.ok(app.get(Email, { strict: false }) instanceof MadeUpEmail);
  const empty = await inject(app, "/api/outside");
  assert.match(empty.body, /Nothing yet/);

  await app.get(Email, { strict: false }).send(mail);
  const page = await inject(app, "/api/outside");
  assert.equal(page.statusCode, 200);
  assert.match(page.body, /Hi &#60;you&#62;/);
  assert.match(page.body, /ada@example\.com/);
});
