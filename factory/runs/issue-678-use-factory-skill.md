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
