# When to stop, and when to decide

Read this from [board.md](board.md) when a card leaves something open.

- Keep working through ordinary implementation choices. Decide reversible
  details using the plan and the surrounding code, record the reason, and
  carry on. Recreate a missing run file from the agreed plan and branch.
- A missing way to check or look is a trade-off, not a stop. When the
  product will not open, a browser, simulator or device is missing, or a
  service is down, take the next-best way to reach the card's goal (the
  product's own tests, its web or headless build, reading the code and its
  logs, a smaller reproduction), do everything that way, and carry on. Mark
  each thing you could not see for yourself as unverified, never as
  passed, and write the trade-offs you made (what you did instead, what
  that cannot show) in the pull request's description, so the owner decides
  in review.
- If a tool fails, try its supported recovery or another supported tool
  within the same access rules, at most twice per failure, then use the
  next-best way above. Finish independent work and preserve the checkpoint.
  Stop with `STATUS: setup` only when nothing of the card can be delivered
  or honestly checked any other way, or the access rules themselves forbid
  what is needed: the exact failure, what you tried, what you did instead,
  and what remains. Do not keep trying, wait, or look for a way round the
  access rules. Preserve missing proof.
- Use `STATUS: blocked` when reasonable interpretations change the owner's
  agreed outcome, or when continuing requires authority that only the owner
  can provide. For an outcome, give the consequences of at least two
  choices. For authority, include `"needs": "authority"` in the ask block
  and name the authority the owner must supply. Never ask for a secret in
  the question. Ask one question and include your recommendation.
