# Explorations

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does the team think an idea through with Doodle, and how is it sent to be built?

## What it does

Explorations (`/explorations`) are where the team works out what to build from
an idea: **one open talk** beside a board, with no stages and no order
([decision 0985](../../decisions/0985-explore-is-one-open-talk.md)).
**Doodle** is the coach: it draws whatever helps on the board, asks one
question at a time and says what it would do when asked. The **Expert** is the
devil's advocate: it says the one thing that would hurt most, and never holds
anything up. A **plan**, one text, grows while they talk and is what the
builder gets.

An exploration starts from a signal (Explore), from a sentence, from
Sprocket, from the starting points setup found, or from an issue in the
board's Backlog (a signal: Explore on it, see [Sieve](sieve.md)). A question
of the builder's about a card's goal opens here too
([goal questions](goal-questions.md)). The page of open boards:
[the Explorations page](explorations-page.md).

## The head

The title, one button that switches between **Plan** and **Board**, then
**Doodle** and **Expert** (each opens the panel [Sieve](sieve.md) has: the
face, its files, its tools), Drop ([dropping](dropping.md)) and **Send it to be
built**. The Plan button shows for a moment that something was written.

## The whiteboard

A board to think on (React Flow, pan and zoom). On it are the **cards**, the
**Your idea** card (the title and at most one line), the
[running app](prototypes.md), what the team adds, and arrows.

A **card** has no type. It holds what helps: text (Markdown) or a page of its
own (HTML) with tables, pictures, a slider, two answers to compare. A card
with a page of its own runs in a sealed frame: no network, no sign-in, nothing
of the board around it. A tap on a card becomes words in the talk, said once.
Every card keeps **every version** (older and newer are one tap away), and
each card has **Bigger**. A card that stops working is told to Doodle with the
team's next words. An agent never removes a card: it **puts it away**, one tap
away under "1 other, show it".

New cards stand side by side on a computer and below each other on a phone,
where the board opens on the newest, never too small to read. In the talk on a
phone **Show me** goes to the card Doodle means.

What the team adds floats at the foot of the board: a **pen** (a sketch or a
mark on a card) and **Add** (a file, a picture or a link; paste or drop
anything). It carries a "Yours" tag, is kept in `board.json` and is never
changed or removed by an agent. Old boards' drawings, choices, notes and
concepts open as they are; a person can still tap an open choice, and agents
only read them.

## The plan

One Markdown text per exploration, in three parts: **What it does**, **What
people see** and **What happens behind the scenes**. The last ends with "The
same, exact, for Bolt", folded. Doodle writes it as things are settled, a
passage at a time (`plan`), and every version before is kept. A person can
write in it; Doodle changes what they wrote only after they said so. It holds
only what came up in the talk: no names, and never word for word what somebody
said in a signal or an interview. A picture in it points at a card and follows
that card while exploring; a click shows it. The view has the estimate and
**Copy for GitHub**. It is kept in `plan.md` with its versions in `card.json`.
A plan of the old kind (lines agreed, left to Doodle) becomes the first version
of the text; what was only Doodle's idea is left out.

## Quick questions in the chat

Doodle asks one question at a time, with answers to tap, and below it **What
do you mean?** and **What would you do?** (with **Do that**): see
[quick questions](exploration-questions.md). Words sent while Doodle answers
join it ([steering](steering.md)); **Stop** ends it. The chat shows each step
Doodle takes, in the language shown, and says why in plain words, with **Try
again**, when it stops. Pictures can be put in a message (PNG, JPEG, GIF or
WebP up to 3.7 MB, six a message). The chat follows the answer while the
person stays at the newest words.

## Running the app

When it is worth trying, Doodle runs the change in a copy of the app and opens
it on a card, with the states of the feature as addresses on it
([prototypes](prototypes.md)). The factory opens every address and gives
Doodle pictures to compare before the team sees it. Doodle also uses a browser
to try it itself
([decision 0063](../../decisions/0063-doodle-tries-the-prototypes.md)), kept
between turns and closed after 15 quiet minutes. The made-up world and its
states stay as they were ([prototypes](prototypes.md)).

## How they work, and changing it

Doodle and the Expert are each a few readable files (`packages/skills/doodle/`,
`packages/skills/expert/`): how it works (`SKILL.md`), its tools, its pages and
example cards. A project's own in `factory/doodle/` or `factory/expert/` wins,
file by file, and an upgrade never touches it. `docs/our-way.md` in each is
where a team says how it wants things ("Start with what happens behind the
scenes.", "No Expert before I ask."), or tells Doodle.

Doodle's tools: `card`, `arrange` (arrows, put away, bring back),
`look_at_board`, `ask`, `plan`, `prototype` (and the made-up world's),
`call_expert`, `add_exploration` (park another idea as a signal),
`name_exploration`, `hand_off` and `drop`. It reads the product, searches
earlier explorations and, when a decision depends on a fact, the web, with
general words that never name the product, a customer or its data.

**Kobble holds only the promises**, in the tools, which refuse in a sentence
saying why: what a person wrote, drew or added is never changed or removed by
an agent; no version is lost; a card cannot reach the page, the sign-in or the
network; a running app is ready only when every address on its card opened and
works; only a person sends or drops.

## The Expert

A member of the talk. Nothing in the code makes it look by itself: when it
looks unasked is said in the description at the head of its `SKILL.md`
(before the first sketch, after a way was picked, when the app runs), which
Doodle reads with its `call_expert` tool; a team changes it there. The team
asks it with "@Expert …". It posts **one point**, resting on an established
principle (its rulebooks `product-rulebook.md`, `ui-rulebook.md` and
`tech-rulebook.md` are examples, and a page found online works too), or nothing.
The point shows what goes wrong, what it would change, and **Do it**,
**Leave it** and **Why?**; Do it has the Expert change the board itself
([the Expert does its point](expert-does.md)). Every Do it and Leave it is
logged (`kobble/reviewers/decisions.json`) and may become a **house rule** the
team confirms (Settings › AI models). Doodle takes no turn for a point; it
hears of it with the team's next words.

## The hand-off

**Send it to be built**: the Expert reads the plan next to the talk once
(`before-it-is-sent.md`) and looks for what the builder would have to guess
that people would notice, and for what nobody ever said. Nothing found: it
goes. Something found: one short message, with **Let's settle it** and **Let
Bolt decide**. The second writes the points into the plan as left to Bolt and
sends. The same plan sent again means the same. When the Expert cannot run,
the message says so and the plan can still be sent. `kobble hand-off` prints
what it found; the same command again means Let Bolt decide.

A prototype is never needed; with several on the board and none agreed, Doodle
asks which to build, or none. Then:

1. The plan is the ticket. An exploration that came from a ticket puts its plan
   into that ticket, which moves to **To do**; one started in Explore creates
   one. The board on the ticket is read only.
2. It reads the board again first and refuses when the agreement changed.
3. **The estimate** is a range from the last 30 cards Bolt built
   (`past-builds.ts`). Over the team's limit (Settings › AI models, Builder,
   "Ask before long cards") the card is made **Planned**
   ([planned cards](planned-cards.md)). Only when the team asks to split it,
   two to five parts, each its own card and pull request (`split.ts`).
4. The card carries the label `explored: <title>` and, until the hand-off is
   done, `factory: hand-off not finished`
   ([unfinished hand-off](unfinished-hand-off.md)). `handoff.md` keeps a copy.
5. The exploration keeps the card's number and closes. The prototype's copy is
   removed; its branch stays and the builder starts from it
   ([decision 0003](../../decisions/0003-build-from-the-agreed-prototype.md)).

What the team sees meanwhile: [quiet hand-off](quiet-hand-off.md). What reaches
the builder: [agreed reaches the builder](agreed-reaches-builder.md).

## Rules that must hold

- Only Explorations reads and writes the `explorations` records; others use
  its `ideas` plug.
- A prototype is never a condition for a hand-off.

## Where it lives

| Part            | Where                                                                                                                                        |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension   | `packages/server/src/extensions/explorations/`: `board-tools.ts`, `talks.ts`, `free-cards.ts`, `plan-text.ts`, `last-read.ts`, `ideas.ts`    |
| The board shape | `packages/core/src/kobble/board-shape.ts`                                                                                                    |
| The page        | `packages/dashboard/src/extensions/explorations/` (the board in `board/`)                                                                    |
| Their files     | `packages/skills/doodle/`, `packages/skills/expert/`; the card's writer `packages/skills/guides/handoff-spec.md`                             |
| The records     | `factory/kobble/explorations/X-<n>/`: `exploration.json`, `board.json`, `card.json`, `plan.md`, `conversation.md`, `pictures/`, `handoff.md` |

The routes are under `/api/kobble/explorations` and
`/api/kobble/exploration?id=…`; each change is told to the page as a
`kobble-changed` event. Commands: `kobble explorations`, `show`, `say`, `wait`,
`hand-off` and `answer`.

## Checked and not checked

Checked by tests: cards and their versions (`free-cards.test.ts`,
`doodle-tools.test.ts`), the plan text, the read at sending
(`last-read.test.ts`), the hand-off and its refusals
(`explorations-handoff.test.ts`), the estimate (`hand-off-estimate.test.ts`),
the card step (`card-create.test.ts`), the Expert (`expert*.test.ts`) and
Doodle's browser (`doodle-browser.test.ts`). Not checked by a test: what
Doodle draws or asks; that is its files' job.
