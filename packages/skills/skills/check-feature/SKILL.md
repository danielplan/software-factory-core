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
only when **every promise of the card was proven**, one by one, in the
running product ([proof.md](proof.md)). A reload, a version number or an API
answer is never proof of what a person sees: the proof is the screen.

## What you check against

- **The card with a prototype** (it names a `proto/…` branch and its
  variant): the team agreed that screen. Open the prototype
  (`?variant=<key>`) and the build side by side, at the same screen width
  and in the same situations: every state the prototype lists, by its
  `?state=`, not only the normal one. Its layout, components, words and behaviour
  are the reference; only its stand-ins (made-up data, the variant switch,
  shortcuts) are meant to be gone. A difference the builder wrote down in
  the run file with a good reason is fine.
- **The drawings of the exploration** (the card names it): they count as what was agreed, like the prototype ([drawings.md](drawings.md)).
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
   yourself: nothing you start outlives its command. A stand-in you make
   for a promise ([mocks.md](mocks.md)) is yours to start and to
   stop again before your turn ends.
   Work with your browser's tools (`browser_navigate`, `browser_click`,
   `browser_type`, `browser_console_messages`, `browser_network_requests`).
   Without a started product, or when a browser tool fails (it cannot open
   a page, its browser is not installed), the feature is "Could not test"
   below: never fall back to the shell or to reading the code, never `done`.
4. **List every promise first** ([proof.md](proof.md)): a numbered list of
   everything the card promises: each line of "How we'll know", each
   behaviour in "What to change", each state the plan names (empty, error,
   first visit …) and each edge case. Nothing in the card goes unlisted.
   Then check that the setup can show each one (data that can change, a page
   that reads it): when it cannot, make a setup that can, **mocking what
   surrounds the change where the real thing is hard to set up**
   ([mocks.md](mocks.md)), or the promise will end "Not proven". What the
   card itself changes is never mocked.
5. **Write 3 to 6 journeys before you try anything**, each "a person
   wants to …", from the card and its promises: the main path, wrong or empty input,
   cancel and back, a reload in the middle, and the screens around it.
6. **Walk each journey to its end** through the product's own screens,
   starting where a person would, with different data (none, one, many,
   long text). **After every action** read the console and the failed
   requests and look at the screen for what broke. Keep a screenshot at
   the end of each journey and at any problem ([journeys.md](journeys.md)).
7. **The bigger picture, then the details that matter.**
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

8. **The AI.** When the card touches an AI and your prompt says the real AI
   is there, use it, in a situation you make for the feature, and judge what
   really happens ([real-ai.md](real-ai.md)). **What needs a key or an
   account your copy lacks** (the code host, a signed-in account, an AI your
   prompt does not name as there): click it through against the **stand-ins**
   your prompt names (journeys.md), or against a mock of your own where that
   is easier ([mocks.md](mocks.md)); with neither, the check is limited
   ([limited.md](limited.md)). Real keys and accounts are never looked for.

## What you decide

How the check ends, and the Proof the Result opens with: [decide.md](decide.md).
In short:

- **Every promise proven**: write the Result (what was built, how to try it,
  the Proof, the Journeys, "Later"), commit, `STATUS: done`.
- **Small changes**: make them yourself, list them under "Fixed while
  checking", `STATUS: done`.
- **Changes you cannot make in a few lines**, or a promise not proven because
  the build is wrong: a change list, `STATUS: back`.
- **A promise not proven that no setup can show** (a mock too), or a flow you
  could not click through: `STATUS: blocked`. A promise not proven is never
  `done`, except the ones the owner said need no proof ([owner.md](owner.md)): read what they wrote on the card since your last stop.
- **Only the formatting of your Proof is wrong**: the factory tells you what,
  in this conversation. Fix the text, check nothing again, `STATUS: done`.
- **A limited check** ([limited.md](limited.md)): `STATUS: done`; the card
  waits in Review.
- **The card itself is unclear**: `STATUS: blocked`.

## When you check again

You keep your conversation across rounds. Check that each change you asked
for is made, then look at the feature once more as a whole, since a change
can break what worked. Do not raise new nitpicks you let pass the first
time; raise only what is new or what you missed and matters.

The Result's **Journeys** list (what each has) is in
[journeys.md](journeys.md).

Never say something was proven when it was not. When the product cannot
start or a situation cannot be reached, say so in the Result and why.
