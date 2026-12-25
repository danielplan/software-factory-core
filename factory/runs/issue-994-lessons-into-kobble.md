# #994 What Kobble learned becomes part of it

Card: https://github.com/danielplan/software-factory-core/issues/994 (the plan is on the card)

## Done

- [x] All five pages read and checked against the code; the table of all 82 lessons is in
      [issue-994-table.md](issue-994-table.md)
- [x] Checks and small fixes, each with a test or the old mistake put back: `scripts/`
      type checked, `tsconfig.tsbuildinfo` untracked, `check-size` reads unstaged files,
      prototype copies' clean-up never throws, a project in an ignored folder is checked,
      history pages may link to removed pages, a single file in `alsoChecks` is checked
- [x] The five pages and the places asking for lessons are gone; upgrade 0.16.8 takes the
      template's sentence out of `factory/AGENTS.md`
- [x] Try-out: three fresh agents rebuilt a removed part without the pages (a deleted card
      folder, #777; a demo card stopped at a step, #638; `alsoChecks`, #677). All three
      worked; nothing went back to the table that a page would have prevented
- [ ] A real older project upgraded: the new step is covered by a test only

## Feature check (2026-12-25)

Nothing changes on screen (the dashboard diff is two comments), so no browser journeys.

### Journeys

1. **A project left by 0.16.7 is upgraded.** The released 0.16.7 example company and ground
   rules, with a lessons page of its own, then `software-factory upgrade`: the ask for lessons
   is gone, the page is still there, a second upgrade changes nothing there. The same template
   sentence is in 0.12.0, 0.14.0, 0.15.0 and 0.16.0.
2. **Each new check with the old mistake put back** (history links, a project in an ignored
   folder, a half package clone, `check-size` before `git add`, a single file in `alsoChecks`,
   a type error in `scripts/`, a stray record name): each fails; all pass as built.
3. **The table against main's five pages:** 21, 19, 11, 16 and 15 lessons, one row each;
   rows spot-checked against the code. The dev server does carry the live stream.

### Later

- The knowledge base template's lessons index still says "one bullet per lesson … also
  suggested to the core". It describes the folder that keeps working for other projects; the
  owner may want it gone when the other 45 pages are decided.
