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

(filled in as the build goes)

## Later

- Measuring three exploration starts before and after needs a real Claude
  key, which does not reach this copy; see the pull request.
