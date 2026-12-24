# Card #867: pull requests show before and after, not a pile of screenshots

Card: https://github.com/danielplan/software-factory-core/issues/867

## Request

A pull request says what was built and shows what changed on screen: before
and after, new screens, flows, the proof, the rest folded. #864 was opened
with no text.

## Plan and checks

The card's agreed plan. Checks: `pull-request-description.test.ts` (the
layout), `finish.test.ts` (refusals), `builder-description.test.ts` (a job that
goes on later; no pictures data).

**The cause of #864:** its card (#775) stopped at the feature check. The job
that went on resumed at that step, which skips Implement, and the description
was only in the first job's memory. Found in the card's history and the code.

## Reach

- `openOrUpdate` (new pull request and the comment on a rebuild), `handOver`.
- The files beside a run file: `earlierWork` and `learnedIn` skip the new
  `issue-<card>-built.md`.
- A branch that changes nothing keeps no such file, so it still gets no pull
  request.
- Keeping the file commits; it moves `builtFrom`, so a check that passed before
  a restart is not run again.

## Status

done: built and feature-checked. Not yet: a real pull request on GitHub.

**Main brought in (#883):** the end of the line is now three steps. The
pictures and this round's part go through "Open the pull request"; a second
handover, main having moved before Merge, comments with words alone. The open
list in the description is main's. The type check, lint and the tests near the
merge pass; the feature was not looked at again on screen after it.

## Refactor

Read the diff and its callers (`build-line.ts`, `hand-over.ts`, the code
host's `fileLink`). One change: the pull request now asks one question of
whether a picture is in the commit, for the leftovers too. No library is
added or replaced.

## Result

A pull request is now laid out by the factory: what was built, what changed on
screen (before and after, new screens, flows), the proof, the other pictures
folded. The builder gives its pictures with its `finish`, and what it said is
kept on the branch, so a later job opens the same pull request. This card's own
pull request is made by the factory you run now, so it still looks the old way.

How to try it: after the release, open the next pull request the factory makes.

### Proof

Not proven: promise 15.

1. **Promise:** A pull request opens with what was built, in the builder's words.
   - **Did:** A demo card (#913) built by the real builder with the real Claude, its pull request read from the demo's own code host and rendered in the browser.
   - **Mocked:** This computer's code host stands in for GitHub; the Markdown was rendered in the browser with a GitHub-flavoured renderer.
   - **Saw:** It opens with "A free returns line on the shop's first page" and "Built: the shop's first page now shows 'Returns are free for 30 days.' right under the main heading".
     ![the pull request at computer width](factory/runs/issue-867-pr-computer.png)
   - **Verdict:** Proven.
2. **Promise:** A changed screen is shown before and after side by side, with captions.
   - **Did:** A demo card (#913) built by the real builder with the real Claude, its pull request read from the demo's own code host and rendered in the browser.
   - **Mocked:** This computer's code host stands in for GitHub; the Markdown was rendered in the browser with a GitHub-flavoured renderer.
   - **Saw:** Right after the words, two two-column tables (computer and phone width), each captioned; readable side by side at 390 px.
     ![the pairs at phone width](factory/runs/issue-867-pr-phone.png)
   - **Verdict:** Proven.
3. **Promise:** A new screen is one picture with a caption; a flow is its steps in order, each with a caption.
   - **Did:** Ran the pull request code on the demo card's real branch and pictures, given as one new screen and three steps.
   - **Mocked:** The pictures' kinds and captions were made up (no demo run made a flow) and the code host was a stand-in.
   - **Saw:** One captioned picture, then 1 loading, 2 items, 3 none, each with its caption and picture.
     ![a new screen and a flow at phone width](factory/runs/issue-867-flow-phone.png)
   - **Verdict:** Proven.
4. **Promise:** The Proof shows each promise with its verdict, what was seen and its own pictures.
   - **Did:** A demo card (#913) built by the real builder with the real Claude, its pull request read from the demo's own code host and rendered in the browser.
   - **Mocked:** This computer's code host stands in for GitHub; the Markdown was rendered in the browser with a GitHub-flavoured renderer.
   - **Saw:** Under Proof, the promise in bold, "Proven. Seen: …" and its own picture.
   - **Verdict:** Proven.
5. **Promise:** The pictures that are left are folded away.
   - **Did:** A demo card (#913) built by the real builder with the real Claude, its pull request read from the demo's own code host and rendered in the browser.
   - **Mocked:** This computer's code host stands in for GitHub; the Markdown was rendered in the browser with a GitHub-flavoured renderer.
   - **Saw:** "More pictures (6)" closed at the end.
   - **Verdict:** Proven.
6. **Promise:** No picture appears twice.
   - **Did:** Compared the contents of every picture on the demo cards' branches with what their pull requests show.
   - **Saw:** The first demo pull request showed the same picture twice under two names (the builder's and the check's). Fixed while checking; on #913, made after the fix, no file content is shown twice.
   - **Verdict:** Proven.
7. **Promise:** No caption is a file name.
   - **Did:** A demo card (#913) built by the real builder with the real Claude, its pull request read from the demo's own code host and rendered in the browser.
   - **Saw:** Captions are sentences; folded pictures are unnamed, their alt text "Picture 1" and so on.
   - **Verdict:** Proven.
8. **Promise:** A change with nothing to see has no picture section.
   - **Did:** Demo card #914: a line added to the README.
   - **Mocked:** This computer's code host stands in for GitHub; the Markdown was rendered in the browser with a GitHub-flavoured renderer.
   - **Saw:** The pull request has the words and the Proof, and no picture section or folded pictures.
   - **Verdict:** Proven.
9. **Promise:** Built again, the comment on the pull request shows only that round's pictures, in the same layout.
   - **Did:** Commented on demo card #912 "from 40 euros" and moved it back to To do; also paused and resumed it.
   - **Mocked:** This computer's code host stands in for GitHub; the Markdown was rendered in the browser with a GitHub-flavoured renderer.
   - **Saw:** The comment has one before/after pair (50 and 40 euros) and one phone picture, none of the first round's state pictures, then the Proof.
     ![the pictures in the rebuild comment](factory/runs/issue-867-rebuild-comment.png)
   - **Verdict:** Proven.
10. **Promise:** The before picture is the old screen; when it cannot be taken, the after stands alone and its caption says so.
   - **Did:** Read the demo builder's pictures.
   - **Saw:** The builder took the before picture first at the same width as the after one. In one round it gave a phone picture alone captioned "(no before picture at this width)".
   - **Verdict:** Proven.
11. **Promise:** A finish with a picture that is not in the copy is refused.
   - **Did:** Demo card #914 asked the builder to try it once.
   - **Saw:** "Not finished: a `done` finish needs these, in plain words: - `pictures` 1: the picture `factory/runs/does-not-exist.png` is not in your copy"
   - **Verdict:** Proven.
12. **Promise:** A job that stops after Implement and goes on later opens the pull request with the full description and pictures.
   - **Did:** Demo card #913 told the check to stop and ask the owner; answered and moved it to To do.
   - **Saw:** The new job went from Sync with main straight to Check the feature (Implement did not run) and opened the pull request with the builder's whole description and both pairs.
   - **Verdict:** Proven.
13. **Promise:** A pull request is never opened without a description.
   - **Did:** Ran the pull request code on a demo branch with the kept description removed.
   - **Mocked:** The code host was a stand-in.
   - **Saw:** It opens with "This builds card #912, “An older card”."
   - **Verdict:** Proven.
14. **Promise:** An older card with no pictures data or kept check still gets its pull request, its pictures folded.
   - **Did:** The same run, with the kept build and kept check removed.
   - **Mocked:** The code host was a stand-in.
   - **Saw:** A body with the sentence above and "More pictures (12)".
   - **Verdict:** Proven.
15. **Promise:** On a real GitHub pull request the pairs are readable at computer and phone width and every picture loads.
   - **Did:** Only rendered here: this copy cannot reach GitHub.
   - **Saw:** Readable and loading in the local rendering; not seen on GitHub.
   - **Verdict:** Not proven: needs a real pull request on GitHub.
   - **Look at:** A pull request the factory opens after this is released.
   - **Try it:** Open it on GitHub on your computer, then on your phone.
   - **Should see:** Before and after side by side, readable, and every picture loaded.

### Journeys

1. **A card built from start to review** (demo #912, #913, #914, real Claude).
   Each reached Review with its merge request. The server was restarted during
   #912's check; the card carried on by itself. The demo's builder is switched
   off again.
2. **Changed in Review** (#912): commented, moved to To do, paused and resumed.
3. **Stopped and gone on in** (#913): the question, the answer, the pull request.

Reach: the Factory page shows these cards as before (in reach, not in the
card). The console showed errors only around the restarts.

### Fixed while checking

- The same picture under two names was shown twice.
- A numbered list broke at item 10.
- On a rebuild the builder was asked for every earlier picture too; now only
  that round's.
- The kept file now says not to edit it (a demo checker had).

### Feature check limited

No GitHub in this copy.

- How it looks on GitHub: open the next pull request after the release, on your
  computer and your phone.

### Try it

- **Open:** /factory

### Noticed

- A pause during the feature check can commit a file the checker had swapped
  for a "before" picture (seen on demo #912; its next round put it back).
- Right after Pause, the card's panel still showed Pause instead of Resume until
  the page was loaded again.
- The settings files `packages/dashboard/.env` and `packages/server/.env` have
  no example file.

## Later

- What a pull request says is described in
  `docs/reference/features/feature-check-proof.md`, because the features index
  is at its page limit; a page of its own needs the index split first.
- An Implement that runs again after a restart writes the kept pictures anew:
  it relies on the builder giving every picture, as its `finish` asks.

### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** The new layout was seen working here, but not yet on GitHub. If a
  picture does not show there, the rest of the pull request is unaffected.
  Look at the first one after the release, on your computer and your phone.
