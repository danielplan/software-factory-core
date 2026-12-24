# Words, states and screenshots while building

Read this with [board.md](board.md) (Building).

- Read the product's design pages (`design` in `factory.json`) before you build a screen, and follow them.
- Words people see: when the product is translated (it has a catalogue of
  words), every new text goes into it, in every language it speaks;
  screen-reader labels, tooltips and field hints count too.
- Every state a screen can be in: what you change must hold in each one it
  can show (empty, loading or starting, running, stopped, a problem with its
  message, long names and long messages such as a folder's path, many
  items). Go through them in the browser, with made-up data where the real
  data does not have them, and take a screenshot of each state that changes,
  with the browser, never inside a test (a test's pictures are never looked at
  and slow every later run).
- Screenshots: save them in the run's folder and commit them. Those that show
  what changed go to the pull request as `pictures` in your `finish`, never
  as Markdown in its description: each with its path, a `caption` (what it
  shows, not the file's name), a `kind` (`before`, `after`, `step` of a flow,
  or `state`) and, for what belongs together, the same `group`. A changed
  screen is a `before` and an `after`; a new one an `after` alone. **Take the
  before picture first**, before you change the screen, as it is on main,
  with the same data and window size as the after one. When it cannot be
  taken, give the after picture alone and say so in its caption. A change
  with nothing to see gives none. On a card that has a pull request already,
  give only this round's pictures: its comment shows them. Elsewhere (a
  card's comment), show one as
  `![what it shows](path/in/the/repository.png)`; the factory links it.
  Give the browser's screenshot the full path your prompt names in the
  run's folder (`…/factory/runs/issue-<card>-<what>.png`) and open it from
  that path: a short name is read from your copy's top folder, not your
  shell's, and a folder outside your copy is refused.
  In Implement and the feature check the factory has started your copy's
  products with a screen, and your prompt gives their addresses: never start
  them yourself, and restart one that does not reload by itself as the prompt
  says. When the prompt says they did not start, go on building and say what
  you could not see. In another step, start the product with its own start
  command (its `product.json`, or its kit's) on your copy's ports, in a
  command that ends within your turn.
  Open it with your own browser (the `browser` tools: headless, nobody
  sees it): `browser_navigate`, then `browser_take_screenshot` with
  `filename` set to the full path, and look at it with Read.
  Never search for a browser program or write your own browser scripts; if
  the browser tools are missing or the product does not start within a
  minute or two, say what you could not look at and carry on.

## A page of your own

A page you make to try or show something (a trial of a look, a mock of what
surrounds the change) is shown like this, in Implement and in the feature check:

1. **One file**, its styles and scripts inside it, in your copy's scratch
   folder. Never start a server for it.
2. **Open it straight from disk**: `browser_navigate` to `file://` and the
   file's full path.
3. **Save its picture with the screenshot tool** (`browser_take_screenshot`),
   with its full path in the run's folder as `filename`. Code run inside the
   page (`browser_evaluate`) cannot read or write files.
4. **If it still won't show**, carry on, and say what was not proven and why:
   the builder under `### Not proven`, the check as a limited check
   ([limited.md](../check-feature/limited.md)).
