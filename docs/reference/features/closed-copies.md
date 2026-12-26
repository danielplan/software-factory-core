# Closed copies: nothing made up reaches the outside

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Prototypes](prototypes.md) · [Try it](try-it.md)

**Type:** Reference · Answers: what can a prototype or a trial copy reach, which settings does it get, when is the AI real, and how is a made-up situation loaded?

A **closed copy** is a prototype's copy, or a copy whose products the factory
starts to try them: for Build, the Try it step and the owner's **Try it**
([decision 0993](../../decisions/0993-kobble-closes-the-copies-it-starts.md)).

## What is refused

Only this computer can be reached. Kobble gives every process it starts there
`NODE_OPTIONS=--import=…/guard.js` (`packages/server/src/outside/`,
`closedEnv`), so each Node program and its libraries are refused at the one
place a TCP or TLS connection starts. The refusal is one sentence: which
service, that it needs a made-up twin, and the example to copy
(`src/outside/email.ts` of the NestJS starter). Package managers and install
scripts are let through, so a copy can install.

Not covered: programs that are not Node (curl, a Python script, the `claude`
program itself), UDP, and what a page loads by itself in the browser (a map, a
font): the frame a prototype is shown in cannot refuse that simply.

## What a product is told

`FACTORY_OUTSIDE=made-up` and `FACTORY_COPY`. The backend starter picks its
made-up twins only when both are there, so the real product never does.

## Settings

A prototype gets only what a program needs to run (where things are, language,
tools' settings, what the factory says): never the owner's keys or sign-ins
(`prototypeEnv`). The [mock server](prototype-mocks.md) beside a prototype
runs the prototype's code, so it is closed the same way. Files in the owner's home folder stay readable. A trial
copy's settings files are never the owner's ([copy settings](copy-settings.md)).

## The AI

Made up, unless how it behaves is what is tried. The switch is the file
`factory/scratch/real-ai` in the copy, read when a program starts: the Try it
step makes it and restarts the product, the owner's Try it makes it when the
step's `set_up` says "real AI", and Doodle asks `run_app` for `realAi`.
Switched off, `ANTHROPIC_BASE_URL` and `OPENAI_BASE_URL` point nowhere, which
also stops an AI program that is not Node. Removing the copy removes the switch.

## Situations

`prototype-world/<key>.json`. A backend from the starter loads one into its
running copy with `npm run situation -- <key>` (an unknown name lists them),
which is also its `tryIt` command. The real product refuses. What would have
been sent is on `/api/outside`. The first message of Build and Try it says
"You can start with: …" when a product has situations.

## Checked

`closed-copy.test.ts` (refused from fetch, http, net, tls and a looked-up
name, the AI switch, a prototype's settings), `copy-products-ai.test.ts`, the
starter's `test/outside.spec.ts` and `test/situation.spec.ts`.
