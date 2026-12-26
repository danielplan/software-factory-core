# Software Factory

This folder, `factory/`, is the software factory for <company>, kept in the project's code: its settings (`factory.json`, with the products' folders) and its history (`runs/`). What the project knows is in its `docs/`, one space for its own documentation and the knowledge base; each product describes itself next to its code (`product.json`, `BLUEPRINT.md`).

<!-- company: one sentence on what the project is for. -->

When you are asked to build or change something, use the factory skills to plan, implement, verify and record the work. Start with the `factory` skill.

## Rules

- Ask before you build or change something that could affect the product scope, user experience, data ownership, or another decision that is not yours.
- Use simple, clear and consistent language in the code, comments, and documentation.
- Your users are not developers, but are curious and capable. Explain the trade-offs and the decisions you make, explain them in a way that is understandable to a non-technical person, and provide options when appropriate.
- Standards before home-made code. Before writing code for a common problem (validation, forms, routing, sign-in, data access, migrations, translations, dates, charts, layout, tests), use what the framework already provides, then a widely used, maintained library that fits it. Write your own only when neither fits, and say why on the card's page. When you find home-made code that a standard covers, propose replacing it.
- If the request could change more than one product, ask which one before coding.
- Ask for an account or a purchase instead of trying to get one. A key a product needs from outside (a sign-in's keys, a service's API key) is named in its `product.json` under `setup`, with the owner's steps to get it, and built with a stand-in: the factory asks the owner for it after the build and keeps it where no agent reads it.
- What is known lives in the repository: the knowledge base, a product's blueprint, a decision record. Never only in an agent's own memory (such as Claude Code's memory) or a chat, where no other agent or person finds it. When you find a note kept only there, write it into the knowledge base.
- Write down what is not done: unfinished items go into the product's blueprint (under Open) or on the card's page before the work is called done.
- Never loosen a check or add a lint-disabling comment without asking.
- Changes to this file or the folder structure get a row in `CHANGES.md`, with the reason, before you make them.
- The factory's skills (`.claude/skills/`, `.agents/skills/`) belong to the factory and are replaced at every upgrade: never edit them here. A convention of this company goes in the knowledge base (`docs/reference/conventions/`); one that would hold for any company is suggested to the factory core.

<!-- company: rules only this company has. -->

## The products

<!-- company: each product in one line: its folder, what it is and who uses it. The full description is its product.json and BLUEPRINT.md. -->

## Factory workflow

Start with the `factory` skill. It gives every card one page, `runs/issue-<card number>-short-name.md` (no card, no page), and routes through `plan` → `build` → `try-it` → `demo`. When the factory is connected to a board, work comes from its cards: `npx software-factory card` lists, plans and readies them (`npx software-factory card help`).

- `docs/index.md` is the knowledge base's entry point, organised with Diátaxis: `tutorials/` (learn by doing), `how-to/` (steps for a task), `reference/` (the products, `features/` one page per product feature, `conventions/` one page per kind of product, `lessons/` sorted the same way), `explanation/` (product intent and system context). `docs/decisions/` holds numbered MADR decision records. `docs/sources/` is immutable: add a newly dated source instead of editing. Runs are the only history.
- Each product has a `BLUEPRINT.md`: its kind, structure, what must always work, promises (what must stay true; ask before changing) and checks. How its kind of product is built: `npx software-factory rules <product>`, and the company's `docs/reference/conventions/`.
- After changing Markdown pages, run the knowledge base's checks (`npx software-factory check-docs`).
- `npm install` at the top of the project installs the factory, so `npx software-factory` runs the one the project pins. `npm run verify` at the top runs every product's `verify`, then the knowledge base's checks.
- The git hooks (`lefthook.yml`, installed by that `npm install`) run the format and knowledge base checks before a commit and each changed product's `verify` before a push; never bypass them with `--no-verify`. The core writes `lefthook.yml` and its scripts in `package.json` (`prepare`, `verify`, `check:docs`, `check:format`) again at every upgrade: the team's own hooks go in `factory/hooks.yml`, its own scripts under names of their own.
- Work reaches the main branch through a pull request: commit on a branch, push it and open one; never push to main directly. The Releases page writes a release's notes from the merged pull requests, so work pushed straight to main ships unlisted.

<!-- company: how to set up a fresh copy and run each product, or a link to the how-to page that says it. -->
