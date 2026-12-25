# The sidebar

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what is in the sidebar, and how does a working kobold show there?

## What it does

The sidebar is the way around Kobble, the same while it is set up and after.
From the top: the company's logo or the kobold and the project's name, the
project picker ([projects](projects.md)), Home and System, then the work
(Signals, Explorations, Factory, Releases), the customers (Personas) and the
team's own pages. At the bottom are the kobolds' faces (one row under a thin
line), the update row (only when updates need the owner), Send feedback,
Marketplace and Settings; that foot stays pinned while the rest scrolls. On a
phone the sidebar is a bar along the top whose menu opens the same list.

The open page is marked with `--sidebar-active`, its icon in the text colour,
and a count waiting beside a page is a soft wash. The icons of the work stages
have their colours (`--understand`, `--explore`, `--build`).

A working kobold is in full colour with a small still green dot at the top right
of its face, in the row and on its page's row; a resting one is a little faded,
without a dot. Neither the face nor the dot moves; only a short fade shows a
kobold starting or stopping.
While setting up, the steps are the sidebar's rows ([setup](setup.md)).

## Where it lives

`packages/dashboard/src/components/layout/` (`sidebar.tsx`, `factory-nav.tsx`,
`page-kobold.tsx`) and `components/meet/kobold-group.tsx`; the dot is
`components/work-dot.tsx`.
