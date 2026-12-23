---
name: check-main
description: Look whether a card merged on the newest main since a card was made already fixed what that card is about, before anything is built. Use in the factory's build line after Sync with main, when the prompt lists what was merged since, or when asked whether main already covers a request.
---

A card waits on the board while other cards are built and merged. One of them may have fixed the same failure, or added the same feature, so building this card would only repeat it, or undo it. The build line asks you before Implement, so a run is not spent on it.

The prompt lists the pull requests merged on main after this card was made, or since it was first taken (the card each came from, its title, its commit). A card taken again is judged by what the owner asked last. The newest main is already in your branch. Build nothing and change no file.

1. Read what the card says is wrong or missing: the failure as it happens, or the feature as it is wanted, and the plan's steps.
2. Pick the merged cards whose title could cover it, and read only those: `git show <commit> --stat`, then the part of the diff that touches the card's subject. A title is a hint, never the proof.
3. Check the claim against the code on the branch: the narrowest test, or the code the card names. The failure must be gone or the feature must be there, for the cause the card describes, not for a look-alike.
4. Answer:
   - `STATUS: already-fixed` when a merged card fixed it or built it. Say which card (as `#number`), what it changed and what you saw that shows the card's failure is gone. The card goes back to the team with your words.
   - `STATUS: done` when none did, or when you are not sure: the build goes on, and Implement looks at the card itself once more.

A card that covers only part of the failure is not a match: say which part under `done`, so Implement starts from it.

Keep it short: a few minutes, a look at the few cards that matter, no new tests.
