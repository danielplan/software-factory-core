# A merge now goes first, but the board hardly ever says so

While cards are being merged, their run of all tests gets the computer first. Nothing already running is stopped.

**Broken:** a card that is held back should say so on the board. In a real run of the builder the message showed for about 0.07 seconds, then the next line replaced it. You would almost never see it.

- [!] A card whose checks are held back says so on the board

  You see "Checking App: npm test" instead, so a slow card looks like any other.

  How to see it: start a merge, then let another card reach its checks. I ran the real builder, with stand-ins for the AI and the tests, while a merge was marked as going. The lines came in this order:

  1. "Running all tests now, before it is tried"
  2. "A card being merged goes first: these checks take longer until it is through"
  3. 70 ms later: "Checking App: npm test", which stayed until the checks ended

  What should happen: the message stays as long as the checks are held back, and goes away once the merge is through. Today, a merge that starts in the middle of a long check leaves the message up even after that merge has ended (read in the code, not run).

  The pictures Build made were taken by putting the message into the board's data, so they show only its look. The Board gallery in the demo also has no card in this state yet, and it needs one.

- [x] A waiting test or lint run says so in its output

  Both messages appeared in real runs, with a pretend merge mark:
  "Waiting: the lint of a card being merged gets the next turn." and "A card being merged goes first: these tests get a small share of this computer until it is through."
  A single test file, or a merge that starts after a file-by-file run has begun, gets no message.

- [~] The merge run finishes sooner while other cards run

  The figures are too spread to say how much sooner.

  Timed again here, as the code changed after Build timed it: 72 s with the change and 93 s without (medians of three), 23% less. The single pairs ran from 45% slower to 62% faster, on a very busy computer. Build had measured 45% less (22 s and 40 s). Both used 26 quick test files beside two other runs, not the full run.

- [ ] The time of each part of the full run, quiet and beside other cards

  The plan asked for this first. Only lint was timed by Build (296 s, on a busy computer), and this computer was never quiet.

## Worth knowing

- You get all this only after a release and upgrade.
- On a quiet computer the run is no shorter.
- While a merge runs, other cards' tests are slower.
