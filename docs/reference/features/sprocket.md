# Sprocket

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does Sprocket, the guide at the bottom of every page, do and not do, and how do extensions plug into it?

## What it does

**Sprocket** is always there, at the bottom of every page ("Ask Sprocket
anything"). People ask it how Kobble works, where something is, what the
other kobolds are doing, or something about their own product, and they bring
it what they want done. It is their guide: it finds out what they want,
takes them to the right place, and hands the work on to the kobold whose job
it is ([decision 0010](../../decisions/0010-sprocket-is-the-guide.md)).
When something is stuck it finds out why and presses the page's buttons
for the team ([decision 0073](../../decisions/0073-sprocket-presses-the-buttons.md)).
While Kobble is set up, the same bar is the setup coach's: it says what the
coach does, and opened it holds that conversation ([setup](setup.md)).

- **Taking people somewhere** needs no yes: `go_to` a page, or what is open
  in it (`/planning/X-3`). Every hand-off also takes them where that kobold
  works.
- **Handing work on** always does: Sprocket says back in a line what it will
  hand to whom, and hands it on once they agree, only once.
- **Finding out** needs no yes: `factory_health` (the Kobble it runs
  against the one installed, the parts, the board, the builder, stuck
  cards, questions, updates) and `look_at_card`.
- **Pressing a button for them**: the same route the page's button calls,
  with its checks (`kobble/support-buttons.ts`). One easy to undo (pause,
  resume, read the board again, start a part, look for updates) is pressed
  as Sprocket says it; one hard to undo or seen outside Kobble (close,
  merge, take back, back to To do, ask for a change, stop a part, update) only after a yes to the exact action, one yes per press. A yes to
  merge is the owner's Merge click.
- **What is wrong with Kobble itself** goes to Kobble's own repository, as
  a post on [the feedback board](feedback-board.md): `send_to_kobble`,
  never a signal (signals are about the product the team builds). Sprocket
  sends it on its own when it finds it while helping, and when asked, and
  says so in one line with the link; a post that says the same gets a 👍
  instead. The team's names, paths and secrets are taken out first. Where
  the team switched Kobble's problems off (Settings, Looking back), it asks
  first.
- **A release and a setting** stay the team's to do on their page:
  Sprocket takes them there and says what to press.
- **Something Kobble cannot do**, which would be an extension, is handed on
  as an idea to explore; the builder then writes the team's own extension.
  Sprocket is the only way to ask for one.

It reads the project and changes no file: what it changes, it changes by
pressing a button its tools give it. Its shell is for reading.

## Its files

`packages/skills/sprocket/`: `SKILL.md` (who it is and what it never does),
`tools.md` (what Kobble does itself) and `docs/our-way.md`. A project's
`factory/sprocket/` replaces a file of the same name and adds new ones; an
upgrade never touches it. The pages and the installed extensions it is told
about come from the running app (`kobble/support-places.ts`), under the
addresses people see (`/explorations`, `/factory`, `/marketplace`), and it may
go to those. What a team's own extension can do it reads in the factory
skill's `extensions.md`.

## Kobble's own buttons

| Tool               | The page's button          |
| ------------------ | -------------------------- |
| `restart_part`     | System › Restart           |
| `start_part`       | System › Start             |
| `stop_part`        | System › Stop (asks first) |
| `start_everything` | System › Start all         |
| `look_for_updates` | Look for updates           |
| `update_now`       | Update now (asks first)    |

## What extensions plug in

Each installed extension with a kobold plugs its hand-offs into Sprocket
(the `support` plug), with a paragraph of what Sprocket should know about it,
the pages it may take people to, and the buttons of its page Sprocket may
press (`buttons`). Sprocket hears a plug only while its
extension is installed; when the team wants what an uninstalled extension
would do, Sprocket says so and takes them to the Marketplace.

| Extension    | Hand-offs                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Explorations | `explore_with_doodle`, `add_exploration`, `tell_doodle`, `list_explorations`                                                                                                                                                                                                                                                                                                                                                         |
| Personas     | `add_persona`, `list_personas`                                                                                                                                                                                                                                                                                                                                                                                                       |
| Testing      | `start_test`                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Signals      | `send_signal` (to the builder or Doodle), `list_new_signals`; buttons `dismiss_signal`, `sort_signals`                                                                                                                                                                                                                                                                                                                               |
| Factory      | `look_at_card` (the card, and on its branch the commits, changed files and run file), `answer_card` (the agreed answer on a stuck card); `move_card`, `clear_stuck_mark`, `comment_on_card` where the board and the tracker disagree; buttons `pause_card`, `resume_card`, `back_to_todo`, `take_back_card`, `close_card`, `merge_card`, `resolve_conflict`, `ask_for_change`, `set_card_type`, `read_board_again`, `switch_builder` |
| Releases     | what Sprocket should know about shipping                                                                                                                                                                                                                                                                                                                                                                                             |

A team's own extension can bring Sprocket a guide (`"agent": "support"`).

**New persona** and **New exploration** open Sprocket's conversation instead
of a form. A persona Sprocket proposes shows in the conversation as its own card,
the way Coval shows a change: a head ("Persona to add"), the persona exactly
as the Testing page will show it (kobold, first name, who they are and
where, about), and a strip with **Add** and **Change something** that, once
answered, says whether it was added. Sprocket writes it as a `persona` block
(name, place, about). A persona always has a made-up first name, never a
role; the place line says who they are and where (Startup founder · NOI
Techpark, Bolzano). A signal it made and a card it paused show as a small
card too ([action cards](sprocket-cards.md)). **Ask Sprocket** on a stuck card opens the conversation about it.
The conversation lives while the factory runs; **New conversation** starts
again.

## Sprocket's window

A pill at the bottom of every page (or ⌘J) opens the window; pictures, the
microphone and planning a change with Doodle in it are on
[Sprocket's window](sprocket-window.md).

## Where it lives

| Part             | Where                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sprocket         | `packages/server/src/kobble/support.ts`, `packages/server/src/kobble/support-tools.ts`, `support-health.ts`, `support-buttons.ts`, `support-kobble.ts`              |
| Its plug         | `packages/server/src/kobble/support-plug.ts`; each extension's `support.ts`                                                                                         |
| Its files        | `packages/skills/sprocket/`, `packages/server/src/kobble/support-places.ts`                                                                                         |
| The window       | `packages/dashboard/src/features/support/`                                                                                                                          |
| The bar          | `packages/dashboard/src/components/layout/sprocket-dock.tsx`, shared with setup                                                                                     |
| A persona's card | `packages/dashboard/src/components/layout/persona-card.tsx`, `packages/dashboard/src/components/persona-tile.tsx`, `packages/dashboard/src/lib/persona-proposal.ts` |

The routes: `GET /api/kobble/support`, `POST /api/kobble/support`, `/new`,
`/stop`.

## Checked and not checked

Checked by tests: the plug (only installed extensions are heard, removing
one takes its hand-offs and buttons away), the tools and hand-offs, a
button pressing the page's route and saying its refusal, `factory_health`, the card look, a proposed persona's block
(`support-plug.test.ts`, `support-tools.test.ts`, `card-look.test.ts`,
`persona-proposal.test.ts`).
Not checked by a test: how well Sprocket routes in a real conversation.
