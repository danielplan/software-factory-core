# Building the checks

Read this from [implement](SKILL.md).

Build the checks in the run's check plan, each at the cheapest level that shows it works: a unit test, then the server's tests,
and a browser test only for what nothing cheaper can show:
one of the product's few core journeys (signing in, making and finding its main things),
or what lives only in the browser (keyboard and focus, dragging, a layout that must not move).
Wording, formatting, sums, rules, permissions and what the server keeps are unit or server tests, even when a person sees them on a screen; looks, sizes and contrast are checked by eye in the run.
Before writing a browser test, look whether a unit or server test already shows the same thing, and add a step to an existing journey rather than a new test.
Every test runs in every later `verify` that needs it, so a slow one costs every card after it: a browser test over ten seconds says why in a comment, and one that repeats another test is not added.
A product with many browser tests runs only the ones a change needs (its kit's rules say how).
Never take screenshots inside a test: nothing looks at them and they slow every run; take them with the browser for the run's report.
A check that cannot run yet (no device, no database) stays written down as unverified; never report it as passed.
