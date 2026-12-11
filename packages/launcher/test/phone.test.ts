import assert from "node:assert/strict";
import { test } from "node:test";

import type { Part } from "@software-factory/core";

import { newPartLight, phoneOf, setLight } from "../src/part-light.ts";

const app: Part = {
  id: "app",
  name: "App",
  area: "products",
  does: "The phone app.",
  dependsOn: [],
  run: ["npx", "expo", "start"],
  port: { fixed: 8081 },
  phone: "expo-go",
  start: "auto",
};

function running(part: Part) {
  const inner = newPartLight(part);
  setLight(inner, "running", null);
  return inner;
}

test("a running phone app opens in Expo Go at its port on this computer's network address", () => {
  assert.equal(
    phoneOf(app, running(app), 8081, "computer.lan"),
    "exp://computer.lan:8081",
  );
});

test("no phone address while it does not run, without devices let in, or for a part that is no phone app", () => {
  assert.equal(phoneOf(app, newPartLight(app), 8081, "computer.lan"), null);
  assert.equal(phoneOf(app, running(app), 8081, ""), null);
  assert.equal(phoneOf(app, running(app), null, "computer.lan"), null);
  const web = { ...app, phone: undefined };
  assert.equal(phoneOf(web, running(web), 8081, "computer.lan"), null);
});
