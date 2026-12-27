# Agents are told the two-minute browser limit before they start

An agent now reads, before its first call, that one browser call may take 120 seconds at most, and that past it the browser is restarted and the open page is lost.

- [x] The three browser tools that can run long say the limit: run a script, evaluate and wait for

  Tried with a real browser started by this copy's code, the way the builder starts it. It listed 25 tools, and each of those three descriptions ended with:

  > One browser call may take 120 seconds at most: past that the browser is restarted and the open page is lost. Split longer work into several calls.

- [x] A call under the limit still works, and one over it is stopped with a message that says the limit

  On Kobble's page from this copy, a 100-second wait finished normally. A 150-second wait was stopped at 120 seconds with:

  > The browser stopped answering (no answer within 120 seconds), so Kobble restarted it. Open the page again and carry on; what was on it is lost. One browser call may take 120 seconds at most: past that the browser is restarted and the open page is lost. Split longer work into several calls.

  Afterwards the browser was on an empty page, and Kobble's page opened again straight away.

- [x] Bolt's and Mimic's starting words say the limit too

  Seen in the test that runs the builder with a pretend AI and reads the words it was given.

- [ ] A real agent keeps its calls short because of it

  Not tried: one short run would not show it. Fewer reports of lost pages over the coming weeks would.

The limit itself has not changed. Nothing to do for a company.
