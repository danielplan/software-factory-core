# Move the docs into the folders by topic

[Knowledge base](../index.md) · [How-to guides](index.md)

**Type:** How-to · Answers: how do I see what the upgrade does with the old folders of docs/, and bring a branch from before it over?

The folders of a project's `docs/` were named by kind of page; now they are
named by topic, as on the
[Docs page](../reference/features/everywhere/docs.md). The upgrade to 0.16.12
moves them. `npx software-factory docs-by-topic` does the same by hand:

- **To see beforehand what the upgrade will do:** `--dry-run` says it and
  changes nothing.
- **In a branch from before the upgrade:** bring main in, settle what clashes
  and commit, then run it. Pages the branch has in an old folder go to the new
  one, a page git put straight into `docs/` too, and their links are set.

## What it does

It moves every file with git, sets the links and written paths in every text
file of the project, writes the trail at the top of each moved page again,
and brings the two section indexes that share a new folder together in one
page.

A page whose new name is taken gets another one. It never changes
`docs/sources/`, lock files or what git ignores.

A page or a sentence the old template had, unchanged, gets the new template's
words.

At the end it says what a person should still look at, by file and line. It
does not commit, and it refuses while a tracked file has changes that are not
committed.

## Files that keep their words

A file that names the old folders on purpose, such as a test or a tool, is
left as it is, in the upgrade too, when a line in it says so: `docs-by-topic:`
and then `leave as it is`.

## For agents

What moves and what each text says then is worked out in
`packages/knowledge-base/src/by-topic/`, without touching a file;
`packages/server/src/docs-by-topic/` does it whole or puts everything back;
the upgrade's step is `packages/server/src/upgrade/docs-moved-by-topic.ts`.
