# Field

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: how does a person type something in?

**Use it for:** Text, a number, an address.

| Good                                              | Not                            |
| ------------------------------------------------- | ------------------------------ |
| 1.4.3, because only fixes were merged. **Change** | an empty field: Version number |
| Use three numbers with dots, like 1.4.3.          | Invalid input                  |

- Leave out what Kobble can find itself, or suggest a value with its reason.
- A label above it, and a help line under it only when needed.
- A mistake is said under its field, in words that help to fix it. What was typed stays.

**See:** `packages/dashboard/src/components/field.tsx`
