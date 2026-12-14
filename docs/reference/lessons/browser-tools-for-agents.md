# The browser's tools for an agent

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what must an agent know before its first call to the browser, and what do we keep doing so that it does?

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
- **Helper scripts went to a folder the browser refuses.** The browser reads
  and writes only inside its workspace root, the agent's copy, and a
  script saved in a temporary folder was refused. Keep: the turn's
  screenshots section (`builder/copy-products.ts`) says that holds for every
  file the browser reads or writes, and names the copy's scratch folder
  (`factory/scratch/`, which git ignores) for scripts. Saving anywhere else
  is still refused.
- **Not yet seen live.** `alwaysLoad` was read from Claude Code 2.1.347's
  own text and tested as the config the factory writes
  (`packages/core/test/agents-browser.test.ts`), not seen in a running
  session; a Claude Code that does not know the setting ignores it and
  behaves as before. Check the first feature check's log after a release:
  its first browser calls should not be refused for a missing input format
  ([card 441](../../../runs/issue-441-browser-tools-input-rules-in-the-prompt.md)).
