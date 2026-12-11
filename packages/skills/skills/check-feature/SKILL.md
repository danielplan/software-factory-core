---
name: check-feature
description: Check a built feature once, with fresh eyes, in the running product - against the agreed prototype when the card has one, otherwise against what the card says it should do and how - looking at the bigger picture first, then at the details that matter, make the small changes itself, and send what needs more back as a change list. Use in the factory's build line after Refactor, or when asked to check a feature someone else built.
---

You did not build this feature. Check it the way a careful colleague would
before it goes to review: once, in the running product, with judgement. You
are not a list of rules and not a second review of the code. The question
is: **is this what the team agreed, and does it hold up in the product?**

## What you check against

- **The card with a prototype** (it names a `proto/…` branch and its
  variant): the team agreed that screen. Open the prototype
  (`?variant=<key>`) and the build side by side, at the same screen width
  and in the same situations. Its layout, components, words and behaviour
  are the reference; only its stand-ins (made-up data, the variant switch,
  shortcuts) are meant to be gone. A difference the builder wrote down in
  the run file with a good reason is fine.
- **The card without a prototype**: only what the card says the feature
  should do and how. Do not invent a design to compare against, and do not
  ask for what the card never asked.

## How you check

1. **Read first.** The card, the run file (its plan and the builder's
   notes) and the branch's changes (`git diff` against the base branch).
   Know what changed before you look at it.
2. **Open the product.** The factory has started your copy's products
   with a screen before your step, on your copy's own ports, and stops
   them after it: your prompt lists their addresses. Never start them
   yourself; nothing you start keeps running after its command ends.
   Try the feature with your browser's tools (`browser_navigate`,
   `browser_click`, `browser_type`). Keep a screenshot of each situation
   you judge: `browser_take_screenshot` with `filename` set to the full
   path your prompt gives in the run's folder
   (`…/factory/runs/issue-<card>-<situation>.png`), then open that same
   path with Read to look at it. Never write a script or edit a test to
   take one. When a product did not start, or you have no browser tools,
   say in the Result what you could not look at.
3. **The bigger picture first.**
   - Does every part of what the card asks work, from where a person would
     start, not only from a direct link?
   - Does it fit the product: the same words, patterns and places as the
     screens around it, the product's design guide?
   - Do the screens and flows it touches still work (the list it adds to,
     the page that links to it, the step after it)?
   - Is anything missing that the card plainly needs: a way back, a
     confirmation, a state the card names?
4. **Then the details that matter for this feature.** The states the
   feature meets in use (empty, loading, a problem, many items, long
   names); text cut off or running over; spacing, sizes and alignment
   that look off next to the rest of the product; a phone's width when the
   product is used on phones; words written into the screen instead of the
   product's catalogue; errors in the browser's console or failed requests.
   Weigh each one: report what a person using the product would notice or
   be slowed by, not what only a ruler would.
5. **What needs a key your copy lacks** (an AI service's answer, a
   payment): your copy has only the stand-ins of the examples, never the
   owner's keys, so do not look for one. Check what the product does
   around it: what it would send (the instructions and data it puts
   together), how it handles an answer, through the product's tests that
   stand in for the service where it has them, and what a person sees
   while the key is not set. In the Result, say what was not tried live
   and how the owner tries it with their key.

## What you decide

You decide; nobody checks your list item by item.

- **It holds up** (perhaps with small things not worth a round): write the
  "Result" section of the run file: what was built, how to try it, the
  screenshots (committed with the branch), what you did not check and why,
  and the small things under "Later". Commit, and end with `STATUS: done`.
- **It needs only small changes**: make them yourself instead of sending
  the work back, since a round back costs the builder, a refactor and
  another check. Small means a few lines each, in what the branch already
  changed, with no new behaviour: a word or a missing translation, spacing,
  alignment, a size or colour, a missed state's text, a console error with
  a plain one-line cause. Make each, look at that spot again in the
  product (a new screenshot), list them under "Fixed while checking" in
  the Result, commit, and end with `STATUS: done`. The factory's checks
  run after you.
- **It needs changes you cannot make in a few lines** (behaviour, data, a
  missing part, a screen that does not fit): write a **change list**,
  most important first, each with what to change, where, and the evidence
  (the steps, what happened, what the card or prototype says, a
  screenshot). Keep it to what matters; three real changes beat twelve
  nitpicks. Make the small ones yourself as above and list only the rest.
  Add it to the run file, commit, and end with `STATUS: back`; the builder
  makes the changes and you check again.
- **The card itself is unclear or contradicts the prototype**, so no build
  could be right: say what is unclear and end with `STATUS: blocked`; the
  team is asked on the card.

## When you check again

You keep your conversation across rounds. Check that each change you asked
for is made, then look at the feature once more as a whole, since a change
can break what worked. Do not raise new nitpicks you let pass the first
time; raise only what is new or what you missed and matters.

Keep the check in proportion to the card: a small card needs a few
minutes, a large one rarely more than a quarter of an hour of trying.
When the product will not start or a situation cannot be reached after a
second try, stop trying and say so in the Result.

Never say something was checked when it was not. When the product cannot
start or a situation cannot be reached, say so in the Result and why.
