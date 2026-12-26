---
status: accepted
date: 2026-12-26
decision-makers: the maintainer
---

# A phone app is tried on a simulator Kobble starts and closes itself, driven by mobile-mcp

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

A phone app was only tried in the browser, which misses what a phone shows
differently. Who drives a simulator, and how is a card's copy kept from
reaching anything else from it?

## Considered Options

- To drive it: `maestro mcp`, or mobile-mcp.
- To open it: a simulator the owner keeps running, or one started per step.
- To close it off: settings only, or a proxy the simulator is started with.

## Decision Outcome

Chosen: mobile-mcp, on a simulator started per step and closed after, behind a
proxy of Kobble's.

Both tools found two planted faults every time on a test app (Maestro 5 of 5
runs in 106 to 168 seconds, mobile-mcp 3 of 3 in 64 to 72). mobile-mcp was
faster, needs no Java, and is fetched with npx like the browser tool. The agent
gets a small tool of Kobble's in front of it, so starting, waiting for the
turn and closing are not the agent's to remember.

An Android emulator is started read-only, so nothing a card does stays on the
owner's virtual device, with `-http-proxy`, so what the app calls outside its
copy is refused also when it is written in the code.

### Consequences

- Good: the owner's device is never changed, and no copy meets another.
- Bad: each step waits for the simulator to start (about a minute).
- Bad: one at a time, as an Android emulator takes about 5 GB of memory.
- Bad: Expo Go must be on the virtual device already.

### Confirmation

`packages/server/test/phone-android.test.ts` and `phone-simulator.test.ts`.
