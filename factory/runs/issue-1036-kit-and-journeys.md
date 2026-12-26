# #1036 Bolt always gets the product's kit, and knows what must always work in it

Card: https://github.com/danielplan/software-factory-core/issues/1036 (the agreed plan is on the card; it is the scope).

## Plan and checks

1. Kits: `rules/<kit>/KIT.md` + `lessons.md`, one shared page `rules/shared/every-product.md`; `rulesOf`; the libraries reader takes the "What many products need later" table too. Tests: kits.
2. First message: each product's KIT.md as a fact, lessons and shared page beside the step's pages, where the "What must always work" list is (or none yet). Test: first-message.
3. Doodle: recommended tools of the project's kits among its files. Test: server.
4. Skills and guides: build, try-it, doodle's plan page, plan skill testing, hand-off. Starters' blueprints (list, browser tests), web starter `verify` runs the browser tests.
5. `AGENTS.md` template without "How every product is built"; upgrade takes out unchanged template lines. Test: upgrade.
6. Kobble's own conventions pages and AGENTS.md; docs.
7. With the real AI (subagents, throwaway copies in `factory/scratch`): old vs. new texts, 3 runs each; Doodle; the list.

## Reach

- Who reads `kit.rules`: `rules-command.ts`, `check-reports.ts` (`unlistedPackagesOf`), `views.ts`, tests; apps with their own kits (first file = the kit's page).
- Who calls `stepMessage`: build-line, implement-sessions, try-turn, agent evals.

## Where it stands
