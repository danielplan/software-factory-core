# Testing

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does Mimic test the app by living a few days in it as one of the personas?

## What it does

A **test** sends **Mimic**, the tester, to live a few ordinary days in the
app as one or more personas, the way a real customer would, on this computer
only and never the live app. Bugs and ideas come out of the same days.

1. **The plan.** At the top of the Testing page (`/testing`) the team may
   say what it wants to find out, or nothing, and press **Plan a run**. Mimic
   chooses one to three personas and writes each one's story (who they are,
   how they work without the app, when they would give up) with **what they
   bring** (their customers, prices, a list they would paste), a few days of
   situations that happen to them, each with a day and time ("Mon 8:10, looks
   for gloves on the bus, gets off halfway"), the app to use, and their
   language and time zone. A question never steers the days. With no persona
   yet, it suggests one marked new, added only when the plan is sent. The
   team changes the plan in its own words; nothing runs or is kept until
   **Send them in**.
2. **Living the days.** The product starts as the factory starts it (two
   tests needing it at once start it once). Mimic sees it only through a
   browser, Playwright's MCP server, headless, with no saved profile, in the
   persona's language and time zone. It behaves like a person, not a tester (it
   skips explanations, mistypes, forgets, hesitates, is called away, comes
   back another day or on another device, and gives up when they would). When
   the moment calls for it, it also leaves in the middle of filling something
   in, presses twice when hurried, and makes a slip it later tries to put
   right. It
   lives one day at a time, knowing what it did on the days before, writes a `Step N: …` line before each
   step so the page follows it, and keeps a diary of each moment: the time,
   what it did, what it expected, whether that happened, what the persona
   said, and a screenshot. When the persona cannot go on, as the person
   would not (no way in, nothing works), the day ends as **stuck** and the
   days after are not lived. What the browser's console reports as errors
   is kept, day by day.
3. **The findings.** With a question, an analyst answers it in one sentence
   from the days, or says they did not show it. The analyst turns the whole diary into signals (bug,
   idea or question, source `test`, in the person's words), each at the
   moment where it happened, through Signals' plug and its "already" check.
   The browser's errors back a bug up where the diary shows it, and so do
   the requests that failed, each at its moment. A **bug** comes with
   **how to reproduce it** (below).
   Signals are for the product people use: a test of a **prototype** files
   none. A prototype is tested from its card (**Test it with a persona**);
   what the persona ran into goes back to its exploration, where Doodle
   hears it with the team's next words (`findings-go.ts`; Explorations'
   `tested`, `test-notes.ts`).

Under the field the Testing page lists the tests, newest first, with their
question or title, their people, days, a bar per moment (went fine, not as
expected with nothing filed, idea, question, bug) and what they found; then
the [personas](personas.md). A test's page (`/testing/<test>`) has the
question on top and the answer under it, then each person's story and days as
strips of moments, with the screenshot, their words and what was filed there,
the browser's errors, and where they got stuck. **Test again** asks Mimic
about the same persona and question.

Up to three tests run at once and the others wait; one at a time for each
persona. A test that cannot run says why: no product with a web address,
the product does not start, no browser, Claude Code missing. Several people
in one test each get a browser of their own.

A prototype's **Test**, in Planning, starts a test of one day on the
prototype's branch through Testing's plug: see [prototypes](prototypes.md).
Sprocket can start a test too (`start_test`).

## A bug's reproduction

A bug from a test carries [how to reproduce it](bug-reproduction.md).

## Rules that must hold

- A test never touches the live app.
- Only Testing reads and writes the `tests` records; others use its `tests`
  plug. Who is tested comes from Personas' plug.
- The screenshots stay on this computer (`factory/kobble/test-shots/`, named
  in the factory's `.gitignore`).
- A test written before tests had days (one task) reads as one day with that
  task as its only situation.

## Where it lives

| Part          | Where                                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The extension | `packages/server/src/extensions/testing/`: `runs.ts`, `plan.ts`, `live-days.ts`, `prompts.ts`, `new-test.ts`, `recorder.ts` and `repro.ts` (the reproduction), `index.ts` (its plug) |
| The skill     | `packages/skills/skills/persona-test/SKILL.md`                                                                                                                                       |
| The page      | `packages/dashboard/src/extensions/testing/`                                                                                                                                         |
| The files     | `factory/kobble/tests/T-<n>.json`, `factory/kobble/test-shots/T-<n>/`                                                                                                                |

## Checked and not checked

Checked by tests: the plan, several people in one test, a new persona added
only on sending, no answer when the days did not show it, a test through its
routes, the queue,
the days in order with their screenshots, old tests, the browser's options
(`testing.test.ts`, `testing-plan.test.ts`, `test-runs.test.ts`), the recorder, a bug kept with its
reproduction and its card (`test-repro.test.ts`). Not checked by a test: what Mimic
finds in a real app. Tried once by hand (#1000), on a small shop with four
planted faults (half-typed words lost, a second press ordering twice, a
full basket gone the next day, an address that cannot be corrected): five
runs of two days, without a question, found two before the skill named the
three habits above and all four after, on the same plans.
