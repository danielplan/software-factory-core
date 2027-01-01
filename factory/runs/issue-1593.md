# The test of a command's memory and processor time holds on a busy Mac

There is nothing to see in the app. The test changed, and one part of the measuring was opened up so the test can use it. What the product measures and shows is as before.

## Why it failed (two causes, as Build found them)

1. **The test ended its own measuring.** The first time it asked for the result, the looking stopped. If that look had not seen everything yet, waiting longer could not help. The plan thought this part was already right; it was not.
2. **macOS shrinks memory nobody touches.** Build saw a 200 MB block left alone show as 36 MB after 2 s.

The test now notes every look itself, keeps using the memory it holds, and says what it saw when it gives up. As the plan chose, it asks for more than 100 MB of the 200 MB.

## Tried

- [x] It passes every time while all tests run beside it: 30 of 30

      The Mac was very busy (load up to about 76). The full run took longer than the 10 minutes I had, so I stopped it before it reached this test in its own turn. The 30 runs were all made beside it.

- [x] It passes alone, also many times in a row: 25 of 25 on a busy Mac

- [x] It passes when the computer answers slowly, where the old test fails

      I made the list of running programs arrive 1.5 s late, then undid that. The old test gave up after 98 s. The new one passed in 5 s.

- [x] It still fails if what the command started is not counted

      I broke the measuring on purpose, then undid it. The test failed and said it had only seen 2 MB.

## Good to know

- In my 30 runs beside all tests, the old test passed 30 times too. So the failure is rare without the slow answer. Build saw it once with nothing faked, on the 19th run.
- The product has the same limit: on a Mac short of memory, "What a check costs" can read too low. Build filed this as card #1609.
- The report of the first failure names no version, so it is not known which one failed.
