---
name: try-out
description: Try a reported bug in the running product before planning a fix - do what the person did in a real browser, look around the same feature for more, and report what is wrong. Use when someone says it does not work, looks wrong or "try it yourself", and before a card is written for a bug.
---

Reading the code finds a likely cause. Using the product finds what is really wrong, and often something worse next to it. Do both, the product first.

It does not replace `check-feature`, which checks a finished card against its promises, and it brings no new command and no new way to start the product.

## The steps

1. **Get the exact case.** The same page, account, data and steps the person had.
   When their words leave it open, look for it (the page they linked, the last thing they did).
   Ask only when you cannot find it.

2. **Look for earlier tries.** Search the cards for the same complaint (`npx software-factory card list`, then `card show <number>`).
   When it was fixed before and is back, find out what that fix missed.

3. **Use a copy.** Start the product in a copy of its own, with made-up data, on its own ports, the way the feature check does.
   Never press buttons in someone's open work or the live app, and send nothing out.
   When it cannot start, or you cannot sign in, say so and stop: that is "could not try", not "works".

4. **Do what they did, in a real browser.** Take a picture before and after.
   Compare what is on the screen with what the page says is on.

5. **Look around the same feature.** Every option, not only the one named.
   The option that is already on.
   Twice, quickly.
   Back and reload.
   The other sizes and views.
   Older data.
   After the product or the factory restarts.
   Stay with this feature; do not test the whole product.

6. **Find the cause of each** in the code, with the file.
   Mark a cause you have not proven as likely.

7. **Clean up** what you started: the copy, its servers, its data. Nothing else.

8. **Report**, worst first. For each: the steps, what you saw, what it should do, the cause. Also what worked, and what you could not try.
   Plain words, the numbers you measured, no guesses as facts.
   When the feature works, say so, and write no card.

9. **Then the card**, when the owner wants it fixed: one card for what belongs together.
   It opens with what the person meant, in their words, and says why earlier tries missed when there were any.
   Its check is the same steps again on the case that failed, with pictures on the card.

When Sieve runs this, it stops after step 8: the team decides about cards.
