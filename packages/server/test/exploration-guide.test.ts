import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

import { guidesFolder } from "@software-factory/skills";

import { OPENING } from "../src/extensions/explorations/opening.ts";
import {
  doodleGuides,
  VOICE_RULES,
} from "../src/extensions/explorations/turn-prompt.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Doodle's guide is one short file (card #466): how a team really thinks an
// idea through. The rules the tools enforce are not said twice in it.

const guide = (name: string) => readFileSync(join(guidesFolder, name), "utf8");

test("Doodle's guide is one file of under 1,500 words, read at every turn", () => {
  const coach = guide("exploration-coach.md");
  const words = coach.split(/\s+/).filter(Boolean).length;
  assert.ok(words < 1500, `${String(words)} words`);
  assert.ok(!existsSync(join(guidesFolder, "show-what-you-get.md")));
  assert.match(coach, /^# Doodle/);
  assert.match(coach, /## The loop/);
  assert.match(coach, /\*\*The team decides\*\* what matters for the product/);
  assert.match(coach, /\*\*You decide\*\* only what the team hands you/);
  assert.match(coach, /\*\*First open up, then narrow down\.\*\*/);
  assert.match(coach, /two to four ways with really different results/);
  assert.match(coach, /work on that way only/);
  assert.match(coach, /\*\*Recommend\*\* one only when you narrow down/);
  assert.match(coach, /\*\*Show it, visually\.\*\*/);
  assert.match(coach, /The team never reads it/);
});

test("Doodle's ways are sketches first, a prototype follows the pick or when the team asks, words go inside a sketch, long ones are never refused", () => {
  const coach = guide("exploration-coach.md").replace(/\s+/g, " ");
  assert.match(coach, /A screen way is built from the product's real parts/);
  assert.match(coach, /only the part the choice is about, never a full page/);
  assert.match(coach, /Never invent a part; draw only a missing one yourself/);
  assert.match(coach, /say whether the parts came from its gallery or its code/);
  assert.doesNotMatch(coach, /Draw \(HTML or SVG\)|layout and labels/);
  assert.match(coach, /open up with two to four really different drawings/);
  assert.match(coach, /a sketch takes seconds/);
  assert.match(coach, /A prototype follows the pick, or when the team asks/);
  assert.match(coach, /try the picked way as a prototype\?/);
  assert.match(coach, /`variant` only for a detail that needs trying/);
  assert.doesNotMatch(coach, /Always propose prototypes/);
  assert.match(coach, /as states and moves or a flow/);
  assert.match(coach, /never seen the chat/);
  assert.match(coach, /Words that explain go inside the picture/);
  assert.match(coach, /nothing is refused for length/);
  assert.match(coach, /Icons are inline SVG, never fonts, files or addresses/);
  assert.doesNotMatch(coach, /`caption`|pictogram/i);
});

test("data-say is only for a real question to the team, never for the screen being drawn", () => {
  const coach = guide("exploration-coach.md").replace(/\s+/g, " ");
  assert.match(coach, /A real question to the team/);
  assert.match(coach, /The screen you draw is never one/);
  assert.match(coach, /plain picture, even when they look like options/);
});

test("a new exploration's first answer opens with sketches stacked under each other, a prototype only after a pick or when asked", () => {
  const opening = OPENING.replace(/\s+/g, " ");
  assert.match(
    opening,
    /two or three really different ways as sketches, never prototypes yet/,
  );
  assert.match(opening, /a screen built from the product's real parts/);
  assert.match(opening, /stacks them one under the other/);
  assert.match(
    opening,
    /A prototype comes only after a pick, or when the team asks for one/,
  );
  assert.doesNotMatch(opening, /side by side/);
});

test("ways open up first, stacked under each other, and narrow down on a pick: the others are removed", () => {
  const coach = guide("exploration-coach.md").replace(/\s+/g, " ");
  assert.match(coach, /stacks them under each other/);
  assert.match(
    coach,
    /the others are removed, and the picked one stays in place/,
  );
  assert.doesNotMatch(coach, /fold away/);
});

test("the prototype page tells Doodle to build it itself, in the copy only, from its first answer", () => {
  const prototype = guide("exploration-prototype.md");
  assert.match(
    prototype,
    /You build the prototype yourself, in this same chat/,
  );
  assert.match(prototype, /Start at once, in that\s+answer/);
  assert.match(prototype, /nowhere else/);
  assert.match(prototype, /Stop ends\s+the run and what you made stays/);
  assert.doesNotMatch(prototype, /Tinker|the maker/);
  assert.doesNotMatch(guide("exploration-coach.md"), /Tinker/);
});

test("the prototype page tells Doodle to find another way, never to ask the team for permissions, and to keep the chat in product words, in no more words than before", () => {
  const prototype = guide("exploration-prototype.md");
  assert.match(prototype, /find another way inside the prototype/);
  assert.match(prototype, /Never ask\s+the team to change settings or allow/);
  assert.match(prototype, /never end with what you did\s+not try/);
  assert.match(prototype, /Stop only when really stuck/);
  assert.match(prototype, /40-word chat rule/);
  const words = prototype.split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 480, `${String(words)} words`);
});

test("the prototype page has Doodle take content the product makes itself from where it is made, and settle that logic on the board first, in no more words than before", () => {
  const prototype = guide("exploration-prototype.md");
  assert.match(prototype, /content the product would\s+make itself/);
  assert.match(
    prototype,
    /the made-up world's data, the business's setup, its AI\), never fixed\s+text/,
  );
  assert.match(prototype, /Settle undecided logic on the board first/);
  assert.match(prototype, /source, rule, what shows when it doesn't fit/);
  assert.doesNotMatch(
    prototype,
    /words straight into the\s+screen in the team's language/,
  );
  const before = 480;
  const words = prototype.split(/\s+/).filter(Boolean).length;
  assert.ok(words <= before, `${String(words)} words`);
});

test("the Expert asks where each piece's content comes from and whether it fits every business, in no more words than before", () => {
  const expert = guide("expert.md");
  assert.match(expert, /where each one's content comes\s+from/);
  assert.match(
    expert,
    /fit every business the product is for \(one without sales, a new one with\s+no data\), not only this one/,
  );
  const words = expert.split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 1533, `${String(words)} words`);
});

// Voice rules ride on the turn prompt of a spoken message only.

test("the voice rules are in the turn prompt of a spoken message, never in the standing guide", () => {
  const coach = guide("exploration-coach.md");
  assert.doesNotMatch(coach, /When the team talks/);
  assert.doesNotMatch(coach, /Said out loud/);
  assert.match(VOICE_RULES, /Speak first, then draw, then ask/);
});

test("a spoken message carries the voice rules to Doodle, a typed one does not", async () => {
  const factory = await explorationsFactory([
    { calls: [], reply: "Typed." },
    { calls: [], reply: "Spoken." },
  ]);
  try {
    await factory.press("/say", { id: "X-3", text: "Typed words" });
    await factory.settled("X-3");
    await factory.press("/say", {
      id: "X-3",
      text: "Spoken words",
      spokenIn: "en",
    });
    await factory.settled("X-3");
    const [typed, spoken] = factory.seen.slice(-2);
    assert.doesNotMatch(typed?.prompt ?? "", /Speak first, then draw/);
    assert.match(spoken?.prompt ?? "", /Speak first, then draw/);
  } finally {
    await factory.close();
  }
});

test("the Expert checks whether the concept holds together, against the idea", () => {
  const expert = guide("expert.md");
  assert.match(
    expert,
    /\*\*product\*\*: does the concept hold together and make sense: rules that\s+clash, numbers that don't add up, cases the concept has no answer for,\s+pieces that are more than this change needs/,
  );
  assert.doesNotMatch(expert, /problem/i);
  assert.doesNotMatch(expert, /worth it/);
  assert.doesNotMatch(expert, /needed rather than asked for/);
  assert.match(
    expert,
    /the idea, the personas, what was heard, the story on the board/,
  );
});

// A prototype is never a condition for a hand-off (card #460): small
// screens go from the plan and the sketch, several unchosen ones are asked
// about once.

test("Doodle hands off without a prototype, and asks once which one when several are unchosen", () => {
  const coach = guide("exploration-coach.md");
  const prototype = guide("exploration-prototype.md");
  assert.match(prototype, /never a condition for hand-off/i);
  assert.match(
    prototype,
    /With several variants and\s+none picked, ask once which one/,
  );
  const handoff = guide("exploration-handoff.md");
  assert.match(handoff, /They don't need to try a\s+prototype first/);
  assert.doesNotMatch(coach + handoff, /only after they tried/i);
  assert.doesNotMatch(
    coach + handoff,
    /never offer to hand off while several/i,
  );
});

test("Doodle thinks the chosen way through against other data and situations, and asks about holes and tooling instead of filling them", () => {
  const coach = guide("exploration-coach.md").replace(/\s+/g, " ");
  assert.match(coach, /\*\*Think it through\.\*\*/);
  assert.match(coach, /other data \(none, very many, long or odd values/);
  assert.match(
    coach,
    /other people \(another role, a first visit, no permission/,
  );
  assert.match(coach, /other moments \(undo, a service or the AI failing\)/);
  assert.match(coach, /look for what breaks it/);
  assert.match(
    coach,
    /Bring cases that change the design to the board one at a time/,
  );
  assert.match(
    coach,
    /asked with your pick, never written on the plan as your own/,
  );
  assert.match(coach, /Never fill a hole yourself: find it, ask it/);
  assert.match(coach, /which service or model does each job, local or hosted/);
  assert.match(coach, /look up two or three named tools and ask/);
  assert.match(
    coach,
    /the named tool for each job \(never "an established service"\)/,
  );
  assert.match(coach, /\*\*left to Doodle\*\* \(the team said so\)/);
  assert.match(coach, /A tooling choice without a named tool is not ready/);
  assert.match(
    guide("exploration-handoff.md").replace(/\s+/g, " "),
    /A hole still open: ask it in the chat first/,
  );
  assert.doesNotMatch(coach, /\*\*proposed\*\*/);
  assert.match(
    guide("exploration-prototype.md"),
    /the cases found while thinking it through/,
  );
  const spec = guide("handoff-spec.md").replace(/\s+/g, " ");
  assert.match(spec, /never fill an undiscussed step yourself/);
  assert.match(spec, /goes back to the chat as questions/);
  assert.doesNotMatch(spec, /Start each such line with _Proposed:_/);
});

// Card #465: a command the permissions refuse for naming the product's folder,
// and a command that starts with a folder change, cost Doodle a step.

test("the prototype page has Doodle look at the product with its reading tools, never a command, and start no command with a folder change", () => {
  const prototype = guide("exploration-prototype.md").replace(/\s+/g, " ");
  assert.match(
    prototype,
    /Look at the product \(list, count, show lines, search\) with Glob, Grep and Read, never a command/,
  );
  assert.match(prototype, /one naming its folder is refused on purpose/);
  assert.doesNotMatch(prototype, /a refusal is the factory's bug/);
  assert.match(prototype, /Start no command with `cd`: use full paths/);
});

// Card #599: a prototype shows the whole screen and every state found, so the
// builder has nothing left to invent.

test("the prototype page has Doodle show the whole page and every state found, each by its ?state= address, in no more words than before", () => {
  const raw = guide("exploration-prototype.md");
  const prototype = raw.replace(/\s+/g, " ");
  assert.match(prototype, /Show the whole page the change sits on/);
  assert.match(prototype, /never only the changed part/);
  assert.match(
    prototype,
    /every state, the cases found while thinking it through \(empty, busy, long values, a problem, slow, first visit\)/,
  );
  assert.match(prototype, /opens by its address, `\?state=empty`/);
  assert.match(prototype, /the builder takes them as the full list/);
  const words = raw.split(/\s+/).filter(Boolean).length;
  assert.ok(words <= 480, `${String(words)} words`);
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
    /Its states are the full list, not a start\.\*\* Each opens by its address \(`\?state=<name>`\)/,
  );
  const check = readFileSync(
    join(guidesFolder, "..", "skills", "check-feature", "SKILL.md"),
    "utf8",
  ).replace(/\s+/g, " ");
  assert.match(check, /every state the prototype lists, by its `\?state=`/);
});

// Card #609: Doodle walks a feature through as journeys, digs from each step,
// plans an Install offer for a missing tool, and checks the plan is ready
// before the summary of what the team gets. It lives in a guide of its own
// (exploration-journeys.md), read at every turn with the main one, which may
// not grow.

const journeys = () => guide("exploration-journeys.md").replace(/\s+/g, " ");

test("Doodle reads the journeys guide at every turn, beside the main one", () => {
  assert.ok(doodleGuides().includes(guide("exploration-journeys.md")));
  const words = guide("exploration-journeys.md")
    .split(/\s+/)
    .filter(Boolean).length;
  assert.ok(words < 400, `${String(words)} words`);
});

test("Doodle walks the feature as journeys on today's install, one step at a time, with a red card per problem", () => {
  const text = journeys();
  assert.match(text, /\*\*Walk the journeys\.\*\*/);
  assert.match(
    text,
    /Draw the feature on the board as journeys: each step as a real person on today's install, with what it needs under it \(tools, models, data, permissions\)/,
  );
  assert.match(text, /from both sides: UI\/UX .* and Tech/);
  assert.match(text, /lead one step at a time and dig from the step itself/);
  assert.match(text, /not from a fixed list/);
  assert.match(
    text,
    /what if it isn't \(an install made before this, a missing tool or model, no data, a small computer\)/,
  );
  assert.match(text, /a red card beside its step on the board/);
  assert.match(text, /the team taps what to do with it/);
});

test("Doodle plans an Install offer, with the steps by hand as the fallback, when a needed tool is missing on an existing install", () => {
  assert.match(
    journeys(),
    /missing on an existing install, plan an \*\*Install\*\* offer \(the factory's setup installable\) instead of only an error, with the steps to fix it by hand listed when the install fails/,
  );
});

test("Doodle runs a readiness check before the hand-off summary, also when Hand off is clicked, then proposes the plan", () => {
  const text = journeys();
  assert.match(
    text,
    /\*\*Readiness check\.\*\* Before you say what they'll get, check the plan: every journey step is covered in UI\/UX and in Tech, every Tech line names a real tool \(never "an established service"\), and no Expert point is open/,
  );
  assert.match(text, /Hand off is a turn for you/);
  assert.match(text, /never the hand-off itself/);
  assert.match(text, /A gap is asked in the chat/);
  assert.match(text, /only a plan that passes gets the summary/);
  assert.match(text, /\*\*Then propose\*\* the plan from the walk/);
});

test("Doodle shows a few short lines of what they'll get and nothing else, and hands off only on their yes", () => {
  const text = journeys();
  assert.match(text, /ask tool, `ready`/);
  assert.match(text, /at most four short lines/);
  assert.match(text, /no journeys, needs, settled points or checks/);
  assert.match(text, /they stay in the plan/);
  assert.doesNotMatch(text, /`settled`|`checks`|`journeys`/);
  assert.match(text, /hand it off only on their yes/);
});

test("Doodle checks the summary against the latest decisions before showing it, and fixes a line that contradicts one", () => {
  const text = journeys();
  assert.match(
    text,
    /Before you show it, check each line against the latest decisions, in the chat and on the board/,
  );
  assert.match(text, /a line that contradicts one is fixed first/);
});
