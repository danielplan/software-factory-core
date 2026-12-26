# Release numbers

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: which number does the next release take?

## What it does

How [Shipping](releases.md) works out the number.

- **The number** is worked out by the page, never taken from the kobold.
  When the code on the main branch already says the next version, that is
  the number, and a release can take no other: change the version in the
  code first. In the core's own repository that is `CORE_VERSION` in
  `packages/core/src/version.ts`, whenever it is higher than the last
  release. Elsewhere it is the `version` of the root `package.json`, but
  only when it is the very next patch or minor after the last release (from
  0.3.2: 0.3.3 or 0.4.0): many projects leave npm's or their starter's
  default there (`1.0.0`) and never raise it, so a version that skips
  numbers, raises the first number, or comes before the first release
  counts as none, as `0.0.0` does, and the tags decide. Otherwise it follows
  [the rule the core uses for itself](../versions.md#which-number-to-raise):
  the last number goes up; the middle one only when the kobold judges that
  people have to do something or something they relied on changes or goes
  away; the first one never by itself. Without the kobold's answer, the next
  patch is suggested. The first release is `0.1.0`. The team can change the
  number (**Change**); it must be `x.y.z`, higher than the last, and not a tag that
  exists.
- **A code that keeps its version but did not raise it.** In the core's
  own repository, a `CORE_VERSION` not ahead of the last release says no
  number, yet the tag must not go on main as it is: it would carry the old
  number. **Ship** then raises it first: the page says "Raising the
  version in the code to x.y.z" (the server's `raising`), opens the pull
  request `Version x.y.z` on the branch `version-x.y.z` (one left by an
  earlier try is used again), merges it, waits until main says the number,
  and tags that merge commit. If any of it fails, the release is refused
  ("The code still says 0.15.37. Raise CORE_VERSION to 0.15.38 first." and
  what the host said) and nothing is tagged. Code already ahead makes no
  pull request; a host that cannot merge (this computer's) makes no releases.
- **The reason** beside the number is the kobold's, shown only when it fits
  how the number goes up (patch, minor or major, which the page shows too):
  a reason for a minor never stands beside a patch. When it does not fit
  (the code says another number, or the team typed one), the page says why
  the number is what it is instead, and the release keeps no reason.
- The version the code says is read from the code host at most once a minute
  while the page is only read; shipping always reads it again.
