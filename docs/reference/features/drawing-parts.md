# Drawing parts

[Knowledge base](../../index.md) · [Reference](../index.md) · [Features](index.md)

**Type:** Reference · Answers: what is a screen way in a drawing made of, and how does Doodle know the product's parts?

## What it does

When ways differ in what a person sees, each [drawing](drawings.md) is a
screen built from the product's **real parts**: its real buttons, rows, cards
and inputs, in its real styles, with sample data from the made-up world and
the product's own words. Only the part the choice is about is drawn (the one
list, the one form, the one card with its neighbours), plus the little around
it that gives context; never a whole page unless the way is about the page. A
team member can tell what the product will look like without asking for a
prototype
([decision 0101](../../decisions/0101-screen-ways-are-built-from-the-products-real-parts.md)).

It is still a picture, made in seconds: HTML and CSS in the drawing's
sandboxed frame, nothing built or started, nothing to click or edit. Ways stay
stacked, picked with **Pick this way**, with `data-choices` and `data-say`
spots as before. Logic sketches are drawn as they were.

## How Doodle knows the parts

At every turn Doodle is told, with how the product looks, **the product's real
parts** (`component-words.ts`): the files in the product's `components`,
`ui`, `parts`, `widgets` or `shared` folders (not tests, stories or screens),
each with the first line of its comment and **the class values its code
holds** (`part-classes.ts`: only strings made of class names), up to 40. Doodle
reads the parts a way uses every time, also around a piece that does not exist
yet, and copies a class as its exact CSS, gaps included (a Tailwind step is
0.25rem), never by eye; a part that does not fit shows less of the screen,
never tighter values. The theme's own **element rules** (`element-rules.ts`:
`body`, headings, `p` … in the product's style files) are told too, so fonts
and text colours come from them, not from the names of tokens.
The product's own **words files** (its `locales`, `messages` or `i18n` json, in
English when there is one) are named too, so the sketch's words are the
product's.

- **A gallery** (a `*.stories.*` file, or a `gallery`, `storybook`,
  `styleguide` or `showcase` page) is named when the product keeps one, as
  the way to see a part rendered on its own: the markup and styles come from
  what it shows.
- **No gallery**: Doodle copies the real markup of each part, and the rules of
  its real class names, from the code into the drawing.
- Where a part does not exist yet, Doodle draws only that piece, in the
  product's style, with the real parts (card, buttons, rows) around it, and
  nothing in the picture says it is made up.
- In the plan's UI/UX, Doodle says whether the parts came from the gallery or
  from the code, so the builder knows.

A product with no components folder gets no list; Doodle then draws as the
guide says for a missing part, in the product's tokens.

## What was checked

`component-words.test.ts`: the list, its comments and class values, the words files, the
instruction to read every time, no tests, stories,
screens or installed packages, the gallery named or the copy rule told, nothing
for a product with no components, and the list in Doodle's turn.
`exploration-guide.test.ts`: the guide's wording and the draw tool's.

## Open

- Parts are found by folder name, not by what a framework says a component
  is: a product that keeps them elsewhere gets no list.
- The drawing's frame loads nothing from outside, so a gallery is read, not
  shown: the real styles reach the drawing as CSS Doodle copies in.
