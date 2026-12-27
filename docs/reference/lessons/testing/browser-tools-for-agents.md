# The browser's tools for an agent

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Lessons](../index.md)

**Type:** Reference · Answers: what must an agent know before its first call to the browser, and what do we keep doing so that it does, and what does it do without one?

- **The browser's tools came without their input rules.** Claude Code keeps
  an MCP server's tools behind its tool search, so an agent's first calls to
  the browser (a click, a snapshot) named the wrong arguments (a ref where a
  target goes, the wrong field to search with) and were refused until it
  looked the tools up. It cost a failed call and a retry in every run
  (core issue #441). Keep: the browser's server is started with
  `alwaysLoad` (`Mcp` in `packages/core/src/agents/claude.ts`), so its tools
  are in the prompt from the start, and only its tools: the board's stay
  deferred, which `ENABLE_TOOL_SEARCH=false` would not do. Every browser
  the factory gives an agent is made by `browserMcp`
  (`packages/server/src/kobble/browser.ts`), so none is forgotten.
- **The builder had to start the product itself, and was often refused.**
  Only the feature check got the products started, so Implement stopped, or
  handed over changes it had never seen. Keep: a step that must see the
  product gets it [started by the factory](../../features/factory/checks/step-products.md), and
  a product that does not start never stops the building. A refusal's reason
  was cut off in the retrospective's digest, so a page that would not open
  keeps it whole (`traces.ts`); why the reported one was refused is still
  unknown
  ([card 722](../../../../factory/runs/issue-722-implement-started-product.md)).
- **Helper scripts went to a folder the browser refuses.** The browser reads
  and writes only inside its workspace root, the agent's copy, and a
  script saved in a temporary folder was refused. Keep: the turn's
  screenshots section (`builder/copy-products.ts`) says that holds for every
  file the browser reads or writes, and names the copy's scratch folder
  (`factory/scratch/`, which git ignores) for scripts. Saving anywhere else
  is still refused.
- **A turn without its browser improvised a screenshot tool.** When the
  browser did not start, the turn went on and only lost the screenshots
  section, so the agent, still asked for screenshots, copied a browser test
  into a temporary file; one attempt ran until the command time limit and
  most of the step went on it (core issue #421). Keep: `turnBrowser` tries
  the browser twice before the turn begins, and a turn that still has none
  gets "No screenshots this turn" (`noScreenshotsSection`): describe what
  you saw in words, write no script, test or temporary file for it, say in
  the Result that the browser did not start. The card's activity names the
  reason. Not seen live with a real agent: tested through the prompt and
  `turnBrowser` only ([card 421](../../../../factory/runs/issue-421-no-screenshot-tool.md)).
- **A screenshot was not where the agent looked.** A short name is saved in
  the folder the browser runs in, not where the prompt's other pictures are,
  and an unnamed one in its output folder; the answer names both by a path
  from there, which means nothing from a shell in another folder. Keep: a tool
  that saves a file for an agent answers with the full path, and a bare name
  lands where the agent will look
  ([the factory's way](../../features/factory/checks/feature-check-browser.md),
  [card 812](../../../../factory/runs/issue-812-pictures-where-agents-look.md)).
  A full path is not proof the file is there: a screenshot that fails saves
  nothing. Keep: the factory looks for the file after the call and says when
  it saved none. Whatever rewrites a browser's answer handles both shapes: the
  browser's server answers as a stream of events, the time limit's answer is
  plain JSON
  ([card 852](../../../../factory/runs/issue-852-no-picture-saved.md)).
- **A picture was opened before it was saved.** Agents ask for the screenshot
  and the picture in one message. Claude Code runs a read-only MCP tool beside
  `Read`, and Codex runs both from one script, so the file is not there yet.
  Keep: the factory holds the opening in a hook
  ([the factory's way](../../features/factory/checks/feature-check-browser.md)).
  The hook cannot see the sibling call itself (Claude Code's transcript is not
  written yet), so it asks the browser's proxy, which gives a call just made a
  moment to arrive.
- **A missing Chrome was found out on the first page, and the check passed
  unseen.** The MCP server counts as started once it answers, and opens
  Google Chrome only on the first page, so with no Chrome the agent's browser
  calls failed, it fell back to the shell and ended `done` with no
  screenshot (core issue #606). Keep: `usableBrowser`
  (`packages/server/src/kobble/browser.ts`) runs before the server starts:
  Chrome when the computer has it, otherwise Playwright's Chromium, installed
  once (`install-browser chromium`, which needs no administrator rights;
  Chrome's own installer does). And a turn that needs a page
  (`ownStepTurn`: the copy has a product with a screen) with no browser is
  not run: `browserMissing` answers blocked. The agent is not trusted to say
  `blocked` itself, though the skill says so too. Not tried on a computer
  without Chrome: only `--dry-run` and tests
  ([card 606](../../../../factory/runs/issue-606-feature-check-needs-a-browser.md)).
- **Not yet seen live.** `alwaysLoad` was read from Claude Code 2.1.347's
  own text and tested as the config the factory writes
  (`packages/core/test/agents-browser.test.ts`), not seen in a running
  session; a Claude Code that does not know the setting ignores it and
  behaves as before. Check the first feature check's log after a release:
  its first browser calls should not be refused for a missing input format
  ([card 441](../../../../runs/issue-441-browser-tools-input-rules-in-the-prompt.md)).
- **A piece of the page can be looked at without a server, but not through a
  file.** The browser refuses `file:` addresses, and `browser_run_code_unsafe`
  has neither `require` nor `import`, so a page written to the scratch folder
  cannot be opened. Keep: print the piece's output with `node
--experimental-strip-types` (a sketch frame's document from `frameDocument`,
  say), then put it into `about:blank` with `browser_evaluate` (an `iframe`
  with `srcdoc`) and take the screenshot there. It shows the styles of one
  part, never the board around it, so say so in the run
  ([card 626](../../../../factory/runs/issue-626-only-real-questions-are-clickable.md)).
- **A waiting round that ends with nothing looks like a failure.** Agents wait
  for slow work with `browser_wait_for` in
  rounds of 30 seconds, and a round
  that times out shows on the card and its Live tab as "A tool failed: …
  TimeoutError". It means not yet: do not chase it as a broken tool
  ([card 775](../../../../factory/runs/issue-775-waiting-without-sleep.md)).
- **A browser call could stay unanswered for many minutes.** Keep: each tool
  call ends at [a limit the factory holds](../../features/factory/checks/feature-check-browser.md),
  in front of the browser. Restarting the server there takes two things: the
  agent keeps the session id it was first given, so the factory opens the
  conversation again and passes messages on under the new one; and the server
  runs under `npx`, so its whole tree is killed (`killTree`). To imitate the
  hang, have `browser_evaluate` run `() => new Promise(() => {})`. The reported
  hang's cause is unknown
  ([card 842](../../../../factory/runs/issue-842-browser-calls-hang.md)).
