# Connected browsers

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: which browsers may press the page's buttons, and how is one let in?

Everything on the page can be read in any browser on this computer. Its
buttons work only in a browser the owner let in, once. Why:
[decision 1221](../../../decisions/1221-only-a-browser-let-in-presses.md).

## Letting a browser in

- **Starting Kobble** opens the owner's browser, which is let in with it
  (not with `--no-open`).
- **A browser that is not let in** says so at the top of the page: "This
  browser can look at Kobble, but not press its buttons yet.", with
  **Connect**. That opens Kobble in the computer's default browser, let in.
  Other tabs of the same browser work from then on, without a reload.
- **Another browser than the default one, or a computer without a screen**:
  `software-factory kobble page`, in the project, prints a link. It works
  once, for two minutes.
- **A phone or an iPad** that came in with the network's address is let in by
  itself.

A browser stays let in after a restart and an update. One that forgets what
pages keep (a private window) is asked again. `localhost` and `127.0.0.1` are
two pages for a browser: each is let in for itself.

## How it works

The page key is in `~/.kobble/page-key`, readable by its owner only. An
address with a ticket (`/#let-in=…`) is traded for the key once; the page
keeps the key in its own storage and sends it with each press
(`x-software-factory`). A press without it gets 403, and so do the two reads
that give something away: the network's address (`/api/lan`) and the builder's
history. The owner's assistant presses with [its own
token](../../owner-token.md) instead.

To make every browser ask again, delete the file and start Kobble again.

A Kobble that is only tried (`KOBBLE_TRIAL`: a demo copy, a prototype) lets
every page press.

## Where it is

`packages/server/src/app/page-door.ts` (the key and the tickets),
`presser.ts` (who may press) and `hub/door-routes.ts` (`/api/page/…`); in the
page `packages/dashboard/src/api/page-key.ts` and `src/app/connect-notice.tsx`.

## Checked

`packages/server/test/page-door.test.ts` (the header alone presses nothing, a
ticket works once, the browser is only opened at Kobble's own port) and
`packages/dashboard/test/page-key.test.ts`.
