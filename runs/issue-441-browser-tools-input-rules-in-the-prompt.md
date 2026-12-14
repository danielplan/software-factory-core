# The browser tool's input rules reach the agent from the start (card #441)

## Request

[Card #441](https://github.com/danielplan/software-factory-core/issues/441)
(and its signal S-0007). Agents calling the browser tools got the call shape
wrong (a ref where a target goes, the wrong argument names) and wrote helper
scripts to a folder the browser refuses. Each mistake cost a failed call.

## Agreed plan (from the card)

- A run with a browser has the browser tools' input rules in its prompt from
  the start. Runs without a browser stay the same.
- The browser section of the prompt says where helper scripts go: inside the
  copy, in its scratch folder.
- Tests: a run with a browser starts with its tools loaded; its prompt names
  the scripts folder.

## What was built

- Cause: Claude Code keeps an MCP server's tools behind its tool search, so
  the browser's input rules came in only after the agent looked them up.
  Claude Code's per-server `alwaysLoad` setting loads one server's tools into
  the prompt; the board's tools stay deferred (the global
  `ENABLE_TOOL_SEARCH=false` would load every server's).
- `core/src/agents/claude.ts`: `Mcp.alwaysLoad`, written into `--mcp-config`
  only when set (the core's published `Mcp` type).
- `server/src/kobble/browser.ts`: `browserMcp(url)`, the one place that makes
  the browser's server entry (with `alwaysLoad`); used by the builder
  (`builder/jobs.ts`), Doodle's browser (`explorations/doodle-browser.ts`) and
  Mimic's test runs (`testing/runs.ts`).
- `builder/copy-products.ts`: the screenshots section also says every file the
  browser reads or writes, a helper script too, lives in the copy, and names
  its scratch folder (`factory/scratch/`, which git ignores).

## Checks

- `agents-and-copies.test.ts`: the browser's entry has `alwaysLoad`, another
  server's has none.
- `copy-products.test.ts`: the section names the scratch folder.
- `builder.test.ts`: the builder's turn starts with the browser's server
  loaded; `doodle-browser.test.ts` for Doodle's.
- Typecheck, lint and format clean on the changed files.
- Not tried: a real Claude Code session against the browser (the first click
  and snapshot without an input-format error). The flag is read from Claude
  Code 2.1.347's own text ("all tools from this server are always included in
  the prompt and never deferred behind tool search"); an older Claude Code
  that does not know it ignores it and behaves as before.

## Refactor review

Reviewed the diff against its callers: the three places that make the browser's
server entry (builder, Doodle, Mimic's test runs) now share `browserMcp`, so
no other browser can be started without its tools loaded; `Mcp.alwaysLoad` is
written only when set, so other servers' config is unchanged. Nothing to
change. Tried naming `Mcp` instead of `ReturnType<typeof browserMcp>` in
`testing/runs.ts`; that file sits at the 300-line lint limit, so it stayed.

## Later

None.

## Result (feature check)

**What was built.** The browser's MCP server entry carries `alwaysLoad`
(made in one place, `browserMcp`, used by the builder, Doodle and Mimic's
test runs), so Claude Code puts its tools and input rules in the prompt from
the start; the board's server stays deferred. The turn's screenshots section
now says every file the browser reads or writes, a helper script too, must be
inside the copy, and names `<copy>/factory/scratch/` (git-ignored by
`factory/.gitignore`).

**How to try it.** Run a feature check (or a build turn) with a browser and
watch its first `browser_click` / `browser_snapshot` calls: no "input format
was not in the prompt" refusal. Read the turn's prompt for the scratch folder
line under "Your screenshots".

### Journeys

The change has no screen of its own, so the journeys test what a person (or
agent) meets, not a new page.

1. **An agent wants its browser tools' input rules from the first call.**
   Steps: read the diff and ran `agents-browser.test.ts`,
   `copy-products.test.ts`, `doodle-browser.test.ts` (15 pass). Happened: the
   browser's entry has `alwaysLoad: true`, the board's has none.
   *Not clicked through live*: this check's own session was started by the
   factory build that predates the change, so its browser tools were still
   deferred; a real session using the new flag could not be tried here (see
   below).
2. **An agent wants to save a helper script.** Steps: read the section the
   test builds; confirmed `factory/scratch/` is in `factory/.gitignore`, and
   this session's own browser already writes its snapshots/console logs under
   `factory/scratch/browser/` inside the copy. Happened: the prompt names
   `<copy>/factory/scratch` and says anywhere else is refused.
3. **A person uses the product around it.** Steps: opened the dashboard at
   http://127.0.0.1:20098/. Happened: Home loaded, `/api/*` answered 200, no
   console errors.
   ![the dashboard after the change](factory/runs/issue-441-home.png)

**Fixed while checking.** The run file named the test `agents-and-copies.test.ts`;
it is `agents-browser.test.ts`.

**Not checked.** A real Claude Code session with `alwaysLoad` (the first
click and snapshot without an input-format error): the product's own checker
cannot start one inside this turn. Claude Code 2.1.347 is installed here; the
builder read the flag from its text. An older Claude Code ignores it and
behaves as before. The owner can confirm it in the next feature check's log.

## Later

None.
