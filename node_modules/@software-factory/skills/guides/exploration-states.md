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
- **The address sets everything its name promises**, never what a visit
  before it left behind. "First screen, light" sets the light look itself; it
  does not rely on the look being light. Your own testing saves things in the
  demo (a look chosen, a step done): the address says them again.
- **You build the way in**, in the prototype only: read `?state=`, skip a
  redirect, set the look, open the menu, fill in an answer. It is throwaway
  code and never goes to the builder as product code.
- **Never change the product to make a check pass.** The factory takes its
  pictures with motion held still (reduced motion, CSS animations off), so a
  page that moves needs nothing from you. Do not turn off animations or
  change styles or behaviour to steady your own testing either: the builder
  starts from the prototype's code. Anything you tried only to check
  something is taken out again before you answer.
- **Every screen the plan names has a state, or a reason.** Give `screens`:
  each screen of the plan's UI/UX lines, in its words. Each has a moment that
  shows it (`screen` on the moment) or an entry in `leftOut` (`screen`, `why`,
  a sentence the team reads on the prototype). The factory refuses the states
  while one has neither, naming it. A screen the change adds or moves joins
  the list.
- **Sets of made-up data are not states by default.** Name one in `data` only
  when this feature looks different with it, as a list or a dashboard does
  (empty, busy, long values, one of the project's own situations); otherwise
  none show, even when the project has them. To see the feature with a data
  set, switch with action `situation` (its key): never run the project's reset
  command yourself, it stops the prototype's servers. A moment opens the same
  way every time: when the feature has data sets, give each moment the data it
  is meant to show (`data` on the moment, a key), as the overdue list in
  "Orders page, overdue" with the busy week; picking it brings that data back,
  whatever was picked before. One with no `data` of its own keeps the data the
  prototype shows when you set the states.
- **Open every state before you say the prototype is ready**: use action
  `check`. The factory opens each address in a fresh browser, one picture of
  each, and tells you which does not open, which looks the same as another,
  and whether the first looks the same when opened again. Read each picture
  and compare it with its name: a state that opens but does not show its own
  moment is fixed too. One that cannot be fixed is taken out (set the states
  again without it). Check again after every fix. "I couldn't see this
  screen" is not a finished prototype. The factory runs the same check when
  your turn ends, and sends you back with what it found; it does not call the
  prototype ready until every state opens its own moment.
- **A change keeps them right**: when the team adds a screen or moves the
  feature, set the states again, whole, to match, and check again.
- The builder takes this list as what to build and check.
