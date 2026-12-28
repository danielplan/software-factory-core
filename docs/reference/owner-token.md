# The owner token

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: how does the owner's own assistant on this computer use the factory for them?

The owner's own assistant (a Claude Code session working for the owner,
outside the factory) presses the page's buttons with the owner token. Why:
[decision 0072](../decisions/0072-the-owners-assistant-presses-the-buttons.md).
Another program gets the [app API](app-api.md) and its app token instead.

```sh
software-factory owner-token          # the token; made the first time
software-factory owner-token --new    # a new one; the old one stops working
```

The command prints only the token, kept in `factory/settings/owner-token`,
readable by its owner only, which git never sees. Each request sends it:

```text
Authorization: Bearer <token>
```

With it, a `POST` under `/api/` from this computer (`localhost`,
`127.0.0.1`) is answered as if the page pressed it. The app token, a wrong
token or another computer gets 403, as every request does that is not from
the factory's page in a [connected
browser](features/everywhere/connected-browsers.md).
`GET` reads the same as the page reads. Preparing or sending a release
(`/api/releases…`, `/api/updates/prepare-release`) stays the page's: 403
even with the owner token.

## The command

In the project, `software-factory kobble …` does the presses an assistant
needs, with the owner token, and reads the answers out in lines
(`software-factory kobble help`): `explorations`, `explore <title> [--idea
<text>]` (a new exploration, and Doodle begins on it), `show <X-n> [--all]`,
`say <X-n> <text>`, `wait <X-n> [--seconds <n>]` (until Doodle has
answered), `hand-off <X-n>`, `board [--all]`, `answer <card> <text>` (on a
card the builder is stuck on) and `page` (a link that [lets a browser
in](features/everywhere/connected-browsers.md)). It finds the running factory by
`factory/settings/running.json`, which the factory writes once it listens
(its port and process) and removes when it stops; `--port` overrides it.

The `use-factory` skill, which every project gets with the others, tells the
project's coding agent when to use it: a change the owner asks for in a
chat goes through a card (the factory builds, never the chat), and through
an exploration only when something is unclear; then the agent passes
Doodle's questions on and hands off only on the owner's go.

## The buttons underneath

| Request                                  | Body                       | What it does                                  |
| ---------------------------------------- | -------------------------- | --------------------------------------------- |
| `POST /api/kobble/explorations`          | `title`, `idea` (optional) | a new open exploration: `{ exploration }`     |
| `POST /api/kobble/explorations/start`    | `id`                       | Doodle begins on it                           |
| `GET /api/kobble/exploration?id=<id>`    |                            | the exploration: its talk, board and hand-off |
| `POST /api/kobble/explorations/say`      | `id`, `text`               | the owner's words to Doodle                   |
| `POST /api/kobble/explorations/hand-off` | `id`                       | hand it off to the builder                    |
| `GET /api/kobble/factory`                |                            | the board, the builder, stuck cards           |
| `POST /api/work/answer`                  | `number`, `text`           | the owner's answer on a stuck card            |

The page's own client (`packages/dashboard/src`) shows every other button's
body.

## Where it is

`packages/server/src/app/presser.ts`; the command and the running record in
`packages/server/src/owner/`; the skill in `packages/skills/skills/use-factory/`; the token in
`packages/server/src/app-token.ts`; the command in
`packages/server/src/top-commands.ts`.
