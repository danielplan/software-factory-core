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

## Refactor review

- Reviewed the diff against its callers: `Markdown inline` (one shared `through` for the blocks that only pass their children on; the cells use `asWords`) and the sidebar's open-page icon.
- Found: the sidebar's team pages (`team-pages.tsx`) draw their open page the same way (strong `--sidebar-active`, a fixed purple `Tile`), so they had the same hidden icon. Fixed there with one shared `OPEN_PAGE_ICON` (exported from `sidebar-links.tsx`), used by both menus, so the rule is in one place.
- No library fits: react-markdown's `components` map is the standard place for the one-line rules. No new package.
- Checked: type check and Prettier pass.
- Reach (added): team pages in the menu.
