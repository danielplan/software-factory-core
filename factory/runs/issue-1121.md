# Kobble's own tests no longer fail by chance on a busy computer

Two faults in how the tests are set up made correct code turn red. Both are fixed. Nothing changes in the product itself, and nothing needs doing by hand. So there is nothing to click and no picture: I checked it by running the tests.

**What was wrong**

- **A stalled test gave up on its own server.** Node allows only 250 ms to connect to `localhost`. A busy computer can stall a test for longer, which then fails with `fetch failed` although the server is fine. Tests now allow 30 seconds.
- **A test that starts a second test run could wait too long.** The second run reserved ports of its own, and waited when other cards' tests held them all. It now uses the first run's ports.

**Tried**

- [x] A stalled connection no longer turns correct tests red
  I made every connection stall for 0.6 s in the Expert's, Testing page's and Start over test files. With the old waiting time, 10 of their 21 tests failed, among them the Expert's late point (#1095), "a plan Mimic cannot write says so" and the Start over button. With the fix, all 21 passed.
- [x] The two new tests catch the faults
  Without the fix both fail. With it they pass, as do the other tests in their files.
- [x] Test files running side by side still get different ports
  Sharing ports with a second run could have made all files share them. I ran three files at once and each got its own.
- [ ] The single test file tests (#1061, #1062) with the computer's ports full
  I did not fill the ports, because that would have held up other cards' tests. I saw only that the second run now uses the first run's ports, so it has nothing to wait for.

**Still unsure**

- The reports for the Testing page and Start over did not include the error. The stall fits them, but nothing proves it is what happened then.
- Node's own crash and the two reports that name no test are not fixed. The crash is no fault of a test, and the other two can't be traced.
