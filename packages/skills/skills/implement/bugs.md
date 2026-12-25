# Fixing a bug

Read this from [implement](SKILL.md) when the card is a bug. The card says
what should be true and why, not how: you find the way there and prove it.

1. **See it fail.** Do the card's steps in the product, and write a test that
   fails for the same reason.
2. **Prove the cause.** Show where it first goes wrong: right just before,
   wrong just after.
3. **Is the code wrong, missing or too much?** Wrong: change it. Missing: add
   it. Too much: remove it. Say in the run file which, and what happens to
   the wrong code.
4. **For a recurring bug,** read the earlier fixes and say why the last one
   did not hold, before correcting anything.
5. **Correct it there,** and look for the same mistake in other places.
6. **Take the fix away again:** the test must fail. Then each added part on
   its own (a condition, a fallback, a retry): when nothing fails without it,
   it goes, or gets the test that shows why it is needed.

The feature check asks whether the fix corrects the cause or only covers it
up, so write the proven cause in the run file.

**A bug is fixed wherever it is,** also around stored data, sign-in or
payment. Only when data already stored is wrong and has to be repaired or
changed does a person decide: correct the code, say on the card which data is
affected and what you would do, and list it in `not_proven` so the card waits
in Review. Never change real data yourself.

**When the goal itself is the question** (the "bug" was meant that way, or
the right fix changes something else people get), build nothing on a guess:
ask (`needs_you`) with `about_goal`, what you found in `why`, and the answer
you suggest. The card waits in Explore until the team agrees, then comes
back to you with the goal.
