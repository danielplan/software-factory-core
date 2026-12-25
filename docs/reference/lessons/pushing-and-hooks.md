# Lessons about pushing and git's hooks

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: what have we learnt about pushing through a repository's git hooks?

- **`git push` connects before it runs the hook before a push.** A hook that
  runs the full checks leaves the connection silent for minutes, and GitHub
  closes it ("Connection to github.com closed by remote host", with no "failed
  to push some refs"). Keep: run the checks first, then push the checked commit
  (`checkBeforePush` and `pushBranch` in `packages/server/src/push.ts`)
  ([card 935](../../../factory/runs/issue-935-upgrade-checks-first.md)).
- **`git hook run --to-stdin` needs git 2.40** (per its manual), and some
  computers have an older git. Keep: a hook that reads its standard input is
  started through a git alias, which git runs with its own shell
  ([card 935](../../../factory/runs/issue-935-upgrade-checks-first.md)).
- **lefthook skips every pre-push job when the push holds no files**, so a
  trial on an empty commit passes without running anything. Keep: try a hook
  on a commit that changes a file
  ([card 935](../../../factory/runs/issue-935-upgrade-checks-first.md)).
- **A dropped connection can be made in a test**: `core.sshCommand` set to a
  small script that prints GitHub's words and exits, then hands over to
  `git-receive-pack` (`packages/server/test/self-upgrade-push.test.ts`)
  ([card 935](../../../factory/runs/issue-935-upgrade-checks-first.md)).
- **This repository's hooks run the released Kobble, not the branch's code.**
  A new exemption in a hook's check (here the page size) does nothing until a
  release, so a change that needs it is refused at the commit. Keep: make the
  change pass the released check too, and try the branch's command with
  `node packages/server/bin/software-factory.ts`
  ([card 992](../../../factory/runs/issue-992-decision-numbers.md)).
