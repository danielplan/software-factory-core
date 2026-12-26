// Test: a persona tries a prototype, on its branch, through Testing's
// plug (Test it with a persona, on the prototype's card); the test shows on
// the card, and what they ran into is told to Doodle (test-notes.ts).

import {
  type KobbleStore,
  type PersonaTest,
  runningName,
} from "@software-factory/core";

import { field, optionalText } from "../../asked.ts";
import { Refused } from "../../refused.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import { explorationOf } from "./actions.ts";
import { withThing } from "./board-things.ts";
import { prototypeOf } from "./versions.ts";

// Test: a test on the prototype's branch, as the exploration's
// first persona; it shows on the prototype's card.
export function testPrototype(
  store: KobbleStore,
  testing: TestsPlug | null,
  body: unknown,
  // Whether the maker is at work on it now: then it is not tested.
  making: (id: string, key: string) => boolean = () => false,
): PersonaTest {
  const exploration = explorationOf(store, field(body, "id"));
  const key = field(body, "key");
  const board = store.board(exploration.id);
  const persona = exploration.personas[0];
  const made = prototypeOf(board, key);
  if (!made) throw new Refused(`${exploration.id} has no prototype ${key}.`);
  if (!persona)
    throw new Refused("Testing needs a persona: this exploration has none.");
  if (!testing)
    throw new Refused(
      "Testing is not installed: install it in the Marketplace (/extensions) to test a prototype.",
    );
  if (making(exploration.id, key))
    throw new Refused(
      `Prototype ${key} is being changed right now: try it once it is ready.`,
    );
  const test = testing.start({
    persona,
    task:
      optionalText(body, "task")?.trim() ||
      tryTask(runningName(made), made.difference ?? ""),
    on: made.branch,
  });
  store.saveBoard(
    exploration.id,
    withThing(board, { ...made, tests: [...made.tests, test.id] }),
  );
  return test;
}

// What the persona is asked to do when nothing else is said: use the
// prototype as on an ordinary day, for what it is for.
function tryTask(name: string, difference: string): string {
  const what = difference.trim();
  const day = `Use “${name}” the way you would on an ordinary day`;
  return what ? `${day}: ${what}` : `${day}.`;
}
