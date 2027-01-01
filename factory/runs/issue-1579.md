# The test about a part already running elsewhere no longer gives up on a busy computer

Only tests changed. The launcher behaves as before, and Kobble's pages and products look and work the same, so there is no picture.

**You asked to see it happen first.** The builder did, before any change, with real programs and the real `lsof` while this computer was very busy (load about 75): it failed 2 times in 5. It happened in the test run, not in Kobble's page. I saw it again with a slow stand-in for `lsof` (the tool that tells which program holds a port).

**What changed:** the launcher's tests now wait up to 90 seconds instead of about 2 to 5, and go on as soon as the thing has happened. The test also waits until the part shows as running before it asks to start it.

- [x] With a slow `lsof` the old test fails and the new one passes

  With `lsof` held back 3 seconds, the old test stopped with "waited too long" at line 184. The new one passed, in 40 seconds.

- [x] The new test passes time after time on a busy computer

  15 runs in a row passed while the computer was busy (load between 12 and 44), each in under 4 seconds. The builder saw 26 in a row pass under heavier load.

- [x] The other launcher tests in the same file still pass

  All 8 passed.

- [x] It still checks that the part shows as running, is not started twice and is not stopped

  Read in the change: no check was removed.

- [ ] All tests together still pass

  I did not run them. The factory runs them all before the merge.

**One limit:** on a computer far busier still, the whole test could run past the 120 seconds at which the full run stops a test. The builder's slowest passing runs took 93 seconds, with the test deliberately held back.
