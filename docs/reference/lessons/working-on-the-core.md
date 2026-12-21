# Lessons from working on the core

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps have we hit while changing Kobble's core, and what do we keep doing because of them?

- **Docs drift when work skips pull requests.** Work pushed straight to main
  shipped without a pull request, so the release notes missed it, and
  nobody asked whether the docs still held; a whole round was needed to
  bring them back in line with explorations, Sprocket, stuck cards and the
  code slot. Keep: work reaches main only through a pull request
  ([decision 0006](../../decisions/0006-work-reaches-main-through-a-pull-request.md)),
  and `npm run check:docs-follow` fails a branch that changes code and no
  docs.
- **A knowledge base loses its shape when nothing checks the shape.** Each
  page was checked, but a factory could lack a whole section, and the
  builder had nowhere to put a lesson or a decision. Keep: the shape is
  checked before every pull request and put back by the upgrade
  ([decision 0013](../../decisions/0013-knowledge-base-keeps-its-shape.md)).
  This repository's own `docs/` is checked the same way.
- **Paths in the docs go stale when code moves.** When the page took the
  kit's folders, pages still named the old ones. The docs check only sees a
  path written in backticks from a folder that exists, so a path such as
  `server/src/…` slips through. Keep: write paths from the repository's
  root (`packages/server/src/…`), so the check catches them.
- **A changelog file made every merge clash.** Every branch wrote at its top.
  Keep: what a company has to do is said in the commit message, and what the
  team reads is in the notes of each GitHub release, drafted at release
  ([decision 0016](../../decisions/0016-release-notes-on-github-releases.md)).
- **A link in a guide can be read as a heading.** Sprocket's guide wrote the
  Marketplace's address as a Markdown link (`/marketplace`), and the docs
  check looked for a heading with that name. Keep: addresses inside the page
  are written in backticks in guides.
- **One feature reaching into another ties them together.** The page's areas
  and the server's extensions imported each other, so none could be removed
  alone. Keep: shared → features → app, checked by dependency-cruiser on both
  halves ([decision 0012](../../decisions/0012-both-halves-follow-the-react-kit-layout.md)).
- **Setup described a new product before making it.** Writing its
  `product.json` and blueprint made the product's folder; making it then
  found the folder there, used it as it was and never copied the kit's
  starter. New apps had no code while their job showed done, and the
  tests only checked making on its own. Keep: a product is made first and
  described after (`packages/server/src/create-products.ts`), and a test
  drives the whole way the coach builds, from `configure` to the files made
  (`packages/server/test/setup-makes-products.test.ts`).
- **Shared code that two extensions need writes the marks it shares again; it
  never imports an extension's.** The readiness check (`cards/readiness.ts`)
  writes the factory's question note in the same format as the builder's
  (`extensions/factory/builder/protocol.ts`), and a test reads it back with
  the builder's own parser, so the two cannot drift apart unseen.
- **A tool's input drops a field it does not name.** A plan line's new
  `shapes` mark vanished on its way through `write_card` until the tool's
  schema named it, while the unit tests of `writeLines` passed. Keep: a new
  field on something a kobold writes gets one test through the pretend
  Claude calling the tool (`packages/server/test/outcome-shaping.test.ts`),
  not only the function behind it ([card 438](../../../runs/issue-438-you-decide-shows-what-will-be-built.md)).
- **A state saved as "working" outlives the work.** The Expert's point is
  saved as `doing` while its turn runs, but the run itself lives only in
  memory: after a restart nothing finished it, and the page, which shows
  buttons only for an open point, showed a spinner for ever. In the same
  feature a change the helper could not make was ticked off as made, because one
  call served both outcomes. Keep: a saved state that means "somebody is on
  it" is settled once as the extension starts (`started`, not at
  construction, where the records are not there yet; `settlePoints` in
  `packages/server/src/extensions/explorations/expert-recover.ts`), and a
  call told of an end says whether it succeeded
  ([card 425](../../../runs/issue-425-expert-does-the-point.md)).
- **A message that carries the whole state redraws the whole page.** Every
  line a build wrote sent the full state (about 100 KB) on the page's stream,
  and every component that reads the state drew again. Keep: what changes
  often goes as its own small event and its own query (`activity`,
  `["activity", number]`), and the whole state is sent only when something
  else changed ([a card's steps, live](../features/live-steps.md),
  [card 450](../../../runs/issue-450-factory-page-stays-still-while-cards-build.md)).
- **The page's tests are plain `node:test` files, with no DOM.** A card's plan
  asked for Vitest and Testing Library, which the page does not have. A test
  loads only modules whose imports end in `.ts` (an extensionless import,
  as `@/…` or `./client`, does not load under node), so logic worth testing
  lives in such a module (`packages/dashboard/src/api/activity.ts`,
  `packages/dashboard/src/lib/trace-rows.ts`), and "not told" is shown at the
  query cache the components read. A render test needs a DOM setup, which is
  a decision for the owner and a row in the libraries table.
- **A file past its limit may not grow, docs and css included.**
  `docs/reference/features/factory.md` and `packages/dashboard/src/index.css`
  refused even a few added lines in the commit. Keep: put a new feature in a
  page of its own, and do what css can do with utilities (a fade as
  `starting:opacity-100` with a transition) before adding a keyframe.

- **The lint limits are stricter than `check-size`.** The size check allows
  400 lines a file; eslint stops a file at 300 lines of code, a function at
  60 and a complexity of 12, and `packages/core/src/index.ts` sat over its
  limit on main. Keep: put new code in a file of its own, run
  `npx eslint --max-warnings 0 <folders>` (about two minutes for the server)
  before the first commit, and run prettier only on the files you changed, as
  it reformats others
  ([card 445](../../../runs/issue-445-builder-status-on-cards.md)).
- **A card can name a gate the core does not have.** Card 460 asked to drop
  a "screens without a prototype" refusal from `show_result`; the core had
  none. What made Doodle ask for a prototype first was its words: the coach
  guide, the hand-off refusal's text and the tools' descriptions. Keep: look
  for the gate in the code before building, and change Doodle's behaviour
  where it is said (`packages/skills/guides/`, `agreeFirst` in
  `actions.ts`); a guide that sends Doodle to a tool for a new use also
  names that use in the tool's description (`ask-tool.ts`), or the two
  disagree. The coach guide is past its word limit, so a rule goes in by
  replacing words
  ([card 460](../../../runs/issue-460-no-prototype-for-small-screens.md)).

- **An address is written in many places, so changing its shape touches
  them all.** Moving the page from `#explore/X-1` to `/explorations/X-1` meant
  the router, Home's links, Sprocket's moves, the server's messages (links in
  Markdown text) and the docs. Keep: write a page's address from one helper
  (`packages/dashboard/src/lib/routes.ts`) where code can, and look for the
  old shape with a search for `#` in strings, not only in the router. A thing
  that is gone answers 404 (`NotFound`), not 409, so the page can tell "no
  page here" from a real problem
  ([card 459](../../../runs/issue-459-normal-page-addresses.md)).

The builder's and the checks' lessons are in
[the builder and its checks](the-builder-and-its-checks.md).
