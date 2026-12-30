# The unreliable board test: the failure could not be made to happen

Nothing is changed. As you asked, I stopped without guessing a fix.

The test never failed on its own, and the real board did follow Bolt. The message from card #1501's failure is gone with its copy, and Kobble's log does not have it.

- [!] Make the failure happen as it did

  - 150 runs, six at a time, on a computer that was already busy: all passed.
  - Alone, with this test's processor share cut to 40%, 15% and 6%: all passed (at 6% it took 11 s).
  - One run of all tests (3613, none failed): this test took 1.6 s. Its limit is 90 s.
- [x] The running product follows Bolt without a press

  On Kobble's page in the demo project, with a stand-in for the agent (no AI used) and without pressing "Read it again": a new card went from To do to Building, showed each step, and ended in Review. For about a second it said "Building" while still under To do.
- [~] Doodle's two causes, forced with a stand-in `git`

  Both can make the test fail. This does not show that either one did on #1501.

  - `git` fails its first version check: fails in 1 s with "never seen in Building while built".
  - `git` takes 4 s on every call: fails after 2 minutes with "The work did not settle."

## Good to know

- I find the slow-computer cause unlikely: the test would have to run about 50 times slower than it did during a full run.
- Card #1501's full run and the second run of this file took about 4 minutes together. That also points away from a long wait, though it does not rule it out.
- I did not try all tests more than once.
