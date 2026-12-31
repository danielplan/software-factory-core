# Other parts

[Knowledge base](../index.md) · [UI docs](index.md)

**Type:** Reference · Answers: what else is there, before I draw something new?

Parts of the app that have no page of their own: each does one job in one kind
of place. A new shared part gets a page, or a line here; a test names the ones
that have neither.

## Chats and kobolds

| Part                                                                | What it is                                         |
| ------------------------------------------------------------------- | -------------------------------------------------- |
| `packages/dashboard/src/components/ai-elements/chat.tsx`            | the thread of a chat with a kobold                 |
| `packages/dashboard/src/components/ai-elements/prompt-input.tsx`    | the box a person writes to a kobold in             |
| `packages/dashboard/src/components/ai-elements/choices.tsx`         | the answers to tap under a kobold's question       |
| `packages/dashboard/src/components/ai-elements/choices-several.tsx` | what is ticked, under answers where several may be |
| `packages/dashboard/src/components/ai-elements/choices-own.tsx`     | their own idea, a field as the last answer         |
| `packages/dashboard/src/components/ai-elements/choices-row.tsx`     | the frame, number and tick of an answer's row      |
| `packages/dashboard/src/components/ai-elements/choice-icons.tsx`    | the small pictures an answer may have              |
| `packages/dashboard/src/components/ai-elements/confirmation.tsx`    | a statement to confirm with a yes or a change      |
| `packages/dashboard/src/components/chat-send.tsx`                   | the round send arrow of every chat                 |
| `packages/dashboard/src/components/chat-stopped.tsx`                | why a kobold could not answer, with Try again      |
| `packages/dashboard/src/components/chat-pictures.tsx`               | pictures put into a chat                           |
| `packages/dashboard/src/components/talk-button.tsx`                 | the round microphone of every chat                 |
| `packages/dashboard/src/components/ui/bubble.tsx`                   | one message                                        |
| `packages/dashboard/src/components/ui/message.tsx`                  | a message with who said it                         |
| `packages/dashboard/src/components/ui/message-scroller.tsx`         | a thread that stays at the newest words            |
| `packages/dashboard/src/components/ui/trace.tsx`                    | what a kobold did, as quiet lines                  |
| `packages/dashboard/src/components/agent-trace.tsx`                 | a kobold's trace as in a terminal                  |
| `packages/dashboard/src/components/agent-panel.tsx`                 | an agent's files and tools, only to read           |
| `packages/dashboard/src/components/voice/voice-view.tsx`            | a voice call, in place of the box                  |
| `packages/dashboard/src/components/voice/voice-orb.tsx`             | the glow of a call                                 |
| `packages/dashboard/src/components/voice/voice-status.tsx`          | the line under the glow                            |
| `packages/dashboard/src/components/voice/heard-words.tsx`           | the words while a person speaks                    |
| `packages/dashboard/src/components/voice/language-switch.tsx`       | the language a person speaks                       |
| `packages/dashboard/src/components/meet/face.tsx`                   | a face that opens the kobolds' panel               |
| `packages/dashboard/src/components/meet/figure.tsx`                 | a kobold on its spot                               |
| `packages/dashboard/src/components/meet/kobold-group.tsx`           | the sidebar's row of kobolds                       |
| `packages/dashboard/src/components/meet/name-tag.tsx`               | who works where                                    |
| `packages/dashboard/src/components/meet/team-panel.tsx`             | the panel with all kobolds                         |
| `packages/dashboard/src/components/meet/workshop.tsx`               | the kobolds as a little workshop                   |

## The frame around pages

| Part                                                             | What it is                          |
| ---------------------------------------------------------------- | ----------------------------------- |
| `packages/dashboard/src/components/layout/shell.tsx`             | the frame every page sits in        |
| `packages/dashboard/src/components/layout/sidebar.tsx`           | the way around Kobble               |
| `packages/dashboard/src/components/layout/sidebar-links.tsx`     | one row of the sidebar              |
| `packages/dashboard/src/components/layout/factory-nav.tsx`       | the factory's rows in the sidebar   |
| `packages/dashboard/src/components/layout/docs-menu.tsx`         | Docs in the sidebar                 |
| `packages/dashboard/src/components/layout/team-pages.tsx`        | a team's own pages in the sidebar   |
| `packages/dashboard/src/components/layout/page-count.tsx`        | the count beside a page's name      |
| `packages/dashboard/src/components/layout/page-kobold.tsx`       | the kobold on a page's row          |
| `packages/dashboard/src/components/layout/no-page.tsx`           | an address no page has              |
| `packages/dashboard/src/components/layout/sprocket-messages.tsx` | what was said in Sprocket's window  |
| `packages/dashboard/src/components/layout/action-card.tsx`       | what Sprocket did, under its answer |
| `packages/dashboard/src/components/layout/hand-off-card.tsx`     | what was handed to Bolt, as it goes |
| `packages/dashboard/src/components/layout/on-its-way.tsx`        | a hand-off's faces, on its way      |
| `packages/dashboard/src/components/layout/persona-card.tsx`      | a persona Sprocket proposes         |
| `packages/dashboard/src/components/projects/project-picker.tsx`  | the project picker                  |
| `packages/dashboard/src/components/projects/add-project.tsx`     | the Add project dialog              |
| `packages/dashboard/src/components/projects/folder-browser.tsx`  | picking a folder on this computer   |
| `packages/dashboard/src/components/projects/project-tile.tsx`    | a project's colour tile             |

## Small pieces

| Part                                                       | What it is                                                     |
| ---------------------------------------------------------- | -------------------------------------------------------------- |
| `packages/dashboard/src/components/page-bits.tsx`          | a source's icon, a type's pill, a persona's face and a chevron |
| `packages/dashboard/src/components/home/box.tsx`           | a widget on Home: its frame and face                           |
| `packages/dashboard/src/components/home/needs-row.tsx`     | one row of Home's Needs you                                    |
| `packages/dashboard/src/components/home/day-bars.tsx`      | the days as small bars, on Home                                |
| `packages/dashboard/src/components/home/lazy-day-bars.tsx` | those bars, the chart read when needed                         |
| `packages/dashboard/src/components/card-type.tsx`          | a card's type as a chip                                        |
| `packages/dashboard/src/components/persona-tile.tsx`       | what a persona's card shows                                    |
| `packages/dashboard/src/components/status-light.tsx`       | the light of a product's part                                  |
| `packages/dashboard/src/components/exploration-state.tsx`  | how far an exploration is: Doodle draws, asks, or it is ready  |
| `packages/dashboard/src/components/work-dot.tsx`           | the still green dot of someone at work                         |
| `packages/dashboard/src/components/copy-button.tsx`        | a button that copies a text                                    |
| `packages/dashboard/src/components/markdown.tsx`           | text written in Markdown                                       |
| `packages/dashboard/src/components/card-line.tsx`          | a card page's line in a row, its Markdown shown                |
| `packages/dashboard/src/components/markdown-pictures.tsx`  | the pictures and diagrams in that text                         |
| `packages/dashboard/src/components/qr-code.tsx`            | an address for a phone's camera                                |
| `packages/dashboard/src/components/arrow.tsx`              | the arrow between products                                     |
| `packages/dashboard/src/components/add-on-looks.tsx`       | how an add-on looks in the Marketplace                         |
| `packages/dashboard/src/components/connected-board.tsx`    | the board work is tracked on                                   |
| `packages/dashboard/src/components/screen-view.tsx`        | a page a team's own extension describes                        |
| `packages/dashboard/src/components/ui/input-group.tsx`     | a field with things inside its frame, as in a chat box         |
| `packages/dashboard/src/components/ui/sonner.tsx`          | where toasts show                                              |
