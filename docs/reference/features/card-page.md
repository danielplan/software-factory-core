# A card's page, and Review

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does Kobble read from an agent, what is on a card's page, and what does a card in Review show and offer?

## What Kobble reads

Three things, and nothing else
([decision 0990](../../decisions/0990-the-factory-guides-and-stuck-only-when-needed.md)):

- **The word a step ends with**, given with `done`: Build says `ready` or
  `nothing to do`, Try it says `works`, `broken` or `needs you`.
- **The ticks** on the card's page: `- [x]` was tried, `- [ ]` was not.
- **A question** asked with `ask` ([stuck cards](stuck-cards.md)).

## The tools of a step

An agent step has its files, commands and the running app, and four tools of
Kobble's, served on this computer for that session only
(`builder/step-tools.ts`):

| Tool       | What it does                                                                          |
| ---------- | ------------------------------------------------------------------------------------- |
| `note`     | Writes the card's one page, replacing what it held                                    |
| `ask`      | Stops and asks a person: the question, and its kind (`decide`, `need`, `cant`)        |
| `done`     | Ends the step with one word; with `needs you`, also what to decide (`to_decide`)      |
| `wait_for` | Comes back when words show on the page, a card reaches a column or an address answers |

`done` is never refused over a text. A session that ends without `done` or
`ask` goes on in the same conversation, twice at most.

The first message of a step is its short page (`build` or `try-it`,
[the skills](../skills.md)), the card with its conversation, and only the facts
that apply (`builder/first-message.ts`). A project's `factory/build/` and
`factory/try-it/` files replace Kobble's of the same name and add to them
(`skill-folder.ts`); `docs/our-way.md` there always wins.

## The page

One page per card, kept with the card's run files on its branch. Whoever tries
it writes it, in their own words: a heading, what is different, pictures
(`![what it shows](issue-7-name.png)`), and lines to tick, with what is under a
line indented below it. Pictures are linked in the pushed commit, so they open
where the code lives, also with a board kept on this computer; a tap shows one
large. The page opens the pull request; a card built again gets the new page as
a comment there. A card that merged by itself keeps its page on the note that
says it merged, so Done shows it too.

A page with no ticks says nothing about what was tried: the card waits in
Review and can be merged. A page Try it did not write is asked
for once; then the card goes on without it.

## In Review

On the board a card shows Try it's word: "Works" (green, or "Works, 2 not
tried"), "Needs you" (amber) with the sentence saying what to decide or look at,
or "Broken" (red), with the open lines by name and a small **Merge**. A card in
Done that merged with lines open says "Works, 2 not tried"; a click opens them
with why. The pull request link is on the opened card only.

The opened card's **Card** tab starts with a box with that heading and three
buttons (`review-box.tsx`):

- **Merge** merges the pull request ([merging](merging.md)). When the word is
  `needs you` or `broken` it asks first; the server refuses such a merge without
  `anyway`.
- **Try it** runs the card's version in a copy ([Try it](try-it.md)).
- **Ask for a change** opens a field. The card goes back to To do with the
  words, and the builder changes it on the same branch and pull request.

Below the box is the page as written, pictures opening large on a tap, then
**Not tried** and **Tried**, each line opening what is under it
(`page-view.tsx`). The pull request is the last row.

The page and the word ride on the card's review-ready note as a hidden mark, so
every computer shows them (`builder/review-note.ts`). A card from before pages
shows its old proof list, or its lines not proven, as lines with ticks.

## Checked

`packages/server/test/card-page.test.ts`, `step-tools.test.ts`,
`merge-button.test.ts`.
