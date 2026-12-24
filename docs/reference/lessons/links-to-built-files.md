# Lessons: links to files the factory wrote

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: which traps did the links in a pull request and on a card show once their branch was deleted?

- **A link to a built file names a commit, never the branch.** The card's
  branch is deleted once its pull request is merged, so every
  `blob/<branch>/…` link in an old pull request gave a 404, while the pictures
  were still in the pull request's last commit. Keep: `CodeHost.fileLink` is
  given a commit's full id, and GitHub keeps a pull request's commits, so the
  link opens for good and shows the file as it was when it was written (a
  picture changed later does not change an older comment). The local host's
  file route reads any revision git knows, so it takes a commit too.
- **Take the commit that was pushed, where the work is.** In `openOrUpdate`
  and `handOver` it is the copy's `HEAD` (the checks passed and
  `publishBranch` pushed that very commit just before); in `builderTurn` it
  is the commit the turn ended on, which later commits go on top of. A copy
  with no commit yet leaves the paths as written, since a link that names no
  commit is worse than none.
- **A stand-in Claude that writes on every prompt overwrites its own work.**
  The line's later steps (refactor, check, learnings) send prompts too, so a
  pretend turn that writes a file whatever the prompt is wrote the first
  picture again after the change was made. Keep: write only on the prompt of
  the step that builds (`building card`, `asked for a change`)
  ([card 654](../../../factory/runs/issue-654-links-name-a-commit.md)).
- **One picture has many links and many names.** A picture the builder wrote
  into its words is linked at its turn's commit, not the pushed one, and the
  check saves the same screen under a name of its own. Both showed it twice.
  Keep: a written link is matched by its path, and a picture by what the commit
  holds (`git ls-files -s`), never by its name or link. In a numbered list, a
  picture is indented by the number's width, or the list breaks at item 10
  ([card 867](../../../factory/runs/issue-867-before-after.md)).
