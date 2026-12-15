import assert from "node:assert/strict";
import { test } from "node:test";

import { withoutActivity } from "../src/app/activity.ts";
import type { State, WorkView } from "../src/api.ts";
import { stage } from "./stage.ts";

// The page's stream sends the whole state only when something other than a
// job's line changed; a line goes as an `activity` event of its own.

// What the stream sent, one message each: its event name and its data.
async function messages(
  stream: ReadableStreamDefaultReader<Uint8Array>,
  until: (all: { event: string; data: string }[]) => boolean,
) {
  const found: { event: string; data: string }[] = [];
  let text = "";
  while (!until(found)) {
    const { value, done } = await stream.read();
    assert.equal(done, false);
    text += new TextDecoder().decode(value);
    const parts = text.split("\n\n");
    text = parts.pop() ?? "";
    for (const part of parts) {
      const lines = part.split("\n");
      const event = lines.find((line) => line.startsWith("event: "));
      const data = lines.find((line) => line.startsWith("data: "));
      if (data)
        found.push({
          event: event?.slice(7) ?? "state",
          data: data.slice(6),
        });
    }
  }
  return found;
}

test("a job's line is an activity event; an unchanged state is sent once", async () => {
  const { server, base, changed, activity } = await stage();
  const response = await fetch(`${base}/api/events`);
  const stream = response.body!.getReader();
  try {
    changed();
    activity({ number: 2, activity: "Reading", steps: ["Reading"] });
    changed();
    changed();
    activity({
      number: 2,
      activity: "Editing a file",
      steps: ["Reading", "Editing a file"],
    });
    const told = await messages(stream, (all) =>
      all.some((one) => one.data.includes("Editing a file")),
    );
    // First the build served (empty: this page has none), then the changes.
    assert.deepEqual(
      told.map((one) => one.event),
      ["page", "state", "activity", "activity"],
    );
    assert.deepEqual(JSON.parse(told[3]?.data ?? ""), {
      number: 2,
      activity: "Editing a file",
      steps: ["Reading", "Editing a file"],
    });
  } finally {
    await stream.cancel();
    server.closeAllConnections();
    server.close();
  }
});

const working = (steps: string[]) => ({
  number: 2,
  title: "A greeting",
  what: "building",
  activity: steps.at(-1) ?? null,
  steps,
});

// A state with one card being built, as far as the stream looks at it.
function stateOf(steps: string[], title = "A greeting"): State {
  const work = {
    cards: [],
    builder: {
      on: true,
      working: { ...working(steps), title },
      also: [working(steps)],
      activity: steps.at(-1) ?? null,
      steps,
      problem: null,
    },
    coach: { on: false, working: null, also: [], steps: [] },
  } as unknown as WorkView;
  return { mode: "factory", work } as unknown as State;
}

test("states that differ only in the jobs' lines read the same", () => {
  assert.equal(
    withoutActivity(stateOf(["Reading"])),
    withoutActivity(stateOf(["Reading", "Editing a file"])),
  );
  assert.notEqual(
    withoutActivity(stateOf(["Reading"])),
    withoutActivity(stateOf(["Reading"], "Another title")),
  );
});
