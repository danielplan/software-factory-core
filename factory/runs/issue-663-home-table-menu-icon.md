# Home draws a signal's table, and a project's strong menu colour hides the icons

Card [#663](https://github.com/danielplan/software-factory-core/issues/663).

## Plan

1. In one-line Markdown a table's cells become words with a space, as list items do.
2. The open menu page's icon and its tint take `--sidebar-active-foreground`; other pages keep their colour.
3. The full signal view keeps the table.

## Reach

- `Markdown inline` is used by Home's Sort, exploring and signals blocks, rows in cards and other previews: a table in any of them is now words.
- `Tile` itself is unchanged (other users keep their colour); only the sidebar link passes a different colour for the open page.

## Checks

- No unit test: the dashboard's tests run as plain `.ts` and cannot load a `.tsx` component. Checked by rendering `Markdown` with a table (one-line gives `Name Use a one b two`, the full view still has a `<table>`) and by the type check.
- Not seen in a running product with a strong `--sidebar-active`: the copy's product was not started in this step; `check-feature` looks.
