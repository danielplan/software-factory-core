# Doodle and the Expert

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md) · [Explorations](explorations.md)

**Type:** Reference · Answers: how do Doodle and the Expert work, and how does a team change them?

## How they work, and changing it

Doodle and the Expert are each a few readable files (`packages/skills/doodle/`,
`packages/skills/expert/`): how it works (`SKILL.md`), its tools, its pages and
example cards. A project's own in `factory/doodle/` or `factory/expert/` wins,
file by file, and an upgrade never touches it. `docs/our-way.md` in each is
where a team says how it wants things ("Start with what happens behind the
scenes.", "No Expert before I ask."), or tells Doodle.

Doodle's instructions hold `SKILL.md`, `tools.md` and the pages of `docs/`
whole. An example card in `cards/`, a team's own too, is only named there,
with what its first comment says it is for; the files are written to
`factory/scratch/guides/doodle/`, where Doodle opens one when it helps. Of
each product they hold its packages and, from `BLUEPRINT.md` and the pages it
links to, the opening words, **What must always work** and **Libraries**; its
other parts are named with the file, to open when the talk needs one
(`doodle-files.ts`). A drawing shows how it will be, with
[one circle](sketch-notes.md) on what is new; what could go wrong is said in
the talk.

Doodle's tools: `card`, `arrange` (arrows, put away, bring back),
`look`, `ask`, `write_plan`, `run_app`, `call_expert`, `park` (another idea
as a signal), `send` and `drop`. It reads the product, searches
earlier explorations and, when a decision depends on a fact, the web, with
general words that never name the product, a customer or its data.

**Kobble holds only the promises**, in tools that refuse saying why: what a person wrote, drew or added is never changed or removed by
an agent; no version is lost; a card cannot reach the page, the sign-in or the
network; a running app is ready only when every address on its card opened and
works; only a person sends or drops.

## The Expert

A member of the talk, in its violet box. It reads and changes nothing, and it
never posts a message with buttons of its own
([decision 1177](../../../decisions/1177-the-expert-asks-one-question-at-a-time.md)).
It looks:

- **along**, after each answered question and each new or changed drawing, in
  the background; it speaks only when something would really go wrong;
- **once over the whole plan**, before what the team will get is first shown
  ([sending it to be built](hand-off.md));
- **when asked**: **What does the Expert think?** under **Not sure?**, its face
  on a card of the board or at a part of the plan, or "@Expert …" in words
  (Doodle's `call_expert`). A press adds no message in the person's name, and
  while it looks its face moves beside **The Expert is looking** (on a card,
  the card glows).

**What it finds** is kept in the exploration's `expert.json`, each finding with
what became of it. A real choice is **one question that the Expert asks**: one
box with its face and name, what it noticed in at most two short sentences,
**Why?**, the question, the answers, and a quiet **Let Bolt decide**. Doodle
asks it, with `ask` naming the finding; what has one clear answer it fixes
and says in a line. Asked under Doodle's own question, the Expert only says
what it thinks there, under Doodle's answers, so there are never two sets of
answers.

**Why?** opens the page written with the finding: what happens, what each
answer costs, and how it knows, as the HTML of a card, with links to a card
(`card:card-3`, the board moves there), a ticket (`ticket:12`), a page of the
docs or a web page it read.

When it looks is said in the description at the head of its `SKILL.md`, which
a team changes, with `docs/our-way.md` for how it wants things. House rules a
team confirmed before stay (Settings › AI models); the Expert proposes no new
ones. Older explorations show the Expert's points as they were, without
buttons.
