---
status: accepted
date: 2026-12-28
decision-makers: the maintainer
---

# Doodle works in its copy like any coding agent, held by the computer's sandbox

[Knowledge base](../index.md) · [Decisions](index.md)

Supersedes the part of
[0080](0080-doodle-builds-the-prototype-itself.md) on Doodle's rights.

## Context and Problem Statement

Doodle could not time a slow command or read the project from its shell:
commands were allowed by name, the rest judged or refused. It planned cards
that had Bolt find out what it could have found out itself. How does Doodle do
whatever a coding agent would, while a hidden instruction on a web page or in
a customer's words still does no harm?

## Considered Options

- More commands on the list.
- Claude Code's own sandbox. It filters the network, needs `socat` on Linux,
  and a server started inside it cannot be opened from outside.
- No command judged, and the limits held around the shell by the computer:
  `bubblewrap` for Claude Code (through its shell prefix), the permission
  profile for Codex.

## Decision Outcome

Chosen: the last. The shell reads the computer and writes only its own places:
its copies and branches, the shared memory, and a `/tmp` and caches of its own,
so nothing it writes is run or trusted outside by itself. What holds the limits
lies where it cannot write, and the sockets under `/run` (system manager,
session bus, keyring, SSH agent, Docker) are not there. Four things stay
impossible:

1. **No push and no GitHub writing.** A push over the network is sent nowhere,
   no sign-in is there (`gh`, git's, SSH keys, the keyring), and the commands
   stay refused.
2. **No secret keys.** The `.env` files, the test accounts' keys, the
   factory's tokens, the keys that press the page's buttons (`~/.kobble`) and
   the browsers' folders are hidden.
3. **The real project is only read**, its branches and history too.
4. **An app it starts reaches the outside only as a prototype may**
   ([0993](0993-kobble-closes-the-copies-it-starts.md)). Doodle's own scripts
   start with `NODE_OPTIONS=` to reach out; `curl` and installs always can.

Everything else is free, waiting with `sleep` too.

### Consequences

- Good: a script cannot get round the limits, which a rule on a command's words
  could not stop.
- Bad: only Linux has them. On macOS, Windows and Linux without `bubblewrap`,
  Doodle keeps the old list of commands; a macOS sandbox is added once it can
  be tried on a Mac.
- Bad: Doodle cannot use Docker, the desktop session or a global install.
- Bad: a commit needs the project's object store, so a script could delete the
  commits not yet packed. The packed history is only read.
- Bad: the network is shared, so it reaches what listens on this computer,
  and sockets without a file. Kobble's own buttons take no press from it, as
  their keys are hidden
  ([1221](1221-only-a-browser-let-in-presses.md)).
- Bad: code it writes in its copy is run outside when Kobble starts or commits
  the copy, as before.
- A company has to do nothing. On Linux, installing `bubblewrap` gives Doodle
  the freedom.

### Confirmation

`packages/core/test/own-shell.test.ts`, which attacks the limits from inside.
