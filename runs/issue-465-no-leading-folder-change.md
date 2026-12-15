# No command starts with a folder change (card #465)

## Request

[Card #465](https://github.com/danielplan/software-factory-core/issues/465):
the auto-mode check could not review a shell command that started with a
folder change (it saw the command without the `cd`, the shell had moved), so
it was blocked. Signals S-0030 and S-0031: Doodle's `cd <product folder> &&
…` commands were refused too (the permissions refuse any Bash naming the
product's main folder).

## First look

The problem is there: no guide said how to read the product without Bash, nor
warned against a leading `cd`; `readyWords` told Doodle "every command from
that folder", which invites one.

## What was built

- `exploration-prototype.md`: read the product's files with Read, Grep and
  Glob (or the same files in the copy); start no command with `cd`, use full
  paths. Kept at 480 words by tightening other lines.
- `building.ts` `readyWords`: "full paths, never starting one with a folder change".
- `factory/session.md` (read by the builder and its feature check): start no
  command with a folder change (installed copies in `.agents/` and `.claude/`
  brought along). Not added to `check-feature/SKILL.md`: the size check keeps
  it from growing, and session.md says it covers the feature check.
- `docs/reference/kobolds.md` follows. Tests in `exploration-guide.test.ts`,
  `product-of-prototype.test.ts`, `skills.test.ts`.

## Decisions

- Permissions and folders unchanged, as the plan says.
- No migration: guides and skills ship with the core and the upgrade
  overwrites them.
- The replay of X-22 needs a real Doodle conversation (a Claude key); not run
  here. The guide text and the prompt are asserted by tests instead.

## Refactor review

Reviewed the diff (three guides' text, `readyWords`, the docs line, the tests)
against the plan and the callers of `readyWords` and `exploration-prototype.md`
(`doodleGuides`, the word-count tests). The change is text only; no code
structure to improve, no library involved. One fix: a stray capital after a
colon in the guide's last paragraph. Checks: the three test files pass again.

## Result (feature check)

A text-only change: no screen is added, so there is no flow to click. I checked
what a person or an agent would meet instead.

### What was built

The builder's guide (`factory/session.md`, copies in `.claude/` and `.agents/`
identical to the source) and Doodle's prototype guide (`exploration-prototype.md`)
say to start no command with a folder change, and Doodle's to read the product
with Read, Grep and Glob. `readyWords` says the same in the copy-ready line.

### How to try it

Open an exploration, ask Doodle for a prototype, and ask it to look at a page
of the product: it reads it with Read or Grep, with no refused Bash and no
`cd … &&` command. Not replayed live here (needs a Claude key).

### Journeys

1. **An agent builds in a card and wants to run a command in another folder.**
   Read `session.md` as the builder would: the rule is there, with its why and
   the way instead (`git -C`, `npm --prefix`, full paths). Clear.
2. **Doodle wants to read the product's `signals-page.tsx`.** The rights
   (`rightsFor` in `turn-prompt.ts`) give it Read, Grep and Glob (only `.env*`
   is denied) and refuse Bash naming the product's folder, so the guide's
   advice ("Bash never names its folder") is the one way that works. Matches.
3. **Doodle builds in the copy.** `readyWords` and the guide agree: full paths,
   no leading folder change; `git`, `npm` and the others stay allowed.
4. **The product around it.** Opened the page at the copy's address: Home shows
   as usual (![Home](factory/runs/issue-465-home.png)).

Tests: `exploration-guide`, `product-of-prototype`, `skills` (27 pass).

### Not checked

The replay of X-22 with a real Doodle conversation, and a feature check
running with nothing blocked, need live sessions with a Claude key.

### Noticed

- The console on Home shows a React error: a `<button>` inside a `<button>`
  (Sprocket's "Ask anything" button holds the face's button). Not from this card.
Knowledge base: lesson added in steering-a-kobold.md.
