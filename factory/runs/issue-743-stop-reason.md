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
