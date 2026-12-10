# Explorations

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: how does the team think an idea through with Doodle on a whiteboard, and how is the agreed version handed off as a card?

## What it does

Explorations (`#explore`) are where the team works out what to build from
an idea, with **Doodle**, the explorer. Doodle aligns with the team: it gets
their idea out and shapes it with them into a concept; the **Expert** checks
whether the concept makes sense. Neither asks for a goal or frames the idea
as a problem
([decision 0046](../../decisions/0045-doodle-aligns-the-expert-checks-the-concept.md)). An exploration starts from a signal
(Explore), from a sentence, from Sprocket, from the starting points setup
found, or from an open card in the board's Backlog, which waits in
Explorations until someone explores it.

## The whiteboard

Doodle draws first: the open question as a quick [drawing](drawings.md)
(a storyboard, a timeline, rules, a message, a screen …), answered on the
board with Looks right or a comment; a prototype only when the team asks to try
it in the app ([decision 0067](../../decisions/0067-doodle-draws-first.md)).

Each exploration has one board, a **whiteboard** to think on (React Flow, pan
and zoom). On it: the **Your idea** card (the team's idea in their own words: the
exploration's title and at most one line, set by Doodle's
`name_exploration`; a card like the others, not the board's anchor), what
was heard, choices with options A, B,
C and Doodle's recommendation (with their trade-offs, the options side by
side in a table: a row per point, such as cost or work, a cell per option;
each option is a short title of a few words, at most 60 letters (a letter
of the choice's own written in front, "B: Only when asked", is dropped,
and a name that is only that letter is refused), with what it means kept
apart in one short line under it, at most 90 letters (what you get or give
up; longer is refused, and the trade-offs go in the table). The card shows
these words whole; only longer words on older boards are folded to two
lines with a **More**. Which option Doodle recommends is its
`recommended`, never written into the words ("My pick: …" is refused). One
living diagram (Mermaid), drawn top to bottom with about ten boxes and at
most four side by side (subgraphs too); the server refuses one with more
than 12 boxes (`diagram-boxes.ts`, the plan's pictures too), so Doodle
splits it into two. A diagram on the board is always shown whole, never
cut: at its natural size when it fits, so its words read at the board's
size, its card growing with it up to 1100 pixels wide and 800 tall; a
bigger one shrunk to fit, keeping its shape, but never below three
quarters (its words stay at least 9 pixels), and past that its card grows
further; the board's layout makes room for the grown card. A click on it
(or Open large) shows it in a dialog with zoom (`diagram-size.ts`,
`diagram-view.tsx`); the plan's pictures open the same way. **Concept cards**
(below), small
**sticky notes** (Doodle's yellow, a few words each), the prototype, and
what the team adds themselves (pictures, files, links, notes, sketch cards
and pen marks, below). Doodle sorts the board into **groups** by topic, a
few words it chooses ("Sending the reminder"): each group is a named,
lightly tinted frame with its things packed together (ELK rectangle
packing). The groups and the loose things are laid out left to right along
their arrows (ELK, layered), which are rare, carry short labels and meet
each thing on the side facing the other (`floating-edge.ts`)
(`packages/dashboard/src/lib/group-layout.ts`,
[decision 0018](../../decisions/0018-board-by-topic-only-the-prototype-agreed.md)).
A thing a person moved stays where they put it, outside its group's frame;
the others move down where a moved thing is, so none ends up under it
(`packages/dashboard/src/lib/around-placed.ts`). The
Explorations overview shows each board in small, laid out the same way.

A **concept card** (`explain_concept`) explains an idea the team may not
know (a hash, an API key, a sign-in with Google) the first time it comes up:
its name, what it does in one or two plain sentences, and what it means
here, for their product and the decision in front of them. It is a few
lines, not a lesson. Each of Doodle's turns names the concepts already
explained on other explorations' boards
(`server/src/extensions/explorations/concepts.ts`), so none is explained
twice; the guide says to point at that exploration instead.

Doodle thinks before it answers, then keeps **one living picture** changed in
place, with decisions folded into it, open points marked "?", and few notes
([decision 0005](../../decisions/0005-whiteboard-not-pipeline.md)). It uses
the board's tools: look at the board, add notes, diagrams and choices,
change and remove things, link them, group them under a topic, point at
one, mark the prototype to build (with the variant it names, or else the
one shown), choose an option, and park another idea as an exploration of
its own. It also puts **web pages** on the board (`add_web_page`): a link
card with the page's address and a short line on what to look at there
(a competitor's prices, a service's offer), drawn as a card the layout
places; the page is read and photographed in the background, as a
person's link is (below).

People move things, ask the Expert from a card (**Get Expert opinion**), choose an option, add pictures
and click things to attach them to what they type next; Doodle hears what
they did with their next words. Words sent while it answers join that
answer, and **Stop** ends it.

### The team's own things

A toolbar floats at the foot of the board: **pen · note · file · link**.
What the team adds is blue and carries a "Yours" tag, so it reads apart from
Doodle's things. It is kept with the board (`board.json`, written by the
person, `by: "person"`), so it survives a reload and Doodle reads it:

- **Pen.** A stroke on empty space opens a **sketch card** around it (plain
  white, it grows with its strokes); a stroke that starts inside it joins it,
  one that starts outside opens another. A stroke on any other card stays
  inside that card and moves with it. The pen draws only inside one card:
  Doodle is given a picture of the card with the strokes on it (a stroke on
  its own is only a trail of dots). A mark on another card is told as its
  strokes alone, at the card's size and place. Esc leaves the pen; the X or
  Delete takes a card or a mark off.
- **Note.** A double-click on empty space (or the note tool) opens a one-line
  box; the note is a blue sticky note. Doodle hears a note at once, as the person's own words.
- **Picture, file and link.** The file tool opens a picker (any file,
  several at once). Ctrl/Cmd+V anywhere on the board (not while typing in the
  chat or a note), or dropping files or a link dragged from a browser, places
  a card at the pointer, or in the middle of the view when the pointer is off
  the board; several files land side by side. A png, jpg, gif or webp up to
  3.7 MB (what Doodle can look at) becomes a **picture card**; any other file
  (a PDF, a text, a spreadsheet, a slide deck, a recording, up to 25 MB)
  becomes a **file card**: its kind's icon, its name, kind and size, Open,
  and a player for sound and film. It is kept in the exploration's `files/`
  folder; the browser shows it only when that is safe (PDF, plain text,
  sound, film), anything else is downloaded under its own name. Doodle is
  told the file's type, size and path, and reads it (a PDF or a text
  directly, other kinds with a tool). A link card shows the page's preview picture, its title in
  bold and the site's icon and name; a click opens it in a new tab. Kobble's
  own server reads the page (title, site, preview picture, icon; no key, and
  only pages on the open web, never an address on the computer or its local
  network). The simple card (the site's icon, the address and the title) is
  shown at once and when a page shares no preview, is slow or fails.
  In the background the server then also asks the page once whether it
  lets itself be shown in a frame (its `X-Frame-Options` and the
  `frame-ancestors` rule of its `Content-Security-Policy`; the answer is
  kept on the link as `framed`), and takes a **photo of the page** at a
  computer's width (1440 × 900) with Playwright's own command, as the
  prototypes' pictures are taken, one page at a time, within a minute. The
  photo is kept in the exploration's `pictures/` folder and Doodle is told
  its path. A page that may be framed is shown **live** on the card (a
  sandboxed frame, scrolled without moving the board); one that refuses
  (most big sites) shows its photo, with a line saying why: the site does
  not let other sites show it live. Doodle is told the same, so it can say
  so when asked. Both have an **Open the page** button
  that opens the real page in a new tab. A page that cannot be asked or
  photographed (too slow, it refuses, on a private network) keeps the card
  as it was; adding the link never waits for any of this.
- **Taken in.** A thing fades to "Taken in" only once Doodle has answered
  with it in front of it, never by itself. Marks, pictures, files and links come with
  the person's next message; only the person removes a thing. Doodle may move
  and regroup what the team added, never change or remove it.
- **The view stays still.** Adding something does not re-fit or move the
  view; it still re-fits for what Doodle adds.

Not possible yet: arrows drawn between two cards, and words inside a sketch.

## The plan card

A small **Plan** button in the top bar (a dot per part for how far it is)
opens the plan card as a **spec** over the whole page: what the builder
will get at hand-off as its issue, written by Doodle while the team talks ([decision 0017](../../decisions/0017-plan-card-written-while-talking.md)).
It has four parts: **Product** (the concept: the main pieces and how they
work together, the rules, what happens in which case, what is left out),
**UI/UX** (screens, flow, words, states), **Tech** (data, services, where
keys live, cost, limits) and **Testing** (how the builder checks it;
Doodle writes it alone and never asks). Each line is **agreed** (the team
decided it) or **proposed** by Doodle, with why. Each part shows how far it is: agreed, proposed so
far, or not talked about yet; the Explorations list shows the same three
marks on each exploration.

- Doodle writes it with `write_card` (a part at a time: lines added,
  changed by id, removed), reads `past_builds` and gives `estimate_card`
  (and, over the team's limit, two to five parts). Its instructions show
  the card every turn with what is still open: its one question goes to
  the biggest gap once the topic at hand is settled.
- Each part explains itself with up to three **pictures**, Mermaid
  diagrams Doodle draws with `picture_card`: how the pieces of the
  concept connect (Product), how the screens connect (UI/UX), which parts talk to which,
  what happens in order and the data kept (Tech). Its instructions say
  which parts have a few lines and no picture yet.
- The spec view (`spec-view.tsx`) has the parts on the left to jump to,
  and the idea, the four parts with their lines and pictures, and the
  **decisions**: each choice the team answered, with the answer, its
  trade-offs (the chosen option tinted) and its sources. Its bar goes back
  to the board, shows the estimate, and has **Copy for GitHub** (the spec
  as Markdown) and **Looks right**. The issue the builder gets is the same
  text (`cardSpec`, `card-pictures.ts`): the pictures as Mermaid blocks,
  which GitHub draws, and the decisions as tables.
- In the spec a click on a line opens what can be done with it: **Fine**
  (a line Doodle proposed), **Change** (a few words, said to Doodle at
  once) and **Ask Doodle** (Doodle takes it up with the next words);
  **Looks right** accepts all of Doodle's ideas
  (`POST /api/kobble/explorations/card`). No checkboxes.

It is kept beside the board as `card.json` (`planCardSchema`, core
`kobble/plan.ts`), and shared through git like the board.

## Looking things up

Doodle reads the product, and also the web (`WebSearch`, `WebFetch`) when a
decision depends on facts the product cannot tell it: a service and its
price, a library, a rule, how known apps solve the same thing. It
searches with general words, never the product's name, a customer or the
product's data. Its steps show as "Searching online". What it found goes
on the choice as its **sources**, each with the day it was read.

## Trying the prototypes

Doodle has a browser (Playwright's MCP server, the one Mimic and Bolt use),
so it checks what really happens instead of guessing from the code
([decision 0063](../../decisions/0063-doodle-tries-the-prototypes.md)):
`try_prototype` starts a prototype on the board (a variant and page when
named) and gives its address, signed in, with its made-up world; Doodle
clicks through it and says what it tried in one line. While it tries, it
notices what is confusing or broken and brings that as an idea or a
question. Only short looks, only prototypes, never the live app.

The browser is one for each exploration (`doodle-browser.ts`): started for
its first turn and kept between turns, closed after 15 minutes of quiet or
when the extension stops. A turn waits at most 15 seconds for it; a browser
that does not start leaves the turn without one, and Doodle reads the code
as before. Its steps show as "In the browser: click".

## Ways to answer a choice

A choice keeps the part of the plan it decides (`area`, for Doodle; not
shown on the card) and how it is answered (`mode`): one option (as before), **several** (checkboxes),
**scope** (each option now, later or not), **order** (up and down) or
**amount** (a slider with its unit: with two or more marks, it moves from
mark to mark only, each on the track with its number, unless Doodle sets
`between`; it starts on the value Doodle recommends, `amount.recommended`,
and under it says what the value shown means; `amount-scale.ts`). Each
answer is kept on the board as it is given (an `answer` act); the card's
**Submit** says it in the conversation (it waits for an answer; a slider
not moved gives the value it starts on). Doodle records an answer given in
words with `answer_choice`. Changing how a choice is answered clears its
answers.

## What Doodle did, in the chat

Doodle's words keep the steps it took between them, where they happened:
each a small grey line in the language shown ("Asked Tinker to change the
prototype", "Looked at the board"), three or more in a row folded into one
line ("4 steps") that opens. They show while Doodle works and stay
afterwards. The server keeps them in its words as `<!-- step: name -->`
(`coach/kept-steps.ts`; Markdown shows nothing of them elsewhere, the voice
leaves them out); the page words each step by its name (`explore.steps`). A
turn Kobble starts itself opens with what started it, as its first step.

The chat is built on shadcn's AI Elements patterns
(`components/ai-elements/`: Chat, Message, Prompt Input, Task, Choices,
Confirmation), as Sprocket's window and the setup coach's are (Sprocket's
quick replies are the same Choices rows): the thread
follows the answer while it is written as long as the person stays at the
newest words, with a button back to them; the steps fold as a Task. Only
the person's newest message, sent while the chat is open, settles near the
top with the answer under it (`newest-own-turn.ts`): older ones never pull
the thread back when something in it opens or grows.

The chat is a group chat: the team, Doodle and **Tinker**, who posts its
own messages about the prototypes it makes ([prototypes](prototypes.md)).
Each message says who said it (`from`: `you`, `kobold` for Doodle,
`tinker`); Tinker's carries its job (the prototype, make or change, working,
done, does not start or failed, since when, how long it took, what is next
in line), kept in `conversation.md` in a comment before its words. Another
member joins the same way. What Tinker says while Doodle answers shows after
Doodle's answer. Once a job is done, Tinker's message shrinks to one quiet
line ("Tinker changed prototype A · 13 s", no bubble) that shows the
prototype on the board when pressed: the change is there to see, so its
last words (files, code) stay out of the chat. When it could not, it says
so in a full message with its words. A quiet line in the chat shows its
thing on the board the same way Doodle points at one: the board moves to
it and rings it (`show-on-board.tsx`).

**Pictures in the chat.** The team can put pictures in a message, to show
what they mean ("this, not that"): pasted into the box, dropped on it, or
chosen with the picture button beside the microphone. They show small above
the words until sent, each with a way to take it off, and in the sent
message as small pictures that open full size (`chat-pictures.tsx`). A
message may be pictures alone. As on the board, only PNG, JPEG, GIF or
WebP up to 3.7 MB go, at most six a message. They are kept in the
exploration's `pictures/` folder, their names with the message in
`conversation.md` (`<!-- pictures: [...] -->`). Doodle is told their paths
with the words, reads them to see them, and says in words what one shows
when a change for Tinker comes from it, since Tinker works in its own copy
(`chat-pictures.ts`).

## While Doodle reads

The chat shows what Doodle does, step by step, in the line under its
words; the board does not repeat it. A board with nothing drawn on it yet
(only the Your idea card) shows one quiet line at its top, "Doodle
draws here once it understands your idea" (`board/empty-board.tsx`); a
board with things on it shows nothing over them. Nothing is timed.

How the words get there: the **server sorts, the page words**. For each action
Claude Code reports, the server (`doingOf` in the core's `kobble/doing.ts`)
picks a kind from what the action touches (the product's settings, the design
guide, a search, a drawing tool, anything unknown) and sends only that kind
(`talk.doing`), never English. The page looks the kind up in its word list
(`explore.doing` in `i18n/locales/`, English, Italian and German), so a step
reads the same in every place. The stage moves by the kind too (`talk.step`,
from `coach/talk.ts`): the first read or search moves it to learning how the
product works, the first drawing action to drawing. Drawing actions reach the
page like the others, so "Drawing a choice" is a real step. An action that fits
no kind reads "Looking around the product". The words are a fixed list, not
Doodle's own: it costs nothing extra and needs no second model. Each step stays
on show a few seconds (`use-doing.ts`), so a fast run of reads can be followed.
The Factory's step list for developers keeps its full details; only what the
team sees while Doodle works is in everyday words, never "code", "files",
"page" or "description".

Tinker's line while it makes a prototype is sorted the same way: the run keeps
the kind of the maker's last action (`doing`, next to the raw `activity` the
kobold who talks with the team reads), and the board card words it.

When Doodle really stops (Claude Code failed or was cut off), the chat says
why in a red line, in plain words and in the language shown (`stopWords` in
`i18n/server-texts.ts`), with a small **Try again** link at its end. The link
(`POST /api/kobble/explorations/again`) takes the person's last words back
and says them again, so the steps start over and the chat has them once; with
no words yet it is Doodle's first look again.

## Quick questions in the chat

The chat only checks that the team and Doodle are on the same page; every
decision about the product, anything whose answer ends up in the plan, goes
on the board, drawn with the open spot marked
([decision 0029](../../decisions/0029-quick-questions-in-the-chat.md),
narrowed by [decision 0067](../../decisions/0067-doodle-draws-first.md)).

- **In the chat** (Doodle's `ask` tool, `asks.ts`): "did I get you
  right?", which of two or three readings of their own words they meant,
  a fact only they know, or whether to go on. Doodle offers two or three
  answers and never several to tick; the page still shows the older
  forms. Two kinds: **answers**, a question
  with two to four short answers to tap (each at most 40 letters, an
  optional short line under it and an icon for each from a short list of
  plain words, `ASK_ICONS`; one is picked, several only when the question
  asks for more), the question shown above them (Doodle does not repeat
  it in its message), the answers one per row in one quiet group, 1 to 4 picking a
  row while nobody writes, with one to pick **Own words…** as the last row,
  written right there and sent as a message; with several, the ticked
  ones are sent together, or **None of these**; and **confirm**, a statement on a light
  tint under "Is this right?", with **Yes, that's it** and **Change
  it** (the cursor goes to the chat's box); once confirmed, the statement
  stays quietly above "Answered"
  ([decision 0044](../../decisions/0044-one-set-of-chat-parts.md)). A question longer
  or with more answers than that is refused, so Doodle says it again.
- **On the board**: choices between ways the product could go, with
  their trade-offs; decisions worth seeing again at hand-off; what the
  Expert checks against; prototypes, diagrams, the plan; numbers that
  belong to the product (a slider).
- **A tap is the person's own message** ("Who it's for: When to refill",
  "Yes, that's it", in their language), so the chat, `conversation.md`,
  Doodle's memory and the usage log stay plain words
  (`POST /api/kobble/explorations/answer`). The question then folds to a
  quiet "Answered" (what was picked is their message under it) and cannot
  be answered twice, also when the person writes something else instead.
- **In a voice call** the same question is answered by voice
  (`lib/voice/heard-choice.ts`, `voice-answer.ts`): Doodle says its words,
  then the answers short at the end ("Fuel soon, Next refill or Something
  wrong?"; a statement with "Is this right?"); the numbers always show;
  while the person speaks, the answer whose words they say lights up (else
  the place they name, "the second", "die dritte"); when they stop, a
  clear answer is sent as the tap, a yes confirms, and anything else goes
  as their own words. Tapping still works during a call
  ([decision 0046](../../decisions/0046-quick-questions-by-voice.md)).
- **Kept with the conversation**: the question rides on Doodle's message
  in `conversation.md` (`<!-- ask: {…} -->`), so it is there after a
  reload, open or folded. It is put under the answer of the turn that
  asked it once the turn is over; an answer that said nothing else says
  the question. A turn that fails drops it.
- **For the study**, the usage log records each question shown
  (`ask-shown`) and how it was answered (`ask-answered`: what was picked,
  or own words).

## The prototype

When the idea changes a screen, Doodle asks **Tinker**, its helper, for a
prototype in the real app: one lane on the board that shows ideas, not
every change. Small changes count on the idea the team is on; a new idea
runs beside it, compared side by side, with **Choose this one**; going back
to an older idea is undo: see [prototypes](prototypes.md).

Doodle keeps the idea in view while it changes:

- **Step back on a long chain.** The board Doodle reads lists what the
  team asked to change on each prototype, in order (the first two and the
  last three once there are more than six). After about five changes,
  Doodle says in one line what moved since the first version and offers to
  park a new direction as its own exploration (`add_exploration`), once.
- **A conversation, one step at a time**
  ([decision 0042](../../decisions/0042-a-conversation-one-step-at-a-time.md)).
  Each answer of Doodle's does one thing: one question, or one thing
  shown on the board with a question about it, or one prototype handed
  to Tinker. It asks what changes what gets built before it builds, asks
  in the chat rather than with a choice on the board (a choice is for two
  really different ways to compare), and asks nothing in the answer that
  hands a prototype to Tinker.
- **A follow-up once Tinker is done**
  ([decision 0053](../../decisions/0053-doodle-follows-up-once-tinker-is-done.md)).
  When Tinker has made or changed a prototype, the Expert has looked
  without raising a point, and nothing else is going on, Doodle takes one
  short turn of its own (`after-tinker.ts`): the one question the build
  still needs answered, or, when it judges nothing is missing, that it is
  ready to hand off (`wrap_up`).

## The Expert

The **Expert** is one member of the exploration's group chat, beside the
team, Doodle and Tinker
([decision 0025](../../decisions/0025-one-expert-in-the-group-chat.md),
which replaced the reviewers of decision 0024). It looks at three areas
together: **product** (does the concept hold together and make sense:
rules that clash, numbers that don't add up, situations it doesn't cover,
pieces that are more than the change needs), **screens** (does it read and work on a phone, every state,
accessibility) and **tech** (what is hard to build or undo: data, sign-in,
payments, two people at once). Each point is tagged with its area, so the
Expert can be split again later.

- **On or off.** A small chip in the box to type in, next to the
  microphone: the Expert's face, its name and a switch, with what it does
  now as its tooltip (`expert-chip.tsx`). On, it jumps in by itself; off,
  it only answers when asked.
- **It jumps in only when it matters, at most once per moment**
  (`expert.ts`): a new prototype made; a change that is a new screen,
  layout or step (Doodle passes such a change on with `bigger`, and so are
  another way and digging deeper); a tech choice drawn on the board (a
  choice with `area: tech`, whose options differ in data, sign-in,
  payments or outside services); and the team asking to hand off. Never
  after a small fix. It waits while Doodle answers and looks, then posts,
  once the chat is quiet; while it looks the chat shows **Expert is
  thinking…**.
- **At most one point.** In one moment it posts the one point the team
  would regret not hearing (it hurts the customers, or it is costly to
  change later). The bar is what will really happen to these
  customers: an edge case from the exploration's own people and story
  ("Mia opens the email on her laptop: does the link find the basket?")
  clears it; a textbook case any careful build handles (a typo in an
  address, form checks) goes among the smaller notes, kept with the point
  for the record but not shown in the chat; when nothing clears the bar it
  posts nothing. It never repeats
  what the team already fixed, kept or decided.
- **Asked any time.** "@Expert …" in the chat has it answer that question
  with one point, in the same form, jumping in or not; Doodle takes no
  turn for it. When the team asks Doodle in words, Doodle calls it with
  `call_expert`.
- **The switch** is kept in `kobble/reviewers/settings.json` (`speakUp`),
  on unless the team turns it off.
- **Every point rests on established knowledge.** The Expert names one
  principle from a published source for each point, never its taste.
  Its rulebooks, one per area (`product-rulebook.md`, `ui-rulebook.md`,
  `tech-rulebook.md` in the skills' guides), are examples of such
  principles, not a limit: a rule from them is named by its id and brings
  its words and source; any other principle it brings with its name, its
  plain words and a page it found online where the team can read it up
  (`expert-rules.ts`). Product checks the concept against itself (rules
  that clash, situations it doesn't cover, figures that don't add up,
  pieces more than the change needs), never whether the idea is worth it;
  tech raises what is costly or risky later (ISO/IEC 25010: hard to undo,
  not reusing what exists, reliability, security, privacy, cost), and how
  clean the code is is checked when the feature is built. Figures from a
  prototype are said to be its sample data.
- **It talks like a colleague, and shows rather than tells.** What goes
  wrong in one short plain sentence, then what happens as a small example
  in two to four steps from the person's side, with names and figures from
  the prototype's sample data (said to be made up). Screens are named by
  what is on them ("the first screen, with the big fuel figure"), never by
  a name only the code uses ("Home"); never a prototype's letter or a
  variant's name ("the prototype" instead), a label from the board, an id,
  or a developer word.
- **Its message** is a member's message: its face on the left, "Expert"
  above, one card under it. A point comes in folded, as a raised hand
  ("✋ Has a thought about the prototype", with **Look**), so it does not
  interrupt. Pressing it shows the thing the point is about on the board
  (moved to and rung) and opens the same card: what goes wrong (at most
  110 letters); **What happens**, the numbered steps (each at most 90);
  **Suggestion** (at most 120); **Based on: …**, one folded line with the
  principle's name that opens its words, why it matters here (at most 160) and a **Source** link; then **Change it** and **Leave it**. A point
  too long, without a principle and link, without two to four steps, or
  naming a prototype's letter is sent back to the Expert to say again,
  once (`pointProblem` in `expert-prompt.ts`); still wrong, it is dropped:
  no principle, no point. Its exact source (a file and line, a picture) is
  kept for the record and the builder, not shown. **Change it** hands the
  point to Tinker as a change on the prototype it is about (Tinker's job
  message appears; a point about the plan goes to Doodle as the team's
  words instead); **Leave it** marks it decided, with an optional reason
  (`expert-acts.ts`). Once decided, the folded card says what was done
  ("✓ Passed on to fix"). Asked with "@Expert", its answer is a short
  message in the same place, quoting what it answers.
- **Doodle takes no turn when the Expert posts.** It hears the point, and
  what the team did with it, with the team's next words, as it hears
  Tinker (`chat-news.ts`). **Teaching stays with Doodle**: when a point
  depends on an idea the team may not know, Doodle explains it on the board
  with a concept card (`explain_concept`), not the Expert.
- **Looking.** Each look is a Claude Code conversation of its own,
  read-only (no editing; git only to read the prototypes' branches; the web
  to look a principle up), with its guide `expert.md` and its three example
  rulebooks (screens: Nielsen's usability heuristics, WCAG 2.2 AA, Apple's
  and Material's platform guidelines, GOV.UK's patterns; product: the
  Business Rules Manifesto, Specification by Example, Example Mapping,
  YAGNI; tech: ISO/IEC 25010, Nygard, Kleppmann, OWASP, GDPR, AWS
  Well-Architected). It reads
  the moment or the question, the board, the plan card, every prototype's
  code and the pictures of it running (it must open them), the chat lately,
  its points before with what the team did, the house rules and the
  product (`expert-prompt.ts`). The guide keeps the three areas' ways of
  thinking: for product, what they want to achieve, rules side by side,
  the sums and the cases; for screens, the main thing done on the device
  people use, every state, accessibility; for tech, the pre-mortem, the
  situations played through, what is hard to undo (and when the team's way
  is fine), and the trade-off.
- **The decisions and the house rules.** Every Change it and Leave it is
  logged and never rewritten (`kobble/reviewers/decisions.json`). A point
  kept with a reason has a short conversation (`house-rules.md`) read the
  log and maybe propose a **house rule**, only from a reason the team gave
  or the same decision twice. A proposed rule shows in the chat, where the team
  says **Yes, that's a rule** or **Not right**; the confirmed ones are in
  **Settings › AI models**, where the team can say one in its own words or
  remove it (`house-rules-card.tsx`). The Expert looks with the confirmed rules, which win
  over its rulebook.
- **A persona trying a prototype** waits for later
  ([0056](../../decisions/0056-personas-try-prototypes-later.md)): the board
  has no button for it. The path stays in the server: a test asked of a
  prototype (the `test` board action) runs the exploration's first persona
  through Testing; a persona and Tinker never work on the same prototype at
  once: whatever Tinker is asked meanwhile (a change, a variant added, digging
  deeper, a variant kept, more options of its choice, going back to an
  earlier version) waits until the test
  is done, then starts by itself (`test-wait.ts`), in the order it was
  asked: one watcher a prototype, so the first asked starts Tinker and the
  others wait in line behind it. What waits is kept with the prototype on
  the board (its `held`), so a restart of the factory does not lose it:
  when the factory starts again it starts at once if the test is over, or
  once it is; when the prototype was taken off meanwhile, it is dropped.
  A test already run shows on the card; what the persona ran into
  is told to Doodle with the team's next words, never to Signals
  (`test-notes.ts`).

The points are kept in the chat (`conversation.md`, each with its point in
a comment), and for the whole factory `kobble/reviewers/decisions.json`,
`house-rules.json` and `settings.json` (the reviewers' folder, kept as it
was), all in git.

## The hand-off

**Hand off** (on the team's yes) needs the prototype to build (**Build
this**), with its variant chosen, when there is one; Product, UI/UX and
Tech each with something on the plan card; and no line the team asked
about still waiting on Doodle. An exploration with no plan card at all
(from before) needs an option picked instead. The button stays off until
then, and says why in words beside it (a switched-off button shows no
tooltip): the prototype, its variant, the plan's missing parts or the
question Doodle still owes (`hand-off-needs.ts`, the same rules the server
refuses by). A prototype that was never made (its copy could not be made,
so its branch is nowhere) holds nothing to build from: the hand-off leaves
it out.

1. The plan card is the card: its four parts as Doodle wrote them, its
   proposed lines marked _Proposed_, a part nobody talked about said as
   _Proposed: the builder decides_
   ([decision 0004](../../decisions/0004-hand-off-card-is-the-plan.md),
   `card.ts`, `cardWriter` in `hand-off-now.ts`). An exploration without
   a card (from before) has a spec writer write it from the conversation,
   the board and the agreed prototype, without reading the code.
2. It reads the board again before the card is made, and refuses when the
   agreement changed.
3. **The estimate.** The card's estimate is Doodle's (the spec writer's,
   without a card): how long Bolt will likely be at work
   on the card, as a range ("ESTIMATE: 40-70 minutes; like #63, #66",
   `estimate.ts`). Doodle (or the spec writer) compares the idea with the last 30 cards
   Bolt built, which the Factory offers through its `work` plug
   (`past-builds.ts`): the time from each "started" note to the note that
   ended that stretch, added up until the card was first ready for review,
   without waiting for the owner or for Claude's usage limit. The line is
   taken off the spec and written on the card in words ("**Estimate:**
   about 40–70 minutes of building (like #63)"). When the longest it may
   take is over the team's limit (Settings › AI models, Builder, "Ask before long
   cards", 120 minutes; 0 never asks), no card is made: the exploration is
   **kept for later** (status `later`) with its spec, its estimate and what
   was agreed, and its prototypes' copies stay (they stop running until
   it is explored again or built). It shows under **Later** on the
   Explorations page and on its own page with **Build now** and **Keep
   exploring**. Build now hands it off again: the card is made from the
   kept spec, written again only when the board's agreement changed since.
   Keep exploring opens it again (to make it smaller), and drops the kept
   spec. A card stays one card by default, also over the limit: Doodle never
   offers splitting (decision 0066). Only when the team asks to split it,
   Doodle (or the spec writer) writes two to five
   **parts** after its estimate (a `SPLIT` line, guide `handoff-spec.md`):
   each a thin piece that works on its own, in the order to build, with its
   own estimate under the limit. Kept with the spec, they add **Split into
   N cards**: each part becomes a card ("<title> · 2: <part>") with the
   whole plan folded in below it, made in the backlog, made to wait for
   the one before (blocked by), then put in To do, so the builder builds
   them one after another, each its own pull request (`split.ts`,
   `parts.ts`). Each card is remembered on the exploration (its
   `partCards`) the moment it is made, so a split hand-off that fails on
   the way carries on with those cards when tried again, never making them
   twice; linking and moving them again change nothing already done. A
   card just made is linked and moved by the board item GitHub answered
   with, since the board may not list it yet. Kept for later, Doodle asks
   only: Build now as one card, or Keep exploring; it splits (`hand_off`
   with `split`) only when the team asks.
4. The card goes to **To do** on the team's board, through the `tasks` slot:
   the go-ahead to build. It ends with **How to reproduce** for each bug
   from a test the exploration heard (its copy keeps the reproduction:
   [testing](testing.md)). `handoff.md` keeps a copy. The issue is made and
   remembered on the exploration (the first of its `partCards`) at once,
   then added to the board. A board that adds new issues by itself answers that the content
   exists: that is accepted, and the card is looked for on the board, every
   2 seconds, for about 30. When it never shows, the hand-off says so and
   gives the issue's number. Handing off again carries on with the remembered
   issue, adding it to the board first if it is missing, so no second issue
   is made. The same step makes every card the factory creates, so all of
   them take in such a board.
   Every card a hand-off makes or fills in (one card or a split's parts) is
   labelled with its exploration, `explored: <title>` (within GitHub's 50
   letters, without commas), and with `factory: hand-off not finished`,
   which comes off as the hand-off's last step, once its cards are in To
   do (a split's parts made in the backlog and waiting for each other
   first). A hand-off that fails on the way leaves its cards marked: they
   are not shown as ideas in Explorations, a marked card on the Factory
   board says **Hand-off not finished**, and handing off again finishes
   them and takes the mark off (`hand-off-cards.ts`). A board kept on this
   computer keeps the labels on its cards the same way. The builder leaves
   a marked card in To do alone until the mark is off. The exploration's
   page says the last hand-off did not finish, and its button reads
   **Hand off again**.
   Handing off again writes each remembered card anew, title and text, as
   the hand-off is now (a card the factory made is its own: no second plan
   added below the first); the Backlog issue an exploration started from
   keeps its title and words, the plan added (or replaced) below them.
   A hand-off tried again with fewer cards than before (split into fewer
   parts, or one card now, Build now after a split that failed) carries on
   with the first ones; each card left over is taken off the board and
   closed as not planned, replaced by the hand-off's first card (a note on
   both), its hand-off marks taken off, and forgotten.
5. The exploration keeps the card's number and closes. The prototype's copy
   is removed; its branch stays, and the builder starts from its code and
   look ([decision 0003](../../decisions/0003-build-from-the-agreed-prototype.md)).

The page shows each step of the hand-off while it runs.

## Rules that must hold

- Only Explorations reads and writes the `explorations` records; others use
  its `ideas` plug.
- With several prototypes and none agreed, or an agreed one with variants
  and none chosen, nothing is handed off; the only prototype on the board
  needs no agreeing. The way out of a prototype nobody wants
  (a broken first version, say) is to take it off the board, which Doodle
  does on the team's word; the refusal says so.

## Where it lives

| Part            | Where                                                                                                                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The extension   | `packages/server/src/extensions/explorations/`: `board-tools.ts`, `talks.ts`, `doodle-browser.ts`, `card.ts`, `card-tools.ts`, `choice-modes.ts`, `spec-writer.ts`, `handing-off.ts`, `ideas.ts` (its plug) |
| The board shape | `packages/core/src/kobble/board-shape.ts`; older records read the new way in `goal-gone.ts` and `idea-named.ts` (a `problem` read as the `idea`)                                                            |
| The page        | `packages/dashboard/src/extensions/explorations/` (the board in `board/`)                                                                                                                                   |
| The guides      | `packages/skills/guides/exploration-coach.md` (Doodle), `packages/skills/guides/expert.md` (the Expert), `packages/skills/guides/handoff-spec.md` (the card)                                                |
| The files       | `factory/kobble/explorations/X-<n>/`: `exploration.json`, `board.json`, `card.json`, `conversation.md`, `pictures/`, `handoff.md`                                                                           |

The routes are under `/api/kobble/explorations` and
`/api/kobble/exploration?id=…`; each change is told to the page as a
`kobble-changed` event.

## Checked and not checked

Checked by tests: explorations and their versions, the board's acts, the
hand-off and its refusals (`explorations-handoff.test.ts`), the estimate,
the past build times and keeping for later (`hand-off-estimate.test.ts`),
the plan card and the hand-off from it (`plan-card.test.ts`), the ways to
answer a choice (`choice-modes.test.ts`), an option's short title
(`choice-option-names.test.ts`), the card step
against a board that adds issues by itself, late or never, and a hand-off
tried again (`card-create.test.ts`), the spec
writer, the ideas plug, the Expert in the chat (`expert.test.ts`), a prototype's changes in the board Doodle reads
(`prototype-changes-text.test.ts`), and its current version and history
there (`prototype-history.test.ts`), Doodle's browser and trying a
prototype (`doodle-browser.test.ts`). Not checked by a test: what Doodle draws; that is
its guide's job.
