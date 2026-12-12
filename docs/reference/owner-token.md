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
token or another computer gets 403, as any page but the factory's does.
`GET` reads the same as the page reads. Preparing or sending a release
(`/api/releases…`, `/api/updates/prepare-release`) stays the page's: 403
even with the owner token.

## What the assistant presses most

| Request                                  | Body                          | What it does                                    |
| ---------------------------------------- | ----------------------------- | ----------------------------------------------- |
| `GET /api/kobble/explorations`           |                               | the explorations, with their state              |
| `POST /api/kobble/explorations`          | `title`, `idea` (optional)    | a new exploration, waiting: `{ exploration }`   |
| `POST /api/kobble/explorations/start`    | `id`                          | Doodle begins on it                             |
| `GET /api/kobble/exploration?id=<id>`    |                               | the exploration: its talk, board and hand-off   |
| `POST /api/kobble/explorations/say`      | `id`, `text`                  | the owner's words to Doodle                     |
| `POST /api/kobble/explorations/answer`   | `id`, `ask`, `picked`, `text` | a tap on one of Doodle's quick questions        |
| `POST /api/kobble/explorations/hand-off` | `id`                          | hand it off to the builder                      |
| `GET /api/state`                         |                               | the factory: the board, stuck cards, what is on |
| `POST /api/work/answer`                  | `number`, `text`              | the owner's answer on a stuck card              |

The page's own client (`packages/dashboard/src`) shows each button's body.

## Where it is

`packages/server/src/app/server.ts` (`byOwner`, `OWNER_ONLY`); the token in
`packages/server/src/app-token.ts`; the command in
`packages/server/src/top-commands.ts`.
