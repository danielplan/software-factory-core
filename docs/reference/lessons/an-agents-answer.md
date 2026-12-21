# Lessons from reading an agent's answer

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what do we watch for when the factory reads an agent's answer, or asks the agent about it?

- **An answer with a status is not an answer with a reason.** A stopped
  feature check put only what it was about to do on its card. Keep: a stop
  says `Stopped:` and `Next:`, or is asked once
  ([a stopped step](../features/stuck-and-paused-cards.md),
  [run](../../../factory/runs/issue-743-stop-reason.md)).
- **What a step offers is read from its prompt.** A new prompt lists its
  statuses with `answerSection` (`builder/stop-reason.ts` in the factory
  extension), or its stops are never asked about. A new status that does not
  stop the card goes in `GOES_ON` there, or the agent is asked why it stopped.
- **Asking again must not let a stop through.** A stand-in check that stopped
  and then answered `done` to the question moved on. Keep: an offered
  `blocked` or `setup` stays stopped, whatever the second answer says (a
  feature check's then waits in Review, marked not proven, never as proven).
- **A stand-in agent that picks its answer by the prompt's words misses a
  follow-up.** A turn that asks or says to carry on has no step heading, so it
  got the default `done`. Keep: in a test, follow the conversation by its
  session id. The pretend check leaves its Proof only for the step's own
  heading (`packages/server/test/pretend-check.ts`).
