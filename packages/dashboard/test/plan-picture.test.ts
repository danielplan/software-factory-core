import assert from "node:assert/strict";
import { test } from "node:test";

import {
  appPicture,
  planPicture,
} from "../src/extensions/explorations/plan-pieces.ts";

const card = { id: "card-1", kind: "card", title: "The basket" };
const app = {
  id: "card-a",
  kind: "card",
  key: "A",
  branch: "proto/X-1-a",
  history: [
    { commit: "a".repeat(40), pictures: [""] },
    { commit: "b".repeat(40), pictures: [""] },
    { commit: "c".repeat(40) },
  ],
};
const things = [card, app, { id: "choice-1", kind: "choice" }] as never;

test("a plan's picture shows what the card it points at shows", () => {
  assert.deepEqual(planPicture(things, "card-1", "X-1"), {
    kind: "card",
    card,
  });
});

test("a card that runs the app is shown by the last picture taken of it", () => {
  assert.deepEqual(planPicture(things, "card-a", "X-1"), {
    kind: "app",
    card: app,
    src: "/api/kobble/explorations/version-picture?id=X-1&name=A-bbbbbbbbbbbb-base.png",
  });
});

test("what is not a card, or gone, is only named", () => {
  assert.equal(planPicture(things, "choice-1", "X-1"), null);
  assert.equal(planPicture(things, "card-9", "X-1"), null);
});

test("the app's last picture, none when none was taken", () => {
  assert.equal(
    appPicture(app as never, "X-1"),
    "/api/kobble/explorations/version-picture?id=X-1&name=A-bbbbbbbbbbbb-base.png",
  );
  assert.equal(appPicture({ key: "B" }, "X-1"), null);
});
