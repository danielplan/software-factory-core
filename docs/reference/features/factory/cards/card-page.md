# A card's page, and Review

[Knowledge base](../../../../index.md) · [Reference](../../../index.md) · [Features](../../index.md) · [The Factory](../factory.md)

**Type:** Reference · Answers: what does Kobble read from an agent, what is on a card's page, and what does a card in Review show and offer?

Each card has one page, where Mimic writes what it tried. In Review the card
shows Mimic's word and that page, and offers **Merge**, **Try it** and **Ask for
a change**.

```mermaid
flowchart TD
  B[Bolt builds] --> M[Mimic tries it and writes the page]
  M --> Q{Can it be merged?}
  Q -->|yes| D[Done]
  Q -->|no| R[Review: you decide]
```

When a card merges by itself is on [merging](../merging.md).

## What Kobble reads

Kobble acts on three things from an agent, and does not judge the rest
([decision 0990](../../../../decisions/0990-the-factory-guides-and-stuck-only-when-needed.md)):

- **The word a step ends with.** Bolt says `ready` or `nothing to do`. Mimic
  says `works`, `broken` or `needs you`.
- **The ticks** on the page: `- [x]` was tried, `- [ ]` was not.
- **A question** ([stuck cards](stuck-cards.md)).

## The tools of a step

Besides its files, commands and the running app, an agent has five tools from
Kobble. They are served on this computer, for that session only.

| Tool       | What it does                                                                        |
| ---------- | ----------------------------------------------------------------------------------- |
| `note`     | Writes the card's page, replacing what it held                                      |
| `ask`      | Stops and asks a person: the question, and its kind (`decide`, `need`, `cant`)      |
| `done`     | Ends the step with one word; with `needs you`, also what to decide                  |
| `wait_for` | Comes back when words show on a page, a card reaches a column or an address answers |
| `app_log`  | Gives the last lines written by the apps the factory started for the step           |

- `wait_for` with only a time is a pause of at most 30 seconds, for example
  while an app reloads. A wait on an address ends after 1 minute when nothing
  accepts the connection; an app that is only slow to answer is waited for.
  When a wait on a page or an address gives up, what the apps last wrote comes
  with it.
- `done` is never refused over a text.
- A session that ends without `done` or `ask` is asked again in the same
  conversation, twice at most.
- A step starts with its short guide, the card with its conversation, and only
  the facts that apply.
- A project's own build and try-it files replace Kobble's of the same name, or
  add to them ([the skills](../../../skills.md)). The team's own way of working always
  wins.

## The page

It has a heading, what is different, pictures, and lines to tick, with details
indented below a line. It is saved on the card's branch.

- Pictures are linked in the pushed commit, so they open where the code lives,
  also with a board kept on this computer. A tap shows one large.
- The page becomes the pull request's description. A card built again gets the
  new page as a comment there.
- A card that merged by itself keeps its page, so Done shows it too.
- A page with nothing ticked proves nothing: such a card does not merge by
  itself. You can still merge it.
- If Mimic did not write the page, it is asked once. Then the card goes on with
  an empty page.

## In Review

On the board, a card shows one sign:

| Sign                             | When                                                         |
| -------------------------------- | ------------------------------------------------------------ |
| **Works** (green)                | Mimic says it works; amber if nothing on the page was ticked |
| **Works, 2 not tried**           | the same, with lines open                                    |
| **Needs you** (amber)            | with a sentence saying what to decide or look at             |
| **Broken** (red)                 | Mimic says it is broken                                      |
| **All 3 tried**, **2 not tried** | no word from Mimic, only ticks                               |

Below it are the open lines by name and, where Kobble merges here and the card
has no clash, a small **Merge**. In Done, a card with lines open says how many.

The panel's **Card** tab has a box headed by the word (or **Ready for you to
look**):

- **Merge** merges the pull request. For **Needs you** and **Broken** it asks
  first, and you choose **Merge anyway**.
- **Try it** runs the card's version in a copy ([Try it](../checks/try-it.md)).
- **Ask for a change** opens a field. **Send it back** puts the card in To do
  with your words, and it is built again on the same branch and pull request.

A comment on the pull request does not send the card back; Bolt reads it when
it next works on the card. While a card is being
merged, a change is refused: press **Stop** first.

Below the box is the page as written, then **Not tried** and **Tried**; a line
opens what is under it. If a phone app was tried without a
[simulator](../checks/phone-simulator.md), the page says so.

## For agents

| What                        | Where (`packages/server/src/extensions/factory/`)                                                  |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| Reading and saving the page | `builder/page.ts`, `builder/page-file.ts`                                                          |
| The tools of a step         | `builder/step-tools.ts`                                                                            |
| The first message           | `builder/first-message.ts`, `builder/step-message.ts`                                              |
| Mimic's turn                | `builder/try-step.ts`                                                                              |
| The word on the card's note | `builder/review-note.ts`                                                                           |
| Opening the pull request    | `builder/hand-over.ts`, `builder/pull-requests.ts`                                                 |
| Merge and Ask for a change  | `merge-routes.ts`, `factory-card.ts`                                                               |
| The page in the app         | `packages/dashboard/src/extensions/factory/`: `review-box.tsx`, `page-view.tsx`, `verdict-sign.ts` |

- The page is `factory/runs/issue-N.md`; its pictures lie beside it, named
  `issue-N-<what>.png`.
- The page and the word ride on the card's review-ready or merged note as a
  hidden mark, so every computer shows them. A card from before pages shows its
  old proof list, or its lines not proven, as lines with ticks.
- The server refuses a merge of a `needs you` or `broken` card without
  `anyway`.

Checked by tests: `card-page.test.ts`, `step-tools.test.ts` and
`merge-button.test.ts` in `packages/server/test/`, and `verdict-sign.test.ts` in
the dashboard.

The team's own way of working is `docs/our-way.md` in `factory/build/` or
`factory/try-it/`.
