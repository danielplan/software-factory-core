# The run of cards being merged now gets the computer first

While cards are being merged, their run of all tests goes first. Every other test run keeps a quarter of the computer (3 of 12 turns here), so it keeps moving. The merge run also gets the next lint turn. Nothing already running is stopped, and no test or lint rule changed.

A card whose checks are held back says so on the board, in English, German and Italian:

![A building card that says a merge goes first](issue-1311-card.png)
![The same card on a phone](issue-1311-phone.png)

**You only get this after a release and upgrade**, because the Kobble that builds Kobble is the released one.

## Speed

- **Merge run beside two other runs:** 45% less time, 22 s instead of 40 s (median of three timings each, before and after in turns, on a busy computer). The three pairs gained between 9% and 51%.
- This used 26 quick test files, not the full run, which does not fit in the time one command may take here.
- **Lint by itself:** 296 s on a busy computer, and almost all of it was lint's own processor time. So lint is slow on its own, not just crowded out. I did not make it lighter.
- On a quiet computer the run is not any shorter.

## What works

- [x] Other runs keep their share, and the merge run takes the rest
- [x] The merge run gets everything while no other run is waiting
- [x] Nothing running is stopped, and a mark left by a process that is gone holds nobody back
- [x] The merge line's run of all tests is marked as going first, and gives the mark back
- [x] A held-back check is written to Kobble's log
- [~] A waiting test or lint run says so in its output
      The waiting itself is tested. I did not read the message in a real waiting run.
- [~] The line on the card
      I put it into the board's data to take the pictures. I did not see it during a real merge.
- [ ] Time of each part of the full run, quiet and beside other cards
      Only lint was timed, and this computer was never quiet.

## Worth knowing

- Other cards' tests are slower while a merge runs. A builder's own near-tests run could then reach the ten minutes a command may run.
- Vitest is only partly held back: it is told to use fewer workers when its check starts, not after.
- A single test file run on its own takes no turn, as before.
- The full near-tests check ran past ten minutes here. I ran lint, types, format, unused code and import rules, plus the tests around the merge line, checks and shared turns, and they all passed. I did not run the rest.
