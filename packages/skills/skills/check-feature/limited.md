# A limited check

Read this with [check-feature](SKILL.md) when the main flow needs a signed-in
account or a live AI service and your copy has no stand-in for it. A copy
that reaches the real AI (your prompt says so, [real-ai.md](real-ai.md)) is
not limited by an AI: the AI is used for real.

The product declares its stand-ins (`standIns` in its `product.json`) and your
prompt lists those that run. The plan may have said "Feature check limited"
already; check it against the stand-ins you were given, since a product that
has one is not limited. Try a mock of your own too ([mocks.md](mocks.md)): a
flow you can show with a made-up stand-in for the service is proven, not
limited. Only what no stand-in and no mock can show is limited. Then:

- Do everything else you can: the pages that can be reached without it,
  the product's tests for the rest, a screenshot of each reachable state.
  Every promise you can prove is proven in the Proof as usual
  ([proof.md](proof.md)); a promise behind the account or the live service
  is **Not proven** there, with "needs sign-in" (or the like) as the reason.
- Never stop the run for it, never make an account (a sign-up, a database
  row, a token) and never look for a real key.
- In the Result add a section **`### Feature check limited`**: the reason in
  one line (needs sign-in, needs live AI), then a list of the parts you could
  not try, each with how the owner tries it by hand.
  The factory reads this heading: the pull request is not merged by itself and
  waits in Review with your list, and the promises Not proven show yellow
  there, so Merge asks first. This is the only case where a promise Not
  proven goes with `STATUS: done`.
  Write it only when the check was limited, never as part of a "holds up".
- End with `STATUS: done`.

When the owner finds an untried part broken, they say so on the card; it comes
back to the builder as a change to make, and waits for the owner again after
the next check. When that check is no longer limited (the owner or a stand-in
now covers it), take the section out of the Result.
