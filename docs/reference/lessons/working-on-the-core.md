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
  Marketplace's address as a Markdown link (`#extensions`), and the docs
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
- **A run that threw was taken again and again.** Coval's card #241 was
  already done; the builder changed nothing, the code host refused a pull
  request with no commits, and the error skipped the end of the run. The
  card stayed In progress, so the board took it again at once: about thirty
  runs in twenty minutes, each stuck at "pull-request: now". In the same
  factory the builder's copy kept Kobble 0.14.2 after main pinned 0.15.9,
  because packages were only installed when missing. Keep: a run always
  ends (a step that throws stops the card), a branch with no change goes to
  Done without a pull request, and a copy's packages follow its lock file
  (`packages/server/src/extensions/factory/builder/jobs.ts`,
  `packages/server/src/extensions/factory/builder/checks.ts`).
- **A recheck with nothing to re-run is not a failure.** A test tool's
  "re-run only what failed" mode (Playwright's `--last-failed`) exits with
  "No tests found" when the saved list of failures is empty, which an earlier
  passing run leaves behind. The round stayed red and cost a fix round. Keep:
  the factory itself runs the product's `verify` in full when a recheck says
  so (`runChecks` in `packages/server/src/extensions/factory/builder/checks.ts`),
  so a kit's `recheck` script stays a plain `--last-failed` call
  ([card 258](../../../runs/issue-258-recheck-with-no-failed-tests.md)). The
  match is on the tool's words: a recheck script that words it differently
  stays red.
- **A page over its size limit cannot take the new words.** The size check
  (`software-factory check-size`, run on the staged files at commit) lets a
  file already over a limit stay but not grow, and it counts the page's
  words files (`explore.json`), the guides and the skills too. Card 438
  needed a new rule for Doodle, new words for the page and a rule for the
  builder, and each commit was refused until the new part went where there
  was room. Keep: a new guide in a file of its own
  (`packages/skills/guides/show-what-you-get.md`, read beside the coach's),
  new words in an area with room (`chat.json`), and a moved part in a
  sibling file linked from its page. Look at the sizes before writing.
- **A tool's input drops a field it does not name.** A plan line's new
  `shapes` mark vanished on its way through `write_card` until the tool's
  schema named it, while the unit tests of `writeLines` passed. Keep: a new
  field on something a kobold writes gets one test through the pretend
  Claude calling the tool (`packages/server/test/outcome-shaping.test.ts`),
  not only the function behind it ([card 438](../../../runs/issue-438-you-decide-shows-what-will-be-built.md)).
