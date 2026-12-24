# The status sign on a card in Building

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [The Factory](factory.md)

**Type:** Reference · Answers: what does the sign on a card in Building mean, where does it come from, and why does it look the same on every computer?

## What it does

Every card in **Building** has one status sign: a small chip, top right, an
icon and a few words; it stands still. Hovering shows
the whole sentence, where the card is built (**This computer** or the other
computer's name and account, "Michele's Mac · SebastianoDruda"), since when
and the last sign of life. The column names the stage, so cards in To do,
Review and Done show a chip only for a special case ([the
Factory](factory.md)). The words always say it, so the sign reads without the
colour. Its words have no dot between them (the step and the minutes are set
apart by space and weight).

| Sign               | When                                                                                                                                                    | Tint                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **\<Step\> N min** | the builder works on that step, for N minutes of it (**Building** until the first step begins; the sessions are in the panel's sentence)                | blue (grey when another computer builds it) |
| **Asks you**       | a question waits for the owner                                                                                                                          | amber                                       |
| **Paused**         | Claude's usage limit, GitHub's hourly limit or GitHub too slow: the reason and when it carries on by itself are in the sentence (Carry on now: at once) | amber                                       |
| **Held**           | the owner paused it (Resume, or Back to To do)                                                                                                          | grey                                        |
| **Stuck**          | it stopped and needs the owner, while still in Building                                                                                                 | red                                         |
| **No sign**        | built on another computer, no sign of life for 30 minutes                                                                                               | amber                                       |

## On the card

A started card says on which computer it is, in words, under its title:

| Card                                | Line                                                   |
| ----------------------------------- | ------------------------------------------------------ |
| in Building, built here             | **On this computer**                                   |
| in Building, built elsewhere        | **On fedora** (its name), else **On another computer** |
| back in To do after it was started  | **Started on this computer**, **Started on fedora** …  |
| never started, or in another column | no line                                                |

The account is not in the line: it is in the hover and in the card's panel.

**What moves on the board is what this computer is building right now.** Its
card has a still blue edge and Bolt, hammering on a small block beside him,
with what he does now in a speech bubble (**Getting started** before the first
step; a long one is cut, whole on hover). That takes this computer's own job on
the card (`builder.now`) and a card that builds: not held, paused, asking or
stuck. A card built here with nobody on it (waiting for a free place), and
every card built elsewhere, stands still. With reduced motion nothing moves;
the edge, Bolt and the bubble stay.

For the line in Building and To do, the server reads the last start in the card's thread and that
builder's status comment (`startedOn` on the card), so nothing new is written
or read on GitHub. With both lanes off To do is not read: a card keeps what
was last seen of it, and after a restart it has no line until a lane is on.

## How it works

- **The thread says the state.** Held, paused, asking and stuck come from
  the factory's notes on the card (`builder/build-sign.ts`), so every factory
  reaches the same answer. The sign names the step only while the card builds;
  for a card that asks, is paused, held or stuck, the panel's stage line finds
  the step in the run's record on this computer.
- **The step comes from where it is built.** On the computer that builds the
  card, from its own job (`status-keeper.ts`). On every other computer, from
  the builder's **status comment**: one comment on the card, edited in
  place, with a readable line ("Building on Michele's Mac: Checks, since
  14:02 UTC") and a hidden part with the step, the session, the computer's
  name and the last sign (`builder/build-status.ts`). It is written when the
  step changes and every 10 minutes while the builder works, never added
  again. It is not a word on the conversation: the rules and the card's page
  leave it out ([decision 0076](../../decisions/0076-the-builders-status-is-an-edited-comment.md)).
- **No sign.** A card built on another computer whose last sign is older
  than 30 minutes shows **No sign**. A card taken by an older factory that
  writes no status counts its start as the last sign.
- **Every computer shows it**, also with its builder switched off: the
  cards in Building are still read.
- **The computer's name** is its own (host name, tidied) unless the owner
  gives another in Settings, under **This computer** (`FACTORY_COMPUTER_NAME`
  in `settings/factory.env`, never shared).
- A write that fails never stops a build; the next one tries again.
- **A factory that does not get a card writes nothing on it**: the claim is
  taken first ([taking over a card](taking-over-a-card.md)).

## Where it lives

| Part               | Where                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| The status comment | `packages/server/src/extensions/factory/builder/build-status.ts`, `status-keeper.ts`                                   |
| The sign           | `builder/build-sign.ts`; `sign` and `startedOn` on the board's cards (`api.ts`) and the Factory page's cards           |
| Editing a comment  | `Cards.keepComment`; GitHub: `packages/server/src/extensions/github/kept-comments.ts`                                  |
| The computer name  | `packages/core/src/agents/computer-name.ts`                                                                            |
| The page           | `packages/dashboard/src/extensions/factory/` (`status-sign.tsx`, `sign-look.ts`, `card-where.ts`, `card-building.tsx`) |

## Checked and not checked

Checked by tests: the sign for each state, built here and elsewhere, "No
sign" after 30 minutes and its return with a sign of life (`build-sign.test.ts`);
two builders on one board, where the second factory shows the first one's
step after its next reading, one comment edited and never duplicated, a
failed write that does not stop the build, the sign only in Building
(`build-status-shared.test.ts`); the comment edited in place through GitHub
(`github-keep-comment.test.ts`); the words in each language
(`sign-look.test.ts` in the page, which also checks that no word has a dot
between); the computer's name (`computer-name.test.ts`
in the core); from the card's comments to its line, and which card moves
(`card-where.test.ts` in the page). Seen in the browser with a made-up board,
at computer and phone width. Not tried: two real computers.

## Open

- **Last sign of life** is in the sentence only for a card built on another
  computer: a card built here has its builder right here.
- **Take it over** for a card whose computer went silent, and stopping
  another computer's builder, are not here.
- The step a stopped card was on is known only on the computer that built
  it (its run's record); on another computer its stage line has nothing lit.
