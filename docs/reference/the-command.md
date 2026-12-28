# The software-factory command

[Knowledge base](../index.md) · [Reference](index.md)

**Type:** Reference · Answers: which commands and options does `software-factory` take, what does it say when one is wrong, and which exit code does it end with?

`software-factory` is the command a project runs Kobble with
(`npx software-factory` in the project). It starts the project's factory,
or answers one of its commands and ends.
`npx software-factory help` prints every command with its options; that
list is the one in `packages/server/src/top-commands.ts`, where each
command keeps its lines of help and the options it knows.

Run in a project whose Kobble is already running, it says so and where, and
ends with exit code 1 ([one session at a time](features/factory/one-session.md)).

## The commands

| Command                                        | What it does                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `software-factory [folder]`                    | starts the project's factory and opens it (`--port`, `--no-open`, `--local`)                                  |
| `software-factory [folder] --headless`         | starts it without its page, for another app (`--port`, `--extensions <id,id>`)                                |
| `software-factory --version`, `-v`, `version`  | prints the core's version                                                                                     |
| `software-factory help`, `--help`, `-h`        | prints every command; `--help` after any command does the same                                                |
| `software-factory new <name>`                  | makes a folder for a new idea and sets the factory up there                                                   |
| `software-factory check [folder]`              | the checks of Kobble's files (`factory/kobble/`)                                                              |
| `software-factory check-docs`                  | the knowledge base's checks (`docs/`)                                                                         |
| `software-factory check-docs --changed`        | the pages that name what the branch [changed](features/factory/nothing-untrue-or-lost.md)                     |
| `software-factory docs-by-topic [--dry-run]`   | moves what is in the old folders of `docs/` to the ones by topic ([how](../how-to/move-the-docs-by-topic.md)) |
| `software-factory rules [product]`             | a product's kit: page and traps                                                                               |
| `software-factory verify [file…] [--pushed]`   | each product's verify command, as the git hooks run it                                                        |
| `software-factory verify --near [test…]`       | the tests near the branch's change (or the ones named), with types and lint                                   |
| `software-factory verify --long [file…]`       | every check, run apart; the same command again gives the result                                               |
| `software-factory check-format [file…]`        | each product's format check                                                                                   |
| `software-factory check-size [file…]`          | files stay small: lines of code, words a page, characters a line                                              |
| `software-factory upgrade`                     | brings the project's factory to this core's version                                                           |
| `software-factory app-token [--new]`           | the token another program uses for the [app API](app-api.md)                                                  |
| `software-factory owner-token [--new]`         | the token the owner's own assistant presses the page's buttons with ([owner token](owner-token.md))           |
| `software-factory log`                         | what Kobble did and why ([its log](kobble-log.md))                                                            |
| `software-factory server install [folder]`     | on a Linux server, the factory as a service ([how](../how-to/run-the-factory-on-a-server.md))                 |
| `software-factory server status\|logs\|remove` | whether the service runs, what it says, taking it away                                                        |
| `software-factory card …`                      | the board's cards, for planning in a coding agent (`software-factory card help`)                              |
| `software-factory prototype …`                 | a card's or an exploration's prototype (`software-factory prototype help`)                                    |
| `software-factory kobble …`                    | the running factory, used by the owner's own assistant ([owner token](owner-token.md))                        |

`--version` (`-v`) and `--help` (`-h`) work with every command, `card` and
`prototype` too. Each card command takes only its own options (`card list
--on 3` is a mistake: `--on` is `card depends`'s), and `--on`, `--by` and
`--found-while` take a card's number.

`software-factory prototype <number> [options]` passes the options after
the card's number to the project's own start command, so they are not the
command's to check; an option before the number is a mistake, and so is
anything after `prototype list`, `--stop` or `--remove`.

## When a command is given wrongly

An option the command does not know, an option that needs a value and has
none (`--port` alone, or `--port --local`), a value given to an option that
takes none (`--no-open=yes`), a value of the wrong kind (a `--port` that is
not a whole number from 1 to 65535, such as `abc`, `99999` or `-1`; a card
option that is not a card's number), an unknown command or an unknown card
command is said in one line, followed by how that command is used:

```text
$ npx software-factory check --all
There is no option “--all” for software-factory check.

software-factory check [folder]              the checks of Kobble's files (factory/kobble/)

All the commands: software-factory help
```

The options are read with Node's own `parseArgs` (`node:util`);
`packages/server/src/command-line.ts` turns what is wrong into that line,
so neither Node's message nor a stack trace reaches the person.

## Exit codes

| Code | Means                                                                          |
| ---- | ------------------------------------------------------------------------------ |
| 0    | done, or nothing wrong found                                                   |
| 1    | the command ran and something failed (a check found problems, no factory here) |
| 2    | the command was given wrongly: an unknown command or option, a missing value   |

## Its words

The command prints in English only. The words on Kobble's page come in
English, Italian and German ([languages](languages.md)); the command is
for the terminal and the coding agents, and its words are written in its
code.
