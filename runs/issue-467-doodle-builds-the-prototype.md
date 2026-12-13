# Doodle builds the prototype itself, in the same chat (card #467)

## Request

[Card #467](https://github.com/danielplan/software-factory-core/issues/467):
Tinker is gone from explorations. Doodle builds the prototype in its own
turn, with edit and command rights inside the prototype copy only; steering
reaches the running turn (coach/talk.ts `heard` → `claude.tell`); Stop ends it
and what was made stays; one `prototype` tool (`start`, `variant`, `keep`)
replaces make_prototype, change_prototype, try_prototype, dig_deeper,
keep_variant; `agree` goes; a situation switch on the prototype's frame;
"The prototype" section in the guide.

## First look

The problem is there: `turn-prompt.ts` RIGHTS is read-only, `making.ts` runs a
separate Tinker session (`maker-desk.ts` `askerFor`), `tinker-chat.ts` posts
Tinker messages, `after-tinker.ts` follows up.

## Design (decided)

- Rights: Doodle's turn keeps its cwd (the product's main checkout, so
  conversations resume) and gets `editFolder` = the idea's copies folder
  (`<project>-prototypes/<idea>/`): Edit and Write are refused in the main
  checkout and allowed there (claude.ts `disallowedFor`). Bash is added; Claude
  Code cannot limit Bash to a folder, so Bash commands that name the main
  checkout's path or a `.env` file are denied and the guide says to run every
  command in the copy. Model and effort: the maker settings (`makerModel`,
  `makerEffort`), the card's proposal.
- `prototype` tool `start` makes the board thing (as `make` did), the copy
  (worktree + packages), starts the app and says folder + address; it marks the
  prototype as being built by Doodle's turn. `variant` adds a variant to the
  board and says where to build it; `keep` makes the picked variant the
  baseline on the board and says what code to take out.
- At the end of Doodle's turn (answered, failed or stopped) the factory
  commits what is in each copy built in that turn, pushes, checks the app
  starts and its page answers (`finishMaking`, as before), keeps the version in
  the history, and tells the Expert (a new prototype, a bigger change).
- Steering needs no new code: `Talk.heard` tells the running turn.
- Queued changes, Tinker's line (`MakerDesk.wait`), the held-for-a-test queue,
  `cut-off.ts` resumes, `after-tinker.ts`, `tinker-chat.ts`, Tinker's chat
  messages: removed. A change asked while a persona tests the prototype is
  refused with a line (the test keeps one version).
- Start-setup (working out the start command, `start-setup.ts`) stays as the
  factory's own short helper run, no longer called Tinker.
- Old explorations: `from: "tinker"` messages and the `by: "tinker"` start
  marker stay readable (persisted data). Nothing new writes `from: "tinker"`;
  `start-setup.ts` still writes `by: "tinker"` when the factory works out a
  start command (the mark's name stays, so `starting-up.ts` keeps reading it).

## Plan and checks (order to build in)

1. Server: rights (`rightsFor`), `prototype` tool, start/variant/keep,
   finish at turn end, Tinker removed (talks, told, making, makers, tools).
   Unit tests: rights limited to the copy, steering reaches the turn, Stop
   keeps what was made.
2. Server: situation route (`GET/POST /api/kobble/explorations/situation`).
3. Dashboard: Tinker UI gone (messages, "Passed on to Tinker", words), Doodle's
   steps open while it works, message box usable, situation switch on the
   frame; words in en/it/de.
4. Guide: "The prototype" section; docs and BLUEPRINT follow the code.
5. Screens with the browser.

## Result (session 2)

All of the scope is built and committed:

- Server: Doodle builds in its own turn through the `prototype` tool
  (`start`, `variant`, `keep`) with Edit/Write only in the prototype's copy
  (`rightsFor`, `editFolder`), Bash denied for `.env` and the product's own
  checkout (Claude Code cannot limit Bash to a folder; the guide tells Doodle
  to run every command from the copy). Words typed while it builds reach the
  running turn (`Talk.heard` -> `claude.tell`), Stop ends it and what was made
  is committed and checked (`finishing.ts`). The next start waits for the last
  turn's finish. A change the Expert asked for that Doodle did not build is
  over when Doodle's turn ends (`ExpertDoes.prototypeDone(id, null, false)`).
  `edit` and `run` steps show in Doodle's message (`coach/kept-steps.ts`).
- Situation switch: `situations` on the exploration page and
  `POST /api/kobble/explorations/situation`; the dashboard row on the
  prototype's frame (`board/prototype-situations.tsx`).
- Dashboard: Tinker is gone (chat message, sidebar, meet panel, locales);
  old `from: "tinker"` messages read as plain words.
- Docs: decision 0078, the feature pages, kobolds, README, the prototype skill.

Checked: server tests (all 201 files), dashboard tests, core/launcher/kits/
skills/knowledge-base tests, `tsc` (both), eslint on the changed packages,
knip, depcruise (both), jscpd, `check:docs`, `check:docs-follow`.

Not checked: the screens with a running Kobble and a real Claude (the browser
check cannot keep a server running inside one command here): "show me" starting
a build, "make the button green" mid-run, the situation switch on a prototype.
Eslint still names two files of the Factory extension that are not part of this
card (`board-work.ts` over 300 lines, `connect-work.ts` `workFor` over 60).

## Refactor

Reviewed the changed boundaries (the `prototype` tool and its acts, `prototypes.ts` with `finishing.ts`/`workable.ts`/`building.ts`, the turn rights, the kept steps, the dashboard's chat and board). Dead code was already taken out (knip is clean), the files stay under their limits, and the old Tinker data (`from: "tinker"`, `by: "tinker"`, `TinkerJob`) is kept on purpose so old conversations still read. No further change worth making; no behaviour changed.

## Feature check (result)

Checked by a checker that did not build it, in the running copy: the copy's server (the demo project on port 4300) serving the dashboard built with `npm run build` (the dev server of the page could not start: its port is used by a program from another folder). Doodle there is the demo's stand-in, not a real Claude.

**It holds up.**

How to try it: open an exploration (`/explore/X-1`), send "Show me how it looks, build the prototype", then, while Doodle works, send "make the button green", then press Stop.

What I saw:

- The prototype's frame on the board has the situation switch with the product's situations by name (An everyday evening, A first visit, Monday for a bakery); one click posts to `/api/kobble/explorations/situation` and the picked one is shown as chosen on every prototype of the exploration. ![the board with the situation switch](factory/runs/issue-467-board.png) ![A first visit picked](factory/runs/issue-467-situation.png)
- "Show me" starts Doodle at once in the same chat; the message box stays open and the send button becomes Stop. ![Doodle working](factory/runs/issue-467-chat.png)
- A message sent mid-run shows as sent in the chat, and Doodle's building steps ("Built the prototype", "Starting a prototype") show in its own message; the prototype appears on the board while the run goes. ![steering mid-run](factory/runs/issue-467-steer.png)
- Stop ends the run, the step and the prototype it made stay, and the factory goes on to check that the prototype starts. ![after Stop](factory/runs/issue-467-stopped.png)
- No "Passed on to Tinker…", no Tinker message, no Tinker word anywhere on the screen; no errors in the browser's console, no failed requests.
- `doodle-builds.test.ts` (rights limited to the copy, words reach the running turn, Stop ends it) passes.

Not tried live (the demo has no real Claude): that words typed mid-run really change the real prototype's code within seconds, that Claude Code's Edit/Write/Bash rules refuse the product's main checkout, the three languages on screen (only English was looked at), and a real prototype app running under the situation switch (the demo's prototype cannot start an app). The owner tries these with their key: "show me", then "make the button green" mid-run, then the situation switch on the running prototype.

### Fixed while checking

- Two comments that still named Tinker (`coach/talk.ts` `post`, `prototypes/start-errors.ts` `whyOf`).

### Later

- Old conversations keep `from: "tinker"` messages and `TinkerJob` on purpose (so they still read); remove when no exploration has them.

## Feature check, after the newest main came in

**Could not test: no screen of this copy was reachable, so this check did not click the feature through.**

What I could not do and why:

- My prompt lists Kobble's server with its command but no address, and Kobble's page was not started by the factory (port 5173 is used by a program from another folder). Any address I might guess (the earlier check used the demo server on port 4300) is not named as this copy's, so I opened none. No journeys were walked and there are no new screenshots.
- Still never tried live, as in the first check: "show me" with a real Claude, "make the button green" mid-run changing the real prototype, Claude Code's Edit/Write/Bash rules refusing the product's own checkout, the three languages on screen, a running prototype under the situation switch.

What I did instead (not a substitute for the screen):

- Tests near the change pass on the merged branch: `doodle-builds` (rights limited to the copy; words reach the running turn; Stop ends it), `exploration-versions`, `handing-off`, `prototype-screen`, `talk-steps`, `test-wait`.
- `npm run typecheck` (server and dashboard) is clean.
- The first check (before main came in, commit 212b85f2, with screenshots `issue-467-*.png`) clicked the main flow against the demo's stand-in Doodle and found it holds up. The merge since then touched the coach guide, the check skill and other cards' files, not Doodle's building code (`git diff 212b85f2 HEAD --stat`).

What would make it testable: the prompt listing an address for the server and a page that starts (port 5173 free, or the factory picking another one).

## Feature check, again after the newest main (result)

**It holds up, and its main flow was clicked through to the end.**

Port 5173 was already free. The page's dev server is set to 4301 here, so I used this copy's server from its `product.json` (`node scripts/kobble-demo-server.mjs`, port 4300) with the dashboard built from the merged branch (`npm run build`). It answered between commands, so I stopped it by its process id when done. Doodle there is the demo's stand-in, not a real Claude.

### Journeys

1. **A person wants to see a prototype of an idea.** Steps: Explorations, open "One invoice a month for businesses", send "Show me how it looks, build the prototype". Happened: Doodle started at once in the same chat; the message box stayed open and Send became Stop; the building step showed in Doodle's own message and both prototypes appeared on the board. No "Passed on to Tinker", no Tinker message.
2. **A person wants to steer while Doodle works.** Steps: while it ran, sent "make the button green". Happened: it showed as sent in the chat (`POST /explorations/say` 200) and the run went on. ![steering mid-run](factory/runs/issue-467-steer-2.png)
3. **A person wants the prototype in another situation.** Steps: on prototype A's frame, clicked "A first visit". Happened: `POST /explorations/situation` 200; the pick shows as chosen on both prototypes of the choice, the frame lists the product's situations by name (An everyday evening, A first visit, Monday for a bakery).
4. **A person wants to stop the run.** Steps: pressed Stop. Happened: `POST /explorations/stop` 200; the run ended, the step and both prototypes stayed, the box is usable, the factory went on to check the prototype starts (the demo project has no app, so each frame says Doodle could not start it, with "Try again"). ![after Stop](factory/runs/issue-467-stopped-2.png)

After every action: no console errors or warnings, no failed requests.

### Not checked

- With a real Claude: "make the button green" changing real code within seconds; Claude Code's Edit/Write/Bash rules refusing the product's main checkout. The owner tries these with their key.
- A running prototype app under the situation switch (the demo project cannot start one).
- Italian and German on screen (the words are in all three catalogues, but I only looked at English).

### Later

- The demo's stand-in answer says "I'll build both ways" for any message; it does not react to "make the button green". That is the stand-in, not the product.

## Refactor (again, after the checks)

Nothing in the code changed since the first refactor review (the last two commits only add the feature checks to this run file). I looked again at the changed areas (the server's prototypes and coach folders, the dashboard's explorations extension): no file is over the 400-line limit, and the old Tinker data is still kept on purpose so old conversations read. No change made; no behaviour changed.

## Feature check, third time (result)

**It holds up, and its main flow was clicked through to the end.**

This time the page ran at http://127.0.0.1:5173/ (started by the factory) with its server behind it. Doodle there is the demo's stand-in, not a real Claude.

### Journeys

1. **A person wants to see a prototype of an idea.** Steps: Explorations, open "One invoice a month for businesses", send "Show me how it looks, build the prototype". Happened: Doodle started at once in the same chat ("Thinking it through"), the message box stayed usable and Send became Stop. No "Passed on to Tinker", no Tinker message. ![Doodle working](factory/runs/issue-467-chat.png)
2. **A person wants to steer while Doodle works.** Steps: while it ran, sent "make the button green". Happened: shown as sent in the chat (`POST /explorations/say` 200); Doodle's steps ("Built the prototype", "Starting a prototype") show in its own message while the two prototypes appear on the board. ![steering](factory/runs/issue-467-steer.png)
3. **A person wants the prototype in another situation.** Steps: on prototype A's frame, clicked "A first visit". Happened: `POST /explorations/situation` 200; the pick is shown as chosen on both prototypes, the situations are listed by name. ![situation](factory/runs/issue-467-situation.png)
4. **A person wants to stop and come back.** Steps: pressed Stop, reloaded the page. Happened: the run ended, the step and both prototypes stayed, the chosen situation survived the reload, the box is usable; the demo project has no app, so each frame says Doodle could not start it, with "Try again". ![after Stop and reload](factory/runs/issue-467-stopped.png)

The catalogue has the situation words in English, Italian and German; no "Tinker" word is left in any locale. Only English was looked at on screen.

### Not checked

- With a real Claude: "make the button green" changing real code within seconds; Claude Code's Edit/Write/Bash rules refusing the product's main checkout. The owner tries these with their key.
- A running prototype app under the situation switch (the demo project cannot start one).
- Italian and German looked at on screen.

### Noticed

- The browser console shows a React error on every page: a button inside a button in the Sprocket "Ask anything" bar (the Face's "Meet Sprocket and the team" button inside the ask button). It is not in this card's changes.

## Learnings recorded (last step)

- New lessons page `docs/reference/lessons/trying-kobble-in-a-copy.md` (listed in the lessons index): the copy's server serves the last built dashboard (`npm run build` first), the page's dev server is 4301, a server started detached survives between commands (stop it by its process id), the demo's Doodle is a stand-in and its project has no app.
- Decision 0078, the feature pages and the guide were written in session 2; nothing else to change.
- Later, a suggestion for the factory core: the check prompts could name the server's address (4300) and say to build the dashboard first, so a check never ends "could not test" for lack of an address.

## Feature check, fourth time (result)

**It holds up, and its main flow was clicked through to the end.**

The owner freed the page's port: it ran at http://127.0.0.1:5173/ (started by the factory) with its server behind it. Doodle there is the demo's stand-in, not a real Claude. The code did not change since the third check (only run notes and lessons were added).

How to try it: open an exploration, send "Show me how it looks, build the prototype", send "make the button green" while Doodle works, pick another situation on a prototype's frame, press Stop.

### Journeys

1. **A person wants to see a prototype of an idea.** Steps: Home, Explorations, "One invoice a month for businesses", sent "Show me how it looks, build the prototype". Happened: Doodle started at once in the same chat ("Thinking it through"); the box stayed usable and Send became Stop. No "Passed on to Tinker", no Tinker message. ![Doodle working](factory/runs/issue-467-chat-4.png)
2. **A person wants to steer while Doodle works.** Steps: sent "make the button green" mid-run. Happened: shown as sent in the chat (`POST /explorations/say` 200 twice); Doodle's step "Built the prototype" and "Starting a prototype" showed in its own message while both prototypes appeared on the board. ![steering](factory/runs/issue-467-steer-4.png)
3. **A person wants the prototype in another situation.** Steps: on prototype A's frame, clicked "A first visit". Happened: `POST /explorations/situation` 200; the pick shows as chosen on both prototypes, the frame lists the product's situations by name (An everyday evening, A first visit, Monday for a bakery) and the sample data (normal, empty, busy month). ![situation](factory/runs/issue-467-situation-4.png)
4. **A person wants to stop and come back.** Steps: pressed Stop, reloaded. Happened: `POST /explorations/stop` 200; the run ended, the step and both prototypes stayed, the chosen situation survived the reload, the box is usable; the demo project has no app, so each frame shows "Starting the prototype". ![after Stop and reload](factory/runs/issue-467-stopped-4.png)

No failed requests. The console holds only the two known errors (see Noticed), nothing new from this feature.

`doodle-builds.test.ts` passes (rights limited to the copy; words reach the running turn; Stop ends it). The only "tinker" names left in the code are for old stored data (`from: "tinker"`, `by: "tinker"`), kept on purpose.

### Not checked

- With a real Claude: "make the button green" changing real code within seconds; Claude Code's Edit/Write/Bash rules refusing the product's main checkout. The owner tries these with their key.
- A running prototype app under the situation switch (the demo project cannot start one).
- Italian and German on screen (the words are in all three catalogues; only English was looked at).

### Noticed

- Every page logs a React error: a button inside a button in the Sprocket "Ask anything" bar (the Face's "Meet Sprocket and the team" inside the ask button). Not in this card's changes.

## Learnings recorded (again, last step)

- Decision 0079 (from main: the chat waits while Doodle builds) is partly
  superseded by 0080; 0079 now says so at its top, as 0030 does.
- Correction: the `by: "tinker"` start marker is still written by
  `start-setup.ts`; only `from: "tinker"` chat messages are no longer written.
  `docs/reference/features/prototypes.md` already says so.
- Nothing else new: the lesson on trying Kobble in a copy was written before.
