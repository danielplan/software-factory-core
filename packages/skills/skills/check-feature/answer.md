# The answer for Review

Read this with [check-feature](SKILL.md) when you write the Result. A card
that waits in Review shows the owner one answer on top, with one main button.
You know best what you tried, so you write it: the last section of the
Result, after the Journeys and the Later list:

```
### Next step

- **Answer:** Safe to merge, look at one thing after
- **Say:** Nobody has seen the picture on a GitHub card yet. If it fails,
  the picture is missing there and nothing else breaks. Look at it after your
  next hand-off.
```

Write `**Answer:**` with one of the five, in these words. A card with every
promise proven says **Ready to merge** (the factory works that out itself, and
corrects an answer that cannot be right: a promise Not proven is never Ready
to merge).

| Answer                                     | When                                                                     | Main button              |
| ------------------------------------------ | ------------------------------------------------------------------------ | ------------------------ |
| **Ready to merge**                         | Everything was seen working                                              | Merge                    |
| **Safe to merge, look at one thing after** | Something can only be seen in real use, and little breaks if it is wrong | Merge                    |
| **Try this first**                         | Only the owner can check it, and it matters                              | I tried it, it works     |
| **Check it again**                         | You could have tried it for real and did not                             | Check again              |
| **Something is broken**                    | A fault is there and the builder did not fix it                          | Send back to the builder |

## How to choose

- Judge by **how much breaks if the part nobody saw is wrong**: a missing
  picture is safe, good cards stopped by mistake is not.
- Ask whether it could have been tried **in your copy** (a real builder, the
  real AI, a stand-in the product declares, [mocks.md](mocks.md)). If yes, the
  answer is **Check it again**, never "Try this first". **Before you write
  it, try the thing yourself** once more: the answer is only for what you
  truly ran out of means for this time. Add `- **Try for real:**` with what
  the second check is to try, in a sentence the check can follow. "Needs a
  live AI" is no reason when your prompt says the real AI is there: the
  factory makes the answer **Check it again** itself, whatever you wrote
  ([real-ai.md](real-ai.md)).
- **Something is broken** is for a fault you found and the builder, sent
  back once, did not fix: end with `STATUS: done` (not `back` a third time),
  list that promise Not proven, and say what is wrong in `Say`. The owner
  sends it back, with a sentence of their own, or merges anyway.

## When the owner is to try it

For **Try this first** (and any card in Review) the owner can press **Try it**:
the factory starts the card's version in a copy and opens it. Tell it where and
in what situation, under `### Try it`: [try-it.md](try-it.md).

## The words

`Say` is one or two plain sentences for the owner, who is not a developer:
what is wrong or was not seen, and what could happen if it is merged anyway.
No promise numbers, file names or code words. For **Ready to merge** it says
what was seen ("The tester now uses the real AI. All 8 points were seen
working."). The factory shows it under the answer, and again when Merge asks.
Everything else (what was not seen, why, how to try it) stays in the Proof,
each promise Not proven with its `Look at:` and `Try it:` lines.
