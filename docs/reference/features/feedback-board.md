# The feedback board

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does a team send a wish or a bug to the people who make Kobble, and how do the makers hear it?

## What it does

Every factory can send a wish or a bug to the people who make the core, with
nothing to host. Posts land as issues on the core's own public repository,
the one in `RELEASE_SOURCE`; the team's code stays private. The board reaches
it through the code host that source names (`kobbleHome`, its `issues` and
`signedIn`): today GitHub, with the person's own sign-in, the GitHub CLI's.

In Sprocket's window, a wish or something wrong is told in words. A short
script in the browser, not a model, asks one or two questions, offers a 👍 on
a similar post, and writes the post live in a card: title, what happened, and
what goes along (version, page, the errors the factory caught). What looks
like the team's data (repositories, quoted titles, names) is marked, and the
person can take it out before one **Send**. Nothing leaves the computer
before Send.

[Retrospectives](retrospectives.md), when installed, posts the factory's
own problems here as bugs by themselves, in general words only, never the
team's names, paths or trace lines.

**Sprocket** also sends to the board, with `send_to_kobble` (a kind, a
title, what Kobble did and what was expected): on its own when it finds
something wrong with Kobble itself while helping, in one line with the
post's link, and when someone asks it to. Only Kobble's own problems go
here; a problem with the product the team builds stays a signal. The route
`POST /api/feedback/report` takes the words out that are the team's (names,
paths, emails, addresses, keys, quoted code: `team-words.ts`), reads the
board, and gives a 👍 to an open post whose title says the same
(`report.ts`) instead of making a second one. Where the team switched
sending off on the Retrospectives page, Sprocket asks first.

**The builder** sends one too, when a build stops on a problem with Kobble
itself ([stuck cards](stuck-cards.md#how-a-step-ends)): the same
words check and 👍, only while the switch is on (`sender.ts`, read through
the `kobbleSending` plug Retrospectives offers).

A post is an issue whose last line is `Sent with Kobble feedback · bug` (or
`· wish`). GitHub drops the labels of someone who may not change the
repository, so that line carries the kind, and it is how the board tells
posts from the core's other issues: the board reads only issues with it,
through GitHub's search. Where it stands
comes from the issue: no label yet is **sent**, the label `seen` or
`planned`, and a closed issue is **done**. What a person sent is kept in
`factory/settings/feedback-sent.json`, never in git.

## In a trial

A Kobble that runs only to be tried never reaches the real board: the demo
server, prototypes of Kobble and a Kobble started in a working copy. Their
board is made up, kept on this computer in
`factory/settings/trial-board.json`. Sending, the 👍 and following a post work
as for a real person, under the name `trial`, and the board's links stay on
the page. When that file cannot be read or written, sending is refused; it
never goes to the real board instead. The real board is not read either, so
only what was sent in the trial shows there.

The program that starts such a Kobble says so with `KOBBLE_TRIAL=1`
(`scripts/kobble-demo-server.mjs`, `scripts/kobble-prototype.mjs`, the
builder's and Try it's copies); no setting of a factory can. It covers what
Kobble sends, not an agent running a host's own tools, and reading Kobble's
releases for updates stays as it is. A prototype of a Kobble made before the
made-up board gets a GitHub sign-in that cannot work, so sending there is
refused.

## In the makers' factory

In the factory that reads the board (`FACTORY_FEEDBACK_READS=yes` in
`factory/team.env`), every open post that is not the person's own arrives
as a signal with the source `feedback`, once, every thirty minutes and at
start. A kobold matches each new one to the persona it fits best, with a
short reason, or leaves it with none. On the Signals page they are ordinary
signals in the one list, with no extras of their own.

## Where it lives

| Part             | Where                                                                                                                                                                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The server       | `packages/server/src/feedback/`: `board.ts`, `routes.ts`, `report.ts` (what Sprocket and the builder send), `sender.ts`, `team-words.ts`, `trial-board.ts` (the made-up board of a trial), `arrivals.ts` (posts as signals, through Signals' plug) |
| The window       | `packages/dashboard/src/features/support/`: `tell-kobold.ts`, `factory-errors.ts`                                                                                                                                                                  |
| The page's reads | `packages/dashboard/src/api/feedback-board.ts`                                                                                                                                                                                                     |

The routes: `GET /api/feedback`, `POST /api/feedback/send`,
`POST /api/feedback/thumb`, `POST /api/feedback/report`, `POST /api/feedback/persona`.

## Checked and not checked

Checked by tests: posts, thumbs, where each stands, arrivals as signals
(`feedback.test.ts`), that a trial sends every way without asking the real
host (`trial-board.test.ts`), Sprocket's report: the post, a 👍 for the same one, what is the team's taken out, asking first when sending is off (`support-kobble.test.ts`). The board runs no host's tools itself
([decision 0032](../../decisions/0032-setup-plug-and-code-host-only.md));
GitHub's issues are `packages/server/src/extensions/github/issues.ts`.
