# When to stop, and when to decide

Read this from [board.md](board.md) when a card leaves something open.

- Keep working through ordinary implementation choices. Decide reversible
  details using the plan and the surrounding code, record the reason, and
  carry on. Recreate a missing run file from the agreed plan and branch.
- If a tool fails, try its supported recovery or another supported tool
  within the same access rules, at most twice per failure. Finish
  independent work and preserve the checkpoint. If the same failure comes
  back, or the access you have cannot provide what is missing, stop at once
  with `STATUS: setup`: the exact failure, what you tried, and what remains.
  Do not keep trying, wait, or look for a way round the access rules.
  Preserve missing proof.
- Use `STATUS: blocked` when reasonable interpretations change the owner's
  agreed outcome, or when continuing requires authority that only the owner
  can provide. For an outcome, give the consequences of at least two
  choices. For authority, include `"needs": "authority"` in the ask block
  and name the authority the owner must supply. Never ask for a secret in
  the question. Ask one question and include your recommendation.
