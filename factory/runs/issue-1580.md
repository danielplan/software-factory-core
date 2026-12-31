# The unreliable test `step.temp-removed`: not reproduced, nothing changed

You asked to see the failure happen before any fix. It did not happen, so no code or test is changed.

- [!] Make `step.temp-removed` fail
  - The whole test file, 32 times, four runs at once: `step.temp-removed` passed every time.
  - Only that case (a pretend card built by the real builder code), 333 times, six runs at once: passed every time.
  - The same, 255 times, at the computer's background priority so it runs slowed down, three at once: passed every time.
- [ ] The log of the run that failed (for card #1558): I found nothing about it on that card, so why it failed is not known.
- [ ] Doodle's guess (something earlier in the build fails once): not tried. Forcing a failure would show it can happen that way, not that it did.

**Also seen:** another case in the same file, `agent.leftovers`, failed 6 times in the 32 runs. I filed it as a card of its own.

**Where this was tried:** in the tests, which run the builder code with a pretend agent and board. No screen is involved.
