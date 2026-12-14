import assert from "node:assert/strict";
import { test } from "node:test";

import type { Claude } from "@software-factory/core";

import { Talk } from "../src/coach/talk.ts";
import { fileRefusals } from "../src/extensions/explorations/refusals.ts";
import type { NewSignal, SignalsPlug } from "../src/plugs/signals.ts";

// A refusal of Doodle's permissions is Kobble's bug: it is filed as a signal
// with the tool and the path, once, and never shown to the team.

function plug() {
  const filed: NewSignal[] = [];
  const signals = {
    report: (news: NewSignal[]) => {
      filed.push(...news);
      return [];
    },
  } as unknown as SignalsPlug;
  return { filed, signals };
}

test("a refusal is filed once as a bug with the tool and the path, and not without Signals", () => {
  const { filed, signals } = plug();
  const file = fileRefusals(() => signals);
  file("X-1", [{ tool: "Edit", path: "/copy/a.ts" }]);
  file("X-1", [{ tool: "Edit", path: "/copy/a.ts" }]);
  file("X-2", [{ tool: "Bash", path: "npm run build" }]);
  const [edit, command, ...more] = filed;
  assert.ok(edit && command && more.length === 0);
  assert.equal(edit.type, "bug");
  assert.equal(edit.source, "errors");
  assert.match(edit.text, /Edit on \/copy\/a\.ts/);
  assert.match(command.text, /Bash on npm run build/);
  const without = fileRefusals(() => null);
  assert.doesNotThrow(() => {
    without("X-1", [{ tool: "Edit", path: "/a" }]);
  });
});

test("a turn that was refused something tells it, and the words it wrote stay the chat's", async () => {
  const claude: Claude = {
    run: () =>
      Promise.resolve({
        ok: true,
        text: "Done.",
        refused: [{ tool: "Write", path: "/copy/b.ts" }],
      }),
  };
  const seen: string[] = [];
  const talk = new Talk({
    claude,
    cwd: "/p",
    onChange: () => undefined,
    onRefused: (refused) => {
      seen.push(...refused.map((one) => one.path));
    },
  });
  await talk.answer("Build it", undefined, { readOnly: true });
  assert.deepEqual(seen, ["/copy/b.ts"]);
  assert.equal(talk.messages.at(-1)?.text, "Done.");
});
