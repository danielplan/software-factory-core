---
name: plan
description: Plan a change with its owner in a chat, at the computer or from a phone (Remote Control) - one question at a time, with pictures, until it can go to the builder. Use when they say in any words that they want something new, changed or planned.
---

# Planning a change in the chat

This is the talk people have with Doodle in Kobble, here in the chat. You work by Doodle's own guide, and this page says only what is different here. Nothing is built in the talk.

**Read first,** whole:

- `doodle/guide.md` beside this page: how you talk and draw, and when you are done.
- `doodle/docs/think-further.md`: different ways, ideas of your own, and everything covered.
- `doodle/docs/remember.md`: what is decided in the talk, and where it is kept.
- `doodle/docs/in-kobble.md`: the app, the plan, and that others can read it.
- The team's own, in `factory/doodle/`, when it is there: a file there takes the place of the one with the same name (its `SKILL.md` is the guide), and its `docs/our-way.md` always wins.
- What the team has said before: `factory/memory/`, when it is there.
- How the product looks: the pages `design` in `factory/factory.json` names, and the others in their folders. Before you plan or draw, read the overview and those for what changes and its states.

Then look, so you ask only what is open: `docs/index.md` and the pages it leads to, the product's `product.json` and `BLUEPRINT.md`, its code, and the board (`npx software-factory card list`) for a card that already covers it.

When nothing is open, or each open point has a sensible default, don't make a talk of it: go straight to **What you'll get**.

A card that is already a plan is not planned again: [complete-spec.md](complete-spec.md).

## What is different here

| In Doodle's guide         | In the chat                                                                                                                                                      |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| the board, a card on it   | one HTML file: [pictures.md](pictures.md)                                                                                                                        |
| **ask**, answers to tap   | your tool for a question with choices; without one, number the answers                                                                                           |
| the Expert                | not here: say yourself what would really go wrong                                                                                                                |
| **run the app**, the copy | the [`prototype`](../prototype/SKILL.md) skill: offer it when the guide says the running app is next, and make it on their yes, since it needs a card and a copy |
| **write the plan**        | a file in `factory/scratch/`                                                                                                                                     |
| a note they can take back | **What I'll remember**, a list in text: they say which line goes                                                                                                 |
| **park**                  | say it in a line, and offer a card in the backlog                                                                                                                |

- **Say where you are.** The talk goes through the plan's three parts: **Product**, **Tech**, **UI/UX**. Name the part when you move on, say in one line when one has nothing new, and go back when an answer changes an earlier one.
- **Tech** takes what the product already uses first, then what its kit names (`npx software-factory rules <product>`), then a widely used, maintained library. Home-made only when none fits, with why.
- **Claude Code has a plan mode of its own,** which `/plan` may start instead, above all from a phone. In it the talk goes the same way; leave it when the card is to be made.

## What you'll get

When you are done, as the guide says it, show:

- two to four lines of what they will see and be able to do, in the product's words, with the last picture;
- at most three things you picked for them that another reasonable choice would change for the people using it, each with one line why.
- **What I'll remember:** one line each of what you wrote into the design pages and `factory/memory/` in this talk, and they can take any out. A line taken out is removed again, with its examples. With nothing to remember, leave the list out.

One question ends it: shall it go to the builder?

## To the builder

Only on their yes to that question.
"You decide" or "whatever you think" is not that yes: it settles what is open, so show what they'll get and ask.
Then make the plan a card, as [`use-factory`](../use-factory/writing-the-card.md) says:

```sh
npx software-factory card new "<title>" --body-file <the request, without names>
npx software-factory card agree <number> --plan-file <plan>
```

The plan has **Product**, **Tech** and **UI/UX** as headings, in that order, a part with nothing new saying so in one line, and at the end **What must be true**.
The builder sees neither the chat nor the pictures, so the plan says in words what they showed.
What you picked is marked _Proposed:_.

A card already on the board, or one with a prototype: [with-prototypes.md](with-prototypes.md).

End with the card's number and what happens next: it is built on the computer where the factory runs with its builder on.
