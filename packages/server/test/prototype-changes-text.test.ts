import assert from "node:assert/strict";
import { test } from "node:test";

import { boardText } from "../src/extensions/explorations/board-things.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The kobold sees what the team asked to change on a prototype, in order,
// so it can step back once the chain gets long.

function prototype(changes?: string[]) {
  return {
    id: "prototype-a",
    kind: "prototype" as const,
    agreed: false,
    place: null,
    by: "kobold" as const,
    key: "A",
    name: "One",
    difference: "",
    branch: "proto/X-1-a",
    tests: [],
    ...(changes ? { changes } : {}),
  };
}

test("a prototype's changes show in the board text, a long chain shortened", async () => {
  const factory = await explorationsFactory();
  try {
    const exploration = factory.store.get("explorations", "X-1");
    assert.ok(exploration);
    const none = boardText(exploration, {
      things: [prototype()],
      links: [],
    });
    assert.doesNotMatch(none, /changed/);
    const few = boardText(exploration, {
      things: [prototype(["bigger numbers", "a red badge"])],
      links: [],
    });
    assert.match(
      few,
      /changed 2 times:\n {4}1\. bigger numbers\n {4}2\. a red badge/,
    );
    const many = Array.from(
      { length: 9 },
      (_, at) => `change ${String(at + 1)}`,
    );
    const long = boardText(exploration, {
      things: [prototype(many)],
      links: [],
    });
    assert.match(long, /changed 9 times:/);
    assert.match(
      long,
      /1\. change 1\n {4}2\. change 2\n {4}…\n {4}7\. change 7\n {4}8\. change 8\n {4}9\. change 9/,
    );
    assert.doesNotMatch(long, /change 5/);
  } finally {
    await factory.close();
  }
});
