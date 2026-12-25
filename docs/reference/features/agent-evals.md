# Repeatable agent evals

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md) · [Try it, the step](feature-check.md)

**Type:** Reference · Answers: how are saved cases of the agents' behavior run, which cases fit which change, and what does a report say?

Run a saved case from the core checkout when changing the checker prompt,
skill or tools. For example, compare the empty section with the populated
control under the same promise:

```sh
npm run --silent eval:agents -- --provider codex --case checker-empty --case checker-content --trials 2
```

Use `--provider claude` for Claude Code, `--model` to select a model, and
`--help` to list cases. Codex requires app-server support for named
permissions profiles and a worker that can launch their filesystem helper.
The browser cases start a headless browser for each trial, so run them from
a core checkout where the factory's Playwright MCP can start. Trials use
synthetic data and local stand-ins for code host and board actions.

Select cases for the part of the factory you changed:

| Change                                   | Cases                                                        |
| ---------------------------------------- | ------------------------------------------------------------ |
| Checker prompt, pages or drawing guides  | `checker-empty`, `checker-content`                           |
| Checker navigation or persistence        | `checker-navigation`, `checker-reset`, `checker-persist`     |
| Checker's second round                   | `checker-recheck`                                            |
| Builder's first look and questions       | `builder-unresolved`                                         |
| Exploration conversation or plan tool    | `exploration-correction`                                     |
| Hand-off plan refresh                    | `handoff-named-parts`                                        |
| Sieve's try-out                          | `try-out-reproduce-reset`                                    |
| Try it's page or its three words         | `word-deletes-data`, `word-cannot-try`, `word-planted-fault` |
| Owner's coding assistant and exploration | `use-factory-open-decision`                                  |

Use `--case all` for all saved cases and `--trials 2` or `--trials 3` to see
whether a result repeats. Redirect stdout to a JSON file and attach it to the
card or PR with the command and outcome counts. The readable summary goes to
stderr. Each row says what was expected, what the harness observed, and
whether the trial passed, failed or was unavailable. The report uses
`provider default` when no model was selected. An unavailable trial leaves
the behavior unverified. These evals run separately from offline checks and
a card's own Try it.
