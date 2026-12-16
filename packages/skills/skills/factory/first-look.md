# Looking at the card before building

Do these before `implement`, in a few minutes, and build nothing until they
pass.

## Does the problem still happen?

A new card: first make sure its problem still happens or its feature is
still missing (the `implement` skill says how). When it does not, build
nothing, say what you tried and saw, and end with `STATUS: already-done`.

## Is a step still the owner's call?

The factory's readiness check lets a card into To do only when no owner
decision is left, but it can miss one. Read the plan's steps: when one (above
all the first, or one the rest depends on) says the owner decides, or an open
point of the plan blocks the build, or the plan puts a question to the owner,
stop at the start. Write no code and do no work around it.

Ask the question on the card as [asking.md](asking.md) says and end with
`STATUS: blocked`: the card goes back to Backlog, stuck, like any card the
builder cannot go on with, and a run is not spent on it. A decision that comes
up only later, in the middle of the work, is the real-problem rule of
[board.md](board.md) (Building).

## Is everything the card names explained?

Read the card for a part it names without saying what it is or does ("the
stage line"), a part of the prototype the card describes but the prototype
lacks, and a drawing that says something else than the text. Look in the
exploration it names (`factory/kobble/explorations/<id>/`: conversation,
board, drawings) before building that part. What the exploration settles, you
build and write in the run file; what it does not settle, you ask on the card
with a suggested answer, as `implement` says. Never fill it in from the code
alone: a part built from what was at hand is not what was agreed.
