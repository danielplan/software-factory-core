# Add a code host

[Knowledge base](../index.md) · [How-to guides](index.md)

**Type:** How-to · Answers: how do I add another place where the code lives, such as GitLab, so the builder pushes and opens merge requests there?

Where branches, pull requests and releases go is the `code` slot. The
builder, the card panel, Resolve, Releases and Settings › Updates ask the
slot for a **code host** and never name one
([decision 0009](../decisions/0009-code-host-from-the-code-slot.md)). GitHub
and This computer
([decision 0023](../decisions/0023-a-factory-on-this-computer-only.md)) fill
it today. Another host comes as an add-on that fills the slot with its own
code host.

## Steps

1. **Read the contract.** `CodeHost` in `packages/server/src/code-host.ts`:
   say the base branch work goes into (`baseBranch`), find, open and update
   a pull request, comment on one, check that the copy pushes there, link a
   file on a branch, and its `releases`: list the tags and the releases, the
   pull requests merged since a tag, make a release. Optional: who is
   signed in (`signedIn`), its issues (`issues`), its live events (`live`)
   and its links (`cloneUrl`, `compareLink`); a host without them is read
   on a timer and shows no such link. Where no code host is at
   hand, the base branch comes from git (`packages/server/src/base-branch.ts`).
   GitHub's is `packages/server/src/extensions/github/code-host.ts` (its
   releases in `releases.ts` beside it).
2. **Make the add-on.** `packages/server/src/extensions/<id>/index.ts` (say `gitlab`), after
   `packages/server/src/extensions/github/index.ts`: a function that makes the
   module, so the tests can give it a stand-in for the host's command or API.
   Its declaration says `fills: ["code"]`; if it also tracks work, it says
   `tracker: true` and gives `tasks` too.
3. **Give its code host.** Return `codeHost: (repository, factory) => …` from the
   module, doing each job of `CodeHost` with the host's own tools (its
   command-line tool or API). Pushes stay git's own, through the
   repository's hooks.
4. **Connecting.** Its routes under `/api/add-ons/<id>/…` (`addOnRoutes`) for
   signing in and choosing the repository, and its connecting steps on the
   page in `packages/dashboard/src/features/connect/`, words in three
   languages. A token goes in its settings group, on this computer only.
5. **Register it** in `packages/server/src/app/modules.ts`.
6. **Test** that the builder works a card through it with a stand-in, as
   `packages/server/test/builder-github.test.ts` does for GitHub, and that
   nothing in the builder changes.
7. **Docs:** add it to [plugs and slots](../reference/plugs-and-slots.md#slots)
   and [the Marketplace and extensions](../reference/features/marketplace-and-extensions.md).

## What still names GitHub

Nothing in the server's core runs a host's tools: the feedback board, the
Factory's live events, Kobble's updates and "Agreed by" go through the code
host ([decision 0032](../decisions/0032-setup-plug-and-code-host-only.md)).
Kobble's own repository is on GitHub (`RELEASE_SOURCE`), so its feedback
board and release notes need GitHub's code host; a factory whose code host
is not GitHub shows the release notes its Kobble carries. On the page, the
feedback board signs in through the GitHub add-on's routes.
