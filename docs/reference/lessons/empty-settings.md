# Lessons: a setting saved as empty

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: why can Settings show a setting as on while it is off?

- **The empty value can be one of a setting's choices**, as "off" is for
  Auto-merge. Code that falls back with `shown || default` reads it as nothing
  set, and Settings showed the default while the setting was off. Keep: first
  ask whether the value names a choice, as `choiceShown` does
  (`packages/dashboard/src/components/choice-shown.ts`), and try a switch from
  both places with it off
  ([card 900](../../../factory/runs/issue-900-auto-merge-pill.md)).
