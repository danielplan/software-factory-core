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
