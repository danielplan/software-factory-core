# Proof: every promise of the card, one by one

Read this with [check-feature](SKILL.md). A feature check passes on what a
person **sees**, never on a stand-in for it. A reload, a rising version
number or an API answer says the machinery ran; it does not say the screen
shows the right thing. A check that counted those as success once let a
change ship whose data never changed on screen.

## 1. List the promises, before you test

Write them down from the card, with nothing left out:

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
`saw` quotes what was said. When no setup can,
the promise is `not-proven` (below). Never swap it for an easier one.

### A part that is there but empty

A promise about a screen is proven with real content from the running product: the data, rows or steps the promise is about, on screen. A part
that is present but empty (a line with no steps, a list with no rows, a panel
with only its title) is Not proven, however well it is drawn: "the stage
line is on screen" does not prove the stage line. When the setup has no
content for it, make one that has ([mocks.md](mocks.md)), or the promise
ends Not proven. A promise a drawing of the exploration shows is compared
with that drawing.

## 3. Report each promise

The proof is what you give the `finish` tool as `promises`: one entry for each
promise of the card, in the order of the list. For example:

```json
{
  "promise": "Picking a situation twice shows different data each time.",
  "verdict": "proven",
  "did": "Opened Home, picked \"Late shift\", then \"Night\", in the running page.",
  "saw": "The list changed from 4 rows (Ana, Bo …) to 2 (Ci, Dev).",
  "why": "The two pictures show different rows.",
  "screenshots": [
    "factory/runs/issue-<card>-late-shift.png",
    "factory/runs/issue-<card>-night.png"
  ]
}
```

- **`promise`**: what the person must see or do, in one line.
- **`verdict`**: `proven` or `not-proven`, nothing between.
- **`did`**: the exact steps, in the real running product.
- **`saw`** (needed when proven): what happened, or the values you read from
  the screen. When something changes, take a screenshot **before and after**,
  and they must really differ (look at both with Read; a different highlighted
  chip with the same data is not a change in the data).
- **`why`** (needed when not proven): the reason for the verdict, in a line.
- **`mocked`**: only when you made a stand-in for what surrounds the change
  ([mocks.md](mocks.md)): what, and how it differs from the real thing.
- **`screenshots`**: the pictures' paths in the run's folder. They must be
  there: take them with the browser, as the rest of the check
  ([journeys.md](journeys.md)).
- **`look_at`**, **`try_it`** and **`should_see`**: only for a promise that is
  not proven. The owner reads them on the board and in Review: in a few words,
  in the product's own words, what a person would look at ("The Live tab with
  a real builder at work"); how to try it, in one or two steps ("Start a card,
  then open its Live tab"); what they should see when it works. Whole
  sentences, never cut short. They become the steps on the card, each with
  Works and Doesn't work ([try-it.md](try-it.md)).

A call with something missing is refused and says what: correct it and call
again. You write no Proof in the run file: the factory writes it from your
finish (`issue-<card>-feature-check.md`), and headings or words anywhere else
decide nothing.

### Your own check, this round

Proven needs your own check in this round: you looked at the screen yourself,
or, where that is what shows the promise, rerunning the product's `verify`
command (or the part of it that does). Its `did`, `saw` and pictures are from
this round. The one exception: when you are asked to look again at what a later
change touches, a promise it does not touch keeps its earlier verdict. What the builder found, what anyone else reports (an outside
report, a comment) and what an earlier round saw only say what to check; they
are never proof. A promise you cannot check again stays `not-proven`.

## 4. Say it plainly

A promise you did not prove is `not-proven`, never "passed, but not checked"
and never a line in `not_checked`: that list is only for what you did not
cover and no promise of the card names (another browser, say). The card then
waits in Review with the list.

## 5. What each ending means

- **All proven:** `done`.
- **Not proven because the build is wrong** (the screen shows something else):
  `back`, with the promise and the evidence in `changes`.
- **Not proven because nothing could show it** (no setup can, no device, a
  browser tool fails, the product will not start; "needs live AI" is no reason
  where your prompt says the real AI is there, [real-ai.md](real-ai.md)):
  first try a mock of its surroundings ([mocks.md](mocks.md)), then a limited
  check: `done` with `limited` ([limited.md](limited.md)), each such promise
  with how the owner tries it. The card waits in Review and Merge asks first.

## 6. The builder's doubts, and what the factory does with the Proof

[doubts.md](doubts.md): settle each doubt the builder listed, and what a Proof
that leaves something not proven does to the card.
