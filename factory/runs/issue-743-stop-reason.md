# Card #743: A stopped feature check recorded progress notes instead of why it stopped

Card: https://github.com/danielplan/software-factory-core/issues/743

## Plan and checks

The agreed plan (on the card): a stopping agent says what stopped it and what
has to happen next. If either is missing, or the status is not one the step
offers, the factory asks once more in the same conversation. If there is still
no reason, the card says so and shows the agent's words as its last notes.
Every agent step; passing and sending back stay the same.

Checks:

1. The feature check with a stand-in agent that stops with only "I'm going to
   try the page" is asked once; the card shows the reason and next step, or
   says none was given.
2. A reason given the first time, an owner question, `done` and `back` are not
   asked again; a status the step does not offer is.

## Reach

- Every agent turn goes through `builderTurn` (`builder/turn.ts`): the steps of
  the build line, resolving a clash, the knowledge round, fixing checks, the
  Proof's text. The stop's words reach the card (`jobs.ts`), the card's run
  history (`build-runs.ts`) and a "Carry on" answer, which all take the text as
  it is.
- The offered statuses are the ones `builder/prompts.ts` lists in each prompt.

## Done

`builder/stop-reason.ts` reads the statuses a prompt offers and the two lines
`Stopped:` and `Next:`; `builderTurn` asks once. `blocked` and `setup` are now
listed by every prompt that listed `blocked`, as the go-ahead already tells
agents to use `setup`.

Decision: a step that stopped with an offered `blocked` or `setup` stays
stopped even if the asked answer says `done`, so asking never lets a stopped
check through.

Checked: `builder-stop-reason.test.ts` (both plan checks), the builder, walk,
proof and factory tests (145), type check, lint. Not tried with a real agent.
No screen changes.

## Refactor review

Reviewed `stop-reason.ts` and its callers (`turn.ts`, `prompts.ts`): the
asking sits in one place, after the turn's own nudges and clash round, so every
agent step gets it. Small changes: the "blocked or setup" test and the list of
offered statuses are each written once; the offered line is read without a bit
trick. Reading the statuses back from the prompt is kept: the prompt is what
the agent was offered, and no caller has to pass the list again.

## Later

- `walk.ts` (`stopNote`) has its own "blocked or setup" list; left as it is.

## Result

A stopped step now says what stopped it and what has to happen next. An agent
that stops without that is asked once; with still no reason, the card says so.

### How to try it

Open the Factory page. A card the builder stopped is under **Factory issues**,
with what stopped it and what is next.

### Proof

Not proven: promise 4.

Tried in the copy's demo project with the real Claude as builder, on four
made-up cards (#908 to #911) whose text told the agent how to stop.

1. **Promise:** A feature check that stops with only "I'm going to try the page" is asked once for the reason.
   - **Did:** Made card #908, moved it to To do and switched the builder on. It passed implement and refactor, then stopped in the check with only that sentence.
   - **Saw:** The card under Factory issues showed the reason, which the agent was told to give only if asked. The session record shows one question.
   - **Verdict:** Proven: asked once.
2. **Promise:** The card shows what stopped it and what has to happen next.
   - **Did:** Read #908 on the Factory page. Made #909, whose agent writes a short report first and the two lines after it.
   - **Saw:** #908: "Stopped: card #908 asks the check to stop here on purpose … Next: the owner takes this test card off the board." #909 first showed only "I looked at the shop's page first and read the README."; after the fix it shows "Stopped: the shop's test key is missing on this computer. Next: the owner adds the key under Settings." Home shows the same.
     ![before the fix](factory/runs/issue-743-before-page-fix.png)
     ![after the fix](factory/runs/issue-743-three-stops.png)
     ![Home](factory/runs/issue-743-home.png)
   - **Verdict:** Proven, with the fix below.
3. **Promise:** With still no reason, the card says so plainly.
   - **Did:** Made #910, whose agent answers only "I'm going to try the page." every time.
   - **Saw:** "The agent did not say why it stopped or what has to happen next, also when asked again." It was asked once.
     ![no reason given](factory/runs/issue-743-three-stops.png)
   - **Verdict:** Proven.
4. **Promise:** The card then shows the agent's words as its last notes.
   - **Did:** Opened #910's history on the Factory page, and read its stored comment.
   - **Saw:** The stored comment has "Its last notes: I'm going to try the page." The history shows only "Could not finish" and the Factory page only the first lines, so no screen of this local board showed the notes.
     ![history](factory/runs/issue-743-notes.png)
   - **Verdict:** Not proven: the notes are read on the GitHub issue, and the copy reaches no GitHub.
   - **Look at:** The comment on the GitHub issue of a card that stopped without giving a reason.
   - **Try it:** When a card next says the agent did not say why it stopped, open its issue on GitHub.
   - **Should see:** Under "Its last notes", what the agent had written.
5. **Promise:** A status the step does not offer, or a missing next step, is asked about once.
   - **Did:** Made #911, whose check answers "Stopped: the test page is not set up." with the status "waiting".
   - **Saw:** It was asked once, and the card shows "Stopped: this card stops the check on purpose. Next: the owner removes this test card."
     ![asked, then stopped](factory/runs/issue-743-sent-back-then-stopped.png)
   - **Verdict:** Proven.
6. **Promise:** This holds for other agent steps too, not only the feature check.
   - **Did:** #910 and #909 stopped in the implement step.
   - **Saw:** The same as in the check. The other steps (a clash, fixing checks, the knowledge round) share the same code and were not run.
     ![implement stops](factory/runs/issue-743-three-stops.png)
   - **Verdict:** Proven for implement and the check.
7. **Promise:** Steps that pass or send work back stay the same.
   - **Did:** Followed #908 through implement and refactor, and #911 through a check that sends work back.
   - **Saw:** Neither was asked anything. #911 went back to implement and reached the check a second time.
     ![after being sent back](factory/runs/issue-743-sent-back-then-stopped.png)
   - **Verdict:** Proven.

### Journeys

1. **A card stops in the feature check.** Factory page, builder on, card from To do to Factory issues (#908). No console errors seen.
2. **Stops in other ways.** #909, #910 and #911, then Home, then Retry on #910 and its history. Retry put it back in To do as before.

### Fixed while checking

- The Factory page showed only the first paragraph of a stop, so an agent's
  report written before `Stopped:` and `Next:` hid both. It now shows the two
  lines wherever they are (`lib/stuck-view.ts`, with a test).
- The page on stuck cards in `docs/` says so, and that a real agent was tried.

### Feature check limited

Needs sign-in (GitHub).

- The last notes on a card's GitHub issue: open the issue of a card that
  stopped without a reason.

### Later

- On a "This computer" board, no screen in Kobble shows the builder's full stop
  comment, and the card number on a stuck card opens nothing.
- `packages/dashboard/.env` and `packages/server/.env` have no example file.

### Try it

- **Open:** /build

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** A stopped card was seen saying why and what is next. The agent's
  last notes were not seen on a GitHub issue; if they were missing there, only
  that extra text would be lost.

## Learnings

A new lessons page, `docs/reference/lessons/an-agents-answer.md`, listed in the
lessons index.
