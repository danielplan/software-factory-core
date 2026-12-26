import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { readCompany, saveCompany, type Kit } from "@software-factory/core";

import { allKits } from "@software-factory/kits";

import { explorationOf } from "../src/extensions/explorations/actions.ts";
import { withThing } from "../src/extensions/explorations/board-things.ts";
import {
  keepScreenOfProduct,
  screenOfChanges,
} from "../src/extensions/explorations/prototype-screen.ts";
import { explorationsFactory } from "./explorations-factory.ts";
import { git, inGit } from "./git-project.ts";
import {
  made,
  prototypesOf,
  SERVER,
  builds,
  until,
} from "./prototype-helpers.ts";

// A phone app is seen on a phone's screen, a web app on a computer's: the
// product a version changes decides (decision 0038).

const kits = [
  { kind: "expo-app", screen: "phone" },
  { kind: "react-web-app", screen: "desktop" },
  { kind: "nestjs-backend" },
] as Kit[];
const at = (folder: string, kind: string, screen?: "phone" | "desktop") => ({
  folder: join("/p", folder),
  kind,
  ...(screen ? { screen } : {}),
});
const company = [
  at("app-pocket", "expo-app"),
  at("app-web", "react-web-app"),
  at("backend", "nestjs-backend"),
];
const on = { project: "/p", kits };

test("the product a version changes decides its screen", () => {
  assert.equal(screenOfChanges(["app-pocket/App.tsx"], company, on), "phone");
  assert.equal(screenOfChanges(["app-web/src/a.tsx"], company, on), "desktop");
  // A backend has no screen: the next changed product with one decides.
  assert.equal(
    screenOfChanges(["backend/x.ts", "app-pocket/x.tsx"], company, on),
    "phone",
  );
  // Only the product's own folder, not one whose name starts the same.
  assert.equal(
    screenOfChanges(["app-pocket-old/x.tsx"], company, on),
    "desktop",
  );
});

test("an Expo app's kit says a phone; web apps' kits a computer", () => {
  const screen = (kind: string) =>
    allKits.find((kit) => kit.kind === kind)?.screen;
  assert.equal(screen("expo-app"), "phone");
  assert.equal(screen("react-web-app"), "desktop");
  assert.equal(screen("sveltekit-app"), "desktop");
  assert.equal(screen("nestjs-backend"), undefined);
});

test("with no product changed, a phone only when every app is a phone app", () => {
  assert.equal(screenOfChanges([], company, on), "desktop");
  const phones = [
    at("app-pocket", "expo-app"),
    at("backend", "nestjs-backend"),
  ];
  assert.equal(screenOfChanges(["README.md"], phones, on), "phone");
  assert.equal(screenOfChanges([], [], on), "desktop");
});

test("a product's own screen wins over its kit's", () => {
  const own = [at("web", "react-web-app", "phone")];
  assert.equal(screenOfChanges(["web/a.ts"], own, on), "phone");
  const whole = [at("", "expo-app")];
  assert.equal(screenOfChanges(["App.tsx"], whole, on), "phone");
});

test("a version of a phone app is kept and photographed on a phone's screen", async () => {
  const factory = await explorationsFactory([], SERVER);
  mkdirSync(join(factory.project, "pocket"));
  writeFileSync(
    join(factory.project, "pocket", "product.json"),
    JSON.stringify({ id: "pocket", name: "Pocket", kind: "expo-app" }),
  );
  const read = readCompany(join(factory.root, "factory.json"));
  if ("problem" in read) throw new Error(read.problem);
  saveCompany(factory.root, { ...read.company, products: ["pocket"] });
  const sizes: string[] = [];
  const { prototypes } = prototypesOf(factory, {
    sizes: (size) => sizes.push(size),
  });
  try {
    inGit(factory.project);
    git(factory.project, "branch", "-f", made(factory, "A").branch);
    const x1 = explorationOf(factory.store, "X-1");
    await builds(
      prototypes,
      x1,
      { card: "prototype-a", change: "Say one" },
      { "pocket/screen.txt": "one" },
    );
    await until(() => made(factory, "A").screen === "phone");
    await until(() => sizes.length > 0);
    assert.equal(sizes[0], "390,844");
    // One made before phones had their screen learns it when opened.
    const older = made(factory, "A");
    delete older.screen;
    const board = factory.store.board("X-1");
    factory.store.saveBoard("X-1", withThing(board, older));
    await until(() => !prototypes.mode.runOf("X-1", "A").making);
    await prototypes.open("X-1", "A");
    await until(() => made(factory, "A").screen === "phone");
  } finally {
    prototypes.close();
    await factory.close();
  }
});

test("a new prototype in a phone app shows on a phone's screen while it is made", async () => {
  const factory = await explorationsFactory([], SERVER);
  try {
    const fresh = made(factory, "A");
    delete fresh.screen;
    const board = factory.store.board("X-1");
    factory.store.saveBoard("X-1", withThing(board, fresh));
    let changed = 0;
    const on = { store: () => factory.store, onChange: () => changed++ };
    const pocket = { folder: "/p/pocket", kind: "expo-app" };
    keepScreenOfProduct(on, "X-1", "A", pocket);
    assert.equal(made(factory, "A").screen, "phone");
    assert.equal(changed, 1);
    // Once it says, the product does not change it; what changed does.
    keepScreenOfProduct(on, "X-1", "A", {
      folder: "/p/web",
      kind: "react-web-app",
    });
    assert.equal(made(factory, "A").screen, "phone");
    assert.equal(changed, 1);
  } finally {
    await factory.close();
  }
});
