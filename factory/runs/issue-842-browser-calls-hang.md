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


## Result

A browser call that is not answered now ends after 2 minutes with a plain
message, the browser is started again, and the kobold carries on. Seen with the
real AI, with the builder and with Doodle, in the demo project on this computer.

How to try it: in an exploration, ask Doodle to run `browser_evaluate` with
`() => new Promise(() => {})`, then to open another page.

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** A browser call that is not answered ends after 2 minutes, not 10 to 20.
   - **Did:** Card #912 in the demo project told the real builder to run a script in the page that never finishes; watched its Live tab.
   - **Saw:** The call ended: "no answer within 120 seconds".
     ![The builder's Live tab](factory/runs/issue-842-stopped-and-restarted.png)
   - **Verdict:** Proven: the real hung call ended at the limit.
2. **Promise:** The call ends with a plain message saying the browser stopped answering.
   - **Did:** The same, on the Live tab and in Doodle's chat.
   - **Saw:** "The browser stopped answering (no answer within 120 seconds), so Kobble restarted it. Open the page again and carry on; what was on it is lost."
   - **Verdict:** Proven: read on both screens.
3. **Promise:** The browser is restarted, so the kobold can open the page again and carry on; what was on the page is lost.
   - **Did:** The builder took a snapshot, opened a second page, and finished its step.
   - **Saw:** "Page URL: about:blank" with an empty snapshot, then "Page URL: data:text/html,<h1>After</h1>", then the README change was committed.
   - **Verdict:** Proven: the same session carried on in a fresh browser.
4. **Promise:** It holds for every kobold that uses a browser.
   - **Did:** In the exploration "The basket is empty when people come back to pay", asked Doodle to open a page, run the never-ending script once and open another page.
   - **Saw:** Doodle quoted the first page, then "The browser stopped answering (no answer within 120 seconds), so Kobble restarted it…", then "Page URL: data:text/html,<h1>Again</h1>".
     ![Doodle's answer](factory/runs/issue-842-doodle-answer.png)
   - **Verdict:** Proven: a second kobold, same behaviour. All kobolds get their browser from the same place.
5. **Promise:** Calls that answer in time behave as they do now.
   - **Did:** The builder ran a script that answers after 90 seconds, and opened pages before and after the restart.
   - **Saw:** "answered after 90 seconds", about 93 seconds with the clock readings; the page calls answered in seconds.
     ![The builder at work](factory/runs/issue-842-live-waiting.png)
   - **Verdict:** Proven: a long call under the limit was left alone.

### Journeys

1. **The builder meets a hung browser.** Made card #912 in the demo project
   (after moving its waiting cards #46 to #49 to Backlog), switched the builder
   on, followed the Live tab. The hung call ended, the builder carried on and
   finished the step; the next step (Refactor) started. Switched the builder off,
   moved #912 to Backlog and restarted the copy's server to end the session.
2. **Doodle meets a hung browser.** One message in exploration X-1; the answer
   arrived in the chat and the board was not changed.

No console errors while walking them (one while the server restarted). The
tests for the limit, the hard stop and the screenshot names pass (4 of 4).

### Later

- Not run on Windows (the hard stop there uses `taskkill`). A new browser is
  started on a new port whether or not the old one ended.
- Not tried with a Codex kobold (Codex is not installed here). The limit sits
  in the factory, between any agent and the browser.
- The cause of the reported hang is unknown; it was imitated with a script that
  never finishes.
- Only tool calls have the limit. A browser too stuck to open a new
  conversation is not restarted by that.

### Try it

- **Open:** /explorations

### Next step

- **Answer:** Ready to merge
- **Say:** A stuck browser step now ends after 2 minutes, and the builder and Doodle both carried on in a fresh browser. All 5 points were seen working.
