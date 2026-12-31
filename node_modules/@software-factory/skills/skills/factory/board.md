# Working through the board

The factory watches the board. What is in To do, Bolt builds, on the computer
where the factory is open with its builder switched on. The owner talks to the
factory only through the board: a card's comments and, in Review, the card.

## The steps of a card

1. **Build** ([build](../build/SKILL.md)): the whole card, its own way. Bolt
   first looks whether there is still something to do.
2. **Quick check**: the factory runs the tests near the change, types, lint and format.
   What is red goes back to Build.
3. **Mimic tries it** ([try-it](../try-it/SKILL.md)): somebody who didn't build it uses
   it, and writes the card's page, ticking what they saw.
4. **All tests**, then **Merge**: all tests run once, in the merge line, with the
   cards that wait there too. A card that works, with something ticked, merges by itself when
   Auto-merge is on, also with lines still open. Every other card waits in
   Review for a person.

A step ends with one word (`ready`, `nothing to do`, `works`, `broken`,
`needs you`) or with a question. Kobble reads that word, the ticks and the
question, nothing else. A question stays: `done` after `ask` is turned down.
Bolt's `ready` needs a change on the card's branch; said twice without one, the
card waits for a person.

## When a person is asked

Only when there is something to decide, something only a person can do (a key, a
login), the same thing went wrong three times, or Bolt used its sessions up.
The card waits in the bar above the board, and an answer sends it on. A wait
(a full disk, no internet, the AI's limit) is not a question: the card stays
in Building, says what it waits for and goes on by itself.

No planning happens here: what to build is thought through before it reaches
the board. A card in To do is the go-ahead.
