# A bug's reproduction

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what is kept of a bug a test found, so it can be seen again?

## What it does

Mimic reaches the browser through a **recorder** (`recorder.ts`) that passes
every message on unchanged and keeps, for each browser tool used, the
Playwright code that ran (with the exact values typed), the page after it,
and what the console got meanwhile. A script run in every page before the
app's own (`packages/server/src/kobble/request-watch.ts`, the browser's
`--init-script`) reports each `fetch` and `XMLHttpRequest` that answered 400
or more to the console, with the reply's first 2,000 characters. The
recorder files each action under the moment Mimic is at: the picture it
saves after each step (`d<day>-<step>.png`) moves it on to the next step,
and a `Step N: …` line sets it too (Mimic does not always write one). The
pictures themselves are not kept as actions.

A bug from a test is kept with its reproduction (`repro` on the signal), as
data so it can be used again: shown, copied, replayed in a real browser, or
checked once the fix is in. The format, version 1
(`packages/core/src/kobble/repro.ts`, `reproSchema`):

| Field                  | What it holds                                                                    |
| ---------------------- | -------------------------------------------------------------------------------- |
| `version`              | `1`                                                                              |
| `test`, `at`           | The test, and the bug's moment (the last of `moments`)                           |
| `app`                  | `address` it ran at, `on` (`main` or a prototype's branch), `locale`, `timeZone` |
| `moments[]`            | Every moment of the test up to the bug's, from 1 over all the days               |
| `moments[].did` …      | From the diary: `day`, `did`, `expected`, `asExpected`, `note`, `shot`           |
| `moments[].actions[]`  | `tool`, `code` (the Playwright code it ran), `page` after, `failed` (why not)    |
| `moments[].requests[]` | `method`, `url`, `status`, `body` (the reply's first 2,000 characters)           |
| `moments[].errors[]`   | The console's errors, a failed load said once (as its request)                   |

`reproText` turns it into a card's **How to reproduce** section: the bug's
day moment by moment with its code, failed requests and errors, the days
before folded away. Fix puts it on the card
([signals](signals.md)); a hand-off card carries one for each bug the
exploration heard ([explorations](explorations.md)). The signal's page
shows the bug's moment and copies the whole reproduction as JSON.
