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

- **The address is kept, and taken up again.** When a version comes up, the
  address its start command gave (`FACTORY_URL`) is kept beside its copy
  (`<copy>.run.json`, `prototypes/kept-run.ts`), with the situation it shows.
  After the factory restarts, `PrototypeMode.start` takes that address up
  (`runningFrom` in `prototypes/adopt.ts`) when a program that runs inside the
  copy (`portsRunningIn` in the launcher) listens on its port and it still
  answers with a page (a status below 400). Then the run is running at the same
  address, and no second server is started. When it does not (the program is
  gone, the port went to another program, the address answers with an error
  page), the start command runs again. The ports of the copy are never
  guessed from: a product with an API and a page serves the API on a lower
  port, and its root is an error page. Start over does not adopt: its data is
  made again.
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
running server and starts no second, also when an API runs on a lower port
than the page; an address kept that answers with an error page is not taken
up and the prototype starts again; a failed start, and one that says no
address, end failed with a problem; the address act on a server from the
copy's own folder (also from a folder inside it), refused for another copy's
program, a non-local address, a bad address and a port nothing serves; the
tool's answer. Not checked: Windows (no `lsof`: nothing is adopted, a start
works as before).
