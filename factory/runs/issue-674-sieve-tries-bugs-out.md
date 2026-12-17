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

Second check, by a checker that did not build it, in the running page against
the real Claude, in the demo project's two copies (Acme and Portal). After it,
main was brought in (it changed how a copy's products are started, which the
try-out's copy uses), so I looked again at the whole flow in Acme once more
(see the last journey). I made:
bug and wish notes pasted through "Add interviews or notes" in Portal, and
for the builder test I switched Bolt on for a moment and off again (it started
card #48 and left it showing "Implement" in the Building column, like the two
older demo cards #46 and #47 that were already stuck). Four cards (#54 to
#57) were made by a Hand off I pressed by mistake (the header's "Hand off 4
bugs"). Nothing reached GitHub. No stand-in or mock of my own.

How to try it: open Signals in a project with new signals and press **Go
through them** (the bugs it makes new are tried one by one), or paste a bug note
and press **Try it out** on the bug it makes; watch the row, open it, and press
**Hand off** on a Seen bug to read the card.

### Proof

Not proven: promise 5.

1. **Promise:** A new signal Sieve sorts as a bug is tried by itself; a wish, feedback or a bug already on the page is not.
   - **Did:** In Acme and in Portal pressed Go through them on the demo's 7 new signals (real Sieve).
   - **Saw:** The two bugs ("The Pay button does nothing on an old tablet", "The basket is empty when people come back later") began on their own, one after the other. The wishes and feedback (delivery, pick-up map, reorder, dark look) have only Explore, no try-out pill, no Try it out. A bug made from a note I pasted by hand stayed at **Try it out** and was not started by itself (the run file's decision: notes added by hand count as interviews).
     ![one running, one waiting, wishes without a try-out](factory/runs/issue-674-recheck-portal-sorted.png)
     ![a pasted bug waits for the button](factory/runs/issue-674-recheck-new-bug.png)
   - **Verdict:** Proven: only the bugs made new from the app's and backlog's words were tried by themselves.
2. **Promise:** One at a time, in the background; with the builder at work it waits.
   - **Did:** Two bugs at once in Portal; then with Bolt switched on and at work ("1 at work" in the sidebar, card #48 started) I pressed Try again.
   - **Saw:** One "Sieve is trying it out" and the other "Waiting its turn", then the second began when the first ended. With Bolt at work the new try-out stayed "Waiting its turn" (the server said `waiting`, no copy was started). Stop took it out of the line in about 12 seconds.
     ![second waiting](factory/runs/issue-674-recheck-two-queued.png)
     ![waiting for the builder](factory/runs/issue-674-recheck-waits-for-builder.png)
   - **Verdict:** Proven: the screens show the order and the wait. I did not watch it begin after Bolt rested (I stopped it).
3. **Promise:** It runs in a copy, never the live app, and the copy is stopped and cleaned up afterwards.
   - **Did:** After each try-out ended, was stopped or was cut off, looked at the ports and processes of my copy.
   - **Saw:** No program of this copy was left after the try-outs ended or were stopped; the live app's ports (20198, 20199) were only used by the page I was using. The two programs on 20598 and 20599 belong to another copy (`build-3`'s own try-out), not to this one.
   - **Verdict:** Proven for what a person can see: the copy's programs are gone.
4. **Promise:** It does what the person did, then looks around the same feature.
   - **Did:** Read the Seen and Not seen results.
   - **Saw:** Seen: opened the first page, waited, pressed Try again, reloaded, went away and back, double pressed, phone size, an unknown address. Not seen: opened the page, pressed Try again once and twice in a narrow window, reloaded, went to the data address, read the code. It did not try a restart of the shop.
   - **Verdict:** Proven for the other options, twice and back; a restart is not tried (see Later).
5. **Promise:** 15 minutes at most, then it reports what it has.
   - **Did:** Every try-out in this check ended in about 1 to 8 minutes. Ran the try-out tests near the change (they pass), among them "at the time limit, Sieve is asked once for what it has".
   - **Saw:** Nothing in the page: no try-out of mine ran 15 minutes and nothing in the page can make one.
   - **Verdict:** Not proven: the owner said no proof is needed, the server's tests are enough for the limit.

6. **Promise:** Seen shows the steps, what happened, what should happen, a picture and the likely cause with its file.
   - **Did:** Pasted a bug about the shop's first page (red box, no products, Try again brings the same box) and pressed Try it out. Later pasted one about the browser tab's title.
   - **Saw:** "Seen": 3 steps, what happened (a red box, no products, Try again brings it back, every time), what should happen, two pictures (1280 wide; the first shows the red "The data could not be loaded" box), the likely cause in `shop/src/api/load-items.ts` (the page asks for "items", the service says Not found), and three other bugs found on the way. The tab-title one was also Seen, with the cause in `shop/index.html`.
     ![Seen](factory/runs/issue-674-recheck-seen.png)
     ![the picture, full size](factory/runs/issue-674-recheck-picture.png)
   - **Verdict:** Proven: every part is on screen with real content.
7. **Promise:** Not seen says what was tried and what it would need to know; the signal stays a bug; no invented bug.
   - **Did:** Pasted a bug that is not true (the red error box has no Try again button; it has one) and pressed Try it out.
   - **Saw:** "Not seen" with five things tried (the button is there, a press sends a new request, twice in a narrow window, reload, the code), "What it would need to know" and "The signal stays a bug". The row keeps its bug icon and has Try again. Its "other bugs" were things it saw itself ("a plain Not found is shown as 'the service sent incomplete data'", "no sign that a retry is running"), none of them the reported one.
     ![Not seen](factory/runs/issue-674-recheck-not-seen2.png)
   - **Verdict:** Proven.
8. **Promise:** Could not try says why, and is never shown as "not seen".
   - **Did:** In Acme both bugs ended Could not try (a program of another copy held the copy's port); in Portal the same two bugs ended Could not try because the starter Shop has no Pay button or basket.
   - **Saw:** "Could not try" with the launcher's reason in plain words ("The product did not start in a copy of its own … Orders service: Address 20399 …") and "The shop in this copy has no Pay button, basket or checkout", each with "This does not mean the bug is not there. You can try again."
     ![product did not start](factory/runs/issue-674-recheck-could-not.png)
     ![nothing to try](factory/runs/issue-674-recheck-pay-result.png)
     ![no basket](factory/runs/issue-674-recheck-basket-result.png)
   - **Verdict:** Proven.
9. **Promise:** While it runs the signal says "Sieve is trying it out" with Stop; every bug has Try it out (Try again after a result).
   - **Did:** Pressed Try it out, Try again, Stop on a waiting one and Stop on a running one.
   - **Saw:** The pill and Stop on the row; Try it out on a bug with no result, Try again on every row with one; wishes had neither. Stop on a waiting one brought the row back in about 12 seconds; Stop on a running one gave back the earlier result, but only after about 70 seconds, with the row still saying "Sieve is trying it out" meanwhile.
     ![running with Stop](factory/runs/issue-674-recheck-running.png)
   - **Verdict:** Proven: Stop works; its slowness is under Later.
10. **Promise:** Other bugs found are listed under the result as found by Sieve, become a signal only when the team adds them, and are not tried by themselves.
    - **Did:** Looked at the lists under three results; did not press Add as a signal this round.
    - **Saw:** Each list says "Found by Sieve while it tried this one out, and not tried by themselves. A bug becomes a signal only when you add it", each bug with its steps and an **Add as a signal** button; none appeared as a signal on the page.
    - **Verdict:** Proven for the list and the wording; the adding itself was proven by the earlier check (an added bug stayed at Try it out) and covered by the server's tests, not seen again by me.
11. **Promise:** Fix (Hand off) on a Seen bug: the card has the steps and the picture; the plan uses the steps and the cause.
    - **Did:** Handed off the Seen first-page bug (with the header's Hand off, by mistake, with three others) and opened card #54 on the Factory page.
    - **Saw:** The card holds "What Sieve saw when it tried it out" with the 3 steps, what happened, the cause with `shop/src/api/load-items.ts`, and both pictures (1280 wide, loaded, from `factory/kobble/tryouts/G-7-…/`). Its agreed plan says the cause and the files, and "How we'll know" repeats the steps (open the first page, wait, reload, phone size, stop the service and reload, start it and press Try again).
      ![the card with the pictures](factory/runs/issue-674-recheck-card-plan.png)
    - **Verdict:** Proven.

### Journeys

1. **A person wants new signals sorted and the bugs tried (Acme, then Portal).** Steps: Signals, Go through them. Happened: the bugs began one after the other, wishes and feedback did not; no console errors, no failed requests (one favicon 404, not this card's). In Acme both ended Could not try with the port reason, in Portal with "no Pay button or basket".
2. **A person wants to report a bug in their own words and see it tried.** Steps: Add interviews or notes, Message, paste, Add, Try it out. Happened: Seen (first page, tab title) and Not seen (Try again button), each with the shown parts.
3. **A person wants to stop a try-out.** Steps: Stop while waiting for the builder and while running. Happened: back to the earlier result (12 s waiting, about 70 s running).
4. **A person wants to act on the result.** Steps: Hand off, Factory, open the card. Happened: see promise 11. A hand off of a try-out that was still running (the tab bar one) made its card at once; the next try-out waited about a minute behind it (known, under Later).
5. **A person wants the page on a phone.** Steps: 390 wide, opened a Not seen signal. Happened: no sideways scrolling (390 of 390), steps, tried list and found-on-the-way bugs fit; the row's buttons become icons.
   ![narrow](factory/runs/issue-674-recheck-narrow.png)
6. **In reach, not in the card:** the rest of Signals (wishes and feedback rows, Done list, the header's Hand off n bugs) and the Factory board looked as before and worked. Not compared with main side by side (no picture of main).

7. **After main was brought in: a person wants new signals sorted and the bugs tried (Acme).** Steps: Signals, Go through them. Happened: one bug "Sieve is trying it out", the other "Waiting its turn"; the wishes and feedback had only Explore. After about 7 minutes both ended **Could not try**, this time because the starter shop has no products or basket (the copy did start and Sieve reached the shop; the earlier port clash with another copy did not happen), each with "This does not mean the bug is not there" and Try again. No console warnings or errors, every request 200.
   ![running and waiting](factory/runs/issue-674-final2-running.png)
   ![could not try](factory/runs/issue-674-final2-could-not.png)

### Later

- Stop on a running try-out took about 70 seconds here, and the row says "Sieve is trying it out" the whole time; a short "Stopping…" would tell the team it was heard.
- A try-out whose thing was handed off while it ran still runs to its end, and holds the queue (the next one waited about a minute).
- The tab-title bug came out **Seen** although its result says the person's exact symptom ("no title, shows the address") was not reproduced: what it saw was a placeholder title. It is a real flaw, but the label could be Not seen with the flaw as an "other bug".
- Sieve says "not tried: a restart of the shop"; the card asks it to look "after a restart", and a copy cannot restart its product today (the builder's doubt; no promise of the card fails on it).
- A result's two pictures can differ in height, leaving blank space.
- No bug was put into a demo product on purpose (a push is not allowed here): the Seen results are real flaws of the starter Shop. `npm run format:check` was not run (the factory's verify counts).

### Noticed

- **Copies share the try-out's ports.** The try-out copy uses ports 20598 and 20599 (and 20399 in Acme); another copy's try-out (`build-3`) was listening on 20598 and 20599 while mine ran, and in Acme a program of another copy made both try-outs Could not try. Two cards' checks at the same time can get in each other's way.
- **A bug pasted by hand is not tried by itself.** It counts as an interview; the card says "whole interviews" are not tried, but a short pasted note is a person's own words about a bug. The owner's call.
- **The header's "Hand off n bugs" sits right above each row's Hand off**, and made four cards when I meant one. Not new in this card.
- The card's text from a hand off shows the factory's marker as text (`<!-- factory:kobble signal=S-0012 -->`) on the card. Not new in this card.

### Proof waived by the owner

The owner wrote: "Yes, the tests are enough. The 15-minute limit is covered by the server's tests, so go on and finish the card." This covers promise 5 (the 15-minute limit). The other ten promises were proven in the running page.

### Try it

- **Open:** /signals

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** Ten of the eleven points were seen working in the page with the real AI. The 15-minute limit was not seen in the page; you said the server's tests are enough. If the limit were wrong, a try-out would run longer than 15 minutes and hold the line for the next one.

### Knowledge base (record learnings)

Added three lessons to `docs/reference/lessons/a-kobold-that-uses-the-product.md`
(shared ports, a slow Stop, what "Seen" must mean). The feature page
`docs/reference/features/sieve-try-out.md` and the `try-out` guide were written
in the build and still match the code after main was brought in.

Suggestion for the factory core: a copy used for a check and a copy used for a
try-out start their products on the same ports, so two at once can block each
other for any company; ports chosen per copy would remove it.
