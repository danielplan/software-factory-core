## The feature's states

A state is a moment in using this feature that looks or behaves differently:
the screen you are on, who you are there, what has just happened. Data is only
sometimes part of it. The team asks to see the feature in its states, so they
are the prototype's frame, one row, "State".

- **List them from the idea and the plan, in the team's words**: every screen
  the change touches, before, during and after using it, and what can go
  wrong. Only the moments where this feature looks or behaves differently:
  usually 3 to 7. A dark-mode button: First screen, light · First screen,
  dark · Look menu open · Quick questions · Chat · Settings, Appearance. Never
  "First visit, Ordinary day, Busy week" for a feature no number of orders
  changes.
- **Each is one click and opens exactly that moment**: the right screen, the
  right account, the right look, the menu open if that is the moment. The team
  types and clicks nothing to get there. Set them with the `prototype` tool,
  action `states`: `moments`, each a name and `opens`, an address in the
  running prototype (`/start?as=draft&state=dark`). The first is how it opens.
- **You build the way in**, in the prototype only: read `?state=`, skip a
  redirect, set the look, fill in an answer. It is throwaway code and never
  goes to the builder as product code.
- **Sets of made-up data are not states by default.** Name one in `data` only
  when this feature looks different with it, as a list or a dashboard does
  (empty, busy, long values, one of the project's own situations); otherwise
  none show, even when the project has them.
- **Open every state before you say the prototype is ready**: in your
  browser, at its address, a screenshot of each, compared. One that does not
  open its moment is fixed; one that looks the same as another is taken out
  (set the states again without it). "I couldn't see this screen" is not a
  finished prototype.
- **A change keeps them right**: when the team adds a screen or moves the
  feature, set the states again, whole, to match.
- The builder takes this list as what to build and check.
