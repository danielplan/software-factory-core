# #812 Card pictures travel with the card; screenshots are where agents look

Card: https://github.com/danielplan/software-factory-core/issues/812

## Plan and checks
The card's agreed plan. Checks: tests with a pretend gh and a local git origin
(attach, branch, missing, download), a real browser for named and unnamed screenshots.

## Found
- `blob/HEAD/…/pictures/` linked a file never put on main.
- Screenshots: a short name landed in the copy's top folder, an unnamed one in
  `factory/scratch/browser/`; both tried with the real browser in this copy.

## Reach
- Every GitHub card write with a picture: hand-off (card, split parts, rewrite), Sieve's
  hand-off (card body and comments).
- Every builder and check turn (`buildAgent`): pictures section; `card show`.
- The persona tests' recorder now shares the pass-through (`kobble/mcp-proxy.ts`).
- Kobble's card panel: cannot show a private repository's attachment (it could not
  show the old link either).

## Not proven
- A real hand-off on a private repository (no `gh` in a build session).

## Later
- Kobble's card panel could fetch attached pictures through the factory.
