# The app API

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: how does another program on this computer put work on the board, report a signal and hear what happens?

Another program on the same computer (an app that works beside the factory)
reaches the factory through the API under `/api/app/`. It does only what
the plugs and the `tasks` slot offer: cards on the connected board and the
signals. Why a token and not the page's header:
[decision 0019](../decisions/0019-another-program-uses-the-app-token.md).

## The token

```sh
software-factory app-token          # the token; made the first time
software-factory app-token --new    # a new one; the old one stops working
```

The command prints only the token. It is kept in
`factory/settings/app-token`, readable by its owner only, which git never
sees ([the factory folder](factory-folder.md)). Every request sends it:

```text
Authorization: Bearer <token>
```

The API answers only this computer, by its own name (`localhost`,
`127.0.0.1`): another device on the network gets 403 even with the token.
Without the token, or with a wrong one, every request gets 401. The page's
header does not open it.

## Requests

| Request                      | Body                                                                                         | Answer                                                            |
| ---------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `GET cards`                  |                                                                                              | `{ cards, read, problem }`: the board as the builder last read it |
| `GET cards/<number>`         |                                                                                              | one card, with `question` (below)                                 |
| `POST cards/<number>/answer` | `text`                                                                                       | `{ answered }`: the owner's answer on a stuck card                |
| `POST cards`                 | `title`, `body` (optional), `stage` (`backlog`, the default, or `todo`), `labels` (optional) | `{ number, title, url, stage, labels }`                           |
| `GET signals`                |                                                                                              | `{ signals }`, in the order of their ids                          |
| `GET signals/<id>`           |                                                                                              | one signal                                                        |
| `POST signals`               | `type`, `text`, `source` (optional), `sourceId`, `customer`, `version` (optional)            | the signal as kept, with its id                                   |
| `GET events`                 |                                                                                              | the stream (below)                                                |

Each path starts with `/api/app/`. A card is the board's card as the Factory
page shows it, with `working`: whether the builder is at work on it now. A
card put in To do is the go-ahead to build it
([decision 0002](../decisions/0002-no-planning-stage.md)).

A card read alone also has `question`: when the builder got stuck on it, what
it asks the owner, as the Factory page shows it (`text`, the question in
`ask` when the builder wrote one, `note`, `since`); else `null`. A program
that runs the factory headless puts that question to its owner and sends
the answer with `POST cards/<number>/answer`; the builder carries on with it
as with an answer on the Factory page. A card the builder is not stuck on
is refused (409).

A new card can carry `labels`: up to 20 texts of 1 to 50 characters, each
kept once. The build line a card walks is one of them (`line: short`, the
team's lines in `factory/lines.json`,
[the Factory](features/factory.md)). A labelled card is made in Backlog,
labelled, and only then moved to To do, so the builder never takes it up
without them. GitHub makes a label it lacks (grey); a board that can't carry
labels refuses the card (409) instead of dropping them. A card read back
has its `labels`.

A signal's `type` is one of `bug`, `request`, `feedback`, `idea`,
`question`. Its `source` is `app` (what the program's users said), `usage`
(what the program ran into while it was used, the default) or `errors` (a
failure). `sourceId` is the program's own id for it. A new signal goes
through the same "already" check as any other.

Answers are JSON. A body that says too little or something unknown gets
400 with what is wrong, something that is not there 404, something the
factory cannot do now (the Factory or Signals off, no board connected) 409,
always with `{ error }` in words.

## The stream

`GET events` is a stream of server-sent events. It tells only what happens
after the program began listening:

```text
event: card
data: {"number":12,"title":"Add a reminder","what":"started"}

event: signal
data: {"id":"S-0042","type":"request","source":"usage","text":"…"}
```

A card's `what` is `started` (the builder began on it), `review-ready` (it
reached Review), `merged` (its pull request was merged), `reverted`
(deprecated, to be removed in a later release: never sent now,
[decision 0113](../decisions/0113-the-drawn-line-is-the-whole-logic.md)), `stuck` (the
builder got stuck on it) or `done` (it reached Done). The factory looks
whenever its state changes, so a card's step is told once the builder or
the board's next read shows it. What the builder writes line by line goes
to the factory's own page only (its `activity` events); it is not a card's
step and is not told here.

## Where it is

`packages/server/src/app/app-api.ts` and `app-events.ts`; the token in
`packages/server/src/app-token.ts`; the command in
`packages/server/src/top-commands.ts`.
