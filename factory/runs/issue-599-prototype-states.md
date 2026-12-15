# Card #599: Prototypes show every state

Card: https://github.com/danielplan/software-factory-core/issues/599

## Plan and checks

Guidance only, no runtime check, as the card says.

1. Doodle's prototype guide (`packages/skills/guides/exploration-prototype.md`):
   the prototype shows the whole page the change sits on, and every state
   found (empty, busy, long values, a problem, slow, first visit), each by its
   `?state=` address; the builder takes them as the full list. Kept within the
   guide's 480-word limit.
2. The builder's guide: the prototype rules moved out of `factory/board.md`
   into `factory/from-a-prototype.md` (the size check lets no page grow), with
   the two new rules; `check-feature` checks every state the prototype lists.
3. Docs: `docs/reference/features/prototype-states.md`.
4. Test: `packages/server/test/exploration-guide.test.ts` (both guides name
   both rules).

## Reach

- The guides are installed copies (`.agents/skills`, `.claude/skills`) that the
  core overwrites at every upgrade, so no migration; the copies in this repo
  are brought in line with `packages/skills`.
- Nothing else reads the moved board.md bullet (searched the tests).

## Refactor review

Reviewed the diff against its callers: the three installed copies of each
changed skill file match `packages/skills`; the one reader of the moved
board.md bullet is the new test; skill folders are replaced as a whole at an
upgrade, so the new `from-a-prototype.md` needs no migration. The guide is
within its word limit and no page grew. Nothing worth changing; no new
behaviour.

## Done

All four steps; the guide tests and the docs checks pass. No screens changed,
so no screenshots.

## Result (feature check)

The card adds no screen and no flow: it changes guides only (Doodle's prototype
guide, the builder's `board.md` / `from-a-prototype.md`, `check-feature`), so
there was no screen to click through. The check was a read of the diff against
the card, plus one look at the running product.

**Journeys**

1. *Read the guides against the card.* Doodle's guide names the whole page and
   every state with its `?state=` address, and says the builder takes them as
   the full list; the builder's guide (`from-a-prototype.md`) and
   `check-feature` say the same from their side. Held.
2. *Are the installed copies the same?* `.claude/skills` and `.agents/skills`
   match `packages/skills` for the three changed skill files. Held.
3. *Do the tests and word limit hold?* `exploration-guide.test.ts`: 16 of 16
   pass; Doodle's guide is 478 words (limit 480, one fewer than on main). Held.
4. *Do the screens around it still work?* Opened the dashboard home
   (`issue-599-dashboard.png`): it loads and shows its lists. The branch
   changes no dashboard code. The console showed one hydration error (a
   button inside a button in Sprocket's "Ask anything" bar); it is in code this
   branch does not touch.

**Not checked:** the docs check and `verify` (the factory runs them after this
step); how Doodle behaves with the new wording (needs a live AI).

**Fixed while checking:** nothing.

**Later**
- The trim to stay within the word limit took "Start it again before each
  change" out of Doodle's guide; the `prototype` tool's own `again` description
  still says it, so nothing is lost.
- Noticed, not this card: a `<button>` inside a `<button>` in Sprocket's
  "Ask anything" bar logs a React hydration error on Home.
