---
name: use-factory
description: Work with the project's factory (Kobble) for its owner from a chat outside it: think a change through, try a bug out, write the card for the builder, read the board, answer a stuck builder. Use when the owner wants a change or fix to a product it builds, or asks what it is doing.
---

The owner often asks for a change in a chat with their own coding agent instead of on Kobble's page.
Some like the openness of a chat for thinking a change through; that is fine.
The change is still planned before it is built, and the factory's builder builds it.
You are the owner's hands on the factory, not a way around it: you press the same buttons they would, with the owner token (the core's decision 0072).

You are not the builder or a kobold: when the factory started you (your prompt says so, or you work in a copy under `<project>-factory-copies/`), this skill is not for you.

**The factory builds.** Product changes, small fixes too, go through a card.
Do not code them in the chat or with helpers in a copy, unless the owner asks for exactly that.

**Several projects in one Kobble.** See [on-the-board.md](on-the-board.md): numbers are per project.

## Two places to explore

- **In the chat** (the default when the owner starts there): think it through with them.
  Read what the change touches, say what you found, ask one question at a time, offer two or three ways with their trade-offs and say which you would pick.
  Keep a short plan as it settles: what it should do, what it shouldn't, the checks.
  Never build it in the chat.
- **In an exploration on Kobble's page**, where Doodle plans with them and makes prototypes. Start one there when the owner asks, or move the chat there (below).

## Move the chat into an exploration when it needs one

First name what is unclear. When nothing is, or each open point has a sensible default, don't propose an exploration: write the card with those defaults and say which ones you chose.

Otherwise, say in a line that it should move, and ask the owner first, when:

- the change has to be **seen** to be decided: a screen, a flow, a look, where words leave too much open;
- two or three ways should be **tried side by side** as prototypes;
- it is about the **product's users** (a persona, signals) more than its code;
- the owner wants others in the team to follow or join the planning.

With their yes, start it with what the chat settled, so Doodle doesn't ask again:

```sh
npx software-factory kobble explore "<short title>" --idea "<the request in the owner's words, then: what is decided, what is still open, what you found in the code>"
npx software-factory kobble wait X-7
```

Then give the owner the exploration's page link and carry on there or through the command (below). A chat that settles without needing to be seen stays in the chat.

## Hand it to the builder

A bug the owner reports is tried out first (the `try-out` skill); the card is written from what you saw.

- **From the chat:** once the owner agrees to the plan ("go", "build it"), make it a card with the agreed plan, which moves it to ready for the builder:

  ```sh
  npx software-factory card new "<title>" --body-file <request>
  npx software-factory card agree <number> --plan-file <plan>
  ```

  How to write the card, in what order cards go and how to add to one: [writing-the-card.md](writing-the-card.md).
  Look on the board first for a card that already covers it (`card list`).

- **From an exploration:** `npx software-factory kobble hand-off X-7`, on the owner's go.
  The Expert reads the plan first and may say what is still open: settle it with the owner (`kobble say`), or hand off again to leave it to the builder.

**"You decide" is not a blank cheque.**
Before `card agree`, show the owner **what they will get**:
two to four lines of what they will see and be able to do when it is done, in the product's own words, not the plan.
Then show the picks you made for them: the lines that pass one test, would another reasonable choice change what they see or get?
At most three, each with your pick and one plain line why; they confirm all with one answer, or change one.
Code structure, naming, tests and internals stay proposed in the plan and are not asked.
Nothing like that open: no question, just the result in a line.
Agree the card only after that.

## Through an exploration from the chat

```sh
npx software-factory kobble explorations
npx software-factory kobble show X-7 [--all]
npx software-factory kobble say X-7 "<the owner's words>"
npx software-factory kobble wait X-7          # until Doodle has answered, then shows it
npx software-factory kobble hand-off X-7
```

In the project, with the factory running (`npx software-factory` starts it; the command finds it by itself, or give `--port`).
After `wait`, tell the owner in a few lines what Doodle did and asks, with the open choices and the page link for its prototypes.
Answer Doodle only with what the owner already said or decided; a new decision about the product is theirs.

## The board

```sh
npx software-factory kobble board [--all]
npx software-factory kobble answer 42 "<the owner's answer>"
npx software-factory kobble history [--card 42] [--step <step>] [--reason <code>] [--since <date>] [--until <date>]
```

`history` prints JSON: the last 30 days of the builder's runs, why each waited or stopped, what let a retry go on, and per reason how many runs and cards.
Use it to see which kind of stop recurs; only `owner-decision` is a question for the owner.

Show a stuck builder's question and answer it only with the owner's answer.
A stuck builder, an idea that is not ready, a card to add to: [on-the-board.md](on-the-board.md).

## Say where things are

End with the card or exploration, its state and what it waits for, in a line or two.

## Never through the command

Releases (refused anyway), deleting, the factory's settings. Those stay on the page, unless the owner asks you for that exact press there. Merging is `npx software-factory card merge <number>`, only on the owner's word for that card (`--anyway` only after they heard what was not proven).
