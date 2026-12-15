# Lessons on size limits

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which size limits does a change run into, and where do the new parts go?

- **Three limits apply at once, and the lint one comes first.** The size
  check (`software-factory check-size`, on commit) counts a file's lines up to
  400, a docs page's words up to 1,200 and a line's characters up to 300; ESLint
  also refuses a file of more than 300 lines of code (blank lines and comments
  not counted) and a function of more than 60. A class file at 392 lines
  passed the size check and still failed lint after a 40-line method was
  added. Keep: when a file is near 300 lines of code, move a part out before
  adding to it (the command helpers of prototype mode went to
  `mode-process.ts` and its type to `version-run.ts`), and a route table that
  nears 60 lines takes its new routes from a function in a file of its own
  (`run-routes.ts`)
  ([card 486](../../../runs/issue-486-start-over-and-icons.md)).
- **A docs page over its limit may not grow, not even by a bullet.** The
  commit was refused for a page that was over 1,200 words and had grown by 200. Keep: write the new text as a page of its own, move the neighbouring
  bullet that belongs with it there too, and leave a short pointer, so the
  old page ends shorter than before.
- **A skill page over its limit is compared with its last commit, not with
  main.** Adding a rule to a skill that was already over 1,200 words meant
  cutting words elsewhere in it; a second commit that put two words back
  was refused because the first commit had already brought it down by two.
  Keep: count words (`wc -w`) against the last commit's count, and when
  tightening for room, check that each cut keeps its rule: the cut wording
  once dropped two rules until a review put them back.
- **A long prompt sentence in code or a skill counts as one long line.** A
  note for Doodle written as one template string, and a paragraph in a skill
  written on one line, each passed 300 characters and were refused. Keep:
  build the text from short parts joined with a space (`situationsNote`), and
  break a paragraph in a skill over several lines. A guide that was over its
  limit also may not be longer than its last commit: a replaced section had
  to end no longer than the old one (the coach guide, 1,409 words).
- **A guide held by a word test and by the size check has no room for a new
  rule.** Doodle's coach guide must stay under 1,500 words (a test) and may
  not grow past its last commit (the size check), so a new bullet had to
  replace words, and the made-up world section moved into its own guide file
  (`exploration-world.md`, read every turn by `doodleGuides`) in the same
  commit. Keep: count words (`wc -w`) while writing, before the commit hook
  refuses it, and move a whole section that applies only sometimes
  ([card 534](../../../runs/issue-534-doodle-finds-the-holes.md)).
- **A test file at its limit shares its set-up before it grows.** New tests
  of the made-up world pushed `worlds.test.ts` over 400 lines. Keep: move the
  shared factory set-up to a helper (`world-factory.ts`) and the new tests to
  a file of their own (`situation-switch.test.ts`), so the old file ends
  smaller
  ([card 500](../../../runs/issue-500-situation-switch-only-when-used.md)).
- **A refused commit is easy to miss when the output is cut.** Piping a commit
  through `tail` hid the hook's refusal (a page one word longer than before,
  one line over 300 characters, a decision without "Considered Options", a
  link to a run file not written yet); the files stayed staged and the commit
  never happened. Keep: read the whole hook output, check `git log` after a
  commit, and write the run file before the docs that link it
  ([card 530](../../../runs/issue-530-sketches-no-fixed-word-limits.md)).
- **A page over the word limit may not grow, even for a new section.** Adding
  Planned cards to the Factory page and the Explorations page's live picture
  to its page failed the commit, and Sieve's guide hit it too. Keep: put the
  new section on a page of its own (`planned-cards.md`, `explorations-page.md`,
  `sieve-backlog.md`, the guide `read-interview.md`), link it from the old
  page and the features index, and cut a few words next to the link
  ([card 535](../../../runs/issue-535-one-page-per-stage.md)).
- **A small addition can tip a file over the limits, and a new `.ts` and
  `.tsx` must not share a name.** Two fields on the Factory page's state
  pushed `factory-page.tsx` (300 lines), `board-work.ts`, `api.ts` and the
  complexity limit of `factoryView` over. Keep: move a part out in the same
  commit (a column into its own file, the question types out of `api.ts`
  with a re-export, the hold's state into a small class); a branch or ternary
  added to a long function goes into a helper. `hold-line.ts` beside
  `hold-line.tsx` made the import resolve to the wrong one
  ([card 539](../../../runs/issue-539-build-page-hold-line.md)).
- **`packages/core/src/index.ts` sits at the 300-line lint limit.** A new
  export there fails `max-lines`, however short. Ask first whether the
  caller needs the core at all: a check that only the server uses can live
  in the server, using what the core already exports
  ([card 442](../../../factory/runs/issue-442-copy-settings.md)).
- **A guide already over its word limit may not grow, and its tests pin
  sentences.** Doodle's guide (`exploration-coach.md`) is past 1,200 words, so
  two lines about `data-say` needed words cut elsewhere; a first cut removed
  sentences `exploration-guide.test.ts` pins. Keep: look for the sentences a
  test pins before cutting, and cut asides the tool's description already says
  or that repeat a line elsewhere in the guide
  ([card 562](../../../factory/runs/issue-562-sketches-can-be-clicked.md)).
- **A skill page near its limit gets a page of its own for the new part.**
  `implement` and `check-feature` sat at 1,196 to 1,199 words, so the detail
  went to `implement/reach.md` and `check-feature/journeys.md`, and the skill
  itself kept one short step that links it
  ([card 567](../../../factory/runs/issue-567-the-check-looks-at-what-a-change-reaches.md)).
  A line over 300 characters in a skill is refused too: one sentence a line.
- **A rule for a skill that is over its limit goes where it is read.** The
  plan's new rule went to `plan/with-prototypes.md` (read for a card on the
  board) and the check's to a new `check-feature/limited.md`, so `SKILL.md`
  ended no longer than before; the docs went to a page of their own
  (`limited-feature-check.md`)
  ([card 526](../../../factory/runs/issue-526-feature-check-limited.md)).
  The same for `factory/board.md` (1,686 words): the whole "built from the
  prototype" bullet moved to `factory/from-a-prototype.md` with the new rules,
  and board.md kept a line that links it
  ([card 599](../../../factory/runs/issue-599-prototype-states.md)).
  A guide a model reads every turn has a word limit in a test too (Doodle's
  prototype page, 480): a new rule there is paid for by trimming old words.

- **A test file has the limit too, and a long message line counts.** ESLint
  stops a test file past 600 lines: the stand-in GitHub of the Releases
  tests moved to `test/releases-world.ts` so new tests could have a file of
  their own. A message built as one 300-character string in a script, and a
  feature page that grew from 1,009 to 1,213 words, stopped the commit:
  split the message into lines and trim the text
  ([card 603](../../../factory/runs/issue-603-release-raises-version.md)).
