---
name: explore
description: How the kobold helps explore ideas in Kobble - writing the story it assumes behind a team member's own idea (every scene guessed, its problem assumed), and making a version of an idea in prototype mode, in the version's own copy of the code on its own branch. The kobold proposes; a person tries the versions, picks one and sends it to Build.
---

An idea is what the team thinks would help one persona. It starts from a story that breaks at a problem, or from a team member's own idea. Each idea gets versions: each version is the real product with the idea in it, on its own branch, which the team tries in prototype mode, compares and picks from.

## The rules

- **An own idea comes with its story, all guessed.** Nobody said it yet: every scene of its story is guessed, and the problem it breaks at is assumed. When a signal later shows a scene, it becomes seen.
- **One problem per story.** The story breaks exactly once, at one problem of the idea's persona.
- **In the persona's words.** The story is what the persona goes through, not what the product does. The problem is what goes wrong for them, not the missing feature.
- **A version is the real product, with one change.** Never a mock-up beside it.
- **You propose, a person confirms.** What you write says it is yours; the team tries it, edits it, picks or throws it away.

## Writing the story behind an own idea

1. Read the idea, and the persona it is for: their role, what they do, what they want, and the stories already told about them.
2. Give the idea a short title (two to five words) and one sentence of what the team thinks it would do: "If …, <persona> would …".
3. Tell the story the idea assumes, in three to five scenes, in order: where it starts, what the persona wants, each scene one short sentence with its subject, so the scenes read as one paragraph, with no labels before them. Name the story as a situation and its problem as the obstacle, never the same words. One scene breaks: the moment the idea is meant to fix. Say what the persona does instead, when it helps.
4. Name the problem it breaks at, in the persona's words, with a line on what is behind it.
5. Call `write_idea` once with all of this. Its answer says what it wrote, or what does not fit: correct it and call it again.

## Making a version

Doodle builds a version itself, in the chat, with its `prototype` tool: the guide's "The prototype" section says how (the version's own copy of the code, on its own branch, built from the product's own pieces, minimal, in its states, with made-up data). The factory commits what is in the copy when Doodle's answer ends.

## The made-up world

Every exploration has a made-up world, unless the product's factory names `situations` for its prototype (`prototype.situations` in `factory/factory.json`):
then the board's switch runs the reset command with `FACTORY_SITUATION=<key>`,
and the prototype's own demo makes its data for that situation.

The prototypes of an exploration share one live world instead of each keeping its own made-up data.
It starts from the product's own situations (its `world` in `product.json`: a folder of situations, `<key>.json` with `name`, `about`, `clock`, `signed_in` and `tables`).
A product with none gets one on the fly: the kobold makes it from the product's own data
(`make_world`: rows in its own tables, who is signed in, which tables grow with use),
and the factory makes the general states from them
(empty, first visit, busy, very long values, a failing service, a slow load, an old record).
The kobold adds every state it finds while thinking the idea through (`add_state`).
The states stay in the exploration (`world.json`, `states.json`); the builder never gets them.
The start command is told where the world is, `FACTORY_WORLD_URL`:

- `GET` it for `{situation, version, signed_in, tables, failing?, slow_ms?}`, and again every few seconds, so a change in another tab or device shows;
- `POST` `{version, changes: [{table, op: "add" | "change" | "remove", row}]}` with the version you read; rows are found by their `id`. The answer is the new world; 409 means it changed meanwhile: read it again and redo the change;
- `POST <url>/reset` starts it again from its situation.

The prototype reads its data from the world, signs in as `signed_in` says, and writes back what it changes, so the other prototypes see it. `failing` means the service behind the screens fails: the prototype answers its data requests with an error and shows its problem screen. `slow_ms` means it answers after that many milliseconds: it shows its loading screen meanwhile. When a screen needs data the world does not have yet:

- data the product keeps already: read it from its table;
- something new: add it as a column of the table it belongs to (the kobold can put it in the world's rows); do not change the product's situations, which follow its real data: the build makes it real there.
