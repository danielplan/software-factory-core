# The products start in a fresh copy: nothing changed

I made a new clone of the newest main (`8b871000c`), installed its packages and started both products the way the builder does. Both came up in 33 seconds, although the computer was very busy. Kobble's page answered, and so did its server. No code or settings were changed.

![Kobble's page running from this card's copy](issue-1618-page.png)

- [x] A fresh clone installs with no step by hand
- [x] Kobble's page starts in it and answers
- [x] Kobble's server starts in it (it answers 503 on `/` until its page is built, which is expected)
- [x] The page opens in the browser (looked at in this card's copy, not the fresh clone)

**Why it probably failed on #1311:** the computer was too busy for the page to answer within 60 seconds. This is not proven: I could not make it happen again. Around that time, Kobble's browser also stopped answering for 120 seconds.

The crash text on this card (`npm error code 1`) most likely comes from Kobble stopping the start after those 60 seconds, so it is not the cause.

The false repair itself is on a new card, #1620.
