# Card #674: Sieve tries a new bug out itself, then says what is wrong

Card: https://github.com/danielplan/software-factory-core/issues/674

## Plan (from the card)

When Sieve sorts a new signal as a bug, it tries the bug out by itself in a
copy of the product (the feature check's copy, start and browser), one at a
time, waiting while the builder works, in 15 minutes at most, following the
`try-out` skill (#675) up to its step 8. The signal shows one of: Seen, Not
seen, Could not try; "Sieve is trying it out" with Stop while it runs;
**Try it out** / **Try again** on any bug; other bugs found are listed and
become signals only when the team adds them. Fix starts from the result.

## Status

done (session 1)

## Decisions

- A "signal" on the page is Sieve's thing (a group, `G-n` in
  `signals/.sorting.json`). The result is kept on the group (`tryOut`), so it
  sits beside its quotes, which stay as they are. Pictures live in the signals
  folder (`kobble/signals/tryouts/<group>/`, out of git like the quotes).
- Only a thing **made new** in a Sieve run that ends as a bug is tried by
  itself; a bug already on the page (or one that only got another quote) is not.
- The copy comes through the Factory's `work` plug (`inCopy`): the Factory owns
  copies, the start and the stand-ins; Signals never reaches into it.
- A bug found on the way that the team adds becomes a team note of type bug,
  marked `foundBy: "sieve"`, so Sieve does not try that one out by itself.
- Time limit: Claude gets 15 minutes; when it runs out, one short follow-up in
  the same conversation asks it to write what it has.
- A try-out that was waiting or running when the factory stopped reads as
  "Could not try: the factory stopped".

## Reach

- `KobbleSignal` gained `foundBy` and a thing gained `tryOut`: every place that
  builds a `SortGroup` (`sort.ts` `groupOf`) sets `tryOut: null`; the sorting
  run keeps a try-out that changed meanwhile (`keptOf`). Files in the old shape
  read fine (defaults), so no migration.
- `WorkPlug` gained `inCopy`: the Factory is its only offerer.
- Hand off (`hand-off.ts`, three ways: card, Add to #N, an issue) all carry the
  try-out text; Bolt's plan (`fix-plan.ts`) starts from a seen bug and is made
  again when a try-out sees one (`Sorter.replan`).
- The page: the row (state pill, button), the opened thing (the result), the
  locale files in en, it and de.
- No migration: the guide `try-out.md` ships with the skills package, the new
  fields are optional, `kobble/signals/` is already ignored, and
  `kobble/tryouts/` (the pictures a card carries) is meant to be in git.

## Done

- Core: `try-out.ts` (result schema), `try-out-files.ts` (picture folders).
- Server: `signals/try-out*.ts` (queue, copy call, answer reading, prompt,
  routes, card text), `hand-off.ts`, `factory/builder/try-copy.ts`, the
  `work` plug's `inCopy`, the guide `try-out.md`, `fix-plan.md` line.
- Page: the try-out button, row hint, result, other bugs (by a helper agent;
  screenshots `factory/runs/issue-674-*.png`).
- Docs: `docs/reference/features/sieve-try-out.md`, a lesson page.
- Tests: core 4, server 19 + 4 + 3 (queue, states, stop, limit, card text,
  copy), page 8 logic tests.

## Decisions made that the card left open

- Only a thing made new in a run is tried by itself; interview-only things and
  bugs Sieve found itself are not. The button works on any bug.
- Pictures stay with the signals (ignored); on Hand off they are copied to
  `factory/kobble/tryouts/` so the card can show them.

## Not proven here

- The card's "with the real AI, on a demo product with a bug put in on
  purpose" checks (Seen with the right steps and a picture, Not seen on
  something that works, Could not try on a product that does not start, two
  bugs at once, the builder working) are tested with a stand-in Claude and a
  stand-in copy only: this session cannot start a copy that outlives a command.
- A real copy made by `inCopy` (git worktree, install, start) has not been run.
- Fix on a Seen bug: the card text is tested; no real card was made.

## Refactor review

Reviewed the diff against the card and its callers (queue, copy plug, sorter
hook, hand-off, page). No change in behaviour. Two small cleanups: the
"change told to the page" route helper is shared (`signals/changing.ts`)
instead of copied into `try-out-routes.ts`, and the numbered-steps formatter is
one (`numbered` in `try-out-card.ts`). Server tests near the change pass
(try-out, sorting, signals, backlog); type check and lint pass.

Second look (the refactor step, after the feature check): the changed files
are all under the size limits (largest `schemas.ts` 393 lines, `connect-work.ts`
390; the Sieve feature page is 1,198 words, the page `sieve-try-out.md` holds
the new part); no line past 300 characters; `jscpd` finds no copy in the
try-out files and `knip` no unused code; type check and the 30 try-out tests
pass. Nothing to change; `schemas.ts` and `connect-work.ts` are near 400 lines
and the next card that adds to them should split them first.

Later (not done, no worth yet):

- A try-out whose thing was handed off or dismissed while it ran still runs to
  its end (its result is dropped, its pictures stay in `kobble/signals/tryouts/`).
  A check of the thing before the copy starts, and a cleanup of its folder when
  it leaves, would save the time.
- `waiting` does not say whether it waits for the builder or for its turn; the
  page says one sentence for both.

## Result (feature check)

Checked in the running page against the real Claude, in the demo project's two
copies (Acme and Portal, both made from examples/acme: a starter Shop and a
pretend Orders service). I made: bug notes pasted through "Add interviews or
notes", and for the builder test I switched Bolt on for a moment (it built the
card #54 that Hand off made, and got two older demo cards stuck); I switched it
off again. Nothing reached GitHub.

How to try it: open Signals in a project with new signals and press **Go
through them** (the bugs it makes new are tried one by one), or paste a bug
note and press **Try it out** on the bug it makes; watch the row, open it, and
press **Hand off** on a Seen bug to read the card.

### Proof

Not proven: promise 5.

1. **Promise:** A new signal Sieve sorts as a bug is tried by itself; a wish, feedback or a bug already on the page is not.
   - **Did:** Opened Acme's and Portal's Signals and pressed Go through them on the demo's new signals (real Sieve). Then pasted a note and pressed Add.
   - **Saw:** The two demo bugs ("The Pay button does nothing on an old tablet", "The basket is empty when people come back later") began on their own, Pay first with the basket one "Waiting its turn". The wishes and feedback rows (delivery, pick-up map, dark look, reorder) never showed a try-out. A bug that was already on the page without a try-out stayed at **Try it out** while others were sorted and tried. A bug made from a pasted note (source: interview) is not tried by itself, as the docs say.
     ![two bugs, one running, one waiting](factory/runs/issue-674-final-portal-sorted.png)
     ![a pasted bug stays on Try it out](factory/runs/issue-674-final-new-bug.png)
   - **Verdict:** Proven: only the bugs made new from the app's and backlog's words were tried; see Noticed about notes pasted by hand.
2. **Promise:** One at a time, in the background; with the builder at work it waits.
   - **Did:** Two bugs at once in Portal, then with Bolt building card #54 I pressed Try it out and waited.
   - **Saw:** One "Sieve is trying it out" and the other "Waiting its turn", then the second began when the first ended. With Bolt building (the sidebar said "Bolt · Building #54") the new try-out stayed "Waiting its turn" for several minutes and began only after Bolt was resting.
     ![waiting for the builder](factory/runs/issue-674-final-waits-for-builder.png)
     ![began once Bolt was done](factory/runs/issue-674-final-running-after-wait.png)
   - **Verdict:** Proven: the screens show the order and the wait.
3. **Promise:** It runs in a copy, never the live app, and the copy is stopped and cleaned up afterwards.
   - **Did:** Watched the copy's ports and folder during and after try-outs, including after pressing Stop.
   - **Saw:** The copy's Orders (port 20599) and Shop (20598) answered during a try-out; after it ended or was stopped nothing listened on that range any more and the copy's scratch folder was gone. The owner's live ports were never used.
   - **Verdict:** Proven for what a person can see: the copy starts on its own ports and everything it started is gone.
4. **Promise:** It does what the person did, then looks around the same feature.
   - **Did:** Read the Seen and Not seen results.
   - **Saw:** Seen: opened the first page, reloaded, pressed Try again twice, went back, tried a phone-sized window, other addresses. Not seen: seven phone widths, touch phone, landscape, zoomed, with a long word. It said it did not try a restart of the shop.
   - **Verdict:** Proven for the other options, twice, back; a restart was not tried (see Later).
5. **Promise:** 15 minutes at most, then it reports what it has.
   - **Did:** Every try-out here ended in about 1 to 6 minutes; none reached the limit, and nothing in the page can make one.
   - **Saw:** Nothing: the limit is only in the server's tests (a short stand-in limit).
   - **Verdict:** Not proven: no try-out of mine ran 15 minutes.
   - **Look at:** A try-out that runs out of time, saying what it has so far.
   - **Try it:** Press Try it out on a bug whose product is slow to start, and wait 15 minutes.
6. **Promise:** Seen shows the steps, what happened, what should happen, a picture and the likely cause with its file.
   - **Did:** Pasted a bug about the Shop's first page, pressed Try it out.
   - **Saw:** "Seen": 3 steps, what happened (a red box, no products, Try again brings the same box), what should happen, two pictures of the red box, and the likely cause in `shop/src/api/load-items.ts` (the page asks for "items", the service answers Not found). A second one, "the browser tab says New web app", was Seen too, with its cause in `shop/src/i18n/locales/en/app.json`.
     ![Seen](factory/runs/issue-674-final-second-result.png)
   - **Verdict:** Proven: every part is on screen with real content.
7. **Promise:** Not seen says what was tried and what it would need to know; the signal stays a bug; no invented bug.
   - **Did:** Pasted a bug that is not true (the first page is cut off on a phone) and pressed Try it out.
   - **Saw:** "Not seen" with eight things tried, "What it would need to know" (the phone, the browser, a screenshot) and "The signal stays a bug". The row still has its bug icon and Try again. The "other bugs" it listed (a long word that does not wrap) were things it saw itself, not the reported one.
     ![Not seen](factory/runs/issue-674-final-not-seen.png)
   - **Verdict:** Proven.
8. **Promise:** Could not try says why, and is never shown as "not seen".
   - **Did:** In Acme the try-out copy could not start because an old program of another copy held its port; in Portal the Shop has no Pay button or basket to try.
   - **Saw:** "Could not try" with the launcher's reason in plain words ("The product did not start in a copy of its own … Address 20399 is used by a program from another folder"), and "The Shop in this copy has no Pay button, basket or checkout to try", each with "This does not mean the bug is not there. You can try again."
     ![product did not start](factory/runs/issue-674-final-could-not.png)
     ![nothing to try](factory/runs/issue-674-final-first-result.png)
   - **Verdict:** Proven.
9. **Promise:** While it runs the signal says "Sieve is trying it out" with Stop; every bug has Try it out (Try again after a result).
   - **Did:** Pressed Try it out, Stop on a waiting one, Stop on a running one, and Try again.
   - **Saw:** The pill and the Stop button on the row; Stop on a running one brought back "Try it out" within seconds and the copy's ports closed. Stop on a waiting one behind the builder brought it back after up to 15 seconds (the row still said "Waiting its turn" for that long). Try again was on every row with a result; wishes had none.
     ![Stop on a waiting one](factory/runs/issue-674-final-stopped-waiting.png)
     ![Stop on a running one](factory/runs/issue-674-final-stopped.png)
   - **Verdict:** Proven (the delay of Stop while waiting for the builder is under Later).
10. **Promise:** Other bugs found are listed under the result as found by Sieve, become a signal only when the team adds them, and are not tried by themselves.
    - **Did:** Pressed **Add as a signal** on one, then Go through them.
    - **Saw:** The row showed "Added"; one new signal appeared, Sieve sorted it as a bug (with "Add to #54", the card of the same bug) and it stayed on **Try it out**, not tried.
      ![added bug, not tried](factory/runs/issue-674-final-found-by-sieve-not-tried.png)
    - **Verdict:** Proven.
11. **Promise:** Fix (Hand off) on a Seen bug: the card has the steps and the picture; the plan uses the steps and the cause.
    - **Did:** Handed off the Seen bug, opened card #54 on the Factory page, and read it with `card show`.
    - **Saw:** The card holds "What Sieve saw when it tried it out" with the 3 steps, what happened, the cause, and two pictures (loaded, 1280 wide, kept in `factory/kobble/tryouts/G-7-…/`); its plan names the cause in the file and "How we'll know" repeats the steps (open the first page, reload, phone size, make one load fail and press Try again). The builder then built it and the card reached Ready to merge.
      ![the card](factory/runs/issue-674-final-card.png)
    - **Verdict:** Proven.

### Journeys

1. **A person wants new signals sorted and the bugs tried (Acme, then Portal).** Steps: Signals, Go through them. Happened: the bugs began one after the other, wishes and feedback did not; no console errors, no failed requests. In Acme both ended "Could not try" with the port reason.
2. **A person wants to report a bug in their own words and see it tried.** Steps: Add interviews or notes, Message, paste, Try it out. Happened: Seen (twice), Not seen (once), each with the shown parts; the signal stays a bug. No console errors.
3. **A person wants to stop a try-out.** Steps: Stop while waiting for the builder and while running. Happened: back to Try it out; the copy's servers closed (see promise 9).
4. **A person wants to act on the result.** Steps: Add as a signal, Go through them, Hand off, open the card. Happened: see promises 10 and 11.
5. **A person wants the page on a phone.** Steps: opened a Seen signal at 390 wide. Happened: no sideways scrolling (page 390 wide); the result's steps and pictures fit.
   ![narrow](factory/runs/issue-674-final-narrow.png)
6. **In reach, not in the card:** the rest of Signals (rows of wishes and feedback, the header's Hand off n bugs, Done list) and the Factory board looked as before and worked; Hand off 3 bugs made three cards. Not compared with main side by side (no picture of main).

### Later

- Stop on a try-out that is waiting for the builder shows "Waiting its turn" for up to 15 seconds (the wait loop only looks every `BUILDER_WAIT_MS`).
- Sieve says "not tried: a restart of the shop"; the card asks it to look "after a restart", and a copy cannot restart its product today.
- A result's two pictures can be very different in height (a phone width one beside a laptop one), leaving blank space in the row.

### Noticed

- **A program left over from an earlier try-out holds a port.** `pretend-orders.mjs` (PID 65553, started 22:23 on 16 Dec, from `build-demo-server-factory-copies/tryout/orders`) still listens on port 20399, which made Acme's try-outs "Could not try". It is not mine, so I did not stop it; the copy it came from is gone. A try-out cut off with the factory should stop the products it started.
- **A bug pasted by hand is not tried by itself.** A bug typed into "Add interviews or notes" counts as an interview (only the page's app, backlog and test signals count), so the owner has to press Try it out. The docs say so; whether a short note should count as the person's own words is the owner's call.
- The card's text from a hand off shows the factory's own marker as text (`<!-- factory:kobble signal=S-0012 -->`) on the card page. Not new in this card.
- I could not put a bug on purpose into the demo product (a push is not allowed here): the Seen results are real flaws of the starter Shop.

### Next step

<!-- software-factory:ask
{"about": "#674 Sieve tries a new bug out itself",
 "where": "Everything but one promise was proven in the running page with the real AI; the card is checked and waits for you",
 "question": "The 15-minute limit on a try-out could not be shown in the page (no try-out of mine ran that long; the server's tests show it with a short clock). Is that enough?",
 "answers": [
   {"key": "A", "answer": "Yes, the tests are enough", "means": "The card goes to Review with promise 5 shown as not proven by your word"},
   {"key": "B", "answer": "No, it needs a try-out that runs 15 minutes", "means": "You try it by hand: press Try it out on a bug whose product is very slow to start"}
 ],
 "suggested": "A"}
-->
