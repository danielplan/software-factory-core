# #1054 A clear full screen for a running prototype, on the real backend with only what is new mocked

Card: https://github.com/danielplan/software-factory-core/issues/1054
The agreed plan, its sketch (a comment on the card) and rules are on the card; it is what is built.

## Plan and checks (build order)
1. The view (dashboard): Full screen button and address row on the card; full screen page with its bar
   (leave, title, version back/forward, Doodle's line, N mocked, what is shown, sizes, start over, new tab, hide talk),
   devices, Escape, phone width, en/it/de. Unit tests for sizes/version logic.
2. Mocks: `prototype-mocks/*.mjs` in the copy; a mock server Kobble starts with the prototype
   (`FACTORY_MOCKS_URL` told to start, `FACTORY_BACKEND_URL=` printed by it), memory beside the copy,
   cleared by Start over; the list on the page; address icons and Doodle's "what changed" line.
   Server tests of all mock rules.
3. Doodle: in-kobble.md, run_app; start guide; starters; upgrade line; real-AI try-out.
4. Bolt: list in the hand-off; check that no mock is left.
Docs: decision record, prototype-bigger.md, prototypes.md, closed-copies.md.

## Design decisions
- A mock is a `.mjs` module exporting `{name, request:"POST /api/x/:id", takes?, gives?, notYet?, answer?}`.
  `answer({params, query, body, headers, memory, real})`; no `answer` = a marker (one-program app,
  or what stays made up): listed, passed to the backend untouched.
- No `FACTORY_BACKEND_URL` printed by the start = "The whole backend".

## Reach
- Card of a running app on the board; prototype panel (old boards' lanes still use BiggerPanel: keep).

## State
Built and committed, checked, real-AI try-out done; finished.

## Real-AI try-out (demo Shop given a small backend of its own, `{copy}-demo-server/shop-backend.mjs`)
| Wish | Wish to done | What Doodle did |
| --- | --- | --- |
| Keep a note on each tool | 96 s | mocked saving and the list's notes (2 mocks, both said the report doesn't know them) |
| Next free pick-up day | 56 s | worked the day out for real, but served it from a mock; wording fixed |
| Same, again with the new wording | about 160 s | built it in the backend, no mock |
| Mark sold out, the report must say | 89 s | built it and the notes and pick-up in the backend; removed every mock |

- A first try was thrown away: the copy came from the demo's `origin`, which had no backend.
- The backend doesn't reload by itself, so Doodle's backend change showed only after Start over.
  The start guide now asks for watch mode.
- Version step back brought version 2's three mocks back.
