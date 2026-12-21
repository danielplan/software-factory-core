---
status: accepted
date: 2026-12-15
decision-makers: the maintainer
---

# What is wrong with Kobble itself goes to Kobble's repo, never a signal

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Asked to report a problem with Kobble itself, Sprocket answered that it could
not file an issue on Kobble's repository and offered a signal instead.
Signals are about the product the team builds, so the problem never reached
the people who make Kobble. Retrospectives already post the factory's
problems to the public [feedback board](../reference/features/feedback-board.md)
([decision 0027](0027-factory-findings-go-to-kobble-by-default.md)); Sprocket,
who sees what fails in front of the team, had no way to.

## Considered Options

- Keep a signal for it, and ask the team to send it from the feedback form.
- Sprocket sends to the board, always asking first.
- Sprocket sends to the board on its own, following the team's switch.

## Decision Outcome

Chosen: Sprocket sends on its own, following the switch.

- **Two places, by whose problem it is.** A problem with Kobble (a step that
  fails or passes when it should not, a page or button that does the wrong
  thing, a guide that leads an agent astray, a wish for Kobble) is a post on
  Kobble's repository, with `send_to_kobble`. A problem with the product the
  team builds stays a signal.
- **On its own, with one line and the link.** Sprocket sends when it finds
  such a problem while helping, and when asked.
- **The team's switch decides.** The Retrospectives page's switch for
  sending Kobble's problems by itself also governs Sprocket: switched off,
  Sprocket says back what it would send and sends once the team said yes.
  Never chosen, or no Retrospectives, is on.
- **The same words check as a retrospective's finding.** What is the team's
  (names, paths, emails, addresses, keys and passwords, quoted code) is taken
  out before anything is sent. Customers' names are not in the factory's
  words, so they rest on the tool's and the guide's instructions.
- **No second post for the same problem.** An open post whose title says the
  same (three shared words, 60% of them) gets a 👍 instead.

### Consequences

- Good, because Kobble's own problems reach its makers from the place where
  they are noticed.
- Bad, because the match is by title words only: a differently worded report
  makes a second post.
- Bad, because Sprocket reads the switch through the Retrospectives page's
  route, a core part leaning on an extension's route; a core setting for it
  would remove that.
- The words check moved to `feedback/team-words.ts`, because the core must
  not import an extension.

## More Information

The builder follows the same rule for a stop on a problem with Kobble
itself, and reads the switch through the `kobbleSending` plug
([stuck cards](../reference/features/stuck-cards.md#how-a-build-session-ends)).

[Sprocket](../reference/features/sprocket.md),
[the feedback board](../reference/features/feedback-board.md),
`packages/skills/guides/support-kobold-kobble.md`.
