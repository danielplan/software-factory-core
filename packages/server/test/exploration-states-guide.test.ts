import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

import { doodleGuides } from "../src/extensions/explorations/turn-prompt.ts";

// What Doodle's guides say about a prototype's states (cards #599, #624 and
// #671): the whole page, the feature's moments, and data sets only when named.

const guide = (name: string) => readFileSync(join(guidesFolder, name), "utf8");

// Card #599: a prototype shows the whole screen, so the builder has nothing
// left to invent. Card #671: its states are the moments of the feature.

test("the prototype page has Doodle show the whole page and send it to the feature's states, in no more words than before", () => {
  const raw = guide("exploration-prototype.md");
  const prototype = raw.replace(/\s+/g, " ");
  assert.match(prototype, /Show the whole page the change sits on/);
  assert.match(prototype, /never only the changed part/);
  assert.match(prototype, /moments of the feature/);
  const words = raw.split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 480, `${String(words)} words`);
});

test("the states page has Doodle list the moments of the feature, build the way in, open each one, and keep them right on a change", () => {
  const states = guide("exploration-states.md").replace(/\s+/g, " ");
  assert.match(states, /A state is a moment in using this feature/);
  assert.match(
    states,
    /List them from the idea and the plan, in the team's words/,
  );
  assert.match(states, /usually 3 to 7/);
  assert.match(states, /Each is one click and opens exactly that moment/);
  assert.match(states, /action `states`/);
  assert.match(states, /You build the way in/);
  assert.match(states, /never goes to the builder as product code/);
  assert.match(states, /Sets of made-up data are not states by default/);
  assert.match(
    states,
    /Open every state before you say the prototype is ready/,
  );
  assert.match(states, /which looks the same as another/);
  assert.match(states, /One that cannot be fixed is taken out/);
  assert.match(
    states,
    /"I couldn't see this screen" is not a finished prototype/,
  );
  assert.match(states, /The address sets everything its name promises/);
  assert.match(states, /Every screen the plan names has a state, or a reason/);
  assert.match(states, /`leftOut`/);
  assert.match(states, /switch with action `situation`/);
  assert.match(states, /never run the project's reset\s+command yourself/);
  assert.match(states, /A moment opens the same way every time/);
  assert.match(states, /`data` on the moment/);
  assert.match(states, /use action `check`/);
  assert.match(states, /fresh browser, one picture of each/);
  assert.match(states, /sends you back with what it found/);
  assert.match(states, /A change keeps them right/);
  assert.match(
    states,
    /The builder takes this list as what to build and check/,
  );
  assert.ok(doodleGuides().includes("A state is a moment"));
});

// Card #624: a situation shows on a prototype only when its page reads the
// world or `?state=`, and Doodle looks at each before it is offered.

test("the world page has Doodle offer only situations the page shows, from the world or ?state=, and look at each one against the everyday one", () => {
  const world = guide("exploration-world.md").replace(/\s+/g, " ");
  assert.match(
    world,
    /shows a situation only from the world or from `\?state=`, nothing else/,
  );
  assert.match(
    world,
    /Picking a situation on the board opens the page at that address/,
  );
  assert.match(world, /only when you name\s+it in `data`/);
  assert.match(world, /A page that does neither gets no switch/);
  assert.match(world, /`offer`/);
  assert.match(world, /name only the ones this change handles/);
  assert.match(world, /Look at each state before it stays/);
  assert.match(world, /compare it with the everyday one/);
  assert.match(world, /`drop_state`, never offered/);
});

test("the builder's guides take a prototype's states as the full list and expect the whole page", () => {
  const factory = (name: string) =>
    readFileSync(
      join(guidesFolder, "..", "skills", "factory", name),
      "utf8",
    ).replace(/\s+/g, " ");
  assert.match(factory("board.md"), /its whole page and every state it lists/);
  const board = factory("from-a-prototype.md");
  assert.match(board, /shows the whole page it changes/);
  assert.match(
    board,
    /Its states are the full list, not a start\.\*\* Each is a moment of the feature and opens by its address/,
  );
  const checker = (name: string) =>
    readFileSync(
      join(guidesFolder, "..", "skills", "check-feature", name),
      "utf8",
    ).replace(/\s+/g, " ");
  assert.match(checker("SKILL.md"), /\[against\.md\]\(against\.md\)/);
  assert.match(
    checker("against.md"),
    /every state the prototype lists, by its address/,
  );
});
