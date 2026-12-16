# Links to files the factory wrote keep opening after the branch is gone

Card [#654](https://github.com/danielplan/software-factory-core/issues/654).

## Plan

(The card's agreed plan.)

1. Every link the factory writes to a file it built (the screenshots under a pull request, the files named in its description, the proof pictures on the board card) still opens after the card's branch is deleted.
2. A link shows the file as it was when the factory wrote it, so a later change to a picture does not change an older comment.
3. Nothing else changes in how the pull request or the card looks.

## Reach

- `CodeHost.fileLink` (`code-host.ts`) now takes a commit's full id, not a branch. Its fills: `extensions/github/code-host.ts` (`blob/<commit>/…`) and `extensions/local/code-host.ts` (the route's `branch` query reads any revision git knows, so it needs no change; the name stays so old links keep working).
- Its three callers: `builder/pull-requests.ts` (`openOrUpdate`: Screenshots in the description and in the "fixed" comment), `builder/hand-over.ts` (proof pictures, shown on the board card and in the panel), `builder/turn.ts` (the links in a step's own words, which become the pull request's description and the card's notes).
- Pages that show these links: the pull request on GitHub, the board card's proof pictures (`proof-list.tsx`), the card panel. They show whatever URL they are given; no change.
- Nothing else builds a link into a branch (`grep` for `blob/` and `fileLink`).

## Decisions

- The commit is the copy's `HEAD`: in `openOrUpdate` and `handOver` the checks passed and `publishBranch` pushed that very commit (`HEAD:refs/heads/<branch>`) just before; in `turn.ts` it is the commit the turn ended on (what it left is committed by `commitTurn`), and later commits go on top of it, so it stays on the pushed branch.
- GitHub keeps a pull request's commits after its branch is deleted, so `blob/<commit>/…` goes on opening.
- A copy with no commit yet (some tests) leaves a step's paths as written rather than linking to nothing.
- No migration: nothing a company writes changes; the core writes the links, and old pull requests are not rewritten.
- Docs: `plugs-and-slots.md` says what `fileLink` is given.

## Checks

- `builder.test.ts` (the whole line against a made-up origin): the description's links and the Screenshots hold a full commit id, never `blob/factory/…`; each commit is on the pushed branch and holds its file; after the branch is deleted the file is still found in that commit.
- `file-links.test.ts` (new, as `builder.test.ts` may not grow): built again with a changed picture, the first description is unchanged and the new comment's commit holds the new picture, both still found once the branch is deleted; on this computer a link by commit finds the file after the branch is deleted.
- `proof-hand-over.test.ts`: a proof picture on the board card is linked in a commit that holds it, also after the branch is deleted.
- `board-rules.test.ts`: GitHub's `fileLink` makes `blob/<commit>/…` (`?raw=true` for a picture).
- 126 server tests near the change, `tsc`, eslint on every changed file: pass.

## Not seen

- The real GitHub case on this card's own pull request: the links hold the commit id and load. It can only be tried once the pull request is open (the factory writes to GitHub, not this session).

## Refactor

Reviewed the diff against the card and its callers (`openOrUpdate`, `handOver`, `builderTurn`, the GitHub and local hosts, the test helpers). No change made: `fileLink` has one meaning at every call site (a commit's full id), the three callers each take the commit where the work is already pushed or committed, and the one new helper (`linkedIn` in `turn.ts`) keeps `builderTurn` under the complexity limit. Left as they are, on purpose:

- `headOf` is read in both `openOrUpdate` and `handOver`: two cheap local `git rev-parse` calls in two modules with no shared state; a shared value would couple them for no gain.
- The test helpers in `builder-stage.ts` (`linkedCommit`, `origin`) are at 395 of 400 lines; the next card that adds a helper there should move the origin helpers to a file of their own.

No library covers any of it (the links are plain URLs; git is called as the rest of the builder does).
