import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { standIn } from "./pretend-claude.ts";
import { DIARY, NOAH, PLAN, plans, testFactory } from "./testing-factory.ts";

// What Mimic's plan holds: several people in one test, and a persona added
// only when it is sent off.

test("several people in one test, each with their days; no answer when the days did not show it", async () => {
  const MIA = {
    persona: "mia",
    story: "Mia gardens on weekends.",
    days: [{ title: "Mon", situations: ["8:10 Looks for gloves"] }],
  };
  const seen: string[] = [];
  const factory = await testFactory(() => ({
    run: (options) => {
      seen.push(options.prompt);
      const part = options.prompt.slice(0, 6);
      const by: Record<string, object> = {
        "Part 0": { ...PLAN, people: [MIA, NOAH] },
        "Part 1": DIARY,
        "Part 2": {
          answer: null,
          signals: [{ type: "bug", text: "Gone.", step: 3 }],
        },
      };
      const said = by[part];
      return Promise.resolve({ ok: true, text: JSON.stringify(said) });
    },
  }));
  try {
    const question = "Do people pay in the evening?";
    const { plan } = await plans(factory, { question });
    assert.equal(plan.title, question);
    assert.match(seen[0] ?? "", /Keep the days ordinary/);
    const started = await factory.start(plan);
    const page = await factory.finished(started.body.test.id);
    assert.equal(page.test.title, question);
    assert.equal(page.test.question, question);
    assert.equal(page.test.answer, null);
    assert.deepEqual(
      page.test.people.map((one) => one.name),
      ["Mia", "Noah"],
    );
    assert.deepEqual(
      page.moments.map((one) => [one.number, one.persona]),
      [
        [1, "mia"],
        [2, "mia"],
        [3, "noah"],
        [4, "noah"],
      ],
    );
    assert.equal(page.moments[2]?.signals[0]?.personaName, "Noah");
    // The one living a day is never told the question.
    const days = seen.filter((one) => one.startsWith("Part 1"));
    assert.ok(days.every((one) => !one.includes(question)));
    assert.match(seen.at(-1) ?? "", /wanted to find out: Do people pay/);
  } finally {
    factory.close();
  }
});

test("with no persona yet the plan suggests one, added only when it is sent off", async () => {
  const NEW = {
    name: "Ina",
    place: "Gardener, Graz",
    about: "Buys tools.",
    story: "Ina…",
    days: [{ title: "Sat", situations: ["11:00 Needs a spade"] }],
  };
  const factory = await testFactory(
    () => standIn([JSON.stringify({ ...PLAN, people: [NEW] }), null]).claude,
    () => new Promise(() => {}),
  );
  try {
    rmSync(join(factory.root(), "kobble", "personas"), {
      recursive: true,
      force: true,
    });
    const names = async () =>
      (
        await factory.read<{ personas: { name: string }[] }>(
          "/api/kobble/testing",
        )
      ).personas.map((one) => one.name);
    const { plan } = await plans(factory, {});
    assert.equal(plan.people[0]?.id, null);
    assert.deepEqual(await names(), []);
    await factory.start(plan);
    assert.deepEqual(await names(), ["Ina"]);
  } finally {
    factory.close();
  }
});
