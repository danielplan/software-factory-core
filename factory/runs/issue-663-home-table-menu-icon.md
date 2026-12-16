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

## Result

### What was built

Home's one-line text shows a Markdown table as its cells in words, so a signal that starts with a table takes one or two lines in the Sort block. The open menu page's icon (and the team pages' open page) takes the page's text colour, so a strong menu colour no longer hides it. The full signal view still draws the table.

### How to try it

Give the project a theme with a strong `--sidebar-active` (for example in `factory/theme.css`), add a new signal whose text starts with a Markdown table, then open Home: the Sort block shows words on one line and the open page's icon is visible. Open Signals and pick the signal: the table is drawn as a table.

### Proof

It works as intended: all 4 promises proven.

1. **Promise:** Home's Sort block shows a new signal that starts with a table as one or two lines of plain words, not as a table.
   - **Did:** Opened Home in the running page with a made-up new signal (a table with a header, two rows and a `code` word and a **bold** word in cells, then a paragraph).
   - **Mocked:** The signal is a made-up file in this copy's demo project (Sieve, the AI, writes signals in real use). The page's `/api/state` answer was trimmed in the browser to drop the demo's seven extra Review cards (900–906), because Home shows at most six rows and they pushed the Sort row out. The Sort row itself, its text and the one-line view are real.
   - **Saw:** The Sort row reads `8 new signals` and, under it, one line: `Name Use Note Locker pick up after work open all night Shop pick up in the day busy at noon People told us the pick-up points differ a …`. No table, no pipes, no dashes; the block did not grow.
     ![Home with the Sort block](factory/runs/issue-663-home-sort-table.png)
   - **Verdict:** Proven: the Sort row is one line of words.

2. **Promise:** In a project whose look gives the open page a strong colour, the open menu page's icon stays visible.
   - **Did:** Opened Home, then Explorations, with `--sidebar-active: #1d4ed8` and `--sidebar-active-foreground: #ffffff` set.
   - **Mocked:** The theme was given to the page by the browser (the dev page does not pass `/theme.css` to the server); it is the same two variables a `factory/theme.css` would set, loaded after the page's styles.
   - **Saw:** The open page (Home, then Explorations) is a strong blue bar and its icon is drawn in white on it, clearly visible; the other pages keep their own colours (Signals pink, Factory blue, Testing purple).
     ![Home open](factory/runs/issue-663-menu-icon-home.png)
     ![Explorations open](factory/runs/issue-663-menu-icon-explore.png)
   - **Verdict:** Proven: the icon is visible on the strong colour.

3. **Promise:** Other pages in the menu keep their own colours.
   - **Did:** Looked at the menu with Home and with Explorations open.
   - **Saw:** All pages that are not open keep their coloured tiles in both pictures above.
   - **Verdict:** Proven: only the open page changed.

4. **Promise:** The full signal view still shows the table as a table.
   - **Did:** Opened Signals and the same signal (`/signals/S-0012`).
   - **Mocked:** The same made-up signal as in promise 1.
   - **Saw:** The detail shows a table with the headers Name, Use, Note and two rows, the code and bold words styled, and the paragraph below. The signal's line in the list on the left shows the same words in two lines.
     ![The signal in full](factory/runs/issue-663-signal-full-view.png)
   - **Verdict:** Proven: the table is drawn in the full view.

### The builder's doubts

- **Home with a strong `--sidebar-active`, seen on screen:** settled in promises 1 and 2.
- **Words inside a table cell:** a `code` word in a cell keeps its code style (a grey chip) and a bold word stays bold, in the Sort row and in the list, as in other one-line text. Seen on screen in promise 1.

### Journeys

1. **A person wants to see what waits on Home, with a signal that starts with a table.** Steps: opened Home; read the Sort row. Happened: one line of words. No console errors or warnings, no failed requests.
   ![Home](factory/runs/issue-663-home-sort-table.png)
2. **A person wants to open a page in a project with a strong menu colour.** Steps: opened Home, then Explorations. Happened: icon visible in white both times; other pages kept their colours.
3. **A person wants to read the whole signal.** Steps: opened Signals, the signal. Happened: the table is a table; the list shows its words in two lines.
4. **In reach, not in the card: Home on a phone's width (390 px).** Steps: opened Home at 390 px. Happened: the Sort row is one line cut with "…", nothing pushed or overlapping. Not compared with main (no main address, no earlier picture).
   ![Home on a phone](factory/runs/issue-663-home-phone.png)

Not tried: the team pages' open page (the demo project has no team page), so that part of the builder's change was read in the diff only; it uses the same shared rule as the sidebar links.

### Later

- Home's Signals count cell (the "Signals · 8 new" part, the latest two signals) shows a table's raw marks in one line (`| Name | Use | Note | | --- | …`). It is one line and not drawn as a table, so the card does not name it; making it words too would match the Sort block.
- The dev page does not pass `/theme.css` to the server (so a theme cannot be seen there without a stand-in).

### Next step

- **Answer:** Ready to merge
- **Say:** A signal that starts with a table now shows as one line of words in Home's Sort block, and the open menu page's icon stays visible on a strong menu colour. The full signal view still shows the table. All 4 points were seen working.

Knowledge base: lessons page `the-page-and-a-projects-look.md` added and listed in the lessons index.

## Later

For the core (general): a unit test cannot load a `.tsx` component; a bundled render script (esbuild, cjs) shows its markup without the product. A kit rule for react-web-app could name it.
