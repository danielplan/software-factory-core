# Lessons from reading an agent's answer

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what do we watch for when the factory reads an agent's answer, or asks the agent about it?

- **A decision read from prose stops cards for their form.** The feature
  check's result was read out of Markdown: a missing "Proof" heading, "pass"
  in place of "Proven", "Nothing was left out." under a "Not proven" heading or
  a second Proof stopped cards whose work was proven, and each rule added to
  read one more shape broke another. Keep: what decides is a typed field, given
  through a tool that refuses what is missing while the agent can still correct
  it; Markdown is written from it for people, never read back
  ([decision 0107](../../decisions/0107-every-step-ends-with-a-typed-finish.md)).
- **An agent told a folder by its short name may write in another one.** A
  project can hold both `factory/runs/` and `runs/`, and a complete run file
  in the one not read looked missing. Keep: the builder and the feature check
  are told the run file's full path, and run files are looked for in both
  folders (`packages/server/src/extensions/factory/builder/run-folder.ts`,
  [run #756](../../../factory/runs/issue-756-run-folders.md)).
- **An answer with a status is not an answer with a reason.** A stopped
  feature check put only what it was about to do on its card. Keep: each stop
  has fields for what happened, what was tried and what is needed
  ([how a step ends](../features/stuck-cards.md#how-a-step-ends)).
- **A stand-in agent that picks its answer by the prompt's words misses a
  follow-up.** A turn that asks or says to carry on has no step heading, so it
  got the default `done`. Keep: in a test, follow the conversation by its
  session id. The pretend
  agent finishes through the real tool (`packages/server/test/pretend-finish.ts`).
