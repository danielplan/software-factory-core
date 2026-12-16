# The feature check can sign in, with a stand-in account

Card [#608](https://github.com/danielplan/software-factory-core/issues/608).

## Plan

(The card's agreed plan, way A.)

1. A product declares a made-up login in `standIns.signIn` (`user`, `password`); it creates that user itself when its stand-in setting is on.
2. The check's prompt lists the login; the agent signs in once on the real sign-in page, names it `Mocked: stand-in sign-in`, and the promises behind sign-in are proven. When that sign-in fails: stop, limited check, owner confirms by hand.
3. A product with none gets one from the builder, in the same card and pull request, when the card's feature sits behind sign-in. No migration (optional field).

## Reach

- Core: `products/product.ts` (`standIns.signIn`, optional).
- Server: `builder/copy-servers.ts` (`standInsOf` returns `signIn`), `builder/copy-stand-ins.ts` (new: the stand-ins and real-AI sections of the prompt, moved out of `copy-products.ts` which was over its size limit; `signInLine` is new).
- Skills: `check-feature` (`limited.md`, `journeys.md`, `mocks.md`, `SKILL.md`), `implement/keys.md`, `plan/with-prototypes.md`; installed copies in `.claude/skills` and `.agents/skills` made with `installSkills` (this also brought in `drawings.md`, `checks.md`, `unclear.md` and a `proof.md` change that main had in the source but not in the installed copies).
- Kits' lessons (react-web-app, nestjs-backend, expo-app): how a product makes the login.
- Docs: `feature-check-copy.md` (new section), `limited-feature-check.md`, `factory-folder.md`, the lesson `what-the-check-cannot-try.md`.

## Decisions

- The card's open point "setup in the same card or its own card first": the Product section of the plan already says the same card and pull request, so that is what the builder skill says (`implement/keys.md`).
- The field is `signIn: { user, password }` inside `standIns` (the user is whatever the product signs in with: an email or a name). No `how` text: `about` already says how the product makes the user.
- The prompt line says to sign in once and, when it fails, to stop and make the check limited: the 18-minute hang on card 514 came from retries, so the agent is told not to retry or wait.
- No migration: the field is optional and companies' `product.json` is their own. Docs line instead (`feature-check-copy.md`).
- The "pretend check" of the plan (sign in once, fall back to limited) is skill text, an agent's judgement; what is testable is tested: the prompt lists the login, says once, limited and never make an account, and only for a started product with a declared login.

## Checks

- `packages/core/test/factory.test.ts` (the field read, refused without a password), `packages/server/test/copy-products-ai.test.ts` (the login listed in the prompt).

## Not seen

The agent signing in on a real sign-in page was not tried: this repository's demo product has no sign-in. The next card that builds a signed-in feature will be the first to use it.

## Refactor

Reviewed the diff against its callers: the schema field (`standIns.signIn`), `standInsOf` (carries `signIn` through), `signInLine` in the new `copy-stand-ins.ts` (called only by `standInsSection`, which `productsSection` calls), the skills' texts and the kits' lessons. The split of `copy-products.ts` (over its size limit) put the two prompt sections that describe what the copy has instead of keys in one file with one reason to change. `signIn`'s `{ user, password }` shape is written in two places (the return type of `standInsOf` and `signInLine`'s parameter); a shared type would be an abstraction for two uses, left as it is. The prompt line was not folded into a template literal because the long single line broke the 300-character limit; it is one sentence per line. Nothing changed.

## Result

The feature check can sign in with a stand-in account a product declares: a made-up login in `standIns.signIn`, listed in the check's prompt, used once on the product's sign-in page, and the check is limited only when that one sign-in fails. A product with none gets one from the builder, in the card that builds the first signed-in feature.

How to try it: give a product's `product.json` a `standIns.signIn` (`user`, `password`) and start its copy for a check; the prompt's "Your copy's products" lists the login. The page itself is unchanged.

### Proof

It works as intended: all 7 promises proven.

1. **Promise:** A product can declare a made-up login (a user and a password, both required) next to its stand-ins, and one without it still reads.
   - **Did:** Ran `packages/core/test/factory.test.ts` (15 tests with the server's, all passing).
   - **Saw:** "a product may declare a made-up sign-in the feature check's agent signs in with" passes: read with and without the field, refused with only a user.
   - **Verdict:** Proven: the schema takes the field, needs both parts, and the field stays optional.
2. **Promise:** The check's prompt lists the login for a product it started, and for no other.
   - **Did:** Built the prompt section for a pretend product with a `signIn` and printed it (started and not started, with and without the login).
   - **Saw:** "Stand-in sign-in: user `check@example.test`, password `made-up-pass-1`" under the product's stand-in line; nothing when the product is not started or declares no login.
   - **Verdict:** Proven: the line is there only for a started product with a login.
3. **Promise:** The prompt tells the agent to sign in once, never to make an account, and to stop and make the check limited when it fails.
   - **Did:** Read the printed prompt.
   - **Saw:** "sign in once … Never make an account yourself. When this one sign-in fails, stop trying (do not retry or wait on it) and make the check limited".
   - **Verdict:** Proven: all three instructions are in the prompt, as the card's 18-minute retry hang needs.
4. **Promise:** The signed-in flow is followed through with the stand-in login, and a failed sign-in is where the check stops.
   - **Did:** Followed the prompt's words on a pretend sign-in page in the browser: one wrong password (the failing case), then the stand-in login, once.
   - **Mocked:** the sign-in page itself (a page of my own, made in the browser, accepting only the made-up login); the prompt and its words are the card's own. It shows the instruction can be followed, not a product's real sign-in.
   - **Saw:** The wrong password showed "Wrong email or password." and nothing was retried; the stand-in login opened "Wish list · Signed in as check@example.test".
     ![sign-in fails](factory/runs/issue-608-signin-fails.png)
     ![signed in](factory/runs/issue-608-signed-in.png)
   - **Verdict:** Proven: with the login the screens behind sign-in are reached and shot after signing in; on a failure there is a clear point to stop at.
5. **Promise:** The skills say a product with a stand-in sign-in is not limited, name it `Mocked: stand-in sign-in` in the Proof, and have the builder add one in the same card when a product has none.
   - **Did:** Read the skills' changes (`check-feature` limited, journeys, mocks; `implement/keys.md`; `plan/with-prototypes.md`) and compared the installed copies in `.claude/skills` and `.agents/skills` with their sources.
   - **Saw:** Each says so, the kits' lessons say how a product makes the user, and the installed copies match the sources.
   - **Verdict:** Proven: the instructions are in place and in the files agents read.
6. **Promise:** The card shows a signed-in promise as proven with the mock named, and a limited section only when the sign-in did not cover it.
   - **Did:** Opened the Factory board and a Review card (#901) with a limited check in the running page; read how the page reads a `Mocked` line (`not-proven.ts`, with its existing test "a promise proven with a mock shows the mock's name beside its verdict").
   - **Saw:** "Not seen working" lists only the promises not proven, "What was proven" opens under it; a proven promise with `Mocked:` carries its mock beside the verdict.
     ![the card](factory/runs/issue-608-card-901-open.png)
   - **Verdict:** Proven: the page needs no change, and with no "Feature check limited" section nothing shows as not seen.
7. **Promise:** The change reaches companies with no migration, and the docs say what to do.
   - **Did:** Read `feature-check-copy.md`, `limited-feature-check.md`, `factory-folder.md`, the lesson and the kits' lessons; ran the docs-follow check, the type check and lint on the changed files.
   - **Saw:** A section "A stand-in sign-in" says to declare the login and that nothing is migrated; type check, lint and docs-follow all pass.
   - **Verdict:** Proven: the field is optional, so no migration, and the docs follow the code.

### Journeys

1. **A person wants the prompt to hand the check a login.** Steps: built the prompt for a started product with `signIn`, then without, then not started. Happened: the login shows only in the first. No console errors.
2. **A person wants the check to sign in once, and to stop when it fails.** Steps: opened a pretend sign-in page, tried a wrong password, then the stand-in login. Happened: one failure message, then the signed-in page. Screenshots above.
3. **A person wants to see the card in Review is unchanged.** Steps: Home, Factory board, card #901. Happened: the board and the card open and show their "not seen" lists as before. The two console errors (a button inside a button in the Sprocket bar) are in code this branch did not touch. In reach, not in the card: nothing else (no dashboard file changed).
   ![the board](factory/runs/issue-608-card-901.png)

### Later

- The first real use is the next card that builds a signed-in feature: the builder adds the login and the check signs in on a real page. No product in this repository has a sign-in, so that was only rehearsed on a pretend page (promise 4).
- The console error "button cannot be a descendant of button" from the Sprocket bar is not this card's (see Noticed).

## Learnings

Knowledge base: written in the build step and checked again here (`check-docs` holds): the lesson "A sign-in the agent may not make is a sign-in the product declares" (`docs/reference/lessons/what-the-check-cannot-try.md`), the new section "A stand-in sign-in" in `docs/reference/features/feature-check-copy.md`, and lines in `limited-feature-check.md`, `factory-folder.md` and the three kits' lessons. No decision record (the decisions index is at its size limit, as the run for #649 noted).

## Later

- Suggestion for the factory core (already core, written without any company): the first card that builds a signed-in feature in a product with no `standIns.signIn` is the first real use of the stand-in sign-in; look at its Proof to see whether "sign in once, then limited" is followed, and whether the kits' lesson says enough about how a product creates the user.
