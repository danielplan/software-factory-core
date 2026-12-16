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

## Result

### What was built

Every link the factory writes to a file it built (the pull request's Screenshots, the files a step names, the proof pictures on the board card) now names the full commit that was pushed, not the card's branch, so it goes on opening after the branch is deleted. Server only: no screen changed.

### How to try it

Build a card whose work adds a picture, open its pull request and read the Screenshots section: each link holds a 40-character commit id (`blob/<id>/…`), never `blob/factory/issue-…`. Delete the branch and open a link again: it still loads. This card's own pull request is the real GitHub case.

### Proof

Not proven: promises 1, 2, 3, 4 and 5.

1. **Promise:** The links under a pull request (Screenshots, files named in its description) hold a full commit id, and that commit has the file.
   - **Did:** Looked for a way to make the factory write such a link in this copy. Only the builder writes them, and it needs a live Claude Code session and GitHub, which this copy lacks (no stand-in). Ran the product's tests instead (`builder.test.ts`, `builder-github.test.ts`, `file-links.test.ts`: 42 tests pass), which a person does not see.
   - **Saw:** No pull request description with a picture on any screen of this copy.
   - **Verdict:** Not proven: needs a live builder and GitHub; the tests pass but are not a screen.
   - **Look at:** The Screenshots section of a factory pull request on GitHub.
   - **Try it:** Open this card's own pull request and read the links under Screenshots: each holds a commit id and loads.

2. **Promise:** After the card's branch is deleted, the files its links name still open.
   - **Did:** On this copy's local board, opened a file by a commit id through the running server (`/api/add-ons/local/file?branch=<commit id>&path=README.md`), then the same route with a branch that does not exist (what a deleted branch looks like).
   - **Saw:** The commit id shows the file; the missing branch answers "There is no such file on that branch" (409).
     ![by commit id](factory/runs/issue-654-commit-link.png)
     ![by a branch that is gone](factory/runs/issue-654-branch-gone.png)
   - **Mocked:** nothing; but I did not delete a real branch: making one in the demo's repository means writing outside this copy (a push is refused here), so I stopped at the read-only check.
   - **Verdict:** Not proven: a commit link opens and a gone branch does not, but a real branch was never deleted, and the GitHub host was not reached.
   - **Look at:** A link from a merged factory pull request whose branch is deleted.
   - **Try it:** Merge this card's pull request with "delete branch", reload it, and open a Screenshots link.

3. **Promise:** A link shows the file as it was when the factory wrote it: a later change to a picture does not change an older comment.
   - **Did:** Same as promise 1: only the builder makes these.
   - **Saw:** Nothing on a screen; `file-links.test.ts` passes (a changed picture: the first description keeps the old, the new comment shows the new).
   - **Verdict:** Not proven: needs a card built twice with a live builder.
   - **Look at:** Two pull request comments of one card built twice with a changed picture.
   - **Try it:** Ask for a change on a card whose picture changes; the first description still shows the old picture.

4. **Promise:** A proof picture on the board card opens.
   - **Did:** Opened the Factory board and card #900's panel with its "What was proven" list.
   - **Saw:** The panel and its proof list render; the demo's cards hold no proof pictures, so no picture link could be opened.
     ![card #900 proven list](factory/runs/issue-654-card-900-proof.png)
   - **Verdict:** Not proven: no demo card has a proof picture.
   - **Look at:** The "What was proven" list of a card a real builder has checked.
   - **Try it:** Open a card in Review whose check took screenshots and click a picture.

5. **Promise:** The real GitHub case, tried once on this card's own pull request: its links hold the commit id and load.
   - **Did:** Not tried: the pull request does not exist yet (the factory writes to GitHub after the checks).
   - **Verdict:** Not proven: only possible once the pull request is open.
   - **Look at:** The Screenshots section of this card's pull request.
   - **Try it:** Open the pull request and click each Screenshots link.

6. **Promise:** Nothing else changes in how the pull request or the card looks.
   - **Did:** Opened Home, the Factory board and card #900's panel in the running page.
   - **Saw:** They render as the screens around them do; the diff touches no screen code (server and tests only). Not compared with a picture of main. Console: two errors about a button inside a button, also on Home, not from this branch; no failed requests.
     ![Factory board](factory/runs/issue-654-factory-board.png)
     ![card panel](factory/runs/issue-654-card-900.png)
   - **Verdict:** Proven: the screens around the change show as before; the pull request on GitHub itself was not seen (see promise 5).

### Feature check limited

Needs a live Claude Code session and GitHub, which this copy has no stand-in for. Not tried:

- A built pull request's links: build a card with a picture and read its Screenshots section for the commit id.
- A link after the branch is deleted: merge the pull request with the branch deleted and open a link.
- A picture changed on a rebuild: ask for a change that changes the picture and compare the first description with the new comment.
- A proof picture on a board card: open a checked card in Review and click a picture.
- The real GitHub case on this card's own pull request.

### Journeys

1. **A person wants to open a file the factory wrote by its commit id.** Steps: opened the local route with the demo repository's commit id and `README.md`. Happened: the file shown. No failed requests.
   ![by commit id](factory/runs/issue-654-commit-link.png)
2. **A person wants to open a link whose branch is gone.** Steps: same route, a branch that does not exist. Happened: "There is no such file on that branch" (409), the old behaviour a branch link has once deleted.
   ![by a gone branch](factory/runs/issue-654-branch-gone.png)
3. **A person wants to see the board and a card in Review.** Steps: Home, Factory, card #900, "What was proven". Happened: all render; console shows a button-in-button warning present on every page (not from this branch).
   ![Factory board](factory/runs/issue-654-factory-board.png)

In reach, not in the card: the board and the card panel show proof pictures from these links; nothing in them changed (no dashboard code in the diff).

### Fixed while checking

Nothing.

### Later

- Noticed: a React warning on every page of the dashboard ("a button cannot be a descendant of a button", from the page's frame), present in this copy without this branch's help.
- Noticed: `builder-stage.ts` is 395 of 400 lines (the Refactor note); move the origin helpers out in the next card that touches it.

## Knowledge base

- New lesson page `docs/reference/lessons/links-to-built-files.md` (listed in the lessons index): a link names a commit and which one; a stand-in Claude must write only on the building step's prompt.
- `docs/reference/plugs-and-slots.md` already says what `fileLink` is given (written in the build).

## Later

- Suggestion for the factory core: none beyond the above; the lesson is already written without any company's names.
