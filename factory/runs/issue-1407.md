# The reported error is already fixed, since Kobble 0.16.17

I made it happen with 0.16.16's code, and it does not happen with today's under the same conditions. Nothing is changed.

**How I tried:** the product's own waiting tool and a real browser, with a script standing in for the AI agent. This was not a full build step in the running app, and no AI was used.

- [x] 0.16.16, agent answering the browser late (a busy computer): the wait failed with `Unexpected token 'S', "Session not found" is not valid JSON`. That is the parsing error on the card.
- [x] Today's code, same late agent: the page is kept and the wait ends normally. An earlier fix (#1315) stopped the browser dropping a late agent, and made the wait answer instead of failing.

**Doodle's plan is not built.** You asked not to guess a fix, and I found no way for today's product to lose a session by itself.

- [~] Session dropped on purpose during a wait: the answer is still technical (`the browser says: it answered 404: Session not found`), with no next step.
- [~] Doodle's guess holds in that forced case: opening a page again also failed with "Session not found", twice. The script's browser client did this. Whether Claude Code or Codex reconnect by themselves was not tried.

If you want the plainer wording and the recovery anyway, send the card back and say so.

**Noticed beside it:** a second browser connection makes the wait read the wrong page. It is card #1458; nobody is known to open one.
