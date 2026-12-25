# Lessons on what is agreed reaching the builder

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what went wrong when a drawing, a card's words or a skill's wording had to reach the builder and the check, and what do we keep?

- **A picture of a drawing is made in the board's own document.** The first
  version drew a drawing's HTML in a page of its own: no tokens, no base look,
  another font. The card's picture showed a black "Build" where the team had
  agreed a green rounded chip, so the picture lost the look that was agreed. Keep:
  the board's frame and the picture share one function, `frameDocument` in the
  core (`drawing-document.ts`), called with the drawing's tokens and not
  clickable; the picture's file name hash follows the whole document, tokens
  included, or a picture kept by an earlier hand-off hides a changed look. A
  second copy of the tokens or the base style in the server would drift from
  the board's
  ([card 641](../../../factory/runs/issue-641-agreed-reaches-builder.md),
  [the feature](../features/agreed-reaches-builder.md)).
- **Check a picture against the board, side by side, not against its own
  test.** A render that only needs "a PNG exists" passes with the wrong look.
  The test that caught it draws a drawing with a token colour in the real
  browser command and looks at a pixel (`packages/server/test/drawing-look.test.ts`).
- **Skill wording cannot be seen in the running product.** "The builder asks
  when the exploration does not settle it" and "a part that is there but empty
  is not proven" are text a later run follows. The check proved them only as
  far as the wording leads a reader: it gave two fresh agents the new guides and
  a made-up card, one with an exploration that explains the part and one with
  nothing, and watched what each did (text only, nothing built). Keep: say it
  was a stand-in, and leave the real proof to the next builder run.
- **A link to a file on the default branch is a promise nobody keeps.**
  Cards linked drawings at `blob/HEAD/…`, a file that never reached main, and
  agents worked without them (card #812). Keep: what a card shows travels with
  the card, and an agent gets it as a file, not as an address.
- **A file given to an agent in its copy ignores itself in git.** A project's
  ignore file may lack `factory/scratch/` (the example company's does), and
  the builder then committed the explorations copied there. Keep: what is
  copied in for reading only brings its own `.gitignore` with `*`, and the
  test asks `git status` in a repository that ignores nothing. The card's
  pictures are not covered this way yet
  ([card 813](../../../factory/runs/issue-813-explorations-in-the-copy.md)).
- **Kobble's own card panel** shows a picture under the factory's folder from
  the factory and draws the Mermaid diagram
  ([card 656](../../../factory/runs/issue-656-five-small-fixes.md)); an
  attachment of a private repository it cannot show.
- **A rule that says "build as asked" needs its case named.** `implement` said
  "When you are not sure, build as asked" for any doubt, which is how the stage
  line was built as something else. It now says it for "is there something to
  build" only (then in the builder's skill). Keep: a general fallback sentence in a
  guide names the one case it is for.
- **A picture's size comes from the page's unzoomed size.** The factory's
  browser takes the whole page in a window as small as it can be (one
  pixel high), so a drawing's picture is as tall as the drawing, not at least
  the window's 800. Playwright sizes a full-page picture by `body.scrollWidth`
  and `scrollHeight` in the body's own units, so `zoom` or a transform on the
  body shrinks what is drawn but not the picture: a drawing wider than the
  widest card is put in a box of the scaled size by one script the document
  lets run, by its nonce (`PICTURE_FIT`). Keep: measure a picture's size from
  the file, not from the screen: a 100 px drawing's picture is 124 high, as the
  frame has 12 px of padding all round
  ([card 656](../../../factory/runs/issue-656-five-small-fixes.md)).
- **A file given from a folder is checked by where it really is.** The card
  view's picture route gives a file only when its real path (past any link) is
  inside the factory's folder. Test the relative path for the parent folder
  itself (`..` or `../`), not for a start of `..`: that refuses a file named
  `..shot.png` that is inside. Keep: one test with a link out of the folder,
  one with a name that begins with two dots
  ([card 656](../../../factory/runs/issue-656-five-small-fixes.md)).
