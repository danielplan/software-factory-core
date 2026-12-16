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
