# Run: Quiet hand-off from Sprocket (card #547)

[Card #547](https://github.com/danielplan/software-factory-core/issues/547)

## Request

A hand-off is quiet, from Sprocket's window (with Doodle) and from the full
exploration page: no HandingOff progress screen, no steps. When it is done
the window closes (Doodle goes away) and a toast says Card #N is in To do,
with a link. A failed hand-off keeps the window open and says the problem.
The toast is shadcn's Sonner, mounted once at the app root, with a row in the
page's library list. Words in English, Italian and German.

## Plan and checks

1. Server: `HandOffs` keeps only which explorations are being handed off
   (no stages, no steps, no `onActivity` from the spec writer, no `onCard`);
   the page view's `handingOff` is a yes/no. Test: `handing-off.test.ts`.
2. Dashboard: remove `handing-off.tsx` (the progress dialog) and its words
   and animation; add `components/ui/sonner.tsx` and mount `<Toaster />` in
   `app/app.tsx`; `hand-off-toast.tsx` tells the card; the dock closes on
   hand-off (button or Doodle) and the page does too; the Build page opens
   `/build?open=N` (`factory/linked-card.ts`).
3. Docs: `docs/reference/features/quiet-hand-off.md`, the blueprint's row.

Checks: type check, lint, the server tests near the change. The screens by
eye are left to the feature check (a product cannot be started and looked at
from the builder's shell here).

### Decisions made while building

- The toast is told by the button's answer (the card number) and by the
  page or window seeing the exploration closed (so Doodle's own hand-off
  too); one toast id per card makes it one toast.
- The link is `/build?open=N` (not `?card=N`, which `/build/flow` already
  reads for the flow dialog).
- `HandOffs` still refuses a second hand-off and keeps the button busy after
  a reload, so `handingOff` stays in the view as a boolean.

## Refactor review

Reviewed the whole diff against its callers (the dock, the page, the
server's hand-off runner and the spec writer). Two small changes, no new
behaviour: the spec writer's `onActivity` option had no caller left (only
the hand-off's steps used it), so it is gone; the dock and the page both
read the hand-off's answer the same way, now one helper (`toastAnswer` in
`hand-off-toast.tsx`). Left as is: the two places that tell a card (the
button's answer and the status change) are on purpose, one toast id joins
them. Checks after: type check, lint, dead code, `spec-writer`,
`handing-off` and `explorations-handoff` tests.

## Result (feature check)

**Built:** a hand-off is quiet. Pressing Hand off (in Sprocket's window or on
the full exploration page) only turns the button to "Handing off…"; there is
no progress screen and no steps. When it is done the window or page closes and
a toast at the bottom right says "Card #N is in To do" with a "See the card"
link to the Build page, where the card's panel opens. A failed hand-off keeps
the window or page open and says the problem. Words are in English, Italian
and German.

**How to try it:** Explorations → open an exploration → Hand off (page); or
bring an exploration into Sprocket's window (Doodle), widen it with "Check and
hand off", press Hand off. Click "See the card" in the toast.

Tried against the copy's own server and its stand-in answers (the demo
server's Claude stand-in writes the spec). Sprocket's helper cannot join an
exploration without a real AI reply, so for the window journeys I made the
page's read of `GET /api/kobble/support` report the join (a browser route);
everything after it (the window, the hand-off request, the card, the toast)
was the real page and server.

### Journeys

1. **A person wants to hand off from Sprocket's window.** Steps: open
   Explorations with the basket idea (X-1) joined into Sprocket's window,
   open the window, "Check and hand off", Hand off. Happened: the button
   showed "Handing off…" for about 40 seconds with no progress screen and no
   dialog; then the window closed, the idea left "Being explored" (3 → 2) and
   Sprocket was back to "Ask anything". Card #54 was made. I missed the toast
   itself here (my screenshot came 40 seconds later, after its 8 seconds);
   the toast was seen on the page journeys, and the window uses the same
   `toastHandedOff`. No console errors beyond the one listed under Noticed.
   ![the window while handing off](factory/runs/issue-547-dock-after.png)
2. **A person wants to hand off from the full exploration page.** Steps: open
   X-3 (no prototype), Hand off. Happened, first try: the button turned busy,
   then the page stayed open with "That did not work: What is agreed on the
   board changed while the spec was written: hand it off again." (Doodle drew
   three prototypes meanwhile; 409 from the server.) Nothing was lost.
   ![a failed hand-off on the page](factory/runs/issue-547-page-after.png)
   Second try: the page went back to Explorations and one toast showed "Card
   #55 is in To do · See the card" (once, not twice).
   ![the toast](factory/runs/issue-547-toast.png)
3. **A person wants to follow the toast to the card.** Steps: new exploration
   (X-6), Hand off, wait (several minutes, over 10: the stand-in does not answer for an
   empty idea; the button stayed busy and nothing else showed), click "See
   the card". Happened: the Build page opened with card #56's panel on top.
   ![the card's panel](factory/runs/issue-547-link.png)
4. **A hand-off fails in Sprocket's window.** Steps: new exploration X-7
   joined into the window, Hand off, with the hand-off request answered 409
   by the browser (a made-up refusal with the same words as the real one in
   journey 2). Happened: the window stayed open with the problem on a line at
   its top, the plan strip and chat untouched, Hand off pressable again.
   ![the window after a failed hand-off](factory/runs/issue-547-dock-fail.png)
5. **Around it.** Home, Explorations, Factory and Build pages opened fine;
   the Toaster sits at the app root, so the toast stayed while the page changed
   to Build. The exploration of an unfinished board (X-2) still has Hand off
   disabled with its reason, as before. The Italian and German toast words are
   in the catalogues (read, not seen on screen).

**Not checked:** a phone's width; the Italian and German toast on screen; the
toast's look in other colour modes; a window
hand-off where Doodle itself hands off (the same code path as the exploration
becoming "handed-off" while the window is open, which journey 1 passed
through, but I did not make Doodle do it).

### Fixed while checking

Nothing; no small change was needed.

### Later

- A card the readiness check holds in the backlog (the plan leaves an owner
  decision) still gets "is in To do" in the toast. This happened for all three
  cards I made (#54, #55, #56 each show "Needs you" on the Build page and are
  not in the To do column), so in the demo the toast was wrong each time: the
  hand-off answer already has `waits` and `planned`, so the toast could say
  "is waiting for you" in that case. The card's own words say "in To do", so
  I did not change it.
- The toast stays on screen over the card's panel after "See the card" was
  clicked until its 8 seconds end; dismissing it on click would be tidier.
- After a quiet hand-off from the window, a reload of the page brings
  Sprocket's bar back with the handed-off idea and "#N is in To do" (the
  server keeps the exploration joined until a new chat), so Doodle does not
  fully "go away" across a reload. It was the same before this card.
- A hand-off keeps running while Doodle is still drawing on the board (journey
  2's first try failed because of it); the problem line says what to do.

### Noticed

- Every page logs a React error: Sprocket's bar has a button inside a button
  (`SprocketAsk` and the `Face` button, "In HTML, <button> cannot be a
  descendant of <button>"). Not from this card.
