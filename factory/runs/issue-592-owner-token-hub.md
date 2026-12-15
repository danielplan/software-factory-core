# Card #592: The owner's assistant can press the hub's buttons

Card: https://github.com/danielplan/software-factory-core/issues/592

## Plan and checks

1. `answerRoute` (`app/hub/hub.ts`) asks `mayPress` (`app/presser.ts`) instead of
   the page header alone. Its reach names the factory folder of the project the
   command was started in (`opening`, passed by `start.ts`), else the first
   project on the list. The page header path is unchanged; `OWNER_ONLY` stays
   releases.
2. Check: `hub.test.ts`, "the owner's assistant presses the hub's buttons":
   no header or token 403, wrong token 403, the app token 403, the owner token 200.
3. Docs: one line in `docs/reference/features/projects.md` (the hub).

No new words, no migration (nothing a company must change by hand).
