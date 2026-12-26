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
All 7 steps are built and checked.

### With the real AI (helpers of the building session, throwaway copies in `factory/scratch`)

Same small card three times each, today's texts against the shorter ones. "New" is the first message as built; "old" is the message without the kit, the old `AGENTS.md`, build page and kit files.

| Starter, texts | `verify` | Libraries added | Folders | Tests written | List |
| --- | --- | --- | --- | --- | --- |
| web, old (3) | 3 of 3 | react-hook-form, resolvers | api, components/ui, features/home | component + 1 browser | none |
| web, new (3) | 3 of 3 | the same | the same | component + 2 browser (one per journey) | 2 to 3 journeys added |
| backend, old (3) | 3 of 3 | none | orders, database | HTTP + real database | none |
| backend, new (3) | 3 of 3 | none | the same | the same | 2 added |

Every web run of both put a spinner on the waiting button. Nothing missed, so no old line came back.
`verify` had to be helped in one way for both: the copies' `product.json` was written unformatted by the test setup.

- A broken "add" (the list no longer refreshed) was caught by that journey's browser test in all 3 new web runs.
- A product without a list: Bolt drafted three plain journeys and said so on the card's page.
- Doodle: another product's Clerk was suggested over the kit's tool; a person asking for Auth0 got it, in the plan; a changed word brought no sign-in and no journey; a new way to pay suggested a journey.
- Doodle, no sign-in anywhere: the first run asked who signs in without naming a tool. One line added ("say by name which tool you'd suggest"); 2 of 2 reruns named Better Auth.

### Noticed

- The web starter's `scripts/live-prototype.ts` is not formatted to Prettier's defaults, so `format:check` of a new product can fail before anything is built (not changed here: the plan leaves starter code alone).
- Kobble's own products (`dashboard`, `server`) have no "What must always work" list yet; the next card built in each drafts one.

## Try it, first round (checker): back to Build

One thing fails in the running Kobble: Doodle does not look at what the
project already uses before naming a tool. Demo project, `orders/BLUEPRINT.md`
given a `## Sign-in` section naming Clerk; two new explorations (X-8, X-10)
needing staff sign-in both suggested the kit's Better Auth, and their
transcripts show no read of any `BLUEPRINT.md` or `package.json`. A firmer
wording of the line in `doodle/docs/in-kobble.md` did not help (reverted).

Seen working in this round (check again in the next): Bolt's and Try it's
first messages hold both kits (card #916 in the demo); Bolt drafted the
shop's list and said so; a sign-in plan named Better Auth and suggested a
journey; Auth0 asked for went into the plan; a changed word brought neither;
new web and backend products from the starters have their list and pass
`verify` once `scripts/live-prototype.ts` is formatted (fails as on main); a
broken list failed its browser test; the upgrade removed only unchanged lines.

## Back in Build after Try it, first round: done

`kitsSuggest` (`explorations/doodle-files.ts`) now gives Doodle each product's
runtime packages and blueprint, read on each turn; it no longer depends on
Doodle reading them. Checked in the running Kobble, demo project, real AI,
with `orders/BLUEPRINT.md` naming Clerk: X-7 (prices page) and X-8 (mark as
shipped) both planned sign-in with Clerk; with that section removed, X-9
planned Better Auth. (X-8 noted the section vanishing: it was removed while
X-8 still ran.) Picture: `issue-1036-doodle-uses-clerk.png`.
