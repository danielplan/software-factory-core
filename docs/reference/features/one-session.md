# One session at a time

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what keeps two sessions from working on the same card and its folder, and when does a card end without one?

## A second Kobble on a project

A project has one Kobble. A second one does not start on it and says
**“Kobble is already running on this project, at …”** with the address to
open: in the terminal when `software-factory` is run in the project, and on
the project's entry when a Kobble that serves several projects meets one
that another serves.

The running Kobble notes itself in `factory/settings/running.json`
(`packages/server/src/owner/running.ts`). It counts only while its process is
there and its port answers, so what a crash left behind holds nobody back.

## One job per card on a computer

A card has one factory, by its claim where the code lives, and a folder of its
own ([taking over a card](taking-over-a-card.md)). Two Kobbles on one computer
share that claim, for example while an old one is closing. So a job also
claims its card here (`builder/job-claims.ts`: a file each in `claims/`, in
the copies' folder), and holds it for the whole job: every agent session (the
Try it too), the checks and saving the work. While it is held, no other
Kobble here takes the card's folder away. Trying a bug out claims its copy the
same way.

- The next job **waits**, and its activity line says what for. Once it has
  the claim, it gives it back and the board is read again, so it starts from
  what the card says then.
- A claim whose process is gone, or that was not touched for ten minutes, is
  taken over. Programs still running in the card's folder are stopped first.
- A Kobble older than these claims does not see them.

## A card with nothing left to build

Before a card is taken from To do with no new word from the owner, it goes to
**Done** without a session when its pull request is merged, or when it was
built before and all the work on its branch is on main: merged through
another branch, squashed or picked (`core/src/copies/on-main.ts`). Work that
was reverted does not count, nor does a branch that never had work of its own.

A card taken again, whose problem a later change may have fixed, is looked at
by Build first: it says `nothing to do` and the card goes to Done.
