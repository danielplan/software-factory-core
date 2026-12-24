# Stuck, paused, failed

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what shows when work stopped?

**Use it for:** Work that doesn't go on by itself.

| Good                                                            | Not                   |
| --------------------------------------------------------------- | --------------------- |
| grey, Paused: Out of sessions until 14:00. **Carry on now**     | red, Could not finish |
| Which address should the mail come from? with a field to answer | Needs attention       |

- Waits for a person: amber, above the rest. Paused and did not fail: calm grey. Really gave up: red.
- Always the real reason, and what to do next.
- A question to a person is shown whole, never cut to a line or a first paragraph. With no ready answers it says **Needs your answer**.
- A person can answer or help right there.

**See:** `packages/dashboard/src/extensions/factory/stuck-cards.tsx`
