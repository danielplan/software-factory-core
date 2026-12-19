# Run repeatable evals for Kobble agent behavior

[Card #723](https://github.com/danielplan/software-factory-core/issues/723)

## Plan and checks

- Add an opt-in runner with case, provider, model and trial selection. Test fresh fixtures, cleanup, bounds, and pass, fail and unavailable reports with a fake adapter.
- Reuse the production checker prompt, skills and browser tools. Test one expectation against empty and populated pages, a navigation failure, and both outcomes of a setting after reload.
- Exercise the builder through an unresolved drawing and verify its exploration read and question before implementation. Exercise exploration through a user correction and verify the resulting handoff.
- Audit hand-off, try-out and use-factory wording checks. Keep each until a runnable replacement demonstrates the same behavior and document any retained checks and why.
- Document usage and evidence sharing. Repeat live checker cases through installed providers, record observed evidence and counts, and run affected offline checks. The factory runs full verification before the PR.

## Reach

The opt-in runner shares provider adapters, prompts and tooling with the factory builder, feature checker and exploration. No dashboard state or product data changes are planned. Use only synthetic fixtures and fake outbound effects.

## Evidence

Recreated from the owner-approved card. At the start of this turn the working tree was clean and the branch matched origin/main. The card CLI returned the agreed plan.

The branch now contains the runner and five checker fixtures in `3fa7941f`. The card CLI returned the approved plan again. The Playwright MCP helper and fixture bridge started on retry. One Codex navigation trial with the provider default was unavailable after 3.383 seconds. A minimal synthetic turn through the same provider adapter reproduced Codex app-server's rejection: `workspaceWrite.readOnlyAccess is no longer supported; use permissionProfile for restricted reads`. The required isolated Codex turn cannot start with the current adapter. Stopped on the refusal as directed by the card.

Pending: builder and exploration fixtures, review of wording tests, usage documentation, the remaining live and offline verification, and the pull request.
