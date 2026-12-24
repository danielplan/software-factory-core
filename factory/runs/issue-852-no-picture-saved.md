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

## Refactor review

Reviewed the diff and the callers of `shotsNamed` and `mcpProxy`: naming, the file check and the note
stay in `shot-names.ts`; the limit stays in `browser-limit.ts`, which knows nothing of screenshots.
One rename (`answered` to `checkedAnswer`: `Passing.answered` in the proxy means something else).
Tried with the real browser for a false "no picture": a name without extension, `.jpg`, a type
that differs from the extension, no name as jpeg and a full page each saved at the path answered.

## Result

A screenshot that saved no picture now says so first in its answer, so the agent does not try to open one.
Pictures are saved where they were before (#812).

### Proof

It works as intended: all 5 promises proven.

Seen with the real AI: card #912 made in the copy's demo project ("Add a closing line to the README", plus
six screenshot calls), built by the demo's builder, then paused and the builder switched off.

1. **Promise:** A screenshot asked for by its full path opens at the path answered.
   - **Did:** The builder's agent took it on a test page and read the answered path.
   - **Saw:** `[Screenshot of viewport](…/card-912/factory/runs/shot-full.png)`; the agent read it, and the file was there.
     ![the builder's Live tab](factory/runs/issue-852-live-answers.png)
   - **Verdict:** Proven: the file opened at the answered path.
2. **Promise:** A screenshot given a short name lands in the run's folder and opens at the path answered.
   - **Did:** The same agent asked for `shot-short.png` with no folder.
   - **Saw:** The answer named `…/card-912/factory/runs/shot-short.png`; opened, it shows the test page.
     ![the picture at the answered path](factory/runs/issue-852-answered-path.png)
   - **Verdict:** Proven: full path answered, picture there.
3. **Promise:** A screenshot with no name stays in the scratch folder, found by the path in the answer.
   - **Did:** The same agent took one with no `filename` and read the answered path.
   - **Saw:** `…/card-912/factory/scratch/browser/page-2026-12-24T15-56-34-652Z.png`, read by the agent.
   - **Verdict:** Proven.
4. **Promise:** A forced failure says no picture was saved, and the agent does not try to open it.
   - **Did:** The agent asked for two screenshots of an element that does not exist, one under a new name and one
     over `shot-short.png`.
   - **Saw:** "No picture was saved at …/shot-none.png: don't open it." and "No new picture was saved: the file at
     …/shot-short.png is from an earlier screenshot." The agent wrote: "I did not try to open a picture for 4 or 5,
     because each answer said no (new) picture was saved". The check session of the demo got the same kind of answer.
     ![the check session's Live tab](factory/runs/issue-852-live-check-step.png)
   - **Verdict:** Proven.
5. **Promise:** A screenshot that times out says no picture was saved.
   - **Did:** With the copy's own browser and its real code, opened a page that freezes after 3 seconds, then asked
     for a screenshot by full path (a throwaway script in the scratch folder, as a session calls the browser).
   - **Mocked:** The frozen page, and the script in place of an agent.
   - **Saw:** After 5 seconds: "No picture was saved at …/frozen.png: don't open it." then
     "TimeoutError: … Timeout 5000ms exceeded … taking page screenshot". No file was there.
   - **Verdict:** Proven. Kobble's own 2-minute limit is covered by the test in `browser-limit.test.ts`.

### Journeys

1. **The builder takes screenshots on a card.** Made #912 in the demo (#48 and #49 moved to the backlog and back),
   switched Bolt on, opened the card's Live tab, paused the card and switched Bolt off. The answers above showed in
   the tab. No console errors.
2. **The tests near the change:** `shot-names.test.ts` and `browser-limit.test.ts`, 5 of 5 pass.

### Later

- Why some full-path screenshots were missing in the reported runs was not reproduced. A screenshot that times out
  leaves no file (promise 5), which fits the card's likely cause.
- Calls sent at the same time for one file name are judged one by one: in the demo's check, a failing one answered
  "No picture was saved" while another call for that name went on to save it. Not worth a change.

### Try it

- **Open:** /factory

## Fix the checks

Tests outside this card's change failed in the factory's full runs, from two causes:
a stand-in product's file read while still being written (`worlds.test.ts`,
`situation-switch.test.ts`: now written beside and renamed), and a made-up shop on a real
copy's port (`implement-products.test.ts`: now takes a high copy place). The port clash is the
likely cause, seen from the ports the test used (20099, 20199), not reproduced.

Third round: `embedded-start.test.ts` got 400 instead of 409. Reproduced: with a browser server on
the same port number at `::1`, `localhost` answers `400 Invalid request` (the likely cause too of
the "Invalid request" seen once in `doodle-tools` and in #812's run). The browser server now
listens on `127.0.0.1`, and the tests resolve `localhost` to IPv4 first.
