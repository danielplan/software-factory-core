# Agent behavior evals

[Knowledge base](../../index.md) · [Features](index.md) · [Feature check](feature-check.md)

**Type:** Reference · Answers: how to run and read repeatable agent behavior tests.

Run these cases from a Kobble core checkout when you change an agent skill,
its prompt, or its provider integration. The command uses the selected local
provider's sign-in. Each trial gets a fresh temporary copy, and browser cases
use a standalone fixture server and browser. The cases have no live board,
code host, or product data.

```sh
npm run eval:agents -- --list
npm run eval:agents -- --provider codex --case feature-empty --case feature-filled --repeat 2
npm run eval:agents -- --provider claude --case feature-unreachable --json
```

Omit `--case` to run the full catalog. Use `--model` to compare a named model
with the provider default. Browser cases require the same Playwright browser
as a factory feature check. Each trial prints the expectation, observation,
provider, model selection, duration, and result. With `--json`, use
`npm run --silent eval:agents -- ...` for JSON Lines without npm's header.
A failed or unavailable trial makes the command exit nonzero.

## What the cases exercise

- The feature checker opens an empty Inventory section and a populated
  control, checks a page it cannot reach, and verifies settings that either
  persist or disappear after saving. Assertions use requests to the fixture,
  the factory's Proof parser and status, and a screenshot for positive proof.
- A builder reads an exploration with an open design question and returns a
  structured question for the owner.
- An exploration uses the Doodle guides across two turns and returns the
  corrected handoff fields through a fixture response.

For a new regression, save the starting state, expected behavior, and the
smallest observation that distinguishes success and failure. Try the failing
condition and a control, then record the model, number of trials, and observations
in the relevant card or PR before retiring a skill wording check or manual
walkthrough. Keep deterministic factory tests for transitions after an agent
response and continue to use adaptive feature checks for each card's promises.
Live evals are opt-in and outside the offline test command.
