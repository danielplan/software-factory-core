# Card 991: the demo sets up a case to try with one command

[Card](https://github.com/danielplan/software-factory-core/issues/991) · the
agreed plan is on the card.

## Plan and checks

| Check                                                      | How                              |
| ---------------------------------------------------------- | -------------------------------- |
| Each case is made and is what it says                      | `demo-case.test.ts`              |
| Refuses outside a demo project, changes nothing            | `demo-case.test.ts`              |
| A failure halfway leaves nothing behind                    | `demo-case.test.ts`              |
| With no name or an unknown one, lists the cases            | `demo-case.test.ts`              |
| Agents run exactly this command; push and `gh` still refused | `agent-allowed.test.ts`        |
| Make, merge, clash and unfinished work in the running demo | by hand in the browser, below    |

## Reach

- Every demo made by `scripts/make-environment.ts` (the demo server,
  `npm run acme`) now has a third made-up product, `till`, and the kit
  `other-code`: it shows wherever Acme's products do. `examples/acme` is
  unchanged.
- Every agent that writes, in every project, may run `npm run demo:case`
  unjudged (`claude.ts`), as the plan says.
- A card made by a case is on the board, the card panel, Home and Merge like
  any card.

## Built

- `scripts/demo-case.ts` and `scripts/demo-case/`: the command, the cases, the
  mark of a demo project.
- Each card's code is in its own files in `till`, so cards don't collide.
  Commits are made in a temporary clone of the demo's code host and pushed
  in one atomic push; the card shows only when all of it is there.
- The mark is a file in the demo's `.git`, so a working copy or a real
  project never has it. The demo's starters add the address the demo answers
  at, so the command can have the board read at once.

## Seen in the running demo

- `ready-to-merge`, `clashes`, `unfinished-work` made, no command refused.
- Merge on a ready card: merged, the card in Done, main has the merge.
- Merge on the clashing card: back to To do with the ask to bring in main.
- The unfinished card: Held, built on this computer; its copy has one commit,
  one changed and one new file.
- Found there and fixed: the Factory page warned that no kit fits `till`.

## Found while trying

- A case that adds work to main leaves every card made before it behind: a
  ready card made before `clashes` went back to To do on Merge. Real branches
  do the same, so the command now says it.
- `/factory?card=N`, the address a card on this computer gets, does not open
  the card's panel. Not changed here.

## After main brought Merge on the spot (card 962)

- Merge no longer sends a card back to To do: it starts a merge job. No tests
  are recorded for a made card, so this is so for a ready one too.
- The test, the lesson and the command follow: the command no longer warns
  that a case which adds work to main sends earlier cards back.
- Tried in the running demo: Merge on a new ready card, with main already
  moved by a clashing case, ran the job and merged it. Merge on a clashing
  card was not tried again. What the journeys below say about Merge is from
  before.

## Feature check

### Journeys

1. **Ready to merge.** `npm run demo:case -- ready-to-merge` with the Factory
   page open: the card showed without a reload, Merge moved it to Done, and the
   demo's main has the merge. No console errors.
2. **Clashes.** Merge sent the card to To do with the ask to bring in main. The
   real builder found the two delivery times contradict and asked; the card
   then shows "Factory problem" in Stuck.
3. **Main moved on.** Merge sent it to To do; the builder checked and merged it.
4. **Unfinished work.** Held, on this computer, a commit not pushed and two
   files not committed. Resume: the real builder carried it to Review.
5. **Red tests.** A card in Review like a ready one; its test fails on its
   branch.
6. **The new allow rule**, with the real Claude Code, this branch's arguments
   and no judge, in a throwaway folder whose `demo:case` only prints: both forms
   ran, a chained `touch` (`&&`, `;`) was refused; without the rule the command
   was refused too.
7. **`npm run acme`**: the card was in the board's data at once; its page was
   not looked at.

Made in the demo project: cards #913 to #918 (and #57 in the acme demo, since
removed); #48 and #49 moved to Backlog. The builder is off again.

### After main brought Merge on the spot

- Ready to merge, main moved on and red tests: Merge ran the tests (fixing the
  red one) and merged each; the cards are in Done.
- Clashes: Merge settled what it could and asked on the card which delivery
  time wins (2 or 6 days).
- Unfinished work: Held, on this computer, one commit not pushed and two files
  not committed. Resume was not pressed again.
- Made in the demo project: cards #913 to #917. The builder stayed off.

### Later

- An open card panel still shows the Merge box and "Open" after the card is
  merged, until the page is reloaded (card 962's screen, not this card's).

- A clash the builder asks about shows the general "could not settle it" text
  and "Factory problem", not its own question (`builder/turn.ts`, not changed
  by this card).
- The allow rule trusts the name `demo:case` in every project: whatever a
  project's `package.json` puts there runs unjudged.
