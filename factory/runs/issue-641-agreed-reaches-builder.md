# Card #641: What was agreed in an exploration reaches the builder, and gaps are asked

Card: https://github.com/danielplan/software-factory-core/issues/641

No prototype (`Prototype: none`).

## Plan and checks

1. **Drawings arrive as pictures.** At hand-off every drawing in HTML/SVG that shows what was
   agreed (no way, or the way picked; not set aside; not answered "no") is rendered to a PNG
   with the factory's browser (`playwrightPhotograph`, with a new full-page option), kept in
   the exploration's `pictures/` folder (`store.saveOwn`), and the spec shows it as an image
   with its title, a line on what it shows and its labels as text under it. Drawings of ways
   not picked stay out of the spec (words too). The card names its exploration and the folder
   to read (`factory/kobble/explorations/<id>/`).
2. **The builder looks, then asks.** `implement` and the factory guide: when the card names
   something it doesn't explain, the prototype lacks a part the card describes, or drawing and
   text differ: read the exploration first; if that settles it, build it and say so in the run
   file; if not, ask on the card (`STATUS: blocked`, asking.md) with a suggested answer.
   "When you are not sure, build as asked" stays for "is there something to build" only.
3. **The check compares with the drawings too** (`check-feature` "What you check against" and
   `proof.md`): drawings count as agreed, like the prototype; each promise about a screen is
   looked at with real content; a part present but empty is not proven.
4. The hand-off explains each named part of a screen in one line (`handoff-spec.md`,
   `card-update.md`).

Checks (unit tests): the spec carries a drawing as an image with title, line and labels; a way
not picked is absent; the card text names the exploration and its folder; the picture is kept
in the exploration; a failed render leaves the labels and says so; skill and guide wording
tests where the repository has them.

## Reach

- `cardSpec` (card.ts) is used by `cardWriter` at hand-off only; `drawingsSpec` is also
  what the spec-writer fallback never calls.
- `Photograph` (usage-pictures.ts) has other users: the usage log and prototype looks; the
  new option is optional.
- `Cards` gets one optional member (`pictureLink`), set by the GitHub board.
- The skills are installed copies in each factory: the upgrade brings the changed guides.

## Decisions

- Only drawings of the `html` form are rendered: the other forms (screen, storyboard,
  rules…) are fully carried by `drawingWords`, and a diagram is Mermaid, which GitHub draws.
- A GitHub card's image links to `blob/HEAD/<path>?raw=true`; it shows once the exploration's
  folder is on the default branch (explorations are kept in git). The builder reads the file
  in the folder.

## Built

1. Pictures: `drawing-pictures.ts` (shown/agreed drawings, render with `playwrightPhotograph`,
   full page, 60 s limit, file named from the drawing), `drawingsSpec` in `card-pictures.ts`,
   `cardWriter` in `hand-off-now.ts`, `Cards.pictureLink` (GitHub: `github/picture-link.ts`),
   the card's "Explored in X-…" line in `hand-off-result.ts`.
2. Asking: `implement/unclear.md` (new), `factory/first-look.md`; `implement/checks.md` (moved out
   of SKILL.md for the size limit).
3. Check: `check-feature/drawings.md` (new), `proof.md` ("present but empty").
4. Guides: `handoff-spec.md`, `card-update.md`.
5. Docs: `docs/reference/features/agreed-reaches-builder.md`, `feature-check-proof.md`.

## Checked

- Unit tests: `drawing-pictures.test.ts` (8), `skills.test.ts` (9), the hand-off, card and drawing
  tests near it; tsc, eslint on the changed files, knip, docs check, size check clean.
- A real render with the factory's browser command of a page taller than the screen:
  `factory/runs/issue-641-drawing.png` (whole page, emoji and all).

## Not proven

- The card's page on GitHub showing the picture: the link is
  `blob/HEAD/<path>?raw=true`, which shows once the exploration's folder is on the default
  branch; not opened on GitHub here.
- A hand-off of a copy of X-32 end to end (needs the owner's board and a connected GitHub).
- Only drawings of the `html` form become pictures; the other forms stay words.
- The builder asking and the check refusing an empty part are skill wording, not code: they can
  only be seen in a later run.

## Later

- `npm run check:borders:server` reports 5 violations in `environment/check.ts` and
  `environment/open.ts` (not from this card).

## Refactor

Reviewed the diff against its callers (`cardWriter`, `drawingsSpec`, `githubCards`, the skills'
links). One small change: the options type shared by `drawn` and `pictureDrawings` is now one
`DrawingWork` type. No behaviour change; tests, tsc, eslint clean. Left as is: `shownDrawings`
and `agreedDrawings` (two uses each, different callers), the render's own timeout (the browser
command has none).
