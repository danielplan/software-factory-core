# Card #562: Sketches can be clicked, and options are never just boxes in one sketch

Card: https://github.com/danielplan/software-factory-core/issues/562

## Plan (from the card)

A drawing may carry `data-say="…"` on any element. A click on it in the
frame sends those words to Doodle as the team's message, like a tapped answer.
The frame stays `sandbox="allow-same-origin"` without scripts; the page adds
one click listener on the frame's document. Doodle's tool description and
guide say a sketch never holds options as boxes to read (they are `way`
drawings, a `choice`, or `data-say` spots).

## Done

- Server: `saysOf` (drawing-html.ts) reads the `data-say` words;
  `checkHtml` needed no change (it already accepts `data-say` and still
  refuses scripts, handlers, forms, addresses: test). New act `say`
  (person-acts.ts, `saidWords` in drawings.ts): says the words as they are,
  and only words the drawing carries (anything else is refused).
- Page: `watchSays` (drawing-frame.ts) listens on the frame's document, reads
  the spot by what it can do (the frame has its own `Element`), says the words
  through the new `Say` context (drawing-part.tsx, given by drawing-node.tsx),
  marks the spot `data-said`, and makes spots reachable by keyboard (tabindex,
  role=button, Enter/Space). `HtmlDrawing` attaches it after each load.
  Frame styles: pointer, hover tint (accent, 10%), a check (`::before`) once said.
- Words: draw-tool description and `exploration-coach.md` (The board). The
  guide was already over its word limit and may not grow, so a few asides
  went (edge-case examples, a repeated hand-off line, "bring your own view",
  the default-limit example); sentences its tests pin stay.
- Docs: `drawings.md`, `exploration-questions.md`.

## Checked

Tests: `packages/server/test/drawing-say.test.ts` (accepts `data-say`, refuses
`onclick`/script/form/address; the act says the words, refuses others),
`packages/dashboard/test/drawing-frame.test.ts` (a click on a spot sends its
words once, elsewhere nothing, empty words nothing, stop listening, the
styles). All dashboard tests, the near server tests, tsc, eslint on the changed
files, knip, dashboard borders, docs check pass.
There is no DOM library in the dashboard's tests, so the "component" test uses
a small stand-in for the frame's document.

## Not looked at

Not seen in a browser by me: the build session cannot keep a server running,
and the auto-mode check refused a script for the browser. The feature check
should click a `data-say` spot in a real sketch (hover tint, pointer, check,
the words in the chat as the team's message).

## Left

`npm run lint` fails on `max-lines` in
`packages/server/src/extensions/factory/builder/jobs.ts` (301 lines): not from
this card.

## Refactor review

Reviewed the diff against the card, from the click in the frame
(`watchSays`) through the `say` act to `saidWords`.

- Fixed: the server decoded only six entities in a `data-say`, while the
  browser decodes them all, so words with `&apos;`, `&#8217;` or `&#x27;` would
  have been refused when clicked. `decoded` (drawing-html.ts) now reads numeric
  entities and `&apos;` too (test added; `labelsOf` shares it and reads them
  more correctly).
- Left (later): `tagsOf` ends a tag at the first `>`, so a `data-say` (or
  `data-choices`) with a `>` inside its words is not found by the server and a
  click on it is refused. It was so before this card, for `data-choices`.
  `tagsOf`/`attrOf` are also written twice (server and page), as before.
- Left: the page effect re-attaches the listener when the card re-renders
  (the `say` function is new each time); it is cheap and the check mark stays,
  so no ref was added.
Checks: drawing tests (server), tsc, eslint, knip.
