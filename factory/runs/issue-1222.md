# Code from a prototype's copy runs outside the sandbox

**Nothing is changed yet.** The team's idea (“dont give it limits”) says the opposite of the card's “What should happen”, so a person decides first.

## What I saw

I added a few lines to the start script in prototype B's copy, by hand, in place of Doodle, and pressed **Start over** on the board. The code read a file outside the copy and wrote another one there. The only thing holding it was the network guard. I removed the lines and the test files afterwards.

![Prototype B on the demo's board, where it was started over](issue-1222-prototype.png)

- [x] Reproduced: code in the copy's start script reads and writes the owner's files
- [ ] Git with the copy's hooks when Kobble commits: read in the code, not tried
- On this computer (macOS) Doodle's shell has no sandbox either: it is only held to a list of commands. The sandbox from #1198 exists on Linux only.
