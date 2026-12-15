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

## Result (feature check)

**Built:** a spot of a sketch with `data-say="…"` can be clicked (or reached with
Tab and pressed with Enter/Space); its words go to Doodle as the team's message,
like a tapped answer. Doodle's tool description and guide say a sketch never holds
options as plain boxes.

**How to try it:** open an exploration whose board has a sketch drawn with
`data-say` spots (Doodle draws them now; for the check one was put on the demo
project's board by hand, as only Doodle can draw). Hover a spot (light accent
tint, pointer), click it: a check shows on it and the words appear in the chat as
the team's message; Doodle answers.

### Journeys

Checked against the real page (http://127.0.0.1:20198) and server; Doodle's
answers were real (not a stand-in). The "Blocked script execution in
about:srcdoc" console errors appear only at the moments the browser tool
hovers or clicks inside the frame (its own helper script is refused by the
sandbox); the page itself logged no errors and no request failed.

1. **A person wants to answer by clicking a box in a sketch.** Steps: open
   X-2, hover "B · Many projects, a switcher", click it. Happened: light
   accent tint and pointer on hover, a check after the click, "We go with B:
   many projects, a switcher" in the chat as the team's message (once), Doodle
   answered it in the chat. ![hover](factory/runs/issue-562-hover.png)
   ![after the click](factory/runs/issue-562-clicked.png)
   ![Doodle's answer](factory/runs/issue-562-answer.png)
2. **A person clicks something that is not a spot.** Steps: reload, click "Not
   clickable row". Happened: nothing sent, no check; cursor stays plain.
   ![nothing sent](factory/runs/issue-562-plain-click.png)
3. **A person clicks inside a spot** (the bold word inside box A, and a
   `<button data-say>`). Happened: the spot's words sent once, the whole box
   got the check; the button spot has the pointer and role too.
   ![child click](factory/runs/issue-562-child-click.png)
4. **A person uses the keyboard.** Steps: focus box B, press Enter. Happened:
   its words sent, check shown, a focus ring on the spot.
   ![keyboard](factory/runs/issue-562-keyboard.png)
5. **Answers drawn under the frame still work.** Steps: click "Fast"
   (`data-choices`) beside the `data-say` spots. Happened: "On “…”, “Which
   one?”: Fast." sent as before; frame still `sandbox="allow-same-origin"`.
   ![choices](factory/runs/issue-562-choices.png)
6. **After a reload** the checks are gone (they are not kept) and a click
   sends again; the earlier messages stay in the chat.

Not checked: a phone's width; a `data-say` containing `>` (known, noted by the
builder); words in Italian/German (nothing new on screen was added).

### Fixed while checking

Nothing.

### Later

- The check mark is not kept across a reload (the card does not ask for it).

## Knowledge base

Two lessons: `sketches-and-the-products-look.md` (the click, the frame's own nodes, entities) and `size-limits.md` (a guide over its limit, tests that pin sentences). The feature pages were changed in the build. Suggestion for the factory core: none beyond these, they are written without any company.
