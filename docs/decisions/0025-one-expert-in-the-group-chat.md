---
status: accepted
date: 2026-12-03
decision-makers: the maintainer
---

# One Expert in the group chat, jumping in only when it matters

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

[Decision 0024](0024-reviewers-are-called-over.md) brought outside eyes into
an exploration as reviewers: a UI, a tech and a product expert on a bench
at the top of the board, called by dragging or clicking, raising their hands
on timers, asking questions back, leaving notes on things, and a panel
round (Look at everything) with a short list picked by another run. Watching
the owner use it, it was crowded and tricky: three kobolds to choose from,
hands going up, notes on the board and a Reviews panel beside the chat,
where the rest of the exploration now happens (Tinker became a member of
the chat). How do the outside eyes stay, without the crowd?

## Considered Options

- Keep the reviewers, with fewer buttons.
- No outside eyes: Doodle asks the questions itself.
- One Expert, a member of the group chat, who jumps in only when it matters.

## Decision Outcome

Chosen: one Expert in the chat, for now.

- **One member, three areas.** It looks at **product** (does it solve the
  customers' problem, is it worth it), **screens** (does it read and work
  on a phone, every state, accessibility) and **tech** (what is hard to
  build or undo: data, sign-in, payments, two people at once). Each point is
  tagged with its area, so it can be split again later. One guide,
  `expert.md`, keeps each area's best parts and sources: the rulebook for
  screens with its ids, the tech "fine if" and hard-to-undo framing, the
  product sums and cases, and the house rules.
- **Only at the moments that matter, at most once each**: a new prototype;
  a change that is a new screen, layout or step; a tech choice drawn on the
  board; the team asking to hand off. Never after a small fix. In one
  moment it posts at most one point, the one the team would regret not
  hearing; what is below that bar is folded under it; when nothing clears
  the bar it posts nothing. It never repeats what the team decided. It
  waits while Doodle answers, and posts once the chat is quiet.
- **Asked any time** with "@Expert …"; Doodle asks it (`call_expert`) only
  when the team asks in words. A **jumps in** box in the chat's members
  menu (not the page header) turns the moments off: then it only answers
  when asked.
- **The team decides in the chat**: Fix it (Tinker makes the change), Keep
  it (with an optional reason that may become a house rule), Why? (the
  Expert answers, quoting the point). No questions back, no notes on the
  board, no panel.
- **Doodle takes no turn when the Expert posts**; it hears it with the
  team's next words. **Teaching stays with Doodle**: an idea the team may
  not know is explained on the board with a concept card, not by the
  Expert.
- The persona test stays, as **Test it with a persona** on a prototype's
  card.

### Consequences

- Good, because the chat is the one place the team talks with everyone,
  and the Expert speaks rarely, with one point at a time.
- Good, because each look is still read-only, grounded and logged, and the
  house rules still win over the rulebook.
- Bad, because one look covers three areas, so one area can crowd out
  another; the area tags keep the way open to split it again.
- Bad, because whether a change is a moment rests on Doodle saying the
  change is bigger when it passes it on.
- Neutral: old `reviews.json` files beside a board are no longer read; the
  decisions, house rules and setting stay in `kobble/reviewers/`.

## More Information

[Explorations](../reference/features/explorations.md#the-expert),
[decision 0024](0024-reviewers-are-called-over.md).
