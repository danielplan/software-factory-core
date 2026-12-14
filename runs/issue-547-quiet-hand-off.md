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

## Later

- A card the readiness check holds in the backlog (the plan leaves an owner
  decision) still gets "is in To do" in the toast; the card does not say
  otherwise.
