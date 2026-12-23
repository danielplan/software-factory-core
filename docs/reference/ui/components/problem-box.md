# Problem box

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [UI docs](../index.md)

**Type:** Reference · Answers: what does a person see when something went wrong?

**Use it for:** An action failed, or something can't be read.

| Good                                                                                                     | Not                                      |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 1.4.2 was not taken back. GitHub did not answer, so it is still released. Wait a moment, then try again. | That did not work. Something went wrong. |

- What happened, the real reason, how things stand now, what to do next.
- On the thing itself, not at the top of the page.
- The way out is right there: try again, answer, or open the setting.
- One thing failing doesn't hide the rest.
- A problem is a soft red box. A warning (something that works, but perhaps not as meant, such as a setting Kobble does not know) is a soft amber one with a triangle: `ProblemBox` with `warning`.

**See:** `packages/dashboard/src/components/layout/problem-box.tsx`
