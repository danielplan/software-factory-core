# Card #675: A skill for trying a bug out, usable from Claude Code and by Sieve

Card: https://github.com/danielplan/software-factory-core/issues/675

## Plan (from the card)

A new skill `try-out` (`packages/skills/skills/try-out/SKILL.md`), installed in
every project like the others; two lines added to the `kobble` skill; the docs
page that lists the skills names it. Sieve (#674) follows the same skill and
stops after step 8.

## Status

in progress

## Done

- `try-out` skill: the card's text, tightened, every rule kept; a step 2 line
  on how to read cards (`card list`, `card show`), and "when the feature works,
  say so and write no card" in step 8.
- `kobble` skill: "First name what is unclear …" and "A bug the owner reports
  is tried out first …" in the two places the card names.
- This repository's own installed copies (`.claude/skills`, `.agents/skills`)
  refreshed with `installSkills`.
- Docs: new page `docs/reference/skills.md` lists the skills (the size check would not let `kobolds.md` or the factory skill grow); `kobolds.md` links it.
- No migration: `installSkills` copies every skill folder at each upgrade.

## Not proven here

The card's last checks need the real AI (a demo product with a bug put in on
purpose; a clear bug given to an agent with the `kobble` skill). They are not
run by this build; the skills test checks the text only.
