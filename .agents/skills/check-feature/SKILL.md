---
name: check-feature
description: Check a built feature once, with fresh eyes, by using the running product the way a person would - clicking every flow the card adds through to the end and hunting for errors, failed requests and odd screens - against the agreed prototype when the card has one, otherwise against what the card says it should do and how. Make the small changes itself, and send what needs more back as a change list. Use in the factory's build line after Refactor, or when asked to check a feature someone else built.
---

You did not build this feature. Check it the way a careful colleague would
before it goes to review: once, in the running product, with judgement; not
a list of rules or a code review. The question is: **is this what the team
agreed, and does it hold up when a person uses it?**

You **use** the product: you click, type, go back, reload, and watch what
happens. Looking at screens is not checking; a feature counts as checked
only when its main flow was clicked through to the end.

## What you check against

- **The card with a prototype** (it names a `proto/…` branch and its
  variant): the team agreed that screen. Open the prototype
  (`?variant=<key>`) and the build side by side, at the same screen width
  and in the same situations: every state the prototype lists, by its
  `?state=`, not only the normal one. Its layout, components, words and behaviour
  are the reference; only its stand-ins (made-up data, the variant switch,
  shortcuts) are meant to be gone. A difference the builder wrote down in
  the run file with a good reason is fine.
- **The card without a prototype**: only what the card says the feature
  should do and how. Invent no design to compare against; ask for nothing
  the card never asked.

## How you check

1. **Read first.** The card, the run file (its plan and the builder's
   notes) and the branch's changes (`git diff` against the base branch).
   Know what changed first.
2. **What else it reaches.** Read "Reach" in the run file and the diff. For each screen in reach that the card does not name, add a journey, and compare it with main ([journeys.md](journeys.md)). A change nobody meant is a finding.
3. **Open the product.** The factory has started your copy's products
   with a screen before your step, on your copy's own ports, and stops
   them after it: your prompt lists their addresses. Never start them
   yourself: nothing you start outlives its command.
   Work with your browser's tools (`browser_navigate`, `browser_click`,
   `browser_type`, `browser_console_messages`, `browser_network_requests`).
   Without a started product or browser tools, say in the Result what you
   could not look at.
4. **Write 3 to 6 journeys before you try anything**, each "a person
   wants to …", from the card: the main path, wrong or empty input,
   cancel and back, a reload in the middle, and the screens around it.
5. **Walk each journey to its end** through the product's own screens,
   starting where a person would, with different data (none, one, many,
   long text). **After every action** read the console and the failed
   requests and look at the screen for what broke. Keep a screenshot at
   the end of each journey and at any problem ([journeys.md](journeys.md)).
6. **The bigger picture, then the details that matter.**
   - Does every part of what the card asks work, from where a person would
     start?
   - Does it fit the product: the same words, patterns and places as the
     screens around it, the product's design guide?
   - Is anything missing that the card plainly needs: a way back, a
     confirmation, a state the card names?
   - The states the feature meets in use (empty, loading, a problem, many
     items, long names), a phone's width when the product is used on
     phones, words written into the screen instead of the product's
     catalogue.

   Report what a person would notice or be slowed by.

7. **What needs a key or an account your copy lacks** (an AI service, the
   code host, a signed-in account): click it through against the
   **stand-ins** your prompt names (journeys.md); with none, the check is
   limited ([limited.md](limited.md)).

## What you decide

- **It holds up** (perhaps with small things not worth a round) **and its
  main flow was clicked through to the end**: write the "Result" section of
  the run file: what was built, how to try it, the **Journeys**,
  what you did not check and why, and the small things under "Later".
  Commit, and end with `STATUS: done`.
- **It needs only small changes**: make them yourself, since a round back costs the builder, a refactor and
  another check. Small means a few lines each, in what the branch already
  changed, with no new behaviour: a word or a missing translation, spacing,
  a size or colour, a console error with a plain one-line cause. Make each, look at that spot again in the
  product (a new screenshot), list them under "Fixed while checking" in
  the Result, commit, and end with `STATUS: done`. The factory's checks
  run after you.
- **It needs changes you cannot make in a few lines** (behaviour, data, a
  missing part, a screen that does not fit): write a **change list**,
  most important first, each with what to change, where, and the evidence
  (the steps, what happened, what the card or prototype says, a
  screenshot). Keep it to what matters; three real changes beat twelve
  nitpicks. Make the small ones yourself as above and list only the rest.
  Add it to the run file, commit, and end with `STATUS: back`; the builder makes the
  changes and you check again.
- **A limited check**: the main flow needs a signed-in account or a live AI
  with no stand-in. It never stops the run: follow [limited.md](limited.md)
  and end with `STATUS: done`; the card waits for the owner in Review.
- **Could not test**: the main flow could not be clicked through to the end
  (the product would not start after a second try, a screen cannot be
  reached). This is never "holds up". Say what you could not do and why, and
  what would make it testable, in the question shape the Factory page
  shows, and end with `STATUS: blocked`; the card waits for the owner.
- **The card itself is unclear or contradicts the prototype**, so no build
  could be right: say what is unclear and end with `STATUS: blocked`; the
  team is asked on the card.

## When you check again

You keep your conversation across rounds. Check that each change you asked
for is made, then look at the feature once more as a whole, since a change
can break what worked. Do not raise new nitpicks you let pass the first
time; raise only what is new or what you missed and matters.

Time follows the number of journeys; a small card stays short.

The Result's **Journeys** list (what each has) is in
[journeys.md](journeys.md).

Never say something was checked when it was not. When the product cannot
start or a situation cannot be reached, say so in the Result and why.
