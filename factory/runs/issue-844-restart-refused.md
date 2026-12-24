# A check can restart what it started, also after a crash

Card: https://github.com/danielplan/software-factory-core/issues/844

## The agreed plan

- A part the check started can be restarted even after it has stopped or failed.
- Products started outside the check are still never touched, and are no longer
  offered for restart.
- A refused or failed restart says why in plain words.

## Reach

- `Launcher.restartOwnedPart`: only the builder's check restart calls it
  (`copy-servers.ts`, then `check-control.ts`).
- `Started` (which products a step finds running): the prompts of the feature
  check, Implement and Sieve read it; only the restart control reads `outside`.
- `check-control.ts` is used by the feature check and by Implement.

## Plan and checks

1. `packages/launcher/test/restart-owned.test.ts`: after a crash, after a
   failed restart, running already, another program at the address.
2. `packages/server/test/factory-check-restart.test.ts`: a crash through the
   restart address; a product started outside is not offered and is refused.

## Built

- The launcher remembers that it started a part (`launched`), so a stopped or
  failed one can be restarted. A failure answers with the problem's title and
  the last lines the program printed.
- `Started.outside` keeps such products out of the offered ids.
- `docs/reference/features/step-products.md` says the rules.

## Refactor review

Reviewed the diff against the card and the callers of `restartOwnedPart`,
`Started` and `runningOf`. Two small changes: `copy-servers.ts` finds the parts
running outside in one place (`outsideOf`), and the launcher's tests share
`freePort` and `until` (`test/fixtures/waiting.ts`). No behaviour changed.

The restart address in this step is served by the factory that is running, not
by this branch's code, so the change is checked by the tests with real
programs, not on this step's own products.

## Result

What was built: a feature check (and Implement) can restart a product it
started, also after that product stopped or failed. A product running without
having been started by the factory is not offered and is refused. A refused or
failed restart answers with why.

How to try it: in a step that has the restart control, stop the server
unexpectedly and run the `curl` command from the step's prompt.

### Proof

It works as intended: all 4 promises proven.

The restart address of this step is served by the factory that is running,
without this change. So the checker started a made-up copy with this branch's
own check code (`withRestartableCopyProducts`, `withCheckControl`, the
launcher) and sent the guide's own `curl` command to it, as a session does.

1. **Promise:** After the server the check started stops unexpectedly, the restart address brings it back and it answers.
   - **Did:** Started a page ("shop") and its server ("api"), stopped the server's process, ran the `curl` command for `api`.
   - **Mocked:** the two products are small made-up programs that answer with their process number.
   - **Saw:** Before: server 56249. After the stop: "nothing answers". `curl`: "The replacement is ready." Then: server 56305; the page stayed 56283.
   - **Verdict:** Proven: a new server answers and the page was left running.
2. **Promise:** The same works after a failed restart.
   - **Did:** Made the server fail on start, ran `curl`, removed the cause, ran `curl` again.
   - **Mocked:** the same made-up products.
   - **Saw:** First: "The server did not come back: The server stopped while starting. It last printed: cannot read its data" (503). Second: "The replacement is ready.", and server 56326 answered.
   - **Verdict:** Proven: a failed restart can be tried again.
3. **Promise:** A product started outside the check is not offered, and asking for it is refused and leaves it running.
   - **Did:** Ran another program at the server's address before the start, started the page, read the guide, ran `curl` for `api`.
   - **Mocked:** the outside program is made up, and the server was set to be started by someone else (`start: "never"`), the case in which a check goes on with such a product.
   - **Saw:** "Use one of these product ids: shop." `curl`: "api was not started by this check, so it is never restarted." (403). The outside program still answered "theirs".
   - **Verdict:** Proven: not offered, refused, not touched.
4. **Promise:** A refused or failed restart says why in plain words.
   - **Did:** Besides 2 and 3: stopped the server, let another program take its address and ran `curl`; asked for a product that does not exist.
   - **Mocked:** the same made-up products.
   - **Saw:** "The server did not come back: Address 27699 is used by a program from another folder." with where it runs (503), and the other program still answered. "This check has no product \"database\". It can restart: shop, api." (404).
   - **Verdict:** Proven: each answer names the cause.

The builder's doubt (a crashed product restarted through the address was not
tried on running products) is settled by promise 1.

### Journeys

1. **A session restarts what it checks.** The five cases above, in one run.
2. **System page (in reach: it uses the same launcher).** Opened `/system` of
   the copy, started the Orders service, restarted it, stopped it: Running,
   Running, Stopped. No console errors or warnings.
   ![the Orders service started](factory/runs/issue-844-system-started.png)

Not compared with main: the screens did not change.

### Later

- When another program holds a stopped product's address, the answer ends with
  "Stop it there, then press Try again", words written for the System page.

### Try it

- **Open:** /system

### Next step

- **Answer:** Ready to merge
- **Say:** A check can now restart its server after a crash or a failed restart, and says why when it cannot. All 4 points were seen working, with made-up products.
