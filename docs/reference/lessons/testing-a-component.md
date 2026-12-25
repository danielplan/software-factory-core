# Lessons: testing what a component shows

[Knowledge base](../../index.md) · [Reference](../index.md) · [Lessons](index.md)

**Type:** Reference · Answers: how does a test check what one of the page's components shows?

- **Node's test runner cannot load a `.tsx` file.** Keep: load the component
  with Vite (`createServer` in middleware mode with the `@` alias, then
  `ssrLoadModule`), render it with `react-dom/server` inside an
  `I18nextProvider` with the page's own `i18n`, and read the markup. See
  `packages/dashboard/test/work-dot.test.ts`
  ([card 980](../../../factory/runs/issue-980-still-green-dot.md)).
