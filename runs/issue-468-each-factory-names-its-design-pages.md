# Each factory names its design pages (card #468)

## Request

[Card #468](https://github.com/danielplan/software-factory-core/issues/468):
each factory names its product's design pages in the knowledge base (where
its components, colours, words and layouts are described), so Doodle's
drawings and prototypes look like the product without searching for them each
turn. Setup asks once when they cannot be found, otherwise fills them in; the
drawing frame gets the product's design tokens; Kobble gets its entry.

## What the code had (first look)

- Nothing named design pages. Doodle's instructions held the product's
  picture (`productPicture`) with every page of `docs/` listed, and the
  prototype maker was told to "read the one on how the product looks".
- The drawing frame the card names (card #466) is not on this branch: it is
  being built in another copy (`factory/issue-466`), where `frameDocument`
  has the tokens written in (`TOKENS`). On main, drawings are the fixed
  forms the page draws in Kobble's own style; there is no frame to give
  tokens to.

## Decisions

- The card's _Proposed_ Tech lines (a `design` list in the settings, found in
  the usual places when missing) are code structure the team agreed with the
  card; what a person sees (Doodle's drawings looking like the product) is
  the agreed Product and UI/UX lines. Built as proposed.
- **Named wins, an empty list is "none", a list whose pages are all gone
  looks again** (`designOf`, core `setup/design-pages.ts`). A factory without
  the list needs nothing: the usual places are looked in at each turn, so no
  factory has to do anything; the upgrade only writes what it finds, so the
  list is visible and the team can edit it.
- The usual places: pages of `docs/` called `design*`, and any page in a
  `ui/`, `brand/` or `design/` folder there (shallowest first, at most 12).
- **Tokens**: the CSS variables on `:root` (not inside a media query) of the
  style files named in `design`. Read with a few lines of our own
  (`design-tokens.ts`): no CSS parser is among the core's packages, and only
  these declarations are wanted (a library such as postcss would be a new
  dependency of the core's published package for fifteen lines). Doodle is
  told at most 30, fonts and corners first (a stylesheet has many colours).
- Where the pages reach: Doodle's instructions each turn
  (`doodleSeesProduct`) and the prototype maker's map (`codeMaps`); not the
  Expert or the spec writer.
- Setup: `configure` takes `design` (each path must be a file in the
  project); without it, `configure` names the pages it finds, and when none
  are found its answer tells the coach to ask the owner once. It says this in
  its answer after the products, so the coach's other answers keep their
  first lines.
- Version 0.15.33 for the migration (the upgrade names what it finds; it
  never touches a list the team wrote, even an empty one). It leaves nothing
  to the owner. To keep `migrations.ts` under its line limit, three
  migrations' helpers moved out (`kinds-kits.ts`, `company-of.ts`) beside the
  new one (`design-pages.ts`).
- Kobble's own entry: its design system, its design values and
  `packages/dashboard/src/index.css`.

## Plan and checks

- Core: `design-pages.test.ts` (settings take the list; usual places; named
  wins; gone pages; tokens from `:root`, not from a media query or a class).
- Server: `design-words.test.ts` (named pages reach Doodle's instructions
  with their titles; tokens; proposals from the usual places; none gives
  nothing; the maker's map; fonts and corners first with many tokens; Doodle
  sees product and look), `setup-design-pages.test.ts` (found ones are named,
  none found says to ask once, what the owner names must exist),
  `upgrade-design-pages.test.ts` (0.15.33 names found pages once, keeps the
  team's list; none found changes nothing).
- Typecheck, lint, knip, jscpd, docs check pass for the files changed. Lint
  still names two files this card did not touch (`board-work.ts` 305 lines,
  `connect-work.ts` `workFor` 61 lines), which were over their limit on the
  branch's base.

## Not done

- **The drawing frame gets the tokens** (UI/UX line 2 of the plan, and the
  on-screen check "a Coval drawing uses Coval's colours and font"): the frame
  is card #466's, not on this branch. When it lands, `frameDocument` takes
  the tokens from `designOf(project, company).tokens` (core API) instead of
  its written-in `TOKENS`, through the exploration's data the page already
  loads; until then Doodle is told the values in its instructions and can
  write them in a drawing's own styles. No screenshot was taken for the same
  reason.
- Coval's own entry: it is in its own repository; the upgrade fills in what
  it finds there (`docs/reference/ui/`, `docs/reference/brand/`).

## Docs

`docs/reference/factory-folder.md` (the design pages), `docs/reference/features/drawings.md`
(Doodle is told them; the frame waits). The setup coach's guide is past its
word limit and may not grow, so it says nothing: `configure`'s input and its
answer tell the coach what to do.
Knowledge base: lessons: nothing new, because the lessons page is at its
word limit and what this run taught (a stylesheet's variables, a list's three
states) is in the reference page.

## What a company has to do

Nothing: the upgrade (0.15.33) names the design pages it finds in
`factory/factory.json`. To give drawings the product's colours, add the style
file with its CSS variables to `design`.

## Later

- Card #466 hooks the frame up to `designOf(...).tokens` (above).
- `board-work.ts` and `connect-work.ts` are over their lint limits on this
  base.

## Refactor review

Reviewed the diff against its callers (Doodle's turn, the maker's map, setup's
`configure`, the upgrade). Two small changes, no behaviour change: the
"is this a file in the project" check was written twice (core and
`configure.ts`), so the core exports `missingDesignPaths` and `configure` uses
it; `design-words.ts` reads the company file by the core's `COMPANY_FILE`, not a
written-in name. Looked at and left: the token reader stays its own few lines
(no CSS parser among the core's packages), `designWords` stays beside the
explorations extension (its only users), and the two lint errors in the builder
files are not this card's. The frame hook-up is still card #466's.

## Result (feature check)

**It holds up.** This card changes what Doodle is told and what setup and the
upgrade do; it has no screen of its own, so there are no screenshots. Kobble's
page did not start in this copy (its port was used by another folder), and the
card needs no page to be tried.

What was checked:

- The 18 tests of the card pass (core `design-pages`, server `design-words`,
  `setup-design-pages`, `upgrade-design-pages`).
- What Doodle is told for Kobble's own factory (`designWords` with this
  repository's `factory/factory.json`): its two design pages with their titles
  ("Kobble's design system", "The design values"), then 30 CSS variables of
  `packages/dashboard/src/index.css` with fonts and the corner radius first,
  then colours. The 95 variables of the file are cut to the short list, as
  the card asks ("short").
- Kobble's entry (`factory/factory.json`) names the three files and all exist.
- The version, the migration (0.15.33) and the docs (`factory-folder.md`,
  `drawings.md`) agree with each other.

Not checked, and why:

- "A Coval drawing uses Coval's colours and font, a Kobble one Kobble's": the
  drawing frame is card #466's and is not on this branch, so there is nothing
  on a screen to look at yet; the builder says so in "Not done". Until #466
  hooks `frameDocument` to `designOf(...).tokens`, Doodle only has the values
  in its instructions. How to try it later: open an exploration in a factory
  with `design` set and ask Doodle to draw a screen; it should use the
  named colours and font.
- Coval's own entry lives in Coval's repository; the upgrade fills it in from
  `docs/reference/ui/` and `docs/reference/brand/`.
- Doodle's actual answer (needs the AI service's key, not in this copy).

Fixed while checking: nothing.

Later: when #466 lands, pass the tokens to the frame and take the on-screen
check of the card.

## Knowledge base (record-learnings)

- Lesson in `docs/reference/lessons/the-builder-and-its-checks.md`: undo a
  file from the branch's base, not from `main`; new code for a file that
  cannot grow goes in a file of its own.
- The design pages are on `docs/reference/factory-folder.md` and
  `docs/reference/features/drawings.md` (done in the build). The frame's use of
  the tokens is for card #466 to record when it lands.
