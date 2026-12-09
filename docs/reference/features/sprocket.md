# Sprocket

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does Sprocket, the guide at the bottom of every page, do and not do, and how do extensions plug into it?

## What it does

**Sprocket** is always there, at the bottom of every page ("Ask Sprocket
anything"). People ask it how Kobble works, where something is, what the
other kobolds are doing, or something about their own product, and they bring
it what they want done. It is their guide: it finds out what they want,
takes them to the right place, and hands the work on to the kobold whose job
it is. It does nothing alone
([decision 0010](../../decisions/0010-sprocket-is-the-guide.md)).
While Kobble is set up, the same bar is the setup coach's: it says what the
coach does, and opened it holds that conversation ([setup](setup.md)).

- **Taking people somewhere** needs no yes: `go_to` a page, or what is open
  in it (`#explore/X-3`). Every hand-off also takes them where that kobold
  works.
- **Handing work on** always does: Sprocket says back in a line what it will
  hand to whom, and hands it on once they agree, only once.
- **What is the team's to do** (a release, a setting, moving a card) they do
  on its page: Sprocket takes them there and says what to press.
- **Something Kobble cannot do**, which would be an extension, is handed on
  as an idea to explore; the builder then writes the team's own extension.
  Sprocket is the only way to ask for one.

It reads the project and changes no file, card, release or setting. It
answers in at most 60 words, in the team's language.

## What extensions plug in

Each installed extension with a kobold plugs its hand-offs into Sprocket
(the `support` plug), with a paragraph of what Sprocket should know about it
and the pages it may take people to. Sprocket hears a plug only while its
extension is installed; when the team wants what an uninstalled extension
would do, Sprocket says so and takes them to the Marketplace.

| Extension    | Hand-offs                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Explorations | `explore_with_doodle`, `add_exploration`, `tell_doodle`, `list_explorations`                                                            |
| Personas     | `add_persona`, `list_personas`                                                                                                          |
| Testing      | `start_test`                                                                                                                            |
| Signals      | `send_signal` (to the builder or Doodle), `list_new_signals`                                                                            |
| Factory      | `look_at_card` (the card, and on its branch the commits, changed files and run file), `answer_card` (the agreed answer on a stuck card) |
| Releases     | what Sprocket should know about releases                                                                                                |

A team's own extension can bring Sprocket a guide (`"agent": "support"`).

**New persona** and **New exploration** open Sprocket's conversation instead
of a form. A persona Sprocket proposes shows in the conversation as its own card,
the way Coval shows a change: a head ("Persona to add"), the persona exactly
as the Personas page will show it (kobold, first name, who they are and
where, about), and a strip with **Add** and **Change something** that, once
answered, says whether it was added. Sprocket writes it as a `persona` block
(name, place, about). A persona always has a made-up first name, never a
role; the place line says who they are and where (Startup founder · NOI
Techpark, Bolzano). **Ask Sprocket** on a stuck card opens the conversation about it.
The conversation lives while the factory runs; **New conversation** starts
again.

## Sprocket's window

The bar at the bottom of every page is a small "Ask anything" pill; a
click (or ⌘J) opens the window on a new question, where the person types. "Send feedback" in the sidebar and "Report this error" open the same
window, on the feedback post's talk: a wish or something wrong about Kobble
goes to [the feedback board](feedback-board.md).

The window's box is the same as in every chat with a kobold: pictures can
be pasted, dropped or chosen (kept in the factory's
`kobble/support-pictures/`, which git ignores, and Sprocket looks at them),
and the microphone starts a voice call with Sprocket.

A change to the product, small or large, Sprocket hands to Doodle at once,
and it is planned in the same window
([decision 0062](../../decisions/0062-a-change-is-planned-in-sprockets-window.md)):
Doodle joins, its chat and a strip for the plan show, and the window grows
wide to check the plan and hand it off. Doodle keeps the canvas in the
background as it would on the canvas page: **Open the canvas** opens the
exploration's page, with all of it there. The window shows that button
itself, with a row counting what Doodle drew; Doodle says what it drew but
never names the button, and once the team is on the canvas it hears so
with each turn (`ON_CANVAS` in `in-window.ts`), so the window's habit of
pointing there does not carry over. An extension draws
its work in the window through its page's `Dock` (`lib/page-module.ts`); the
explorations one is `extensions/explorations/dock.tsx`.

## Where it lives

| Part             | Where                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sprocket         | `packages/server/src/kobble/support.ts`, `packages/server/src/kobble/support-tools.ts`                                                                              |
| Its plug         | `packages/server/src/kobble/support-plug.ts`; each extension's `support.ts`                                                                                         |
| Its guide        | `packages/skills/guides/support-kobold.md`                                                                                                                          |
| The window       | `packages/dashboard/src/features/support/`                                                                                                                          |
| The bar          | `packages/dashboard/src/components/layout/sprocket-dock.tsx`, shared with setup                                                                                     |
| A persona's card | `packages/dashboard/src/components/layout/persona-card.tsx`, `packages/dashboard/src/components/persona-tile.tsx`, `packages/dashboard/src/lib/persona-proposal.ts` |

The routes: `GET /api/kobble/support`, `POST /api/kobble/support`, `/new`,
`/stop`.

## Checked and not checked

Checked by tests: the plug (only installed extensions are heard, removing
one takes its hand-offs away), the tools and hand-offs, the card look, a proposed persona's block
(`support-plug.test.ts`, `support-tools.test.ts`, `card-look.test.ts`,
`persona-proposal.test.ts`).
Not checked by a test: how well Sprocket routes in a real conversation.
