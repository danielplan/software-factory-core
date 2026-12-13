# Doodle's guide and tools, rewritten slim (card #466)

## Request

[Card #466](https://github.com/danielplan/software-factory-core/issues/466):
Doodle's guide rewritten from scratch (about 1,500 words instead of 8,155),
its tools from 37 to 13 (the prototype tools stay until #467), drawings as
generative UI (HTML or SVG in a sandboxed frame, Mermaid for how bigger parts
connect), the rules enforced by the tools with a short refusal, one open
choice at a time, a question box of two kinds (answers, ready), hand-off
blocked only while a choice is open.

## First look

The problem is there: `exploration-coach.md` + `show-what-you-get.md` are
8,173 words; Doodle has 37 tools (board-tools, ask-tool, card-tools,
world-tools, drawings, page, concept, idea, expert, hand-off, arrange) and
`screen`/`screens` drawings force a phone.

## Plan and checks (order to build in)

1. Guide: new `exploration-coach.md`, `show-what-you-get.md` removed,
   `doodleGuides()` reads one file, voice rules (`When the team talks`) move
   into the turn prompt for spoken messages only, closing hint shortened.
2. Core: the drawing gets an `html` form (the old forms stay readable).
3. Server tools: draw, choice, decide, remove, arrange, look_at_board,
   name_exploration, ask (answers | ready), call_expert, add_exploration,
   plan, world, change_world, hand_off; old tools removed; the Expert gets
   the same new board tools.
4. Dashboard: html drawing in a sandboxed frame sized to its content, with
   the design tokens; `data-open` marked quietly; the question box's `ready`
   kind (Hand off / Change something), no confirm; hand-off blocked only
   while a choice is open; screens use the product's device in a row too.
5. Tests for each refusal; docs follow the code.

## Decisions

- Drawings in HTML: a frame with `sandbox="allow-same-origin"` (no script)
  and a content policy that blocks the network; its height follows the
  content; its width is fixed at 480 on the board. The page's own design
  tokens are the default ones; a product's own are not wired in yet.
- The question box's "asked last" is kept by refusing board, plan and page
  tools after an `ask` in the same turn; one ask per answer.
- The ready card's Hand off sends a plain message ("Hand it off.") so Doodle
  hands off in its next turn; there is no separate confirm.
- The notes, concepts and `picture_card` tools are gone; the old things still
  render, and the plan's board drawings go into the spec.
- Old explorations keep their old cards (confirm, result, shapes marks); they
  show as they were.

## What a company has to do

Nothing: the guide, tools and page ship together.

## Refactor review

Reviewed the diff against the card and the callers of each new tool: the
tools' rules sit in `choice-rules.ts`, `drawing-html.ts` and `asks.ts` once
each; the guide says none of them again; knip, duplicates and both border
checks are clean; no old tool name is left in code or docs (the old step
names stay in the page's words on purpose, for chats kept from before).

Found and fixed: the steps line in the chat had no words for the new tools
(`choice`, `decide`, `remove`, `arrange`, `plan`, `world`, `call_expert`), so
each showed as "Used a tool"; they have words now, in English, Italian and
German.

Also kept `talks.ts` under its size limit earlier by moving the board act into
`talk-things.ts`, the saving of a talk into `talk-view.ts` and the first
prompt into `in-window.ts`; three test files that grew were split.

## Noticed

`board-work.ts` (305 lines) and `connect-work.ts` (`workFor`, 61 lines) in
the factory's builder are over the lint limits on main; not touched here.

## Later

- Measuring three exploration starts before and after needs a real Claude
  key, which does not reach this copy; see the pull request.
