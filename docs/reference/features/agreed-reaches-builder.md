# What was agreed reaches the builder

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how do the plan and pictures of an exploration reach the builder, and what does the builder do when the card leaves a gap?

Card #641. The stage line of a card's Live tab was drawn in exploration X-32
and built as something else: the card said only "the stage line", the drawing
reached the builder as its labels, and nothing asked.

## At hand-off

The card is the plan's text (What it does, What people see, What happens
behind the scenes, ending with the same, exact, for Bolt:
[the plan](explorations.md#the-plan)). A picture in it that points at a card
is drawn from that card and fixed as it is sent, and the Expert has read the
plan next to the talk first ([the hand-off](explorations.md#the-hand-off)).
Drawings made before cards go on the card as before:

- **Drawings arrive as pictures.** Each drawing in HTML or SVG that shows what
  was agreed is drawn by the factory's browser (`playwrightPhotograph`, the
  whole page) in the board's own document, `frameDocument` of the core
  (`drawing-document.ts`, also what the board's frame uses): the drawing's
  tokens, the board's base look, and the board's width: as wide as the sketch
  needs, 480 pixels of card up to 840 ([drawings](drawings.md)). The window is
  one pixel high, so the picture ends where the drawing ends (a 100 px drawing
  is a 100 px picture, a tall one stays whole); one script the document lets run
  widens the drawing as the board's card does and scales down a wider one, (`PICTURE_FIT`, `pictureDocument`). It is kept in the exploration's `pictures/` folder as
  `<drawing id>-<hash>.png`, the hash made from the whole document, tokens included (`drawing-pictures.ts`). The card's spec shows it
  as an image under the drawing's title (that title and the explorer's one
  line on each named part of the screen say what it shows), with the drawing's
  labels as text beneath it (`drawingsSpec` in `card-pictures.ts`). A hand-off again finds the
  same file. A browser that does not answer in a minute leaves the drawing as
  its labels, and the card says no picture could be made.
- **Only what was agreed.** A drawing set aside, turned down ("no"), or one of
  several ways that was not picked is not on the card, in words either
  (`shownDrawings`). Drawings in other forms (a screen, a storyboard, rules)
  stay words, which say all of them; a Mermaid diagram stays a Mermaid block.
- **Kobble's own card view shows it too** (the card panel's "What it asks
  for" and plan, `Markdown` with `pictures`): a picture under the factory's
  folder is served by `GET /api/kobble/factory/picture` (nothing outside that
  folder, no link out of it), a link on the web as it is, a picture that
  cannot be found says so in a few words, and a Mermaid block is drawn as the
  diagram (`lib/diagram.ts`, the one the explorations use).
- **The pictures go with the card** (card #812). The card's text names each
  by its path in the project; a GitHub board then puts them on the issue
  (`extensions/github/carry-pictures.ts`), for drawings and for what Sieve saw
  (a board kept on this computer keeps the paths):
  - **Attached** with `gh ... --attach` (GitHub CLI 2.99 or newer, push access,
    not GitHub Enterprise Server), which puts the upload's address where the
    path was.
  - **Else on the branch `factory/pictures`**, which holds only pictures and is
    added to without touching the project's files or branch. The card links
    there, pinned to the commit.
  - **Else the card says which drawing is missing**, and where it is in the
    project. The hand-off goes through either way.
- **The card names its exploration** ("Explored in X-32: read
  `factory/kobble/explorations/X-32/` …"), so the builder can read the
  conversation, the board and the pictures.
- The explorer explains each named part of a screen in one line, as the hand-off
  guide says (`handoff-spec.md`).

## In the build

- **The builder gets the pictures as files** (card #812). No agent can open an
  attachment of a private repository by its address, so before each turn, and
  in `software-factory card show`, they are saved in the copy's
  `factory/scratch/card-pictures/issue-<n>/` and their paths are said
  (`cards/pictures.ts`). An attachment is downloaded from the short-lived
  address in GitHub's rendering of the issue; a picture on the branch is read
  with git; a path is copied from the project. One that cannot be had is said.
- **The builder gets the explorations as folders** (card #813). A build's copy
  has only what is committed, so before each turn every exploration the card or
  a comment names (by its folder, or by the hand-off's mark) is copied afresh
  from the project into the copy's `factory/scratch/card-explorations/<id>/`,
  a folder that ignores itself in git, and its path is said (`cards/explorations.ts`). No link out
  of the factory's folder is followed. One the project lacks but the copy has
  committed is read there; one on neither is said, so the builder goes by the
  card and says what it could not see.
- **Look, then ask** (`implement/unclear.md`, `factory/first-look.md`). When the card names
  something it does not explain, the prototype lacks a part the card describes,
  or a drawing and the text differ, the builder reads the exploration first.
  What that settles it builds and writes in the run file. What it does not
  settle it asks on the card before building that part, with its best guess as
  the suggested answer (`needs_you`), and never decides only in its notes.
  Only a gap a person would notice counts: code structure, naming and tests are
  not asked.
- **The feature check compares with the drawings too**, like the prototype, and
  looks at each promise about a screen with real content from the running
  product: a part that is present but empty is Not proven
  ([the proof](feature-check-proof.md)).

Not part of it: keeping prototypes on their branches (#594) and proving every
promise (#623).
