# Ports in the core's tests

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Lessons](../index.md)

**Type:** Reference · Answers: how does a test get a port, or reach its server, without meeting another program?

- **`localhost` can reach another program.** A server on `127.0.0.1` and one on
  `::1` may hold the same port number, and `localhost` asks `::1` first: a
  request meant for a test's factory got a browser server's answer, "Invalid
  request". Keep: a server Kobble starts listens on `127.0.0.1`, and the tests
  resolve `localhost` to it first
  ([card 852](../../../../factory/runs/issue-852-no-picture-saved.md)).
- **A test's made-up copy shares ports with real ones.** A run's copy places
  start at 1, so a shop it starts takes a port a real copy's server uses, and
  a product meant to fail can look running. Keep: a test that starts a copy's
  products takes a high place first (`takeHighPlace` in
  `packages/server/test/copy-with-shop.ts`)
  ([card 852](../../../../factory/runs/issue-852-no-picture-saved.md)).
- **A test's fixed port can be taken by chance.** A port made from the process
  id between 40000 and 60000 lies where Linux hands ports out itself, and one
  full run met `EADDRINUSE`. Keep: a test that must name its port first asks
  `ownPorts()` (`packages/server/test/own-ports.ts`) for a free block
  ([card 813](../../../../factory/runs/issue-813-explorations-in-the-copy.md)).
- **A stalled test process gives up on its own server.** Node gives each of
  `localhost`'s addresses 250 ms to connect, and a busy computer stalls a test
  longer: `fetch failed`, `ETIMEDOUT`, in a test that is right. Keep: every
  test run waits longer (`scripts/test-setup.mjs`;
  `packages/server/test/busy-connect.test.ts`).
- **A test run inside a test uses its parent's copy places.** With its own it
  waited for a free set while the outer test ran out of time. Keep:
  `KOBBLE_TEST_PLACES` hands the places down (`scripts/test-setup.mjs`).
