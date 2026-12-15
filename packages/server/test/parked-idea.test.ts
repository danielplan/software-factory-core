import assert from "node:assert/strict";
import { test } from "node:test";

import type { ExplorationsView } from "../src/extensions/explorations/views.ts";
import { explorationsPlug } from "../src/extensions/explorations/support.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// An idea that comes up while exploring is kept as a signal, not as an
// exploration of its own.

test("another idea that comes up, the kobold parks it as a signal in Signals", async () => {
  const factory = await explorationsFactory([
    {
      calls: [
        [
          "add_exploration",
          {
            title: "A shared marketplace",
            idea: "Teams cannot share their extensions with each other.",
          },
        ],
      ],
      reply: "Parked it.",
    },
  ]);
  try {
    await factory.press("/start", { id: "X-3" });
    await factory.settled("X-3");
    assert.match(
      factory.answers[0]?.[0] ?? "",
      /Parked “A shared marketplace” as signal S-\d+ in Signals/,
    );
    const parked = factory.store
      .all("signals")
      .find((one) => one.text.includes("share their extensions"));
    assert.deepEqual(
      [parked?.source, parked?.type, parked?.status],
      ["note", "idea", "new"],
    );
    const view = await factory.read<ExplorationsView>(
      "/api/kobble/explorations",
    );
    assert.ok(
      ![...view.exploring, ...view.done].some(
        (row) => row.title === "A shared marketplace",
      ),
    );
  } finally {
    await factory.close();
  }
});

test("Sprocket's guide and tools call a kept idea a signal, never a waiting exploration", () => {
  const plug = explorationsPlug({
    store: () => {
      throw new Error("not needed");
    },
    personas: () => null,
    signals: () => null,
    talks: {
      window: { plan: () => undefined },
      begin: () => Promise.resolve(),
      say: () => Promise.resolve(),
    },
    changed: () => undefined,
  });
  const park = plug.handOffs.find((one) => one.name === "add_exploration");
  assert.match(plug.guide, /signal in Signals/);
  assert.match(park?.description ?? "", /signal in Signals/);
  assert.doesNotMatch(`${plug.guide} ${park?.description ?? ""}`, /Waiting/);
});
