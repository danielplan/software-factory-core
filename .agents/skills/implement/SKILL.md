---
name: implement
description: Build or change something in the selected product with tests first. Use whenever code is added or changed, such as a new feature, a bug fix, or a change the person asks for, including inside the factory flow.
---

Work in the selected product's folder (the one its `product.json` names, for the product the request is about). Do not create a generic `app/`. If the product's folder does not exist yet, the scope must have been agreed in `plan` first.

Keep test commands, file layout and debugging mechanics out of what you say unless they help or the person asks.

Build into the structure in the product's `BLUEPRINT.md` and the conventions for its kind (its kit's rules, printed by `npx software-factory rules <product>`, and the company's own), keeping its promises. Use the library the kit's libraries table names for each job. When a job has no row (in the kit's table or the blueprint's `## Libraries`), choose what the platform gives, then a widely used, maintained library, and add the row with why to the blueprint in the same change; never write your own for it without a row that says why no library fits. The factory's checks refuse a package no table names that the branch adds. Choose routine files and modules within those parts yourself. If a new responsibility, user-visible behavior or technology is needed, return to `plan` for that choice before building it.

Build the checks in the run's check plan, each at the cheapest level that shows it works: a unit test, then the server's tests, and a browser test only for what nothing cheaper can show: one of the product's few core journeys (signing in, making and finding its main things), or what lives only in the browser (keyboard and focus, dragging, a layout that must not move). Wording, formatting, sums, rules, permissions and what the server keeps are unit or server tests, even when a person sees them on a screen; looks, sizes and contrast are checked by eye in the run. Before writing a browser test, look whether a unit or server test already shows the same thing, and add a step to an existing journey rather than a new test. Every test runs in every later `verify` that needs it, so a slow one costs every card after it: a browser test over ten seconds says why in a comment, and one that repeats another test is not added. A product with many browser tests runs only the ones a change needs (its kit's rules say how). Never take screenshots inside a test: nothing looks at them and they slow every run; take them with the browser for the run's report. A check that cannot run yet (no device, no database) stays written down as unverified; never report it as passed.

When the code shows the behaviour is made somewhere other than the plan names, change it at its real place and say so on the card; never add the change beside it.

Before building, make sure there is something to build: other work may have fixed the problem or added the feature since the request was made.
Spend a few minutes: try the problem as described (the narrowest test, the code it names, the product when cheap to start), or look for the feature where it belongs.
When the problem no longer happens or the feature is there already, build nothing and say what you tried and saw; in the factory, end with `STATUS: already-done`.
When you are not sure, build as asked.

**List what the change reaches** before you build ([reach.md](reach.md)): the other places that show the data you change, the other users of a shared part. Write it in the run file under "Reach"; the check reads it.

1. **Find how tests run.** Look in the product for its existing test setup and its full check (the `verify` command in its `product.json`). If there is none, use the tool agreed in `plan`; return there if a material tool choice is still open.
2. **Write one failing test** for the first thing the request needs. Run it and see it fail for the right reason (the feature is missing, not a typo). Commit the test.
3. **Write the least code that makes it pass.** Run the test, then the tests near what you changed and the type check. Run the full check (the product's `verify`) once, when the agreed scope is built, not after every slice. In the factory, leave it to the factory: it runs it after your turn.
4. **Commit** with a message that says what changed and why.
5. **Repeat** for the next check until everything in the run file's "Plan and checks" passes.

**Keep files small** (`software-factory check-size` refuses it otherwise), so parallel cards don't collide.
Code stays within 400 lines a file, a page within 1,200 words, and no line goes past 300 characters: a long text in code is written one sentence per line.
What every card adds to (words, lessons) goes in one file per area.
A file already past a limit may not grow: move a part out first.

For a common problem, use what the framework and the product's libraries provide, then a widely used library; write your own only when none fits, and say why in the run. A new library the plan did not name goes back to `plan`.

Build only what the request asks for; put anything extra you noticed under "Later" in the run file.

If a check cannot be a test (a look, a feel, a device screen), say so, build it, and leave it for `demo`.

**Keep what describes the product true, in the same change.** What was built is described where people and agents look it up: bring each feature's page (docs/reference/features/) in line with it (what it does, its rules, what was checked); add a new promise to the product's `BLUEPRINT.md` and fix any promise or structure line the build changed (if it departed from the blueprint, say so and fix it, or note the difference under Open; no history in the blueprint); keep its `product.json` true. Keep the prototype demo true too: when the change adds a part people see (a page, a table, a module) and the factory names a demo every prototype starts from (`prototype.demo` in `factory/factory.json`), set that part up there with a few made-up rows, so the next prototype can show it. That demo is the real environment: a change that hands a value between parts gets one test in it, and a change to what the product keeps updates its data. What the run taught beyond that (traps, conventions, decisions, design rules) is for `record-learnings`.

If you need an account or a purchase, ask. A key the product needs from outside (an API key, a sign-in's keys) is not a reason to stop: [keys from outside](keys.md) says what to do.

Build in slices and continue through the agreed scope without renewed permission. Investigate failures yourself; go back to `plan` when fixing one needs a material change to the plan. Documentation-only instruction edits need review and applicable validation, not artificial failing code tests.
