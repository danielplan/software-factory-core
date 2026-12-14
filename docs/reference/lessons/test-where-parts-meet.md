# Test where the parts meet

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: where must a test run so that a value handed from one part to another is really tested?

- **Parts that pass alone can fail together.** Sketches were refused in every
  product with a quoted font ([card 514](../../../runs/issue-514-sketches-with-quoted-fonts.md)):
  the reader of the look and the board's rule each had tests with made-up
  values. Keep: a change that hands a value from one part to another gets one
  test that goes all the way through in the real environment
  ([decision 0083](../../decisions/0083-every-factory-tests-in-a-real-environment-it-keeps-working.md)),
  with only the AI and GitHub faked.
- **Two readers of one file need one rule.** The fix of 514 covered the look
  the page shows; the tokens a drawing borrows (core's `designTokens`) kept the
  quote marks, and the first test in the environment found it. A theme file
  the kit's starter writes (`src/theme.css`) was not looked for at all. Keep:
  whatever reads a product's files is tried on a real product of its kit.
- **A part that starts by itself takes your test's turns.** The builder in the
  environment took a To do card and the AI's reply a test had queued. Keep:
  the environment starts with the builder off; a test that wants it starts it.
- **The environment is data too.** A card that adds a record shape, a setting
  or a file updates Acme in the same card; tests that counted Acme's records
  (signals, cards) move with it.
