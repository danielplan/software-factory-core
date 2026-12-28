# Run the factory on a Linux server

[Knowledge base](../index.md) · [How-to guides](index.md)

**Type:** How-to · Answers: how does a team build on a server that runs day and night, while it explores on its own computers?

A team can explore on its own computers and leave the building to a server.
Both factories watch the same board: a hand-off puts its card in To do, the
server's builder takes it from there, and the prototype's branch is on the
code host already. Only one factory builds a card ([taking over a
card](../reference/features/factory/cards/taking-over-a-card.md)). On the server the factory
runs as a systemd user service: it starts with the server, again whenever it
stops, and answers only on the server itself.

## Steps

1. **A user of its own** on the server, without sudo: the factory's agents
   run commands with its rights.
2. **Clone the project** there, with its factory set up already (once with
   the page, on any computer), and run `npm ci` and the project's own setup
   (its databases, its `.env` files).
3. **Install the service**, in the project:

   ```sh
   npx software-factory server install [--port 4300]
   ```

   It first checks what the server needs: systemd, Node 24, git, the GitHub
   CLI signed in, Claude Code signed in, Chromium for the builder's browser
   and the project's packages. It says what to do for each one missing and
   installs nothing until all are there. Then it writes the service and its
   environment file (PATH, and the logins given as tokens:
   `CLAUDE_CODE_OAUTH_TOKEN`, `ANTHROPIC_API_KEY`, `GH_TOKEN`, …), readable
   by the user only, and starts it. Run again, it writes both anew and
   restarts the factory.

4. **Starting with the server** needs lingering for the user. The command
   switches it on when the server lets it; otherwise it names the one line
   someone with sudo runs once (`sudo loginctl enable-linger <user>`).
5. **On each computer that only explores**, switch the builder off on the
   Factory page. The switch is remembered on that computer
   (`builder-switch.ts`), so it stays off after a restart.

## Afterwards

- `software-factory server status`: whether it runs.
- `software-factory server logs`: what it says, as it says it.
- `software-factory log`: what it did and why, by project, card or time
  ([Kobble's log](../reference/kobble-log.md)).
- `software-factory server remove`: stops it and takes the service away;
  the project stays.
- To look at its page: `ssh -L 4300:localhost:4300 <user>@<server>`, then
  run `software-factory kobble page` in the project on the server and open
  the link it prints. Once per browser is enough ([connected
  browsers](../reference/features/everywhere/connected-browsers.md)); later
  `http://localhost:4300` is all you open. Use the same port on both sides.

A new Kobble starts the factory again inside the same process
(`packages/server/bin/command.ts`), so the service goes on as one. The
command is in `packages/server/src/server-service/`.
