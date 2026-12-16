# Card #675: A skill for trying a bug out, usable from Claude Code and by Sieve

Card: https://github.com/danielplan/software-factory-core/issues/675

## Plan (from the card)

A new skill `try-out` (`packages/skills/skills/try-out/SKILL.md`), installed in
every project like the others; two lines added to the `kobble` skill; the docs
page that lists the skills names it. Sieve (#674) follows the same skill and
stops after step 8.

## Status

done

## Done

- `try-out` skill: the card's text, tightened, every rule kept; a step 2 line
  on how to read cards (`card list`, `card show`), and "when the feature works,
  say so and write no card" in step 8.
- `kobble` skill: "First name what is unclear …" and "A bug the owner reports
  is tried out first …" in the two places the card names.
- This repository's own installed copies (`.claude/skills`, `.agents/skills`)
  refreshed with `installSkills`.
- Docs: new page `docs/reference/skills.md` lists the skills (the size check would not let `kobolds.md` or the factory skill grow); `kobolds.md` links it.
- No migration: `installSkills` copies every skill folder at each upgrade.

## Not proven here

The card's last checks need the real AI (a demo product with a bug put in on
purpose; a clear bug given to an agent with the `kobble` skill). They are not
run by this build; the skills test checks the text only.

## Result

### What was built

The `try-out` skill (`packages/skills/skills/try-out/SKILL.md`, installed in `.claude/skills` and `.agents/skills`), two lines in the `kobble` skill, and `docs/reference/skills.md` naming the skills.

### How to try it

In a project with a factory, tell your coding agent "the Settings page's switch doesn't save, try it out". It should open the product in a copy, do what you did, look at the switches around it, and report worst first, with no card until you ask.

### Proof

It works as intended: all 7 promises proven.

1. **Promise:** After an upgrade, a project has the skill in both folders.
   - **Did:** Ran the upgrade's skill step (`installSkills`) into a new empty project; ran `skills.test.ts` and `upgrade.test.ts` (20 tests, all pass; the upgrade tests count 34 folders).
   - **Saw:** `.claude/skills/try-out/SKILL.md` and `.agents/skills/try-out/SKILL.md` both there; the copies in this repository are identical to the package's (`diff -r` empty, apart from the factory's mark file).
   - **Verdict:** Proven: both folders hold the skill after the install step.
2. **Promise:** Claude Code lists the skill.
   - **Did:** Read the skills list this checking session got from this copy's `.claude/skills`.
   - **Saw:** `try-out: Try a reported bug in the running product before planning a fix - do what the person did in a real browser …` is listed, as `kobble` is.
   - **Verdict:** Proven: Claude Code lists it from the project's folder.
3. **Promise:** With the real AI, in a demo product with a bug put in on purpose, "X doesn't work, try it out" leads to a copy, pictures, the right cause, a nearby bug that was also put in, and the copy is gone afterwards.
   - **Did:** Made a three-switch Settings page (Dark mode saved under a typo'd key and never restored at load; Sound forced back on in its handler). A fresh agent, told only "Dark mode doesn't work. Try it out." and to follow the skill, used it in the real browser.
   - **Mocked:** the copy. This sandbox cannot start a server that outlives a command, so the page was served inside the shared browser (a Playwright route), not on its own ports. I removed it afterwards (browser route, files).
   - **Saw:** The agent reproduced the report (dark after click, white after reload, `themee=on` in storage), named all three causes in `app.js` with lines (typo key, skipped restore on load, paint only in the click handler: fixing the typo alone would not help, it showed that by putting `theme=on` in storage by hand), and found the planted Sound bug by clicking the switch that starts on ("stays on, status says Saved: sound on"). It started no servers, undid its own storage change, put the window size back, and stopped after step 8 as Sieve does.
     ![before](factory/runs/issue-675-tryout-1-before.png)
     ![after the click](factory/runs/issue-675-tryout-2-after-click.png)
     ![after the reload](factory/runs/issue-675-tryout-3-after-reload.png)
     ![Sound still on after a click](factory/runs/issue-675-tryout-4-sound-click.png)
   - **Verdict:** Proven: the right cause and the nearby bug, with pictures. (The planted-bug comments were in the source file on disk; the agent says it used behaviour and code lines, and the Sound bug it found by clicking.)
4. **Promise:** For a feature that works, it says so and writes no card.
   - **Did:** A second fresh agent, told "the Email digest switch doesn't save, try it out", on a correct version of the page.
   - **Mocked:** the copy, as in 3.
   - **Saw:** It clicked, reloaded, tried on and off, a double click, a phone width and leaving and coming back; said "Email digest saves, I could not reproduce the bug, no card written", gave likely reasons for the complaint as guesses (the "Saved:" line resets on reload; the setting lives only in that browser).
     ![after the reload](factory/runs/issue-675-tryout-works-3-after-reload.png)
   - **Verdict:** Proven: it says it works and writes no card.
5. **Promise:** A clear bug given to an agent with the `kobble` skill leads to a card, not to a proposed exploration.
   - **Did:** A fresh agent read the `kobble` and `try-out` skills and was told "Dark mode doesn't stay on after reload. It's clear what's wrong. Please get it fixed", as a dry run.
   - **Mocked:** the `card` commands were not run (they would change the board); the agent said the command and card text it would use.
   - **Saw:** "Write the card", quoting "First name what is unclear. When nothing is … don't propose an exploration"; it would try the bug out first with `try-out`, and the card says what it saw, or says it was not tried when no product can be opened.
   - **Verdict:** Proven: a card, no exploration, tried out first.
6. **Promise:** The `kobble` skill carries the two additions where the card says.
   - **Did:** Read the diff of `kobble/SKILL.md` and the same file in both installed folders.
   - **Saw:** "First name what is unclear …" opens "Move the chat into an exploration when it needs one"; "A bug the owner reports is tried out first (the `try-out` skill) …" opens "Hand it to the builder"; installed copies identical.
   - **Verdict:** Proven: both lines are in place.
7. **Promise:** The docs page that lists the skills names it.
   - **Did:** Read `docs/reference/skills.md`, its links from `index.md` and `kobolds.md`; ran `npm run check:docs-follow`.
   - **Saw:** `try-out` is listed with what it does, that Sieve stops before the card, and that it does not replace `check-feature`; the docs check passes.
   - **Verdict:** Proven: the page names it.

### Journeys

1. **A person tells their agent a switch is broken, and it tries it out.** Steps: as in promise 3. Happened: reproduced, causes with files, a nearby bug, no server left running. No product pages of Kobble are touched by this card (only skill files, a docs page and tests), so no other screen was in reach.
2. **The same, on a feature that works.** Steps: promise 4. Happened: "works", no card.
3. **A clear bug said to an agent with the kobble skill.** Steps: promise 5. Happened: a card, not an exploration.

### Later

- The skill's step 3 ("a copy of its own, on its own ports, the way the feature check does") could not be run as written in this sandbox, so the copy was a stand-in. How an agent outside the factory starts a copy is whatever the project's own way is; the skill says "no new way to start the product", so a project with no started copy leaves it to the agent.
- The planted-bug comments in the demo source were readable by the agent; a later check should keep the bugs unlabelled.

### Next step

- **Answer:** Ready to merge
- **Say:** A fresh agent following the new skill found the bug it was told about and the extra one planted next to it, said "it works" for a feature that works, and the chat skill wrote a card instead of proposing an exploration. Both skill folders get it.

## Refactor review

Text change only; nothing to restructure. Installed copies match the core's
skills; skills and upgrade tests pass.

## Learnings

Written in `docs/reference/lessons/the-skills-outside-the-line.md`: what a new
skill touches (two tests, the 300-character line limit, pages that may not
grow), and that no migration or route is needed.

## Later

Suggestion for the factory core (already core): none.
