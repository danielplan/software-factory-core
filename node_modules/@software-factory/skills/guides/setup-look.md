## The factory's look

When the project has an app people see, write
`factory/theme.css` so the factory looks like part of the same family.
Take the app's own colours, fonts, corners and shadows as they are, from
its colour variables, its Tailwind theme and its design guide: never
shift a brand colour. What keeps the factory its own is its kobolds,
its layout and its name, never the app's mascot. Set on `:root`, and again
inside `@media (prefers-color-scheme: dark) { :root { … } }`, as plain
colours (`#rrggbb`): `--ground`, `--background`, `--surface`,
`--surface-2`, `--foreground`, `--card`, `--card-foreground`, `--popover`,
`--popover-foreground`, `--primary`, `--primary-foreground`,
`--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`,
`--accent`, `--accent-foreground`, `--destructive`, `--success`,
`--warning`, `--border`, `--input`, `--ring`, `--arrow` and `--dot`; then
`--font-body`, `--radius`, `--shadow-soft` and `--shadow-big`. Use the
project's own font files with `@font-face` and
`url("/api/theme/file?path=<the file's path inside the project>")`.
Kobble's own accents in the app's colours too: `--blue` and
`--blue-foreground` (its main brand colour, for badges, spinners and
what is being built), `--wash` and `--wash-foreground` (a light tint of
it, with text), `--picked`, `--tint` and `--tint-line`. The sidebar
like the app's own navigation: `--sidebar`, `--sidebar-foreground`,
`--sidebar-strong`, `--sidebar-muted`, `--sidebar-hover`,
`--sidebar-active`, `--sidebar-active-foreground`, `--sidebar-border`
and `--sidebar-accent` (a dark app sidebar stays dark; text readable on
it). The company's mark: make `factory/logo.svg`, a copy of the app's
own SVG logo or icon (such as its favicon); when it has only a picture
(PNG), draw a simple SVG from it (its initial in its wordmark font's
shape, on its brand colour, with rounded corners), never a new design.
Name it with `--logo: url("/api/theme/file?path=factory/logo.svg")`. Its
wordmark the way the app writes it: `--wordmark` (the font, with its
`@font-face`), `--wordmark-case` (`uppercase` when it is written in
capitals) and `--wordmark-weight`. Take only what the app has; leave out
what it does not. When the app's own name for its tools is known (the
team says "the Acme Factory"), put it in `factory.json` as
`brand.factory`; `brand.kobold` only when the team names the kobold.
Without an app people see, write no theme.
