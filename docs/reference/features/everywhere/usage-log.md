# The usage log

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md) · [Settings and updates](settings-and-updates.md)

**Type:** Reference · Answers: what does the usage log record, in which files and fields, and how is an exploration followed from it?

A record of what happens in explorations, for a study. It is on unless the
team switches it off
([decision 1006](../../../decisions/1006-the-usage-log-is-on-by-default.md)),
kept on each computer in a folder next to the project (`<project>-usage`, or
the folder chosen in Settings), only added to and never sent anywhere. Nothing
it does can stop or slow anybody's work.

## The folder

| Path                                               | What it holds                                |
| -------------------------------------------------- | -------------------------------------------- |
| `usage.jsonl`                                      | one line of JSON per event, in order         |
| `files/<exploration>/pictures/`, `files/`          | copies of what was drawn, added or pictured  |
| `prototypes/<exploration>/<key>-<commit>.patch`    | each version of the running app, as a change |
| `prototypes/<exploration>/<key>-<time>-<size>.png` | an opened address, at two widths             |

Every line has `at` (the time), `event`, `exploration` (null for what is the
whole factory's), `computer` and `kobble` (the Kobble version). Lines written
before the version was added have no `kobble`.

`pictures` names the files of an opened address; a picture that could not be
taken (no browser on the computer) is named and not there.

To follow one exploration, take the lines with its `exploration`: they are in
order. The last `plan` before `handoff-text` is the plan that was sent.

## The events and their fields

### The exploration and the talk

| Event                                                   | Fields                                                                                                                                         |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `created`                                               | `title`, `idea`                                                                                                                                |
| `renamed`                                               | `from`, `to`                                                                                                                                   |
| `idea`                                                  | `idea`                                                                                                                                         |
| `status`                                                | `from`, `to`                                                                                                                                   |
| `you-said`, `kobold-said`, `tinker-said`, `expert-said` | `text`; when there: `point`, `question`, `pictures`, `reply`, `changed`, `sending`                                                             |
| `ask-shown`                                             | `ask` (the quick question)                                                                                                                     |
| `ask-answered`                                          | `ask`, `kind`, `picked` or `own`                                                                                                               |
| `own-files`                                             | `files`: `agent`, `name`, `text` of the team's own files for Doodle and the Expert (`our-way.md` among them); once, and again when they change |

A person's words are written when they are said, also while Doodle answers.

### The board

| Event                                         | Fields                                                                                                                              |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `card-made`, `card-changed`, `card-gone-back` | `card`, `version`, `title`, `content`, `format`, `by`                                                                               |
| `card-put-away`, `card-brought-back`          | the same, and `instead` for the card taken                                                                                          |
| `card-tapped`                                 | `card`, `title`, `words`, `state`, `said` (the line it puts in the chat), `by`: a tap, not typed; also the same answer tapped again |
| `tapped`                                      | a tap on a drawing of before: `thing`, and `words`, `state` or `said`                                                               |
| `thing-added`                                 | `thing`: what a person drew or added (note, link, picture, file, sketch, mark)                                                      |
| `thing-removed`                               | `thing`                                                                                                                             |
| `file-kept`                                   | `file` (its path in the folder)                                                                                                     |
| `board`                                       | `board`: all of it, on every change                                                                                                 |
| `concept-explained`                           | `title`, `what`, `here` (boards of before)                                                                                          |

`by` is `person`, `kobold` (Doodle) or `expert`.

### The plan and sending

| Event                        | Fields                                                    |
| ---------------------------- | --------------------------------------------------------- |
| `plan`                       | `text` (the whole plan), `by`                             |
| `plan-estimate`              | `estimate`, `parts`                                       |
| `expert-read-before-sending` | `outcome` (`found`, `nothing`, `failed`), `found`, `left` |
| `sent-after-warning`         | `leftToBolt`: sent again after the warning                |
| `send-chosen`                | `split`, `planned`                                        |
| `handoff-text`               | `text`: what was sent                                     |
| `handed-off`                 | `card` (the ticket's number), `cards` when split          |

### The running app

| Event                                                   | Fields                                                                     |
| ------------------------------------------------------- | -------------------------------------------------------------------------- |
| `app-changed`                                           | `key`, `card`, `commit`, `what`, `said`, `by`; its patch is beside the log |
| `prototype-asked`, `prototype-made`, `prototype-agreed` | `key`; `name`, `branch`, `said`                                            |
| `prototype-opened`                                      | `key`, `url`, `pictures`                                                   |
| `address-opened`                                        | `key`, `name`, `opens`, `url`, `pictures`: an address picked by name       |
| `version-restored`                                      | `key`, `version`, `from`, `to`, `by`                                       |
| `main-brought-in`, `main-not-brought-in`                | `key`, and what was brought in or clashed                                  |

### The Expert

| Event                     | Fields                                                                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `expert-review`           | `by` (`along`, `read`, `person`, `kobold`), `asked`, `seconds`, `read` and `said` (characters of AI), `outcome` (how many found, or `failed`) |
| `expert-review-failed`    | `why`                                                                                                                                         |
| `expert-finding`          | `finding`, `kind`, `outcome` (`asked`, `settled`, `left`, `dropped`), `how`                                                                   |
| `house-rule-confirmed`, … | `rule`, `by`, `text`, `from` (the whole factory's)                                                                                            |

Logs written before may hold `expert-called`, `expert-looked`, `point-state`,
`point-decided` and `expert-asked`, from the Expert's earlier points.

## Where it lives

`packages/server/src/kobble/`: `logged-store.ts` (every save of an
exploration goes through it), `usage-board.ts`, `usage-talk.ts`,
`usage-own.ts`, `usage-log.ts` (writing) and `usage-pictures.ts`. What no save
shows (a tap, the Expert looking, what was chosen at sending) is written where
it happens with `logged`. The setting is `packages/core/src/agents/usage-settings.ts`.

A new way of saving something of an exploration goes through `LoggedStore`:
`usage-saves.test.ts` fails otherwise.

## Checked and not checked

Tested: one made-up exploration rebuilt from the folder alone
(`usage-follow.test.ts`), each line once, two Kobble versions, the log off and
unwritable (`usage-lines.test.ts`), every save going through the log
(`usage-saves.test.ts`). Tried once with a real
AI, from the first message to sending.
