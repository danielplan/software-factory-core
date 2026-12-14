// Acme's prototype start (factory/factory.json, `prototype.start`): run from
// a prototype's own copy of the project. It brings the Shop's packages up to
// the copy's lock file, starts the Shop's live prototype (the kit's
// `prototype:live`, its pretend backend answering with the made-up world) on
// a free port, and prints FACTORY_URL=<address> once the page answers. It
// runs until the factory stops it.

import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { join } from "node:path";

// The prototype's own copy of the project; the project's file runs here.
const shop = join(process.env.FACTORY_COPY ?? process.cwd(), "shop");

const installed = spawnSync(
  "npm",
  ["install", "--prefer-offline", "--no-audit", "--no-fund"],
  { cwd: shop, stdio: "ignore" },
);
if (installed.status !== 0)
  throw new Error("The Shop's packages did not install.");

const port = await new Promise((done, fail) => {
  const server = createServer();
  server.on("error", fail);
  server.listen(0, "127.0.0.1", () => {
    const { port: free } = server.address();
    server.close(() => done(free));
  });
});

const app = spawn(
  "npm",
  ["run", "prototype:live", "--", "--port", String(port)],
  {
    cwd: shop,
    stdio: "inherit",
  },
);
const stop = () => {
  app.kill("SIGTERM");
  process.exit(0);
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
// The Shop's app ending by itself is a failure, said as one.
app.on("exit", (code) => process.exit(code ?? 1));

const address = `http://127.0.0.1:${String(port)}/`;
const until = Date.now() + 120_000;
for (;;) {
  try {
    if ((await fetch(address)).ok) break;
  } catch {
    // Not up yet.
  }
  if (Date.now() > until)
    throw new Error(`The Shop did not answer on ${address}.`);
  await new Promise((done) => setTimeout(done, 300));
}
console.log(`FACTORY_URL=${address}`);
