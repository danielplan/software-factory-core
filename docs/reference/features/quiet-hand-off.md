# Quiet hand-off

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what does the team see while a plan is handed off, and when it is done?

A hand-off ([explorations](explorations.md#the-hand-off)) shows no progress
screen and no steps, from Sprocket's window and from the exploration page
alike. (The Hand off button first sends Doodle a turn to check the plan, and
the hand-off runs on the team's yes: [what you'll get](what-you-will-get.md).)
While it runs, only the Hand off button is busy (also when the page
is opened again: `handingOff` in the exploration's view is a yes/no, kept by
`HandOffs`, which also refuses a second hand-off of the same exploration).

When it is done:

- The window in Sprocket's bar closes and Doodle goes away; the exploration
  page goes back to the explorations.
- A toast says **Card #N is in To do** (**Card #N is already being built; it
  was left as it is** when the hand-off left that card to the builder, and
  **Handed off as card #N** when the page only saw the exploration closed:
  the card may have moved on), with **See the card**, a link that
  opens the card's panel on the Build page (`/factory?open=N`). It is shadcn's
  toast, Sonner (`components/ui/sonner.tsx`), mounted once at the app root
  (`app/app.tsx`), so it outlives the window that made it. The button and the
  page seeing the exploration closed (a hand-off by Doodle too) tell the same
  card with one toast id, so it shows once.

When it fails, the window or page stays open and says the problem in plain
words (`handOffProblem`); nothing is lost, and Hand off can be pressed again.

Checked by: `handing-off.test.ts` (one hand-off at a time, known only while
it runs); the screens by eye in the run.
