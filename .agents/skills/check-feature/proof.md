# Proof: every promise of the card, one by one

Read this with [check-feature](SKILL.md). A feature check passes on what a
person **sees**, never on a stand-in for it. A reload, a rising version
number or an API answer says the machinery ran; it does not say the screen
shows the right thing. A check that counted those as success once let a
change ship whose data never changed on screen.

## 1. List the promises, before you test

Write them as a numbered list in the Result, from the card, with nothing
left out:

- every line of "How we'll know";
- every behaviour in "What to change";
- every state the plan names (empty, loading, error, first visit, long text,
  many items …);
- the edge cases the plan names.

One promise per line, in what the person must see or be able to do ("Picking
a situation twice shows different data each time"), not in what the code does.

## 2. Make a setup that can show each one

Look at what each promise needs on screen: data that can change, a state that
can be reached, a page that reads it. When the running setup cannot show it
(a prototype that never reads the data, a state no screen reaches, something
that needs a release, a remote or a certain time), make one that can: through
the product's own screens and buttons first, made-up data where the real data
lacks it, a demo page that reads the data for the check, and, where the real
thing is hard to set up, **a mock of what surrounds the change**
([mocks.md](mocks.md)). A promise about what an AI says or does is shown by
the real AI, in a situation made for it ([real-ai.md](real-ai.md)): its
`- **Saw:**` quotes what was said. When no setup can,
the promise is Not proven (below). Never swap it for an easier one.

### A part that is there but empty

A promise about a screen is proven with real content from the running product: the data, rows or steps the promise is about, on screen. A part
that is present but empty (a line with no steps, a list with no rows, a panel
with only its title) is Not proven, however well it is drawn: "the stage
line is on screen" does not prove the stage line. When the setup has no
content for it, make one that has ([mocks.md](mocks.md)), or the promise
ends Not proven. A promise a drawing of the exploration shows is compared
with that drawing.

## 3. A proof block for each promise

```
### Proof

It works as intended: all 3 promises proven.

1. **Promise:** Picking a situation twice shows different data each time.
   - **Did:** Opened Home, picked "Late shift", then "Night", in the running page.
   - **Mocked:** (only when you made a stand-in, [mocks.md](mocks.md)) what, and how it differs from the real thing.
   - **Saw:** The list changed from 4 rows (Ana, Bo …) to 2 (Ci, Dev).
     ![Late shift](factory/runs/issue-<card>-late-shift.png)
     ![Night](factory/runs/issue-<card>-night.png)
   - **Verdict:** Proven: the two pictures show different rows.
```

- **Promise:** what the person must see or do, in one line.
- **Did:** the exact steps, in the real running product.
- **Saw:** what happened, with a screenshot, or the values you read from the
  screen. When something changes, a screenshot **before and after**, and they
  must really differ (look at both with Read; a different highlighted chip
  with the same data is not a change in the data).
- **Mocked:** only when you made a stand-in for what surrounds the change.
- **Verdict:** begins with **Proven** or **Not proven**, then why in a line.
  Anything else counts as Not proven.
- **Look at:** and **Try it:** only for a promise that is **Not proven**: the
  owner reads them on the board and in Review. **Look at:** says in a few
  words, in the product's own words, what a person would look at ("The Live
  tab with a real builder at work"); **Try it:** says in one or two steps how
  to try it themselves ("Start a card, then open its Live tab"). Whole
  sentences, never cut short.

Write the Proof as the example shows: a numbered list, one item for each
promise, each with a `- **Verdict:**` line, and no heading between the items.
The factory reads the label **Promise:** and, without it, a numbered item with
a Verdict. When it cannot read the Proof, it tells you what is wrong in your
conversation: fix only the text (keep your findings and verdicts, check
nothing again) and end `STATUS: done`.

Each promise gets its block, in the order of the list. Screenshots are taken
with the browser into the run's folder, as the rest of the check
([journeys.md](journeys.md)).

## 4. Say it plainly, first

The Proof opens with one sentence, in these words, and nothing softer:

- "It works as intended: all N promises proven."
- "Not proven: promises 2 and 5."

Never "passed, but not checked". The Result always has this Proof, and has no
"Not checked" list: a promise you did not prove is **Not proven** in the
Proof, never a line under "Not checked", and the card does not end `done`.

## 5. What each ending means

- **All proven:** `STATUS: done`.
- **Not proven because the build is wrong** (the screen shows something else):
  a change list with the promise and the evidence, `STATUS: back`.
- **Not proven because nothing could show it** (no setup can, a browser tool
  fails, the product will not start; "needs live AI" is no reason where your
  prompt says the real AI is there, [real-ai.md](real-ai.md)): `STATUS: blocked`, saying what would
  make it provable. The owner decides. First try a mock of its surroundings
  ([mocks.md](mocks.md)); the owner's word ([owner.md](owner.md)) lets it go on.
- **A limited check** ([limited.md](limited.md)) is the one case where a
  promise Not proven goes with `done`: the promises behind an account or a
  live service the copy lacks, each with how the owner tries it.

## 6. The builder's doubts

Your prompt may list what the builder said it did not prove. Settle each one:
prove it in the block of the promise it touches, or write that promise as
**Not proven** with why. A doubt that touches no promise of the card (a file
near its size limit, a tidy-up) goes under `### Later` and never under Not
proven. Only your Proof decides what the owner is told was not seen.

The factory reads the Proof: a card whose Result has no Proof (nothing under
`### Proof` at all, and no word from the owner), whose Proof has
a promise Not proven, or whose Result lists anything under "Not checked" or
"Not proven", does not move on as `done` (a limited check is excused all but
the missing Proof, and a Result with "Proof waived by the owner" is excused
all of it), and in Review such a card
shows a yellow mark ("1 of 10 not seen", with what and how to try it); Merge,
Merge all and Sprocket's Merge ask first.
