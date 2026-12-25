# Status sign

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: when does a thing show its state, and how?

**Use it for:** A thing is in a special state a person should notice.

| Good                                       | Not                                     |
| ------------------------------------------ | --------------------------------------- |
| a chip with a hammer: Fix the checks 4 min | a blinking dot                          |
| in the column Building: nothing extra      | in the column Building: a chip Building |

- Only for a special case. Never repeat what the column or place already says.
- A small chip with an icon and a few words that say what is happening.
- No pulsing dots, and no dot in place of words. The one still dot is on a working kobold in the sidebar and on a live tab.
- The colour follows [the colours](../foundations/colours.md).

**See:** `packages/dashboard/src/extensions/factory/status-sign.tsx`
