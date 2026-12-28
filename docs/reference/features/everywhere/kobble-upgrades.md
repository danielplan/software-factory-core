# Kobble's upgrades

[Knowledge base](../../../index.md) · [Reference](../../index.md) · [Features](../index.md)

**Type:** Reference · Answers: how does a newer Kobble reach a project, and what happens when its upgrade stops?

A newer Kobble is upgraded by Kobble itself, as a pull request, with
no card and no builder (the upgrade needs no judgement). Every hour the
factory looks for a release newer than the one `package.json` pins, and
for the pull request from its branch, `kobble/upgrade-<version>`. Where
the team's updates come by themselves (the switch above), Kobble starts
the upgrade without a press; otherwise the sidebar shows the new version
and **Upgrade** starts it. In a working copy of its own next to the
owner's checkout (like the builder's, so the owner's files are never
touched), on that branch from the latest base branch, it pins the
release in every section of `package.json` that names it, takes the old
release out of `package-lock.json` (npm keeps the commit a lock names for
a git dependency even after the pin moved), runs `npm install`, then
`npm install --package-lock-only` so the lock file is whole (with the old
packages on disk npm can leave one the new Kobble needs out, and every
`npm ci` after the merge refuses: Coval's 0.15.11 upgrade), and stops
when Kobble installed is still not the pinned one, so an old Kobble never
runs the upgrade, then the new release's `npx software-factory upgrade`, then the
project's own `upgrade.after` hook when its `factory.json` declares one
(told `FACTORY_UPGRADE_FROM` and `FACTORY_UPGRADE_TO`; what it changes,
a change-log row the team's git hooks ask for, say, goes with the
upgrade; when it fails the upgrade stops before the push;
[decision 0061](../../../decisions/0061-a-project-hooks-into-its-releases.md));
it commits, runs the checks of the hook before a push on that commit, then
pushes it as checked, so GitHub does not hang up while they run. When
those checks fail only in test files (Node crashing in one, say), the
files run again alone, by
[the same rule as for a card](../factory/checks/unreliable-test.md#in-kobbles-upgrade),
and passing ones do not stop the upgrade. Any other failed check pushes
nothing, and a dropped connection is tried again, the push alone ([when GitHub hiccups](../factory/github-hiccups.md)). It opens the pull request with what the upgrade said; what it
leaves under "Needs you" is done on that branch. The branch is the same
on every computer: a pull request already there is taken instead, and a
push refused because another computer pushed it meanwhile ends with that
one's pull request. An upgrade that stopped says why in the sidebar in one
line (the dropped connection, or the check that failed), with the full
output a press away in the dialog, and
waits for **Try again**; a pull request closed without merging is not
made again. The row shows while the upgrade runs, when it stopped, and
while its pull request waits to be merged. Where updates come by
themselves Kobble also merges the pull request, its own or one another
computer made; a merge the code host refuses is said in the sidebar and
tried again at the next look or on **Try again**
([decision 0057](../../../decisions/0057-kobble-updates-with-nobody-doing-anything.md)).
Once merged, this computer takes it at once and every other one with its
next update, as above: installed, and the factory started again on it, so
a release reaches every factory with nobody doing anything
(`packages/server/src/updates/self-upgrade.ts`,
`packages/server/src/updates/kobble-release.ts`;
[decision 0021](../../../decisions/0021-kobble-upgrades-itself.md)).

Updates of the team's folder: [settings and updates](settings-and-updates.md#updates).
