# #722: Implement gets the product already started

Card: [#722](https://github.com/danielplan/software-factory-core/issues/722)

## Agreed plan

- Implement, sent-back rounds too, gets the copy's product started by the
  factory, with its address and a restart for what does not reload.
- A product that does not start does not stop building; the builder says what
  it could not see.
- A refused page opening keeps its full reason. Permissions are not loosened.

## Reach

- The feature check's start, prompt and restart control are shared with
  Implement; the check's words stay the same except the restart guide.
- The restart guide, `productsSection` and `ScreensDidNotStart` have the check
  and "Try it" as other users.
- The retrospective digest (`traces.ts`) is the record that cut the reason off.
- The skill guide `factory/building-screens.md`.

## Plan and checks

- [x] Implement step through the build line: product running at its address,
      restart answers, no browser required (`implement-products.test.ts`).
- [x] A product that does not start: the step runs and is told why (same).
- [x] A refused page opening is whole in the digest (`retrospectives.test.ts`).
- [x] Kobble's own server and page started from this copy, page restarted,
      everything stopped (a scratch script, not kept).

## Result

Built as planned in `builder/implement-products.ts`. Fix checks does not get
the products (the plan names Implement).

Not proven: a real build session with an agent that opens the address and
saves a screenshot of a visible change (this card changes no screen).

## Refactor

Reviewed the diff and its callers. Removed the re-export of
`ScreensDidNotStart` and `shortened` from `copy-servers.ts` (their users
import `screens-failed.ts`), and corrected comments, `session.md` and the
stand-ins page, which still said only the feature check gets stand-ins. No
behaviour change.

## Feature check

It works as intended: all 6 promises proven.

The check ran the real builder (real Claude, no stand-in for the AI) on three
cards made in its demo project: #908 "Name the shop and its first product"
(built, then sent back once), #909 "Name the shop in its top bar" and #910
"Name the shop in the browser tab". The demo's board is made up and on this
computer. The demo's #48 and #49 were moved to Backlog first.

### Proof

1. **Promise:** Implement gets the product already running with its address, opens it, saves a screenshot showing the change and starts no server itself.
   - **Did:** Made #908 (a new home heading and a new first product name), moved it to To do, switched the builder on and read what its Implement session was told and did.
   - **Saw:** It was told "Shop: running at http://127.0.0.1:20598/, started by the factory from your copy" (and the Orders service at its own address). It opened that address, saved screenshots at desktop and phone width and looked at them. It ran the Shop's tests, one browser test among them, but no command to start the Shop or a server of its own. #909 did the same.
     ![The new heading, in the builder's own screenshot](factory/runs/issue-722-demo-908-home.png)
   - **Verdict:** Proven: the builder's screenshot shows the new heading.

2. **Promise:** A card that is sent back gets the running product too.
   - **Did:** With #908 in Review, wrote "Please also change the line under the heading to: Tools for your garden." and moved it back to To do.
   - **Saw:** The card showed "Implement · Starting the copy's products to try them". The new session was again given both addresses, opened the Shop and saved a screenshot with the new line.
     ![The card while its sent-back round starts](factory/runs/issue-722-sent-back.png)
     ![The new line under the heading](factory/runs/issue-722-demo-908-sent-back-home.png)
   - **Verdict:** Proven: the line that changed is in the second round's screenshot.

3. **Promise:** A product that does not reload by itself is restarted to show new changes.
   - **Did:** #908 also changed data the Orders service reads only when it starts.
   - **Saw:** The builder called the factory's restart for `orders`, then saw "Watering can, 5 l" where "Oat milk, 1 l" was.
     ![The product list after the restart](factory/runs/issue-722-demo-908-products.png)
   - **Verdict:** Proven: the restarted service shows the new name.

4. **Promise:** A product that does not start does not stop building; the builder says what it could not see and writes no server or script of its own.
   - **Did:** Made the Shop fail to start, made #910 and let the builder take it.
   - **Mocked:** a stray `shop/vite.config.js` that only throws, put into the demo builder's own copy, so the Shop stops while starting. Removed afterwards. Nothing of this card was replaced.
   - **Saw:** Implement was told "Your copy's products did not start", with the Shop's own error. It built the change, committed it and answered "Not proven: the tab in a running shop: the shop did not start, so I saw no screen and took no screenshot." It started no server, wrote no script and left the stray file alone. The feature check then stopped the card as before, saying why.
     ![The check, not Implement, is what stops the card](factory/runs/issue-722-card-910.png)
   - **Verdict:** Proven: built, and the missing sight is said.

5. **Promise:** A refused page opening keeps its full reason in the record a retrospective reads.
   - **Did:** Had the browser open a `file:` address with a long path in this check's own session; it refused. Ran the factory's digest on that session's log, once with this branch's code and once with main's. The digest has no screen: it is what the retrospective's kobold reads.
   - **Saw:** This branch: `Error: Access to "file:" protocol is blocked. Attempted URL: "file:///…/longer-than-the-digest-used-to-keep/index.html"`, whole. Main: the same line cut off at `…-used-to-t…`.
   - **Verdict:** Proven: a real refusal is whole on this branch and cut on main.

6. **Promise:** Permissions are not loosened.
   - **Did:** Looked through the branch's changed files, and tried the refused address above.
   - **Saw:** No file that sets an agent's permissions or tools changed, and the browser still refuses `file:` addresses.
   - **Verdict:** Proven.

### Journeys

1. **A card with a visible change is built** (#908, #909). To do, builder on, watch the Factory page: the card went through Implement, Refactor and the feature check into Review. No errors in the Factory page's console.
   ![The builder switched on](factory/runs/issue-722-builder-on.png)
2. **The card is sent back** (#908). Comment, To do: built again with the product running, back in Review.
3. **The product fails to start** (#910). Built, then stopped at the feature check with the reason under "Factory issues" (in reach: the moved start-failure wording, unchanged on screen). The builder was switched off afterwards.
   ![The builder switched off again](factory/runs/issue-722-builder-off.png)

The tests near the change pass (Implement's products, the digest, the copy's
servers, Try it's copy). The Board gallery was not opened: no card or card
state changes.

### Builder's doubts

- A real build session opening the address and saving a screenshot: seen (promises 1 and 2).
- A real refused page opening: seen with a real refusal (promise 5).

### Later

- Why the page in the original report was refused is still unknown; the next one will say.
- In the demo project the Shop shows "The data could not be loaded", with or without this card.

### Try it

- **Open:** /build

### Next step

- **Answer:** Ready to merge
- **Say:** The builder now finds the product already running and looked at its own changes on screen. When the product would not start, it still built the card and said what it had not seen.

## Learnings

Added to the lessons on the browser's tools and on checking the core. The
installed copies of the two edited skill guides were refreshed.
