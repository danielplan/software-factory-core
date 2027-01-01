# Checks

[Knowledge base](../../../index.md) · [Features](../../index.md) · [Factory](../index.md)

**Type:** Index · Answers: how is a built card checked and tried?

<!-- Written from the pages by `npx software-factory check-docs --write`: the order is kept, a new page goes last. -->

- [All tests: how a card's checks run](factory-checks.md): how does the factory
  run a card's checks, and what does it say when the work is not pushed?
- [Which checks run for a change, and what a card says when none
  did](checks-that-ran.md): which products' checks does a change run, how do
  shared folders count, and what does a card say when no check ran?
- [An unreliable test](unreliable-test.md): what happens to a card, a push or
  Kobble's own upgrade when a test fails in a file it did not change?
- [Mimic tries it, the step](feature-check.md): who tries a built card, how does
  it end, what happens when it cannot look, and what does its copy have?
- [Mimic's browser](feature-check-browser.md): where does a turn's browser come
  from, and what happens to Mimic when there is none?
- [What Mimic's copy has instead of keys](feature-check-copy.md): what does
  Mimic's copy have where the owner's keys and accounts are missing (stand-ins
  for the outside world, the AI)?
- [Try it: a card in Review, tried with one press](try-it.md): how does the
  owner try a card's version before merging, also on their phone, what does the
  factory make for them, and when does it stop?
- [Repeatable agent evals](agent-evals.md): how are saved cases of the agents'
  behavior run, which cases fit which change, and what does a report say?
- [The products running in a step](step-products.md): which steps of the build
  line find the copy's products already running, and how is one restarted?
- [The phone simulator: phone apps tried on a phone](phone-simulator.md): how
  does the factory open a phone app on a simulator, what does the owner press,
  what must be set up, and what happens without it?
- [The tests near a change, and the computer's cores](near-tests-and-cores.md):
  which tests does Bolt run while building, and how are the cores shared between
  everything that tests?
- [What a check costs the computer](check-costs.md): how does the factory notice
  a check that takes too much memory or processor time, and who repairs it?
- [How much faster: timing a speed promise](speed-promise.md): how is a promised
  speed gain measured, so that Bolt and Mimic get the same answer?
- [Run the checks: what is still open on a card, tried here](run-the-checks.md):
  how does a card in Review get its open lines tried, on which computer, and
  what can a person say of a line themselves?
- [Checks of several cards at once](checks-side-by-side.md): how do the checks
  of different cards run side by side without meeting each other's test servers
  and data?
- [A check that did not finish](unfinished-check.md): what does a red check say
  when it found nothing, because it was stopped or could not start?
- [The test data Mimic starts from](feature-check-test-data.md): how does a
  check get a starting state, and what may it run to make it?
