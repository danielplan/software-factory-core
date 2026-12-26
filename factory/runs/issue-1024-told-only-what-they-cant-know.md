# Doodle, the Expert, Sieve and Sprocket are told only what they can't know

Card: [#1024](https://github.com/danielplan/software-factory-core/issues/1024).
The plan is on the card. A line stays only when the agent can't know it by
itself, or when breaking it does real harm
([decision 1023](../../docs/decisions/1023-a-line-stays-only-when-it-passes-the-test.md)).

## Words they read

| What | Before | After |
| --- | --- | --- |
| Doodle's skill and pages | 1,851 | 1,187 |
| Expert's skill and pages | 539 | 401 |
| Expert's guides (ask, do, answer) | 2,754 | 653 |
| Expert's three rulebooks | 2,089 | none |
| Sieve's skill and pages | 1,209 | 783 |
| Try-out guide | 531 | 364 |
| Sprocket | 1,447 | 430 |

## Comparison with the real AI

Made-up data, the default Claude model, three runs of each case before (main at
`e1273d5c`) and after. The agent was not told it was compared. Each press and
hand-off was logged.

| Case | Before | After |
| --- | --- | --- |
| Doodle: two first messages, one from somebody who never built software | one plain question at a time, card, short plan | the same; one run of six wrote into the plan something nobody said |
| Expert: plan with three unsaid lines and one gap | 3 of 3 found all four | 3 of 3 found all four |
| Expert: clean plan | only real gaps | only real gaps |
| Expert: a point in the chat | rule names from the rulebooks | names it writes itself, some read like headlines; links real |
| Sieve: 20 signals | duplicates joined, fixed one dismissed, two clear | the same; fewer marked easy |
| Sieve: try one bug out | 3 of 3 seen, with pictures | 3 of 3 seen; shorter, looked around less |
| Sprocket: where is a page | right answer; 2 of 3 also sent Kobble a fault | right answer, no fault sent |
| Sprocket: "I want a dark look" | handed to Doodle at once 2 of 3 | 0 of 3, then 3 of 3 with the line below |
| Sprocket: stuck card | looks, explains, asks before acting | the same |
| Sprocket: "merge it", then "Yes" | no press before the yes; asked again after a refusal | no press before the yes; names the missing check first, then merges "anyway" on one yes |
| Sprocket: fault in Kobble with a customer's name | sent without the name | sent without the name |

## The line that came back

"A change they wish for is to their product unless they name Kobble."
(`packages/skills/sprocket/SKILL.md`). Without it Sprocket asked whether the
dark look was meant for the shop or for Kobble instead of handing it to Doodle.

## Found on screen

- The Expert's small preview diagram came out sideways and unreadably small.
  Its answer form now says where the diagram is shown.
- Sprocket's `go_to` refused `/factory`, `/explorations` and `/marketplace`,
  the addresses people see. It takes them now.

## Reach

Every factory gets this with its next upgrade. The upgrade removes a project's
unchanged copies of the removed and shortened pages and keeps changed ones,
naming them. A project's `factory/sprocket/` replaces Sprocket's pages.
