import assert from "node:assert/strict";
import { execFile, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";

import { type Part, type Product, productSchema } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";
import { allKits } from "@software-factory/kits";

import {
  trialSection,
  withTrialValues,
} from "../src/extensions/factory/builder/copy-trying.ts";
import { closedParts } from "../src/outside/closed-copy.ts";
import { keysOf } from "../src/product-keys.ts";
import { saveTrialValue } from "../src/trial-values.ts";

// A pretend payment service on this computer, under a name that is not this
// computer's, so only the trial copy's way out lets a program reach it.
const HOST = "api.payments.test";
const entry = {
  key: "PAYMENT_TEST_KEY",
  for: "trying",
  name: "A test account at the payment service",
  why: "Tries paying by card with no money.",
  steps: ["Copy the test key."],
  reaches: [HOST],
};

// The product's own program: pays at the service when it has the key, else
// says the made-up twin stood in. It also tries another service.
const PROGRAM = (port: number) => `
import http from "node:http";
const lookup = (name, options, done) =>
  options.all ? done(null, [{ address: "127.0.0.1", family: 4 }]) : done(null, "127.0.0.1", 4);
const ask = (host) => new Promise((done) =>
  http.get({ host, port: ${String(port)}, lookup, headers: { key: process.env.PAYMENT_TEST_KEY ?? "" } }, (answer) => {
    let body = "";
    answer.on("data", (part) => (body += part)).on("end", () => done(body));
  }).on("error", (error) => done(error.message)));
console.log(JSON.stringify({
  pay: process.env.PAYMENT_TEST_KEY ? await ask(${JSON.stringify(HOST)}) : "made up",
  other: await ask("api.other.test"),
}));
`;

async function tried(set: boolean): Promise<{ pay: string; other: string }> {
  const project = mkdtempSync(join(tmpdir(), "reach-project-"));
  execFileSync(GIT, ["init", "-q", project]);
  const home = mkdtempSync(join(tmpdir(), "reach-home-"));
  const shop: Product = {
    ...productSchema.parse({
      id: "shop",
      name: "Shop",
      kind: "other-code",
      setup: [entry],
    }),
    folder: project,
    home: project,
  };
  if (set) saveTrialValue(shop, project, "PAYMENT_TEST_KEY", "sk_test_1", home);
  const service = createServer((request, response) => {
    response.end(`paid with ${String(request.headers.key)}`);
  });
  await new Promise<void>((done) => service.listen(0, "127.0.0.1", done));
  const file = join(project, "program.mjs");
  writeFileSync(file, PROGRAM((service.address() as AddressInfo).port));
  const parts = closedParts(
    [{ id: "shop", run: "node", env: {} } as unknown as Part],
    project,
  );
  const [part] = withTrialValues(parts, [shop], project, home);
  try {
    const { stdout } = await promisify(execFile)(process.execPath, [file], {
      env: { PATH: process.env.PATH ?? "", ...part?.env },
      timeout: 20_000,
    });
    return JSON.parse(stdout) as { pay: string; other: string };
  } finally {
    service.close();
  }
}

test("a trial copy with the entry set up reaches that service and no other", async () => {
  const out = await tried(true);
  assert.equal(out.pay, "paid with sk_test_1");
  assert.match(out.other, /^Refused: .*api\.other\.test/);
});

test("without it the copy reaches no service and the twin stands in", async () => {
  const out = await tried(false);
  assert.equal(out.pay, "made up");
  assert.match(out.other, /^Refused: /);
});

test("an entry a card's copy adds for trying is listed before it is merged", () => {
  const project = mkdtempSync(join(tmpdir(), "reach-project-"));
  const git = (...args: string[]) =>
    execFileSync(GIT, [
      "-C",
      project,
      ...["-c", "user.name=a", "-c", "user.email=a@b", ...args],
    ]);
  git("init", "-q");
  mkdirSync(join(project, "shop"));
  const described = (setup: object[]) =>
    JSON.stringify({ id: "shop", name: "Shop", kind: "other-code", setup });
  writeFileSync(join(project, "shop", "product.json"), described([]));
  git("add", ".");
  git("commit", "-qm", "one");
  const copy = join(mkdtempSync(join(tmpdir(), "reach-copies-")), "card-7");
  git("worktree", "add", "-q", "--detach", copy);
  writeFileSync(
    join(copy, "shop", "product.json"),
    described([
      { ...entry, card: 7 },
      { key: "APP_KEY", name: "n", why: "w", steps: ["s"] },
    ]),
  );
  const shop: Product = {
    ...productSchema.parse({ id: "shop", name: "Shop", kind: "other-code" }),
    folder: join(project, "shop"),
    home: join(project, "shop"),
  };
  const home = mkdtempSync(join(tmpdir(), "reach-home-"));
  assert.deepEqual(
    keysOf(shop, project, home).map((need) => [need.key, need.card, need.set]),
    [["PAYMENT_TEST_KEY", 7, false]],
  );
});

test("the step is told what is set up, never its value, and may add one", () => {
  const copy = mkdtempSync(join(tmpdir(), "reach-copy-"));
  execFileSync(GIT, ["init", "-q", copy]);
  const home = mkdtempSync(join(tmpdir(), "reach-home-"));
  mkdirSync(join(copy, "factory"));
  mkdirSync(join(copy, "shop"));
  writeFileSync(
    join(copy, "factory", "factory.json"),
    JSON.stringify({ name: "Acme", products: ["shop"], kits: ["other-code"] }),
  );
  writeFileSync(
    join(copy, "shop", "product.json"),
    JSON.stringify({
      id: "shop",
      name: "Shop",
      kind: "other-code",
      setup: [entry],
    }),
  );
  const started = [{ id: "shop", address: "http://localhost:1", screen: true }];
  const told = (trying = false) =>
    trialSection(
      copy,
      { extensions: [], kits: allKits },
      started,
      trying,
      home,
    );
  assert.match(told(), /Not set up: the made-up twin stands in/);
  assert.match(told(), /"for": "trying"/);
  // Only the check is told that a card that needs the service waits.
  assert.doesNotMatch(told(), /waits in Review/);
  assert.match(told(true), /Needs setup[\s\S]*waits in Review/);
  saveTrialValue(
    {
      id: "shop",
      name: "Shop",
      setup: productSchema.parse({
        id: "shop",
        name: "Shop",
        kind: "other-code",
        setup: [entry],
      }).setup,
    },
    copy,
    "PAYMENT_TEST_KEY",
    "sk_test_secret",
    home,
  );
  assert.match(told(), /Set up: the product has it/);
  assert.doesNotMatch(told(), /sk_test_secret/);
});

test("an entry on a card's branch stays listed without its copy, until merged or closed", () => {
  const project = mkdtempSync(join(tmpdir(), "reach-project-"));
  const git = (folder: string, ...args: string[]) =>
    execFileSync(GIT, [
      "-C",
      folder,
      ...["-c", "user.name=a", "-c", "user.email=a@b", ...args],
    ]);
  git(project, "init", "-q");
  mkdirSync(join(project, "shop"));
  const described = (setup: object[]) =>
    JSON.stringify({ id: "shop", name: "Shop", kind: "other-code", setup });
  const file = join(project, "shop", "product.json");
  const gone = { ...entry, key: "GONE_KEY" };
  writeFileSync(file, described([gone]));
  git(project, "add", ".");
  git(project, "commit", "-qm", "one");
  const copy = join(mkdtempSync(join(tmpdir(), "reach-copies-")), "card-7");
  git(project, "worktree", "add", "-q", "-b", "factory/issue-7", copy);
  writeFileSync(
    join(copy, "shop", "product.json"),
    described([gone, { ...entry, card: 7 }]),
  );
  git(copy, "commit", "-qam", "card 7");
  git(project, "worktree", "remove", "--force", copy);
  // Main dropped an entry since: the old branch does not bring it back.
  writeFileSync(file, described([]));
  git(project, "commit", "-qam", "two");
  const shop = (): Product => ({
    ...productSchema.parse(JSON.parse(readFileSync(file, "utf8"))),
    folder: join(project, "shop"),
    home: join(project, "shop"),
  });
  const home = mkdtempSync(join(tmpdir(), "reach-home-"));
  const listed = (open: Set<number> | null) =>
    keysOf(shop(), project, home, open).map((need) => [need.key, need.card]);

  assert.deepEqual(listed(new Set([7])), [["PAYMENT_TEST_KEY", 7]]);
  assert.deepEqual(listed(null), [["PAYMENT_TEST_KEY", 7]], "board not read");
  assert.deepEqual(listed(new Set()), [], "its card is closed");
  git(project, "merge", "-q", "--no-edit", "-X", "theirs", "factory/issue-7");
  assert.equal(
    listed(new Set([7])).filter(([key]) => key === "PAYMENT_TEST_KEY").length,
    1,
    "merged: listed once, from main",
  );
});
