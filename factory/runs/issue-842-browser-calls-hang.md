# A browser call that is not answered ends at a limit

Card: https://github.com/danielplan/software-factory-core/issues/842

## The agreed plan

- Every browser call gets a hard limit of 2 minutes, for every kobold that
  uses a browser.
- A call over the limit ends with a plain message saying the browser stopped
  answering.
- The factory then restarts the browser, so the kobold can open the page again
  and carry on. What was on the page is lost.
- Calls that answer in time behave as they do now.
- Proof: a pretend browser that never answers, then once a real kobold session.

## Reach

`playwrightBrowser` (`packages/server/src/kobble/browser.ts`) is the only place
a kobold's browser comes from: builder and check, Doodle, signal try-outs,
personas (their recorder sits in front of it) and `evals/browser-tools.ts`.
`mcp-proxy.ts` is also used by the screenshot names and the persona recorder.

## Plan and checks

1. `server/test/browser-limit.test.ts`: the pretend browser.
2. `kobble/browser-limit.ts`: the limit, the restart, and the client's session
   opened again on the new server.
3. `server/test/kill-tree.test.ts`: the hung server is ended with what it
   started.
4. A real session, once. Done: Claude Code (haiku) through `WarmClaude` against
   the real browser; `browser_evaluate` of a promise that never settles ended
   at 124 s with the message, the next snapshot answered (blank page), and a
   second page opened and was read.
5. `docs/reference/features/feature-check-browser.md`.

## Refactor review

Reviewed the diff against the card and followed the callers of
`playwrightBrowser`, `mcpProxy` and `itsOwn`: limit, restart and the reopened
session each have one owner, and the hard kill reuses `listPrograms`, `signal`
and the launcher's `stopTree`. No code change; only a docs line rewrapped.

## Later

- `kobble/browser.ts` is close to the 400-line limit: its server start
  (`startServer`, `answering`, `freePort`) can move to a file of its own when
  it next grows.

