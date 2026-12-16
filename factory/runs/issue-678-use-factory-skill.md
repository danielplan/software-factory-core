# Card #678: The kobble skill becomes use-factory, with what the owner's assistant learned

Card: https://github.com/danielplan/software-factory-core/issues/678

## Plan (from the card)

The `kobble` skill is renamed `use-factory` everywhere it is named, keeps all it says (what #675 added too),
and takes in the rules the owner's own assistant learned. What does not fit on the page goes on second pages beside it.
The command `software-factory kobble …` keeps its name. No new commands, no new rights.

## Status

Built, checked near the change; the factory's full verify is still to run.

## Done

- `packages/skills/skills/kobble/` is now `use-factory/` (`git mv`, history kept).
  - `SKILL.md` (about 960 words): the factory builds; the two places to explore; the move into an exploration only when something is unclear; hand-off; "You decide" is not a blank cheque (the merged "what they will get" and up to three picks); the commands; the board; say where things are; never through the command.
  - `writing-the-card.md`: the plan is all the builder sees, the person's own words, why earlier tries missed, the check is the case that failed, one card; order (`card depends` before `card agree`, a card on the same part); adding to a card (To do: comment and new agree; being built: a card of its own that depends on it, pause and send back from the page).
  - `on-the-board.md`: a stuck builder or feature check (cause first, then answer with what changed), ideas not ready (an issue, first line says so), several projects in one Kobble.
- The description is the card's, shortened to 293 characters (the size check refuses a line over 300; the skills' list reads it from one line).
- The `factory` skill links `use-factory`.
- Docs: `docs/reference/skills.md`, `features/what-you-will-get.md`, `owner-token.md` (also: a card, an exploration only when unclear), the lesson in `ways-on-the-board.md`.
  Decisions 0072 and 0075 and old run files keep the old name: they are history.
- This repository's own installed copies (`.claude/skills`, `.agents/skills`) refreshed with `installSkills`.
- Upgrade: `install-skills.ts` already removes a skill folder the factory put there and no longer ships, so `kobble` goes from both folders and `use-factory` comes, whatever the team changed in it (as other renames).
  `renamed-skills.ts` also names `kobble` → `use-factory` for the backticked name in a project's `AGENTS.md`.
  No migration: nothing a company has to do by hand.

## Plan and checks

1. Skills test: no skill called `kobble`; `use-factory` described as the card says; each rule's words on its page; pages within 1,200 words and linked.
2. Install test: an old marked `kobble` folder (edited by the team) in both folders is gone after `installSkills`; `use-factory` with its pages is there.
3. Renamed-skills test: `` `kobble` `` in `AGENTS.md` becomes `` `use-factory` ``; `software-factory kobble board` stays.
4. `git grep` finds the old skill's name only in decisions and run files.

## Reach

- Every project gets `use-factory` at its next upgrade, and loses `kobble` (the folder is the factory's, marked).
- Other users of the name: the `factory` skill's link (changed); docs (changed); the command's help never named the skill.
- The "page" limits: the skill's page and its two pages are within 1,200 words; no line over 300 characters.

## Not proven here

The card's last checks need the real AI in a demo project ("Make the button green" leads to what they will get and a card;
a card that needs another has its dependency set before it is agreed; "Add this too" for a card being built leads to a second card that depends on it).
They are for the feature check.

## Later

- `packages/core/test/no-company.test.ts` finds words in files this card did not touch
  (`factory/scratch/dist-554/…`, `factory/runs/issue-580-…`, `-606-`, `-661-`, `docs/reference/lessons/checking-the-core.md`).

## Refactor

Reviewed the diff against the card: the skill's three pages (no rule twice; the "you decide" rule and the hand-off steps merged into one place), the upgrade path (`install-skills.ts` removes the old folder, `renamed-skills.ts` renames the name in `AGENTS.md`, one entry), the docs and the tests.
One change: the size test had an assertion that only checked the file is not empty; removed.
Nothing else worth changing: no new code beyond one list entry, no library question, every file within the limits.

## Result

### What was built

The `kobble` skill is now `use-factory` (`packages/skills/skills/use-factory/`: `SKILL.md` and two pages beside it, `writing-the-card.md` and `on-the-board.md`). Everything the old skill said is kept (what #675 added too); the owner's assistant's rules are in it, each where it belongs: the factory builds, "You decide" shows what they will get and at most three picks, writing the card, order between cards, adding to a card, ideas that are not ready, a stuck builder, several projects, say where things are. An upgrade takes `kobble` out of `.claude/skills` and `.agents/skills` and brings `use-factory`. The command `software-factory kobble …` keeps its name.

### How to try it

In a project, run `npx software-factory upgrade`, then look in `.claude/skills` and `.agents/skills`: `use-factory` is there, `kobble` is not. In Claude Code, type `/use-factory` and a change ("make the retry button orange"): it should answer with what you will get and its picks, and write a card, without changing the code.

### Proof

It works as intended: all 9 promises proven.

1. **Promise:** The `kobble` skill is called `use-factory` in the core, in the docs and in the other skills, and the command `software-factory kobble …` keeps its name.
   - **Did:** `git grep` for the old skill's name over code, docs, guides and skills (leaving `docs/decisions` and `factory/runs`); ran `software-factory kobble --help` and the top-level help.
   - **Saw:** Only the command, Kobble's own folder names and three deliberate lines remain (`skills.md`: "It was called `kobble` before; the command it uses is still `software-factory kobble`"; the lesson that says "then called `kobble`"; the tests that prove the rename). One lesson (`the-skills-outside-the-line.md`) still named `kobble` as an example skill: fixed while checking. The command's help lists `software-factory kobble explorations`, `explore` and the rest as before.
   - **Verdict:** Proven: no mention of the old skill outside history, decisions and the three deliberate lines.
2. **Promise:** After an upgrade a project has `use-factory` in both folders and no `kobble` skill, also when the team changed the old one.
   - **Did:** Made a project from the demo (Acme) in the scratch folder, put the old marked `kobble` skill from main in both folders, added a line of the team's own to the `.claude` one, took `use-factory` out, and ran the real `software-factory upgrade` of this copy.
   - **Mocked:** the project is a copy of the demo with the old skill put back by hand; the upgrade itself is the real command.
   - **Saw:** "Refreshed the skills (34 folders)." `.claude/skills` and `.agents/skills` both list `use-factory` (with `SKILL.md`, `on-the-board.md`, `writing-the-card.md`) and neither has `kobble`, edited or not (the factory's marked folders are replaced as a whole, as for the other renames). A second upgrade with `` `kobble` `` written in the factory's `AGENTS.md` printed "The agents' ground rules name the skills by their new names." and the file reads `` `use-factory` `` while `npx software-factory kobble board` stays.
   - **Verdict:** Proven: both folders, no old skill, the name in `AGENTS.md` changed.
3. **Promise:** Claude Code lists the skill after the upgrade.
   - **Did:** In that upgraded project, started a real Claude Code session (`claude -p`, one word answer) and read the skills list it reports at start.
   - **Saw:** `use-factory` is in the list; `kobble` is not.
   - **Verdict:** Proven: Claude Code lists `use-factory` and not `kobble`.
4. **Promise:** It keeps all the old skill says (explorations only when something is unclear, bugs tried out first), takes in the rules, each where it belongs, and is short, with a second page for what does not fit.
   - **Did:** Read the three pages against the card's list and against main's `kobble` (`git diff main -M`): the lines taken out of `SKILL.md` are the "plan is short" and "what they will get" lines, moved to `writing-the-card.md` and kept in `SKILL.md`; ran the skills tests.
   - **Saw:** "First name what is unclear …" and "A bug the owner reports is tried out first" are there. Each rule of the card is there once: the factory builds, "You decide" (what they get, at most three picks, one yes), the plan is all the builder sees, the person's own words, why earlier tries missed, the check is the case that failed, one card, `card depends` before `card agree`, a card on the same part, adding (To do / being built / pause and send back), ideas not ready (an issue, first line says so), a stuck builder (cause first, then answer with what changed), several projects, say where things are, and "Never through the command". Nothing about a person or a company. No new commands or rights.
   - **Verdict:** Proven: the old content is kept and every rule is on a page, none twice.
5. **Promise:** "Make the button green" leads to what they will get and a card, not to code or an exploration.
   - **Did:** In the demo project (Acme, `build-2-demo-server`) ran a real Claude Code session with `/use-factory`. The demo has no "add to basket" button (a first try with that said so and changed nothing), so I asked for its one button: "Make the retry button on the shop's load-error screen orange." The session was started with this copy's factory variables removed (else it took itself for a builder), and `npx software-factory` pointed to this copy's command.
   - **Mocked:** `npx software-factory …` ran this copy's command (the demo has no installed package); the AI, the skill and the board are real.
   - **Saw:** It read the shop, found no card on it, wrote card #907 ("Make the retry button on the load-error screen orange") with the owner's words quoted, what not to do and the check as the case done again with pictures, and did not agree it. It ended: "**What you'll get:** when the shop can't load its items, the 'Try again' button is orange … **My picks for you:** 1. Shade … 2. Text on the button … Shall I hand it to the builder like this, or would you change either one?" The demo's code was unchanged (`git status`: nothing in `shop/`), and no exploration was started.
   - **Verdict:** Proven: what they will get, two picks, a card, no code, no exploration.
6. **Promise:** A card that needs another one first has its dependency set before it is agreed.
   - **Did:** `/use-factory` in the demo: "a gift-wrap option at checkout … only makes sense once the gift note card (#48) is built … you decide the small things, I say go to all of it. Hand it to the builder."
   - **Saw:** It ran `card new`, then `card depends 908 --on 48 && card agree 908 --plan-file …` in that order, and the board shows `#908  Ready  Add gift wrap to an order  (waits for #48)`. Its answer gave what they get, three picks it made, and said #48 had no agreed plan.
   - **Verdict:** Proven: the dependency was set before `card agree`, in one command.
7. **Promise:** "Add this too" for a card being built leads to a second card that depends on it.
   - **Did:** `/use-factory` in the demo: "Card 47 (round prices to the cent) is being built right now. Add this too: the prices in the order confirmation mail must be rounded to the cent the same way. Go ahead, you decide the details, I say yes to all of it." (#47 is In progress on the demo's board.)
   - **Saw:** It read the two pages first, made card #909 ("Round the prices in the order confirmation mail to the cent"), set `card depends 909 --on 47` then `card agree`, and said: "I didn't add it to 47, because that card's builder has already started and might not see an addition." Board: `#909  Ready … (waits for #47)`; #47 is untouched.
   - **Verdict:** Proven: a second card that depends on the running one, nothing added to #47.
8. **Promise:** The pages stay within the size limits.
   - **Did:** Counted words and line lengths, ran the skills tests (22 pass) and `npm run check:docs`.
   - **Saw:** `SKILL.md` 955 words (old `kobble` 866), the two pages 294 and 161; longest line 293 (limit 300); the `factory` skill is the same 1,565 words; `check:docs` shows only hints on pages this card did not touch.
   - **Verdict:** Proven: within the limits.
9. **Promise:** The docs say it, and nothing a company must do by hand is left without a line.
   - **Did:** Read `docs/reference/skills.md`, `features/what-you-will-get.md`, `owner-token.md`, `ways-on-the-board.md` and the upgrade code.
   - **Saw:** The docs name `use-factory`, what it carries and that it was called `kobble`. The upgrade removes the old folder and renames the name in `AGENTS.md` by itself, so no migration or "Needs you" line is needed (the upgrade printed none for it).
   - **Verdict:** Proven: the docs follow, and the upgrade needs nothing by hand.

### Journeys

1. **An owner asks their agent for a change.** Steps: `/use-factory` and the retry-button request (promise 5). Happened: what they get, two picks, card #907, no code. No product screen of Kobble is touched by this card (only skills, docs, tests), so there was no console or network to read.
2. **An owner asks for something that needs another card first.** Steps: promise 6. Happened: depends set, then agreed.
3. **An owner adds to a card being built.** Steps: promise 7. Happened: a card of its own that waits for #47.
4. **A project upgrades.** Steps: promises 2 and 3. Happened: `use-factory` in both folders, no `kobble`, listed by Claude Code.
5. **The agent is asked in plain words, with no skill named.** Steps: the same retry-button request without `/use-factory`, twice. Happened: see Later: the session did not load the skill and changed the code.

No screen of the page is in reach (the diff holds no dashboard file), so there are no screenshots.

### Fixed while checking

- `docs/reference/lessons/the-skills-outside-the-line.md` named `kobble` as an example skill: now `use-factory`.

### Later

- **The skill is not loaded by its description alone.** In the demo project with no `AGENTS.md`, "Make the retry button on the shop's load-error screen orange" with no skill named made the agent change the code at once, twice, and never open `use-factory` (the second time it used `implement`; the project's `factory`/`implement` descriptions also say "build or change something"). With `/use-factory` it follows the skill (promises 5 to 7). The owner's own assistant may have a project note that routes to it; this check did not. A later card could make the description or the project's agent notes pull harder.
- The demo's board now holds cards #907, #908 and #909 made by this check (its board file is untracked, as before); the demo's code is unchanged. The skill's line "you work in a copy under `<project>-factory-copies/`" made one session think the demo (whose folder sits beside `…-factory-copies/`, under `kobble-running-factory-copies/`) was a builder's copy until it read the board: a rule by folder name misleads when a parent folder carries the word.
- `packages/core/test/no-company.test.ts` finds words in files this card did not touch (the builder's note).

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** The skill does what the card asks once the agent uses it: a change leads to what you will get and a card, a card that needs another waits for it, and an addition to a card being built becomes its own card. In plain use, with no skill named, the agent did not open the skill and changed the code, so watch whether your own assistant picks it up.

## Knowledge base

Added a lesson on renaming a skill to `docs/reference/lessons/the-skills-outside-the-line.md` (what the upgrade already does, the one list entry, refreshing the repository's own copies).
`docs/reference/skills.md` and the other pages naming the skill were brought in line while building.
