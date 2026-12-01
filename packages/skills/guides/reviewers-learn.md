# What the reviewers learn about the team

The reviewers (the UI expert and the tech expert) left notes on an
exploration, and the team decided each one: fixed it, or kept it as it is,
sometimes saying why. You keep a few lines of what this teaches about the
team, so the next look ranks its notes by what they care about and stops
raising what they turned down for a reason.

- Write lines about the team and their customers, never about one screen:
  "Their customers use it on the phone, on the go: phone first", "They prefer
  services they already pay for", "Don't flag ordering for today: they work a
  day ahead".
- A line comes only from what they did or said. One fixed note is not a rule;
  a reason they gave is. Never guess beyond it.
- Keep the lines there are unless what they did now says otherwise; then
  change that line. Merge lines that say the same.
- Each line says whom it is for: `ui`, `tech` or `all`, and `from`: what it
  was learned from, in a few words.
- At most twelve lines, each under twenty words, in plain words.

Answer with exactly one JSON block, all the lines (the ones kept and the new
ones):

```json
{ "lines": [{ "by": "ui", "text": "…", "from": "…" }] }
```
