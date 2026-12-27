# Opening a screenshot now waits until it is saved

An agent can ask for a screenshot and the picture in one go and gets the new picture. This works on Claude Code and on Codex, and agents have no new instruction to remember. I found nothing to fix.

- **Cost:** opening a picture takes about half a second longer. Opening any other file on Claude Code takes about a tenth of a second longer here, started from the sources.
- **Codex:** it could be held in code, so no written instruction was needed. Codex only runs hooks it trusts, so Kobble trusts its own waiting hook for each session, and no other.

## What I tried

Real Claude Code and real Codex, each with the real browser, started the way Kobble starts them. I ran these parts directly, not through a whole card run by the builder. Nothing stood in for the AI or the browser.

- [x] A screenshot and opening it, asked for together, give the picture

  Claude Code and Codex both saw the word on the page.

- [x] Taking a picture again under the same name gives the new one

  The page changed from "MANGO" to "KIWI" between the two. Both saw "KIWI".

- [x] A retake that really fails is refused, although the older picture is still there

  I asked for a screenshot of something that is not on the page. Both were told "There is no new picture … Take the screenshot again."

- [x] A picture that takes 8 seconds to be saved by a script is waited for

  Both got it.

- [x] A resumed Codex conversation in the restricted, read-only kind of session is held too

## Not sure about

- The half second is there for a screenshot that has not reached the browser yet when the picture is asked for. If something delays a browser call for longer than that, such as a team's own slow hook on it, the picture could still be opened early.
- A Codex too old to run the hook works as before, and the card's activity says so. Only Codex 0.180 was tried.
- A picture saved by a script is waited for, but a failed retake by a script cannot be noticed.
