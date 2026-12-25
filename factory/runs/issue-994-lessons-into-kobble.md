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
