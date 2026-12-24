# Lessons about checks and the scratch folder

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what have we learnt about keeping throwaway files out of the checks?

- **Git's ignore does not keep a check out of the scratch folder.** knip's Node
  plugin took the throwaway tests there for entries. Keep: a new check that
  searches folders leaves out `**/factory/scratch/**`, here and in the kits'
  starters (`scratch-left-out.test.ts` lists their settings)
  ([card 861](../../../factory/runs/issue-861-checks-leave-scratch-out.md)).
- **knip's `ignoreIssues` covers only the finding types it names.** A list
  without the enum members still reported one. Keep: name every type a file can
  have. `ignore` covers them all, but prints "Remove from ignore" whenever it
  matches nothing
  ([card 861](../../../factory/runs/issue-861-checks-leave-scratch-out.md)).
- **A trial of a check inside a git-ignored folder can pass for the wrong
  reason.** knip, run in a small project under `factory/scratch/`, reported
  nothing at all. Keep: try a check's settings in a temporary folder outside
  the repository
  ([card 861](../../../factory/runs/issue-861-checks-leave-scratch-out.md)).
