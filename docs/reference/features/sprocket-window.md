# Sprocket's window

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does the window of Sprocket, the guide at the bottom of every page, open and work: pictures, voice, and planning a change with Doodle in it?

## What it does

The bar at the bottom of every page is a small "Ask anything" pill; a
click (or ⌘J) opens the window on a new question, where the person types. The
face in it is a button of its own, beside the one that asks (a button never
holds another): it opens "Your kobolds". "Send feedback" in the sidebar and "Report this error" open the same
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

An exploration a page starts (**New exploration**, **Explore** on a signal,
**Talk it through** on a waiting idea) joins the window the same way, but
as a chat only: the window opens at its bigger size over the page the team
is on, with no canvas (`joinExploration` in `lib/join-exploration.ts`; the
window hears it in `useJoined`). The dock marks it as planned in the window
(`POST /api/kobble/explorations/in-window`, so Doodle hears where the team
is and takes its first look when there is an idea) and goes to the canvas
page the first time a drawing, a choice or a prototype is on the board
(`jumpsToCanvas` in `dock-jump.ts`). One reopened with things already on its
board stays in the window, and so does one Sprocket handed over, with its
button to open the canvas at any time.

[Sprocket](sprocket.md) says what the guide does and what plugs into it.
