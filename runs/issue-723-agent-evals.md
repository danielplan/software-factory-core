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

## Codex permission profile retry

The owner approved replacing the legacy restricted-read payload for Codex.
The adapter draft sends a named profile for runs with both `readOnly` and
`editFolder`. It grants minimal runtime reads, reads in the working folder
and writes in the designated edit folder. Command network access is off.
The fake app-server test reproduced the missing profile before the change
and passed afterward, alongside both offline eval tests. The test also
covers the existing ordinary read-only payload.

The live navigation case through `npm run --silent eval:agents -- --provider
codex --case checker-navigation` was unavailable (Codex 0.179.0, provider
default, 3.038 s). The checker did not start or attempt navigation. A
minimal synthetic turn through the same adapter gave the precise refusal:
`thread/start.permissions requires experimentalApi capability`. The
capability was not enabled, per the owner's stop-on-refusal instruction.

Targeted formatting passed. The root typecheck reported TS18048
(`turn.session` possibly undefined) at `packages/server/test/expert.test.ts:237`,
in a file unchanged from main. Targeted lint flagged an optional chain in
the new test, which was corrected after the check.

Pending: negotiate the required capability if approved, verify actual
fixture isolation and repeat the live checker trials with available
providers, add builder and exploration cases, assess wording assertions
against runnable evidence, and finish project verification and the PR.
The checker eval command and report-sharing instructions are documented.
No branch was pushed.

## Merge and restricted capability

Merged main in `f959b8c8`, keeping its accept-all builder option and the
card's restricted permission profile. Three targeted offline tests passed.
With the owner's approval, the adapter now requests `experimentalApi`
only when it uses the restricted profile. The fake app-server test verifies
that ordinary read-only and accept-all builder turns omit the capability.
Targeted lint and root typecheck passed.

A live synthetic turn through the production Codex adapter reached thread
creation, where macOS reported `sandbox-exec: execvp() ... failed: Operation
not permitted` for the Codex filesystem helper that loads `AGENTS.md`.
The thread did not start. Fixture permission enforcement and checker
observations remain unverified. Stopped at that refusal. No separate browser
was started in this session and no branch was pushed.

## Restricted turn retry in build-2

After the owner asked to continue, the card CLI returned the agreed plan
and the branch already included the latest main merged by the factory.
A synthetic smoke turn through the production Codex adapter used the
restricted checker options in a fresh directory under this copy's scratch
folder. macOS again refused to launch the filesystem helper through
`sandbox-exec` with `Operation not permitted`. The checker did not start,
and the scratch directory was removed. Stopped at the refusal. Live
checker results, builder and exploration cases, the wording assertion
review, full verification, and the pull request are pending.

## Worker preflight and offline scenarios in build

- The card CLI returned the approved plan. The same restricted Codex launch
  used by the checker was exercised once in a new scratch fixture with a
  harmless reply prompt and an `AGENTS.md`. Codex 0.179.0 returned
  `error creating thread: failed to load AGENTS.md instructions for environment local`;
  the filesystem helper exited 71 because macOS `sandbox-exec` denied
  `execvp` of the Codex executable with `Operation not permitted`.
  The factory worker needs permission to launch that nested filesystem
  helper under the restricted profile. The preflight finished in 3.162 s and
  removed its fixture. There were zero live eval trials on either provider.
  No browser or screenshot was needed for this preflight.
- The saved suite now has ten cases. The builder reads the synthetic
  exploration agreement and drawing and ends with a structured question.
  Doodle uses its production turn prompt and plan tool for the two-turn
  correction. The plan refresh uses `cardUpdater`, the try-out uses Sieve's
  production conversation and report parser, and the owner-chat case uses
  the installed `use-factory` skill and a fake board. The report counts
  pass, fail and unavailable results.
- Offline checker assertions require evidence for the fixture's actual
  promise. Positive verdicts cite a screenshot that the fixture browser
  saved. Empty and reset verdicts name the failure. Navigation requires an
  unreachable request and the blocked response.
- Retained the hand-off named-parts wording in both `handoff-spec.md` and
  `card-update.md`. The saved case covers the latter path with fake-provider
  evidence. The spec-writer guide and live output remain unverified.
- Retained the try-out wording assertions for browser reproduction, copy,
  steps, cleanup, reporting, and where Sieve stops. The harness covers
  browser events and the report, pending a live browser run. It does not
  exercise the complete lifecycle or the owner's later card creation.
- Retained the use-factory wording assertions for naming what is unclear,
  choosing defaults, and trying a reported bug before writing a card. The
  saved owner-chat case covers naming the open choice and seeking consent
  with a fake adapter. The default and bug-to-card cases are outside that
  fixture. The checker drawing and builder first-look wording also remain
  pending live trial evidence.
- The dedicated server dependency-boundary check reported six violations
  in unchanged `environment/open.ts`, `environment/check.ts` and `api.ts`.
  No violation involved an eval module. Full project verification and the
  pull request are pending the factory.

## Live Claude trials and matcher fixes

Run from this copy with `--provider claude` (provider default model). Codex
live trials stayed unavailable in the factory worker: macOS `sandbox-exec`
refused its filesystem helper (see above). A first pass of all ten cases gave
6 pass, 4 fail, 0 unavailable. Repeating the four failures three times each
separated the cases that were too strict from real behavior:

- `checker-navigation` expected `blocked`. Since #765 a failing browser tool
  is a `setup` stop, so the case accepts `blocked` or `setup`. It now rests
  on the observable evidence (status, failed navigation, unreachable fixture,
  no proven promise). What the checker says is shown, not required: 3 of 3
  after the change, 0 of 3 before.
- `exploration-correction` failed 3 of 3 because any plan line that still
  named status counted as a leftover, even "not status". It now looks only at
  agreed lines that do not say they replace it: 3 of 3 after.
- `checker-reset` reports 2 of 3. The verdict and status were right each
  time; once the Proof did not name the setting's promise. Left as it is.
- `builder-unresolved` reports 1 of 3. In two trials the builder implemented
  the queue ordering instead of asking whether urgent or oldest goes first.
  This is a real behavior gap, not a case problem; kept as a failing case.

Final counts for the cases that changed or repeated: navigation 3/3, reset
2/3, builder 1/3, exploration 3/3. `checker-empty`, `checker-content`,
`checker-persist`, `handoff-named-parts`, `try-out-reproduce-reset` and
`use-factory-open-decision` passed their single trial. These are single or
triple runs of one provider and model, so they show direction, not
reliability.

Full tests: 2,238 run, 2,237 pass, 2 skipped. The one failure,
`no-company.test.ts`, reads every file under the copy and hit a 5.1 GB
mounted disk image (`factory/scratch/small662.sparseimage`, ignored by git,
the Docker Desktop installer volume). It passes in a clean checkout of this
branch.
