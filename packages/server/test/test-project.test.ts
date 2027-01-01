import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

import { productSchema } from "@software-factory/core";

import {
  setUpTestData,
  testProjectsOf,
} from "../src/extensions/factory/builder/test-project.ts";
import { ownTurn } from "../src/extensions/factory/builder/try-turn.ts";

import { available } from "./copy-with-shop.ts";

// The feature check gets a throwaway test project beside the card's copy,
// with the product's setup commands allowed there, and it is removed after
// the check (#1215).

const parent = realpathSync(mkdtempSync(join(tmpdir(), "test-project-")));
after(() => {
  rmSync(parent, { recursive: true, force: true });
});

const declared = {
  make: "node -e \"require('fs').mkdirSync(process.env.FACTORY_TEST_PROJECT)\"",
  about: "Seed it with `node seed.mjs`, as {copy} does.",
  commands: ["node seed.mjs"],
};

// A product without a screen, so nothing is started.
function copyWith(testProject: object | undefined): string {
  const copy = mkdtempSync(join(parent, "card-"));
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
      ...(testProject ? { testProject } : {}),
    }),
  );
  return copy;
}

async function turnIn(copy: string, step: "try" | "build") {
  const seen = { prompt: "", projects: 0, there: false };
  const folder = `${copy}-demo-check`;
  await ownTurn(
    {
      card: {
        number: 3,
        title: "T",
        body: "",
        thread: [],
        url: "u",
        labels: [],
      } as never,
      available,
      at: {
        name: "card-3",
        build: () => Promise.resolve({ path: copy } as never),
      },
      onActivity: () => {},
      agent: (
        prompt: string,
        _conversation: unknown,
        _clashes: unknown,
        needs: { testProjects?: unknown[] },
      ) => {
        seen.prompt = prompt;
        seen.projects = needs.testProjects?.length ?? 0;
        seen.there = existsSync(folder);
        // What the check makes beside it goes with it.
        mkdirSync(`${folder}-factory-copies`, { recursive: true });
        return Promise.resolve({ status: "done", text: "" });
      },
    } as never,
    { step, report: null, facts: [] },
    { id: "c", resume: false },
  );
  return { ...seen, folder };
}

test("the check has a test project beside the copy, may set it up there, and it is gone afterwards", async () => {
  const copy = copyWith(declared);
  const { prompt, projects, there, folder } = await turnIn(copy, "try");
  assert.ok(there);
  assert.ok(prompt.includes(`## Your test data`));
  assert.ok(prompt.includes(`\`${folder}\``));
  assert.ok(prompt.includes(`as ${copy} does`));
  assert.match(prompt, /`set_up_test_data`[^\n]*`node seed\.mjs`/);
  assert.match(prompt, /what you started from/);
  assert.equal(projects, 1);
  assert.ok(!existsSync(folder));
  assert.ok(!existsSync(`${folder}-factory-copies`));
  assert.ok(existsSync(copy));
});

test("a test project that cannot be made is said to the check", async () => {
  const copy = copyWith({
    ...declared,
    make: "node -e \"console.error('no seed'); process.exit(1)\"",
  });
  const { prompt } = await turnIn(copy, "try");
  assert.match(prompt, /could not be made[\s\S]*no seed/);
});

test("Build, and a product with no test project, are as before", async () => {
  for (const [copy, step] of [
    [copyWith(declared), "build"],
    [copyWith(undefined), "try"],
  ] as const) {
    const { prompt, projects, there } = await turnIn(copy, step);
    assert.ok(!there);
    assert.doesNotMatch(prompt, /Your test data/);
    assert.equal(projects, 0);
  }
});

test("only plain setup commands can be allowed", () => {
  const parse = (command: string) =>
    productSchema.safeParse({
      id: "shop",
      name: "Shop",
      kind: "other-code",
      testProject: { about: "a", commands: [command] },
    }).success;
  assert.ok(parse("npx software-factory card new"));
  assert.ok(parse("npm run seed"));
  for (const bad of [
    "node",
    "node -e",
    "git push",
    "sh seed.sh",
    "npm run seed; rm x",
    "npx shop *",
    "env A=1 npx shop",
  ])
    assert.ok(!parse(bad), bad);
});

test("Kobble's own server gets its demo project, with the card commands", () => {
  const repo = join(import.meta.dirname, "..", "..", "..");
  const [server] = testProjectsOf(repo, available);
  const json = JSON.parse(
    readFileSync(join(repo, "packages", "server", "product.json"), "utf8"),
  ) as object;
  assert.ok(productSchema.safeParse(json).success);
  assert.ok(server);
  assert.equal(server.folder, `${repo}-demo-server`);
  assert.equal(server.make, undefined);
  assert.ok(server.commands.includes("npx software-factory card new"));
});

test("a setup command runs in the test project only, with no shell and no file from elsewhere", async () => {
  const copy = copyWith(declared);
  const [project] = testProjectsOf(copy, available);
  assert.ok(project);
  mkdirSync(project.folder);
  writeFileSync(
    join(project.folder, "seed.mjs"),
    "console.log(JSON.stringify([process.cwd(), ...process.argv.slice(2)]))",
  );
  const set = (command: string, args: string[]) =>
    setUpTestData([project], copy, { command, args });
  const words = ["a b; rm -rf x", `--from=${join(copy, "factory")}`];
  assert.deepEqual(JSON.parse(await set("node seed.mjs", words)), [
    project.folder,
    ...words,
  ]);
  await assert.rejects(set("node other.mjs", []), /Only these/);
  for (const bad of ["/etc/hosts", "--body-file=/etc/hosts", "../x", "~/x"])
    await assert.rejects(set("node seed.mjs", [bad]), /leads outside/, bad);
  rmSync(project.folder, { recursive: true });
});
