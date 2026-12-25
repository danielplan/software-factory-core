import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { portOf } from "../../../scripts/test-ports.ts";
import { runChecks } from "../src/extensions/factory/builder/checks.ts";
import {
  checkEnvOf,
  envOfCopy,
  placeOf,
} from "../src/extensions/factory/builder/copy-env.ts";
import { shellWithin } from "../src/extensions/factory/builder/shell.ts";

// Copies building at the same time never share a test port or test data:
// each copy has a place of its own on the computer, told to its checks and
// its builder.

const folder = () => mkdtempSync(join(tmpdir(), "copy-env-"));

test("each copy has a place of its own, kept while its folder is there", () => {
  const places = folder();
  const build = folder();
  const build2 = folder();
  const one = placeOf(build, places);
  const two = placeOf(build2, places);
  assert.deepEqual(one, { number: 1, port: 20_000 });
  assert.deepEqual(two, { number: 2, port: 20_100 });
  assert.deepEqual(placeOf(build, places), one);
  // A copy that is gone leaves its place to the next.
  rmSync(build, { recursive: true });
  assert.deepEqual(placeOf(folder(), places), one);
});

test("the tests' copies take places in the run's own folder, never the computer's", () => {
  const places = process.env.KOBBLE_COPY_PLACES ?? "";
  assert.ok(places.startsWith(join(tmpdir(), "kobble-copy-places-test-")));
  const place = placeOf(folder());
  assert.ok(place);
  assert.ok(existsSync(join(places, String(place.number))));
  // The ports the tests hold for this place are the ones it gets.
  assert.equal(place.port, portOf(place.number));
});

test("a real copy takes back a place a test copy in the temporary folder holds", () => {
  const places = folder();
  const leftover = folder();
  writeFileSync(join(places, "1"), leftover);
  // Another test copy leaves it be; a factory's own copy takes it.
  assert.equal(placeOf(folder(), places)?.number, 2);
  assert.equal(placeOf("/work/shop-factory-copies/build", places)?.number, 1);
});

test("a place being taken by another factory is left to it", () => {
  const places = folder();
  writeFileSync(join(places, "1"), "");
  assert.equal(placeOf(folder(), places)?.number, 2);
});

test("the copy's settings are filled in from its place", () => {
  const places = folder();
  placeOf(folder(), places);
  const copy = folder();
  assert.deepEqual(
    envOfCopy(
      copy,
      [
        { E2E_PORT: "{port}", API_PORT: "{port+1}" },
        { TEST_DATABASE: "shop-test-{number}", WHERE: "{copy}/tmp" },
      ],
      places,
    ),
    {
      FACTORY_COPY: copy,
      SOFTWARE_FACTORY_HOME: `${copy}-home`,
      KOBBLE_TRIAL: "1",
      FACTORY_COPY_NUMBER: "2",
      FACTORY_PORT: "20100",
      E2E_PORT: "20100",
      API_PORT: "20101",
      TEST_DATABASE: "shop-test-2",
      WHERE: `${copy}/tmp`,
    },
  );
});

test("browser tests that read E2E_PORT get the copy's port without a checkEnv", () => {
  const product = folder();
  assert.deepEqual(checkEnvOf({ folder: product, checkEnv: {} }), {});
  writeFileSync(
    join(product, "playwright.config.ts"),
    'const port = Number(process.env.E2E_PORT ?? "4173");',
  );
  assert.deepEqual(checkEnvOf({ folder: product, checkEnv: {} }), {
    E2E_PORT: "{port}",
  });
  assert.deepEqual(
    checkEnvOf({ folder: product, checkEnv: { E2E_PORT: "{port+5}" } }),
    { E2E_PORT: "{port+5}" },
  );
});

test("a check runs with its copy's settings", async () => {
  const copy = folder();
  mkdirSync(join(copy, "web"));
  writeFileSync(join(copy, "web", "package.json"), "{}");
  const seen: (Record<string, string> | undefined)[] = [];
  const ran = await runChecks(
    copy,
    [
      {
        name: "web",
        folder: join(copy, "web"),
        command: "npm run verify",
        env: { E2E_PORT: "20100" },
      },
    ],
    (_cwd, _command, env) => {
      seen.push(env);
      return Promise.resolve({ ok: true, output: "" });
    },
  );
  assert.equal(ran.passed, true);
  assert.deepEqual(seen.at(-1), { E2E_PORT: "20100" });
  const said = await shellWithin(10_000)(copy, "echo $E2E_PORT", {
    E2E_PORT: "20100",
  });
  assert.equal(said.output.trim(), "20100");
});
