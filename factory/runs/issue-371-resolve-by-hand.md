# Card #371: Merge conflicts settled after the run, without the full checks

Card: https://github.com/danielplan/software-factory-core/issues/371

## Plan (from the card)

The `resolve-conflicts` skill tells a clash inside the factory's line (every
check runs next) from one settled by hand (no checks step follows). By hand it
suggests Resolve; when the person settles it anyway it runs the product's full
checks before the push and says which ran. Inside the line nothing changes.

## Done

- `packages/skills/skills/resolve-conflicts/SKILL.md`: new section "Inside the
  factory's line, or by hand".
- `packages/skills/test/skills.test.ts`: a test that the skill says so.
- No docs change: the skill is the guide, and `features/factory.md` is over its size limit and may not grow.

## Checked

Skills tests, prettier, docs-follow, check-size. The line's code is unchanged
(the checks step already runs every check after the newest main is settled).

## Refactor review

Reviewed the skill's new section and its test against the plan: one section,
no duplicated rule, no code touched, the line's code unchanged. The test checks
four phrases of the skill only, which is as much as a text can be tested. No
change made.

## Later

Nothing found in the build line: the owner's comment says the same.

## Result (check-feature)

**What was built.** A text change to the `resolve-conflicts` skill (new section
"Inside the factory's line, or by hand") and a test that the section says so.
No screen, route or code of the line changed.

**How to try it.** In a session the factory did not start (a person's own, in
the project folder), on a card whose pull request clashes with main, ask to
settle the merge. The agent should offer **Resolve** on the card, or run the
product's `verify` with its browser and end-to-end tests before pushing, and
say which checks ran. Inside the line nothing changes.

### Journeys

The card adds no flow a person clicks, so the journeys are reading checks
against the card and the code; the session in "How we'll know" needs an agent
outside the line and was not run here.

1. **A person wants to know that the skill tells the line from a hand-made
   merge.** Read the skill: both cases are named, the line's text is unchanged
   apart from the new section. Skills test passes (5 of 5).
2. **A person is told to send the card back with Resolve.** The board card
   shows Resolve when its pull request clashes with main in Review
   (`board-card.tsx`, `PullRequest`), and the line it starts (`catchUpFlow` in
   `core/src/extensions/lines.ts`) settles the clash, runs the runner's
   checks and updates the pull request: what the skill promises.
3. **A person settles it by hand anyway.** The skill asks for the full
   `verify` (product.json), browser and end-to-end tests, fix first, and to
   say which ran and which did not.
4. **The screens around it.** Opened the page at the copy's address: it loads;
   no change to it from this card.
   ![the page](factory/runs/issue-371-home.png)

**Not checked.** A live agent session outside the line settling a real clash
(it needs a session of its own on a clashing pull request). The installed copies in
`.agents/skills` and `.claude/skills` still have the old text: they are
replaced at the next upgrade, as their marker says, so they were not edited.

**Fixed while checking.** Nothing.

## Later

- The page logs a React error on load: the Sprocket dock puts a button (the
  face, "Meet Sprocket and the team") inside the "Ask anything" button, so
  HTML nesting is invalid (`SprocketAsk` / `Face`). Not from this card.

## Knowledge base

New lessons page `docs/reference/lessons/the-skills-outside-the-line.md`, listed in the lessons index.
