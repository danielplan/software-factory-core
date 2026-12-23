# The feature check's browser

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The feature check](feature-check.md)

**Type:** Reference · Answers: where does a turn's browser come from, and what happens to the feature check when there is none?

Each turn gets a browser of its own (Playwright's MCP server, headless).

- **Local pages open.** The builder's and the check's browser is started
  with `--allow-unrestricted-file-access`, so a page made on disk opens by its
  `file://` address. Their agent reads files anyway. The switch also lifts the
  rule that a screenshot stays inside the copy. Doodle's, the personas' and
  signal try-outs' browsers do not get it.
- **The guides say how to show a page an agent made** (the factory skill's
  `building-screens.md`, "A page of your own", which the check's
  `journeys.md` points to): one file opened straight from disk, never a server
  for it; its picture saved with the screenshot tool by full path in the run's
  folder, since code run inside the page reads and writes no files; a page that
  still won't show is said to be not proven, and why.
- **Made sure of first.** Before the server starts, `usableBrowser`
  (`kobble/browser.ts`) looks for Google Chrome: when the computer has it,
  nothing changes. Otherwise it installs Playwright's Chromium once
  (`npx @playwright/mcp install-browser chromium`, a plain download, no
  administrator rights) and starts the server with `--browser chromium`. When
  the install fails, the reason says so in plain words, with the command to
  run by hand.
- **One more try.** A browser that does not start is tried once more
  (`turnBrowser` in `builder/copy-products.ts`); when it still does not, the
  card's activity says why.
- **A turn that does not look at a page** (Implement) goes on. Its prompt says
  no screenshots this turn: describe what you saw in words, build no
  screenshot tool, and say in the Result that screenshots are missing.
- **The feature check does not.** When the copy has a product with a screen
  and there is no browser, the check is **not run** (`browserMissing`): it
  stops as blocked, with the reason, and the card waits for the owner. It
  used to fall back to the shell, take no screenshots and still end `done`
  ([card 606](../../../factory/runs/issue-606-feature-check-needs-a-browser.md)).
  The `check-feature` skill says the same to an agent whose browser tool
  fails in the middle: `STATUS: blocked`, never `done`.
