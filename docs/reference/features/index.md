# Features

[Knowledge base](../../index.md) · [Reference](../index.md)

**Type:** Index · Answers: what can Kobble do today, and where does each feature live?

Behavior, code, checks; tests are in `packages/server/test/`.

| Feature                                                          | What it is                                                                                             | Brought by   | Page                |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------ | ------------------- |
| [The Factory](factory.md)                                        | Bolt, [the build line](build-line.md), [one session](one-session.md), [kits](what-must-always-work.md) | Factory      | `/factory`          |
| [Factory readiness and run history](factory-history.md)          | Preparing build tools and tracking stops and retries                                                   | Factory      | `/factory/flow`     |
| [Stuck and paused cards](stuck-and-paused-cards.md)              | Stuck, Pause, Resume, Take it back, Close card                                                         | Factory      | `/factory`          |
| [Stuck cards](stuck-cards.md)                                    | The Stuck bar and popup                                                                                | Factory      | `/factory`          |
| [Taking over a card](taking-over-a-card.md)                      | Build here, a card another computer's factory holds                                                    | Factory      | `/factory`          |
| [Ready cards](ready-cards.md)                                    | Ready: nothing left to decide                                                                          | Factory      | `/factory`          |
| [The status sign on a card](building-status.md)                  | What the builder does on each Building card, from any computer                                         | Factory      | `/factory`          |
| [When GitHub hiccups](github-hiccups.md)                         | Trying again, the ten-minute pause, opening only the pull request next time                            | Factory      | `/factory`          |
| [A card's steps, live](live-steps.md)                            | A running card's line goes to the page alone                                                           | Factory      | `/factory`          |
| [Merging](merging.md)                                            | Merge, Auto-merge, a clash settled by the builder                                                      | Factory      | `/factory`          |
| [A card's page, and Review](card-page.md)                        | The page, its ticks, Review                                                                            | Factory      | `/factory`          |
| [The builder's checks](factory-checks.md)                        | [Which run](checks-that-ran.md), [unreliable tests](unreliable-test.md), refused pushes                | Factory      | `/factory`          |
| [Try it, the step](feature-check.md)                             | Somebody else tries a built card: how it ends                                                          | Factory      | `/factory`          |
| [A copy's own settings](copy-settings.md)                        | A copy's settings, and what the builder is told without an example                                     | Factory      | `/factory`          |
| [Planning (explorations)](explorations.md)                       | Doodle, the board, the plan, hand-off                                                                  | Explorations | `/planning`         |
| [Quick questions in an exploration](exploration-questions.md)    | Doodle's quick questions, one at a time                                                                | Explorations | `/planning/<id>`    |
| [Bolt's question about a goal](goal-questions.md)                | A question about what should be true goes to Explore, and back to the card                             | Explorations | `/planning/<id>`    |
| [The Expert does its point](expert-does.md)                      | Do it, the Expert's own changes on the board and their label                                           | Explorations | `/planning/<id>`    |
| [The Expert asks before the drawing](expert-asks.md)             | One question about the team's business before Doodle draws; Why? explains                              | Explorations | `/planning/<id>`    |
| [What was agreed reaches the builder](agreed-reaches-builder.md) | Drawings as pictures; the builder asks on a gap                                                        | Explorations | hand-off            |
| [Drawings](drawings.md)                                          | the drawings on boards made before cards                                                               | Explorations | `/planning/<id>`    |
| [Sketch notes](sketch-notes.md)                                  | new, open                                                                                              |              |                     |
| [The real environment](environment.md)                           | every factory's real, running copy of its product that cross-part tests use (Kobble's: Acme)           | Factory      | `npm run acme`      |
| [Prototypes and made-up worlds](prototypes.md)                   | Doodle's build, variants, the made-up world and its states                                             | Explorations | `/planning/<id>`    |
| [Closed copies](closed-copies.md)                                | Prototypes and trial copies reach only this computer; the AI made up; situations                       | the core     | none                |
| [Prototype versions](prototype-versions.md)                      | Every version kept, going back, what Doodle knows                                                      | Explorations | `/planning/<id>`    |
| [Bigger](prototype-bigger.md)                                    | A prototype over the board at a device's size                                                          | Explorations | `/planning/<id>`    |
| [Its address](prototype-address.md)                              | An address kept across restarts                                                                        | Explorations | `/planning/<id>`    |
| [Start over](prototype-start-over.md)                            | Start a prototype from fresh demo data; the setup kept working                                         | Explorations | `/planning/<id>`    |
| [Joined from the start](prototype-based-on.md)                   | A prototype's arrows from the ideas it is built from                                                   | Explorations | `/planning/<id>`    |
| [Signals](signals.md)                                            | The live app, tests and feedback as signals; the "already" check; Fix, Explore                         | Signals      | `/signals`          |
| [Sieve](sieve.md), [its board](sieve-board.md)                   | Going through what waits: tickets in groups, Next, what the team does with one                         | Signals      | `/signals`          |
| [Interviews](interviews.md)                                      | Interviews put in as audio, video, documents or text, read into signals                                | Signals      | `/signals`          |
| [Sieve and the Backlog](sieve-backlog.md)                        | What a thing's buttons do to the Backlog's issues in it                                                | Signals      | `/signals`          |
| [A ticket in the list](sieve-rows.md)                            | A ticket's row and buttons, Hand off N clear ones                                                      | Signals      | `/signals`          |
| [Planned cards](planned-cards.md)                                | Big work waits in To do under a label until Let in                                                     | Factory      | `/factory`          |
| [To do](to-do-order.md)                                          | Drag, Build next                                                                                       | Factory      | `/factory`          |
| [Sprocket's action cards](sprocket-cards.md)                     | A signal Sprocket made and a card it paused show as a small card                                       | Sprocket     | every page          |
| [Quiet hand-off](quiet-hand-off.md)                              | A hand-off closes the window; a toast links to the card in To do                                       | Explorations | `/planning/<id>`    |
| [Unfinished hand-off](unfinished-hand-off.md)                    | A hand-off that stopped part-way, and cards that reach To do another way                               | Explorations | `/planning/<id>`    |
| [The Planning page](explorations-page.md)                        | Open boards only, each with its prototype's live picture                                               | Explorations | `/planning`         |
| [Personas](personas.md)                                          | The real kinds of customer the app is for                                                              | Personas     | `/testing`          |
| [Testing](testing.md)                                            | Mimic living a few days in the app as one persona                                                      | Testing      | `/testing`          |
| [A bug\'s reproduction](bug-reproduction.md)                     | Seeing it again                                                                                        | Testing      | `/testing`          |
| [Shipping](releases.md)                                          | The next version, ready                                                                                | Releases     | `/shipping`         |
| [Rolling out](rolling-out.md)                                    | GitHub\'s workflows and the project\'s hook after a release                                            | Releases     | `/shipping`         |
| [Release numbers](release-numbers.md)                            | Which number ships                                                                                     | Releases     | `/shipping`         |
| [Looking back](looking-back.md)                                  | What went oddly                                                                                        | Factory      | on the card         |
| [Sprocket](sprocket.md)                                          | The guide on every page, its window, and its plugs                                                     | the core     | every page          |
| [The feedback board](feedback-board.md)                          | Wishes and bugs sent to the people who make Kobble                                                     | the core     | Sprocket's window   |
| [Home](home.md)                                                  | Blocks the team arranges                                                                               | the core     | `/home`             |
| [System](system.md)                                              | The product's parts as a map                                                                           | the core     | `/system`           |
| [The Marketplace and extensions](marketplace-and-extensions.md)  | Extensions, connections, kits, stages                                                                  | the core     | `/marketplace`      |
| [Projects](projects.md)                                          | One Kobble for several projects: the picker, adding one                                                | the core     | the sidebar         |
| [Settings and updates](settings-and-updates.md)                  | Settings, updates, the usage log                                                                       | the core     | `/settings`         |
| [The usage log](usage-log.md)                                    | What is recorded of an exploration, for a study                                                        | the core     | `/settings`         |
| [Kobble's upgrades](kobble-upgrades.md)                          | Its pull request                                                                                       | the core     | `/settings`         |
| [Setup](setup.md)                                                | Setting up with the coach                                                                              | the core     | before a factory    |
| [Steering a kobold](steering.md)                                 | Words said while a kobold works                                                                        | the core     | every chat          |
| [Voice](voice.md)                                                | Talking instead of typing, on this computer                                                            | the core     | setup, explorations |
| [The theme](theme.md)                                            | The company's look, in `factory/theme.css`                                                             | the core     | every page          |
| [The knowledge base](knowledge-base.md)                          | Its shape, kept in every factory                                                                       | the core     | `docs/`             |

How these pieces fit together: [how Kobble is built](../../explanation/how-kobble-is-built.md).
