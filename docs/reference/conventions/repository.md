# The repository's rules

[Knowledge base](../../index.md) · [Reference](../index.md) · [Conventions](index.md)

**Type:** Reference · Answers: which rules hold for every change to Kobble's core, and why?

The rules stand in [AGENTS.md](../../../AGENTS.md); this page says where
each is checked.

| Rule                     | Checked by                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| Migrations               | `packages/server/test/upgrade.test.ts`                                                    |
| Standards first          | the libraries test (`packages/kits/test/libraries.test.ts`)                               |
| Built with its own kits  | the libraries test, dependency-cruiser                                                    |
| Words in three languages | `i18next/no-literal-string` (`eslint.config.mjs`), `packages/dashboard/test/i18n.test.ts` |
| Checks, git hooks        | lefthook (`lefthook.yml`)                                                                 |
| Pull requests only       | [decision 0006](../../decisions/0006-work-reaches-main-through-a-pull-request.md)         |
| Extensions plug in       | dependency-cruiser, the records test                                                      |
| The docs follow the code | `npm run check:docs-follow`, `npm run check:docs`                                         |

The other rules are checked by review.

## The commands

At the root: `npm install` once, then `npm run verify`: the page's build,
format, lint, type check, unused code, copy-paste, the import rules of both
halves, tests with coverage, the example company's records, the docs check,
and the docs following the code. The pre-push hook runs it; the pre-commit
hook checks what is staged: format, file size, the docs' pages and copies left
behind by a merge.

The full run (`npm test`, `npm run test:coverage`: `scripts/test.mjs`) runs
the test files side by side, each in a process of its own: at most 4 at once,
and never more than half the computer's cores. Test files therefore share
nothing on the computer. A test that names a port beforehand takes it from
`scripts/test-ports.ts`, which holds it for the test's process, so no other
file and no second run gets it; each process also has copy places of its own,
which a test run that one of its tests starts uses too.
A test never asks the system for a free port and lets go of it before using
it, and waits for a file's words, not only for the file.

Each test process has a temporary folder of its own (`os.tmpdir()`, set by
`scripts/test-setup.mjs`) and removes it when it ends, so a test need not
remove what it makes there. A path written by hand (`/tmp`) is outside it.
It is never inside a project with a factory, where a test would find that
factory above its files and start a real Kobble: a run whose temporary folder
is in one uses the computer's normal folder instead, and says so in one line
(`scripts/test-temp.ts`).

One test file:
`npm run test:file -- packages/core/test/some.test.ts` (it refuses to run
without a file, and a pattern leaves out `factory/scratch/`), with the same limits and
setup as the full run: a test is stopped after 2 minutes, and the run ends even
when something is left open.

## Per part

- [The server's conventions](server.md)
- [The page's conventions](page.md)
