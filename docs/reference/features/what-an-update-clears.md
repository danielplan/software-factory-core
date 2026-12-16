# What an update puts back and clears

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Settings and updates](settings-and-updates.md)

**Type:** Reference · Answers: what does the folder's update do first with files that changed here, or that the factory left in the way?

When the team's folder takes the newest of its base branch
([settings and updates](settings-and-updates.md)), it first makes sure nothing
can be lost, then clears what would block the update.

## Put back first

- **`package-lock.json`:** npm install rewrites it by itself, so a copy
  changed here is put back when the new changes change it too. The install
  after the update writes it again (an update with a new Kobble always changes
  it).
- **`.gitignore`:** when the lines added here are lines the new version has
  too, it is put back. The factory's own `.gitignore` names everything Kobble
  keeps on this computer, from setup and from every upgrade on
  (`packages/core/src/setup/factory-ignored.ts`), so Kobble adding a line while
  it runs changes nothing.

## Cleared when in the way

What the factory itself left where the new version has a file is cleared
first (`packages/server/src/updates/in-the-way.ts`):

- A file git does not keep that is the same as the new version's goes.
- A run file in `factory/runs/` (a check's screenshot an older builder saved
  here, for one) is moved aside into `.git/kobble-leftovers/`.
- Any other file git does not keep still stops the update, and is named.
