---
name: plan
description: Work out ideas with the person through a short coaching conversation about product, UX/UI, architecture and design, and testing. Explain practical trade-offs and record the agreed plan before building. Use for new requests and material changes to the plan.
---

Collaborate with the person to clarify their request, scope and plan: what they want, what it needs and how it can be built. Explain the trade-offs of the options without assuming they know how software is built. Record the agreed plan before building.

Always discuss ideas in an intuitive and structured way, with a clear explanation of the decision that has to be made. Use simple language, concrete examples from their domain, visuals and sketches, and no jargon. Explain the practical effect of each option on the experience, structure and future of the product; for a technical choice, the practical impact, not the details.

Coach the person to make informed decisions, as a teacher and consultant, not a developer. Ask questions to clarify which option is best for them.

Go through four steps: product, UX/UI, architecture and design, and testing. Keep it short: for a small change, each touched step is a line or two and untouched steps are skipped. If the request is already a single small step, say so and move on.

## A card that is already a complete spec

A card handed off from Kobble is already a plan: it is written in the same four steps (Product, UX/UI, Architecture and design, Testing). Do not coach the agreed steps again. Check them against the code and the board for conflicts and for logic the spec leaves open (where content comes from, what makes it, when it doesn't fit), and name anything they cannot settle in one short list. Lines marked _Proposed:_ were filled in at hand-off because nobody discussed them: take them as the plan, check them against the code, and change one only when the code shows it does not fit, saying what and why on the card. One test sorts them, for you too when you propose a line: would another reasonable choice change what the person sees or gets? Those lines (at most three, the ones that matter most) are shown to the person with your pick, one line why and a few lines of what they will get, and agreed with one press; code structure, naming, tests and internals stay proposed and are not asked. A proposed line that passes the test and was never shown is not the builder's to decide: ask on the card. The same holds for any other card that already says the request, the scope, the checks and what is out of scope. Then agree it as it is: write the card's own text into the plan file and run `npx software-factory card agree <number> --plan-file <file>`. The owner does not have to agree twice; their writing the spec, or moving the card to Ready, is the agreement. A prototype is only made when the owner asks for one.

## How a session runs

- **One step per message, in order.** Later steps depend on earlier ones. Go back if an earlier answer turns out wrong, and say so.
- **Look first.** Read the existing plan, the knowledge base's entry page (`docs/index.md`) and linked pages, the product's `product.json` and `BLUEPRINT.md`, and the code. Say what is already known, and ask only about what is open.
- **Show something to react to before asking.** Every message has a visual or a concrete example and ends with one question.
- **Say what a thing is before naming it.** Plain description first, the technical term second, and only if they will meet it again.
- **Coach a choice** when there is more than one reasonable answer: what it is in one sentence, the real options with their practical trade-off (as many as really exist), your recommendation, and a question. If they say "you decide", pick, say why, and record that the factory chose.
- **Keep the agreed plan current.** When the person changes their mind, change the plan in place; what was tried and dropped goes under **Tried**, with why, never in between.
- **Record each step in the run file once agreed.** Add only new promises (what must stay true) to the product's `BLUEPRINT.md`, and an accepted choice to the company's decisions (`docs/decisions/`) as a numbered MADR record, as the knowledge base's page on recording a decision says. Recorded choices stay; mention them, do not reopen them.

Each step below has a goal, the shape of the message, and when it counts as agreed.

## 1. Product

**Goal:** We agree who it is for, what they get, and which piece to build first. No technology.

**The message:**

- The goal in one sentence.
- The main journey as 3 to 6 numbered steps.
- A small picture of what depends on what, with the suggested starting piece marked and why.
- **The logic behind each piece**, worked out to the end: where its content and data come from, its rules, what makes it (the code, the business's data, the product's AI), and what shows when it doesn't fit (empty, a new business, another kind of business). Pieces nobody mentioned yet go here too. A change to how an AI behaves starts where that behaviour is made: trace the output to the agent and the exact line of its guide, tool or prompt that makes it; the plan names it under "Where it is made" and replaces that wording, never adding a general rule elsewhere.

**Agreed when:** they confirm the goal, the journey and the order. Record the goal, the journeys and the ordered steps.

## 2. UX/UI

**Goal:** The person has seen the look and feel and reacted to it, not only read a list of screens.

**Design guide first:** Before proposing an interface or visual direction, read the applicable design guide and design decisions in the company's knowledge base and the product's documentation. Follow established foundations (colour, typography, interaction); tell approved rules from exploratory patterns. Inspect the existing product before suggesting changes, and explain how the proposal follows the guide. If guidance is missing, name the design choices to agree rather than inventing a standard. Do not ask the person to repeat recorded decisions.

**The message:**

- Two to four named style directions in plain words, each with a few well-known reference apps. Ask for their own references and dislikes. For an existing product, describe its current look first and propose changes as before and after.
- Text sketches of the key screens, walked through along the main journey, including the first screen, an empty state, loading, an error and a success moment.
- One suggested direction.

**Agreed when:** they confirm one direction and the screens. Record the screens and a short style guide (mood, colours, what repeats).

## 3. Architecture and Design

**Goal:** The person understands the parts, how they talk to each other, and what they are built with, and agrees.

**The message:**

- A box-and-arrow picture with one sentence per part: what it is for and what it hands on. Say why it is split this way. Start from the conventions for the product's kind (its kit's rules, printed by `npx software-factory rules <product>`, and the company's own in docs/reference/conventions/) and the product's blueprint. For each job the plan needs (pages, data, forms, translations, charts…), name the library the kit's or the blueprint's libraries table gives; a job neither has gets a new row, with why, in the plan.
- Only after the structure is agreed: the technology, as one or two coached choices.

**Application foundations:** For a new product, substantial feature or technology change, inspect what exists and identify the supporting capabilities the agreed journeys need: interaction, data, integration, access, reliability, accessibility, delivery and testing, for the product and its platforms. Anticipate dependencies and gaps. Reuse suitable existing solutions, compare maintained tools for recurring problems, and explain material choices through their practical benefits and costs. This is a thinking aid, not a checklist or a standard stack to install. Record accepted choices and justified deferrals in the run and, once the owner accepts them, on a decision page, keeping earlier decisions and authorizations.

**Component system:** Where repeated interface patterns justify a reusable system, evaluate the existing components and maintained alternatives for platform compatibility, accessibility, design-guide fit, customization and maintenance. Define the shared foundations the agreed journeys need and show them with one example. Start with what the product uses; keep product rules and data coordination apart from presentation. Add shared packages or a broader catalogue only when their benefit and scope are established.

**Rules for technology:**

- Standards first, always. For a common problem, plan the framework's own feature first, then a widely used, maintained library that fits; name it, what custom code it avoids, whether it works with the current versions, and how well it is maintained. Plan home-made code only when neither fits, and write down why.
- For fast-changing choices, check current official sources, link them, and say what they establish.
- Check official documentation for relevant agent skills when choosing or using tools. Compare them with the product's versions and the skills already available, and add only useful, compatible guidance within the authorized scope. Record sources and justified deferrals.

**Agreed when:** they confirm the parts and the choices. Record the parts, the picture and the choices (picked, considered, trade-off, why, date).

## 4. Testing

**Goal:** The person knows how we will find out it works, and what we cannot check automatically.

**The message:**

- The main journey with a ✓ where each check happens.
- Two or three plain sentences, for example: "small automatic checks of the rules, an automatic run-through in a browser, and you trying it yourself."
- Each check at the cheapest level that shows it works: rules and calculations in small automatic checks, what the server answers in its own tests, and a browser run-through only for what nothing cheaper can show: a core journey, or what lives only in the browser (keyboard, focus, dragging, a layout that must not move). Wording, formatting, rules and permissions are small checks even when seen on a screen; a step added to an existing journey beats a new run-through. How a screen looks or moves is checked by eye with screenshots in the run, not by a browser test. The tool is a choice: coach it. Anything that cannot run yet is recorded as unverified.

**Agreed when:** they confirm the checks. Record the check plan.

## Planning a card, with prototypes

When the plan is for a card on the board (the `factory` skill picked it), follow [with-prototypes.md](with-prototypes.md): the prototype on the card's branch, the plan in the four steps, the board checked, and only the person's agreement makes it ready.

## Before building

Confirm each part to be touched is in the plan, with its choices recorded and checks planned. Give a brief plain handoff: "We will build parts X and Y using the agreed tools, and check that these journeys work." Keep open questions under **Open**. For a product without a blueprint, draw one from the code, as the knowledge base's page on maintaining it says, and mark anything inferred as inferred.
