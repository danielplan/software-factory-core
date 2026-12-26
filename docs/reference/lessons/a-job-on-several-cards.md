# A job on several cards

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what did a job over several cards trip on?

- **A card's working copy may not exist yet.** Building the object for a
  copy does not make the folder: `prepareSharedBranch` does. A card built on
  another computer, or one whose copy was swept, has none here, and a job that
  only asked for the copy failed with "cannot change to" its folder. The tests
  missed it, because every card in them had been built where it was merged.
  Keep: prepare the branch before the first git command, and test a job with a
  card that has no copy on this computer
  ([card 1053](../../../factory/runs/issue-1053-faster-merging.md)).
