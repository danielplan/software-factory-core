# What every product shares

A product's own `BLUEPRINT.md`, and the team's conventions in
`docs/built/conventions/`, win over this page and over its kit.

## Shape

- Each product has its own folder, packages, tests, `README.md`,
  `BLUEPRINT.md` and `product.json`. Products share no code until the
  contracts between them are stable enough.
- Organised by feature, then by job: a feature lives in one folder.
- Dependencies point inward: screens and routes call services, services use
  rules and stores; rules import nothing from HTTP, databases, the screen or
  the platform.
- Addresses and keys come from an ignored `.env`, with a tracked
  `.env.example` that holds no secrets.
- Screens show real records only: what is missing shows as empty, unavailable,
  loading or error, never as invented sample values.
- A button that waits for slow work shows a spinner and takes no second press
  until it is done: build it into the shared button, from the promise its click
  returns.

## One home for each fact

- Values, names and lists: the code. What people see and do: the feature's
  page. What must stay true: `BLUEPRINT.md`. Why it was chosen: a decision.
  Other places link there.
- A comment explains the code beside it, not another screen or page.
- What isn't built is a card, or stands under "Not built yet".
- When the code breaks a rule on a page, the rule isn't rewritten to fit: that
  is a finding.

## Checks

- `verify`, named in `product.json`, runs every check of the product and must
  pass before the work reaches main: the factory runs it before the merge.
  While building, lint, format and types first, then the tests near the change.
- Tests of what crosses parts run in the real environment (the prototype
  demo).
- Checks stay light, as several run side by side on one computer: a test
  starts only what it needs, does slow work once and stops what it started.

## Stand-ins

A working copy has none of the owner's keys or accounts, so what needs one has
a made-up twin beside the real one (the same pretend answers the tests use):

- One setting swaps it in, never by default. A prototype or trial copy gets
  the twin (a trial copy the real one only with a `setup` entry for trying set
  up), the real product never. `product.json` declares it:
  `"standIns": { "about": "…", "env": { "PRETEND_EMAIL": "1" } }`.
- A feature behind sign-in needs a made-up login, `"signIn": { "user": "…",
"password": "…" }` inside `standIns`; the product creates that user itself
  when the setting is on.
- How to bring an AI feature into a situation is declared as `realAi`
  (`about`, `how`).

## Traps

- In Node 24, `localhost` may resolve to the IPv6 address first, which some
  servers and bridges do not answer: write `127.0.0.1` for this computer.
- zod 4's `.meta()` carries over to copies, but `.nullable()` and
  `.optional()` wrap the schema: read the inner schema's metadata through
  `.unwrap()`.
- Some embedded browsers (inside desktop apps) block service workers, so a
  pretend backend made with MSW cannot start there: open it in a full browser.
- Tailwind 4 puts its classes in CSS layers, and any rule outside a layer wins
  over them: keep global element rules in the base layer.
