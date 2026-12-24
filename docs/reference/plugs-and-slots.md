# Plugs and slots

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: which plugs and slots are there, who offers or fills each, who uses it, and where is its type?

Why there are plugs: [extensions and plugs](../explanation/extensions-and-plugs.md).
An extension reaches a plug with `host.plug(name)`, which is `null` while the
extension offering it is not installed; whoever uses it copes with `null`.

## Plugs

| Plug       | Offered by                                                                                         | Used by                                                                                                                                         | What it gives                                                                                                                                                           | Type                                         |
| ---------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `ideas`    | Explorations                                                                                       | Signals (Explore, the "already" check), setup, Testing (a test on a prototype), the Factory's page                                              | every exploration; take an idea (from a Backlog issue, if it says which); hear a signal; an exploration's address; a prototype's address; the cards explorations became | `packages/server/src/plugs/ideas.ts`         |
| `signals`  | Signals                                                                                            | Testing (a test's findings), the feedback board, the Factory's page                                                                             | every signal, one by id; report new ones through the "already" check; change one                                                                                        | `packages/server/src/plugs/signals.ts`       |
| `personas` | Personas                                                                                           | Explorations (who an idea is for, a world's situation), Signals (a persona's name and face), Testing (who is tested), the feedback board, setup | every persona, one by id; add one                                                                                                                                       | `packages/server/src/plugs/personas.ts`      |
| `tests`    | Testing                                                                                            | Explorations (a prototype's tests), Signals (tests going on)                                                                                    | tests by id; those running now; start one, also on a prototype's branch                                                                                                 | `packages/server/src/plugs/tests.ts`         |
| `work`     | Factory                                                                                            | the core (the page's state, updates), Explorations (a hand-off's estimate), Signals (where a fix is, the Backlog's ideas)                       | the board's work as the builder last read it; an answer on a stuck card; read again; a card's column; the last built cards' build times                                 | `packages/server/src/plugs/work.ts`          |
| `home`     | each extension with Home blocks: Factory, Explorations, Signals                                    | Home, in the core (`GET /api/home`)                                                                                                             | the data of its blocks, by block id                                                                                                                                     | `packages/server/src/plugs/home.ts`          |
| `support`  | each extension with a kobold Sprocket hands to: Explorations, Personas, Signals, Factory, Releases | Sprocket, in the core                                                                                                                           | its hand-offs (tools), the pages Sprocket may take people to, what Sprocket should know about it                                                                        | `packages/server/src/kobble/support-plug.ts` |

The plugs one extension offers are listed together in
`packages/server/src/plugs/index.ts`; the app hears them through the plug
board (`packages/server/src/app/plug-board.ts`).

## Slots

| Slot    | What it is                                    | Filled by                                                                     | Used by                                                                                          | Type                                                                                                           |
| ------- | --------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `code`  | where branches, pull requests and releases go | GitHub or This computer (`fills: ["code"]`), the tracker's when it keeps code | Factory (the builder, the card panel, Resolve), Releases, Settings › Updates (Kobble's notes)    | `CodeHost` in `packages/server/src/code-host.ts`                                                               |
| `tasks` | where work is tracked                         | the company's tracker: GitHub board, Jira or This computer (`tracker: true`)  | Factory, Signals (Fix makes a card), Explorations (the hand-off card), Releases (its repository) | `Cards` in `packages/server/src/cards/cards.ts`, made by `TasksOf` in `packages/server/src/cards/cards-for.ts` |

A code host may merge a pull request (`merge`, used by the build line's Merge step);
one that cannot leaves the builder's pull requests for review. It may also
say who is signed in (`signedIn`, for "Agreed by" on a card), give its
issues (`issues`, the feedback board), its live events (`live`, so the
Factory reads the board at once; they arrive at `LIVE_PATH`), and the links
git and people follow (`cloneUrl`, `compareLink`). `fileLink` makes the link
to a file the builder wrote (a screenshot under a pull request, a proof
picture on the card); it is given a commit's full id, never a branch, so the
link goes on opening once the branch is deleted and shows the file as it was
when the link was written. Kobble's own repository
is reached on the code host its `RELEASE_SOURCE` names (`kobbleHome`),
whatever fills the factory's slot
([decision 0032](../decisions/0032-setup-plug-and-code-host-only.md)).

Only Kobble defines slots (`SLOTS`) and only Kobble's own extensions fill
one; `packages/core/src/extensions/slots.ts` says who fills each and who is
in use: the code lives with the tracker when the tracker keeps code too,
otherwise with the first extension that can hold it (GitHub). Where the code
host gives `merge`, the card panel shows Merge too
([decision 0023](../decisions/0023-a-factory-on-this-computer-only.md)). An installed extension that uses a slot nothing can fill stops the
factory, with the reason. In the Marketplace the slots show as connections:
**Your code** and **Your tasks**. Jira can be connected, but its cards are
not read yet.

## Records behind the plugs

| Collection     | Owner                   | Reached by others through |
| -------------- | ----------------------- | ------------------------- |
| `signals`      | Signals                 | `signals`                 |
| `explorations` | Explorations            | `ideas`                   |
| `personas`     | Personas                | `personas`                |
| `tests`        | Testing                 | `tests`                   |
| `cards`        | This computer (`local`) | the `tasks` slot          |
| `requests`     | This computer (`local`) | the `code` slot           |

`packages/server/test/record-owners.test.ts` checks that no file outside the
owner's folder names its collection in a store call.
