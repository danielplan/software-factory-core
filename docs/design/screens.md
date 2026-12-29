# Screens to start from

[Knowledge base](../index.md) · [UI docs](index.md)

**Type:** Reference · Answers: which real screen is closest to mine?

Open the closest one first and name what stays the same. Only the rest is new.

| It is…                              | Start from                                                       | Pages                                                                                                        |
| ----------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| many things to go through           | `packages/dashboard/src/extensions/signals/sieve-view.tsx`       | [list](patterns/list.md), [card](components/card.md), [row actions](components/row-actions.md)               |
| work in stages                      | `packages/dashboard/src/extensions/factory/factory-page.tsx`     | [card](components/card.md), [status sign](components/status-sign.md), [side panel](components/side-panel.md) |
| an overview of who or what there is | `packages/dashboard/src/extensions/personas/people.tsx`          | [list](patterns/list.md), [card](components/card.md), [face](components/face.md)                             |
| a catalogue to add from             | `packages/dashboard/src/features/marketplace/extensions-tab.tsx` | [list](patterns/list.md), [row actions](components/row-actions.md), [waiting](patterns/waiting.md)           |
| something made with one click       | `packages/dashboard/src/extensions/releases/ready-box.tsx`       | [page](patterns/page.md), [button](components/button.md), [waiting](patterns/waiting.md)                     |
| settings                            | `packages/dashboard/src/features/settings/language-card.tsx`     | [switch](components/switch.md), [choice](components/choice.md), [field](components/field.md)                 |
| one item in full                    | `packages/dashboard/src/extensions/factory/card-panel.tsx`       | [side panel](components/side-panel.md), [tabs](components/tabs.md)                                           |
| putting something in                | `packages/dashboard/src/extensions/signals/add-interview.tsx`    | [dialog](components/dialog.md), [field](components/field.md)                                                 |
| the first visit: the empty page     | `packages/dashboard/src/extensions/signals/nothing-yet.tsx`      | [empty](patterns/empty.md)                                                                                   |

The empty page is what a page shows before anything was ever there; what every
page and list shows when it is empty is in [empty](patterns/empty.md).
