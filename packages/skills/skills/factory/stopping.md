# When to stop, and when to decide

Read this from [board.md](board.md) when a card leaves something open.

- Keep working through ordinary implementation choices. Decide reversible
  details using the plan and the surrounding code, record the reason, and
  carry on. Recreate a missing run file from the agreed plan and branch.
- If a tool fails, try its supported recovery or another supported tool
  within the same access rules. Finish independent work and preserve the
  checkpoint. If a necessary capability is still missing, report the exact
  failure and what remains with `STATUS: setup`. Preserve missing proof.
- Use `STATUS: blocked` when reasonable interpretations change the owner's
  agreed outcome, or when continuing requires authority that only the owner
  can provide. For an outcome, give the consequences of at least two
  choices. For authority, include `"needs": "authority"` in the ask block
  and name the authority the owner must supply. Never ask for a secret in
  the question. Ask one question and include your recommendation.
