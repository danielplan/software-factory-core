# #852 A screenshot that saved no picture says so

Card: https://github.com/danielplan/software-factory-core/issues/852

## The agreed plan

- Keep the #812 fix for where pictures are saved.
- When no picture was saved, the screenshot's answer says so plainly, so the agent doesn't try to open it.
- Pictures taken without a name stay in the scratch folder, found by the path in the answer.
- Proof: with a real browser, screenshots by full path, short name and no name each open at the path answered;
  a forced failure says no picture was saved.

## Reach

`kobble/shot-names.ts` names the screenshots of the builder's and the check's browser only
(`namesIn`, set in `builder/copy-products.ts`). It sits in front of `browser-limit.ts`, so it
also sees the answer of a call stopped at the time limit.

## Plan and checks

1. `server/test/shot-names.test.ts`: the answer's note (plain and stream), and the real browser
   with a full path, a short name, no name, a failure and a failure over an earlier picture.
2. `kobble/shot-names.ts`: after the answer, look whether the file was written by this call.
3. `docs/reference/features/feature-check-browser.md` and the lesson.
