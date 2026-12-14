# A prototype keeps its address

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md)

**Type:** Reference · Answers: what happens to a prototype's address when the factory restarts in the middle of Doodle's turn, and how can Doodle set one?

## The problem it solves

The prototype keeper starts the open explorations' prototypes again after the
factory restarts ([prototypes](prototypes.md)); a prototype's server may also
stay up from before. Doodle's cut-off turn then starts the prototype again, and
that start used to fail with "port already in use" while the server answered,
leaving the run `running` with no address, so the page could not open it.

## What the factory does

- **A start adopts a server that already runs.** `PrototypeMode.start` first
  asks which programs listen on a port and run inside the prototype's copy
  (`portsRunningIn` in the launcher, `runningFrom` in `prototypes/adopt.ts`);
  the first one that answers becomes the run's address, state running, and no
  second server is started. Start over does not adopt: its data is made again.
- **A start never ends with no address while "running".** A start command that
  ends without printing `FACTORY_URL=<address>`, or that fails, leaves the run
  `failed` with its reason and last lines (`problem`, `output`), and the
  starting state ends.
- **Doodle can set the address.** Its `prototype` tool's `address` act (with
  `prototype` and `address`) points the card at where Doodle found the
  prototype running. Only a local address (127.0.0.1, localhost) served by a
  program running from that prototype's own copy is taken, checked as the
  launcher's `runsHere` checks a part's port; anything else is refused with
  why. The run's address is set and its state is running
  (`PrototypeMode.setAddress`, `localAddress` in `prototypes/adopt.ts`).

## Checked and not checked

Checked by `prototype-address.test.ts`: a start after a restart adopts the
running server and starts no second; a failed start, and one that says no
address, end failed with a problem; the address act on a server from the
copy's own folder (also from a folder inside it), refused for another copy's
program, a non-local address, a bad address and a port nothing serves; the
tool's answer. Not checked: Windows (no `lsof`: nothing is adopted, a start
works as before).
