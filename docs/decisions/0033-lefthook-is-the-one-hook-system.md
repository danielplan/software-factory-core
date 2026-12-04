---
status: accepted
date: 2026-12-04
decision-makers: the maintainer
---

# Lefthook is the one git hook system

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Since [decision 0015](0015-the-core-overwrites-what-it-owns.md) the core
writes `lefthook.yml` in every factory, and the team's own hooks go in
`factory/hooks.yml`. Projects and products from before that may still
carry husky: a `.husky/` folder, a `husky` package, a `"prepare": "husky"`
script, the old `"husky": { "hooks": … }` key, or git's `core.hooksPath`
pointed into `.husky`. Two hook systems then clash: both run, or only the
wrong one does. With husky's `core.hooksPath` set, `lefthook install`
even refuses, so the core's `prepare` fails `npm install`. How should a
project end up with one hook system without losing the team's own hooks?

## Considered Options

- Leave husky alone and tell the owner to remove it.
- Remove husky and drop its hooks.
- Remove husky and carry the hooks' commands that the core's
  `lefthook.yml` does not run already into `factory/hooks.yml`.

## Decision Outcome

Chosen: remove husky and carry the team's commands over.

- **Where.** Setup and every `software-factory upgrade` look at the
  project's top, each folder in it and each product the factory knows.
- **What goes.** The `.husky/` folder, the `husky` package (dependency or
  dev dependency), the `"husky"` key, and husky's part of `prepare` (with
  a `cd` that only led to it; the rest of the script stays). git's local
  `core.hooksPath` is unset when it points into `.husky`.
- **What is carried.** Each git hook in `.husky/` (and each in the old
  `"husky"` key) becomes a job in `factory/hooks.yml` named
  `<folder> <hook> (from husky)`, husky's own lines and the commands the
  core already runs (verify, the format and docs checks, `npm install`)
  left out. A hook of several lines runs with `set -e`, as husky ran it.
  When `factory/hooks.yml` has one of the same hooks already, the carried
  ones go in `factory/hooks-from-husky.yml` and the owner is told to bring
  them over, since two keys of the same name would clash.
- **Checked.** `software-factory check` says where husky is still there.
- **Kits.** No starter brings a hook system of its own (no `.husky`,
  husky, lefthook or `prepare`); a test keeps it so.

### Consequences

- Good, because a project has one hook system and the team's own hooks
  keep running.
- Good, because `npm install` at the top sets up lefthook again where
  husky's `core.hooksPath` had stopped it.
- Bad, because a carried hook may need tidying (a `cd` into a product, a
  command lefthook could run per file); the job says where it came from.
- Neutral: `package-lock.json` still lists husky until the next
  `npm install`, which the upgrade asks for.

## More Information

[Setup: the project files the core owns](../reference/features/setup.md#the-project-files-the-core-owns),
[decision 0015](0015-the-core-overwrites-what-it-owns.md).
