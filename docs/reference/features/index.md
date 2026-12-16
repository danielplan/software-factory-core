# Features

[Knowledge base](../../index.md) · [Reference](../index.md)

**Type:** Index · Answers: what can Kobble do today, and where does each feature live?

One page per area a person meets: what it does, the rules that must hold,
where it lives in the server and the page, the decisions behind it, what is
checked and what is open. Test files named without a folder are in
`packages/server/test/`.

| Feature                                                          | What it is                                                                                                        | Brought by     | Page                |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------- | ------------------- |
| [The Factory](factory.md)                                        | The board, Bolt the builder, stuck cards, Continue, only passing work pushed                                      | Factory        | `/build`            |
| [Stuck and paused cards](stuck-and-paused-cards.md)              | Stuck, Pause, Resume, Take it back, Close card                                                                    | Factory        | `/build`            |
| [Taking over a card](taking-over-a-card.md)                      | Build here, a card another computer's factory holds                                                               | Factory        | `/build`            |
| [Ready cards](ready-cards.md)                                    | A card is Ready only when no owner decision is left: the readiness check at agree time                            | Factory        | `/build`            |
| [The status sign on a card](building-status.md)                  | What the builder does on each Building card, from any computer                                                    | Factory        | `/build`            |
| [When GitHub hiccups](github-hiccups.md)                         | Trying again, the ten-minute pause, opening only the pull request next time                                       | Factory        | `/build`            |
| [A card's steps, live](live-steps.md)                            | A running card's line goes to the page alone                                                                      | Factory        | `/build`            |
| [Merging](merging.md)                                            | Merge, Merge all, Merge by itself, a clash settled by the builder                                                 | Factory        | `/build`            |
| [Review answer](review-answer.md)                                | Next step                                                                                                         | Factory        | `/build`            |
| [The builder's checks](factory-checks.md)                        | How a card's checks run, again after a fix, and what a refused push says                                          | Factory        | `/build`            |
| [The feature check](feature-check.md)                            | A checker uses the product like a person: journeys, errors, stand-ins, couldn't test                              | Factory        | `/build`            |
| [A copy's own settings](copy-settings.md)                        | A copy's settings, and what the builder is told without an example                                                | Factory        | `/build`            |
| [Explorations](explorations.md)                                  | Doodle, the whiteboard, the hand-off card                                                                         | Explorations   | `/explore`          |
| [Quick questions in an exploration](exploration-questions.md)    | Doodle's quick questions, one at a time                                                                           | Explorations   | `/explore/<id>`     |
| [What you'll get](what-you-will-get.md)                          | Before a hand-off, the expected result and the few choices that change it, with one press                         | Explorations   | `/explore/<id>`     |
| [The Expert does its point](expert-does.md)                      | Do it, the Expert's own changes on the board, their label, Keep and Undo                                          | Explorations   | `/explore/<id>`     |
| [What was agreed reaches the builder](agreed-reaches-builder.md) | Drawings as pictures; the builder asks on a gap                                                                   | Explorations   | hand-off            |
| [Drawings](drawings.md)                                          | the open question drawn on the board, answered Yes, Change or No                                                  | Explorations   | `/explore/<id>`     |
| [The real environment](environment.md)                           | every factory's real, running copy of its product that cross-part tests use (Kobble's: Acme)                      | Factory        | `npm run acme`      |
| [Prototypes and made-up worlds](prototypes.md)                   | Doodle's build, variants, the made-up world and its states                                                        | Explorations   | `/explore/<id>`     |
| [Prototype versions](prototype-versions.md)                      | Every version kept, going back, what Doodle knows                                                                 | Explorations   | `/explore/<id>`     |
| [Bigger](prototype-bigger.md)                                    | A prototype over the board at a device's size                                                                     | Explorations   | `/explore/<id>`     |
| [Its address](prototype-address.md)                              | A prototype keeps its address across a restart; Doodle can set it                                                 | Explorations   | `/explore/<id>`     |
| [Start over](prototype-start-over.md)                            | Start a prototype from fresh demo data; the setup kept working                                                    | Explorations   | `/explore/<id>`     |
| [Joined from the start](prototype-based-on.md)                   | A prototype's arrows from the ideas it is built from                                                              | Explorations   | `/explore/<id>`     |
| [Signals](signals.md)                                            | The live app, tests and feedback as signals; the "already" check; Fix, Explore                                    | Signals        | `/signals`          |
| [Sieve](sieve.md)                                                | Going through the new signals: things to hand off or explore, proposals the team confirms; the Backlog's issues   | Signals        | `/signals`          |
| [Interviews](interviews.md)                                      | Interviews put in as audio, video, documents or text, read into signals; recordings written down on this computer | Signals        | `/signals`          |
| [Sieve and the Backlog](sieve-backlog.md)                        | What a thing's buttons do to the Backlog's issues in it                                                           | Signals        | `/signals`          |
| [A card of Sieve's things](sieve-rows.md)                        | The quick actions on a card, the ready check, Hand off N                                                          | Signals        | `/signals`          |
| [Planned cards](planned-cards.md)                                | Agreed big work waits in To do under a label until Let in                                                         | Factory        | `/build`            |
| [Sprocket's action cards](sprocket-cards.md)                     | A signal Sprocket made and a card it paused show as a small card with Open                                        | Sprocket       | every page          |
| [Quiet hand-off](quiet-hand-off.md)                              | A hand-off closes the window; a toast links to the card in To do                                                  | Explorations   | `/explore/<id>`     |
| [Unfinished hand-off](unfinished-hand-off.md)                    | A hand-off that stopped part-way, and cards that reach To do another way: handed off, never written again         | Explorations   | `/explore/<id>`     |
| [The Explorations page](explorations-page.md)                    | Open boards only, each with its prototype's live picture                                                          | Explorations   | `/explore`          |
| [Personas](personas.md)                                          | The real kinds of customer the app is for                                                                         | Personas       | `/personas`         |
| [Testing](testing.md)                                            | Mimic living a few days in the app as one persona                                                                 | Testing        | `/testing`          |
| [Releases](releases.md)                                          | A numbered release with notes from the merged pull requests                                                       | Releases       | `/releases`         |
| [Retrospectives](retrospectives.md)                              | How each card was built; the app's problems as signals, the factory's to Kobble                                   | Retrospectives | `/retrospectives`   |
| [Sprocket](sprocket.md)                                          | The guide on every page, its window, and its plugs                                                                | the core       | every page          |
| [The feedback board](feedback-board.md)                          | Wishes and bugs sent to the people who make Kobble                                                                | the core       | Sprocket's window   |
| [Home](home.md)                                                  | Blocks from the installed extensions, arranged by the team                                                        | the core       | `/home`             |
| [System](system.md)                                              | The product's parts as a map                                                                                      | the core       | `/system`           |
| [The Marketplace and extensions](marketplace-and-extensions.md)  | Installing extensions, connections, kits, own extensions, stages                                                  | the core       | `/extensions`       |
| [Projects](projects.md)                                          | One Kobble for several projects: the picker, adding one                                                           | the core       | the sidebar         |
| [Settings and updates](settings-and-updates.md)                  | Settings tabs, updates of the folder and of Kobble, the usage log                                                 | the core       | `/settings`         |
| [What an update clears](what-an-update-clears.md)                | Files put back or cleared first                                                                                   | the core       | `/settings`         |
| [After an update](after-an-update.md)                            | The factory and an open page restarting on the new Kobble                                                         | the core       | `/settings`         |
| [Setup](setup.md)                                                | Setting up a factory with the setup coach                                                                         | the core       | before a factory    |
| [Steering a kobold](steering.md)                                 | Words said while a kobold works show where it took them in                                                        | the core       | every chat          |
| [Voice](voice.md)                                                | Talking instead of typing, on this computer                                                                       | the core       | setup, explorations |
| [The theme](theme.md)                                            | The company's look, in `factory/theme.css`                                                                        | the core       | every page          |
| [The knowledge base](knowledge-base.md)                          | Its shape, kept in every factory                                                                                  | the core       | `docs/`             |

How these pieces fit together: [how Kobble is built](../../explanation/how-kobble-is-built.md).
