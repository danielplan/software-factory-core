---
status: accepted
date: 2026-12-08
decision-makers: the maintainer
---

# A new Kobble reaches every computer with nobody doing anything

[Knowledge base](../index.md) · [Decisions](index.md)

## Context and Problem Statement

Kobble made the pull request of its own upgrade
([decision 0021](0021-kobble-upgrades-itself.md)), and every computer took
the merged upgrade by itself, installed it and started the factory again on
it. One step was left to a person: merging the pull request. Until someone
did, every factory stayed on the old Kobble. Should Kobble merge its own
upgrade?

## Considered Options

- A person merges the upgrade, as before.
- Kobble merges it where the team lets updates come by themselves.
- GitHub merges it once its checks pass (auto-merge on the repository).

## Decision Outcome

Chosen: Kobble merges it where updates come by themselves (Settings ›
Updates, on unless switched off). The upgrade needs no judgement, it was
pushed through the project's git hooks (its checks), and a migration that
needs a person stops before the pull request is made. Right after the
merge the folder takes it, installs it and starts the factory again on it;
other computers follow at their next look. GitHub's auto-merge was not
chosen: it has to be switched on in every repository and is refused on
plans and repositories without it.

### Consequences

- Good, because a release reaches every factory within about an hour,
  from release to restart, with nobody doing anything.
- Good, because with the switch off nothing changes: the pull request waits
  for a person.
- Bad, because an upgrade that passes the checks but changes something the
  team would rather see first is merged without being seen; What's new
  says what changed.
- Neutral: a merge the code host refuses (checks it requires, a clash) is
  said in the sidebar and tried again at the next look or on Try again.

## More Information

[Settings and updates](../reference/features/settings-and-updates.md#updates).
