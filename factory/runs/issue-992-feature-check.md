# Feature check of card #992

<!-- prettier-ignore-start -->

A new decision takes its card's number (0962, then 0962b), so cards built side by side no longer clash on it. The list of decisions is written from the records, `check-docs` refuses a stale list or a repeated number, and bringing main in settles a list-only clash without an agent. The upgrade brings the rule and the list and renames no record.

Checked with the related tests, the docs check, a line-by-line comparison of this repository's lists, and two real cards built in the demo project (#913 and #914).

**Noticed**
- A list of decisions grouped under headings is gathered under the first heading by the upgrade; the other headings stay, empty.
- A branch started before this change loses a note it wrote only in its list line when that list is written again.

## Proof

It works as intended: all 9 promises proven.

1. A new decision takes the number of its card, also when a real agent writes it without being told the number.
   - **Did:** Made demo cards #913 and #914, each asking to record a decision 'the way the knowledge base says', naming no number. Switched Bolt on and let the real builder build both.
   - **Saw:** The builder wrote docs/decisions/0913-same-day-cut-off.md and 0914-show-prices-with-tax.md, and listed them as '0913: Close same-day orders at 6 pm' and '0914: Show prices with tax'. The demo's agents could not run check-docs (nothing installed there) and wrote the list line by hand; check-docs run on the merged result passes.
     ![](issue-992-914-review.png)
   - **Verdict:** Proven
2. Two cards' decisions never end in a clash: when only the list differs, it is written again from the records, without an agent.
   - **Did:** Merged #913 in Review while #914 was still building. #914 then showed 'Clashes with main'. Opened it and pressed Merge. Also ran packages/core/test/main-merge.test.ts.
   - **Saw:** A 'Bring in the latest main' commit appeared 3 seconds after the click and #914 was merged, with no agent run. Main's list holds 0000, 0913 and 0914 and has no conflict marker. The 8 merge tests pass, including another file clashing at the same time (only that file is left to the agent).
     ![](issue-992-914-clash.png)
     ![](issue-992-914-merged.png)
   - **Verdict:** Proven
3. The same number twice is refused, saying which name to use; a second decision of a card is 0962b, then 0962c, and a number an older decision has starts at b.
   - **Did:** On a made-up young project, added a card's record numbered 0012 beside an older 0012 and ran the knowledge base check; renamed it as told and added 0012c. Ran packages/knowledge-base/test/decisions.test.ts.
   - **Saw:** 'Decision number 0012 is taken by 0012-old.md: name this one 0012b-card-twelve.md'. With 0012b and 0012c the check reported nothing. The 7 tests pass.
   - **Verdict:** Proven
4. The list is written from the records in number order, old ones first also where a young project's numbers mix, and 'superseded by' notes stay visible.
   - **Did:** Wrote the list of the made-up young project after adding card 3 beside older records 0012 and 0020; ran the decisions tests.
   - **Saw:** The order was 0000, 0012, 0020, then 0003, 0012b, 0012c, with '(partly superseded by 0020)' and '(extended by 0012b)' kept and taken from the records' status.
   - **Verdict:** Proven
5. check-docs refuses a list that is out of date and check-docs --write writes it.
   - **Did:** Ran packages/server/test/top-commands.test.ts and packages/knowledge-base/test/check-docs.test.ts, and check-docs from this branch on this repository and on a clone of the demo's main.
   - **Saw:** The command test gets exit 1 naming 'check-docs --write', then exit 0 and 'Wrote the list of decisions'. Both repositories pass the check.
   - **Verdict:** Proven
6. An upgrade brings the rule and the list, renames nothing and changes no record of the example project; notes that stood only in a list move into the record.
   - **Did:** Ran packages/server/test/upgrade-decision-numbers.test.ts, and the upgrade step on a made-up project whose list was grouped under two headings with notes.
   - **Mocked:** Made-up knowledge bases and the example project stand in for a company's project; no real company's upgrade was run.
   - **Saw:** The 3 tests pass: the example's records are unchanged, no file is renamed, and a note no record can hold is left to the owner with the list untouched. In the grouped list both notes moved into the records; all entries were gathered under the first heading and the second stayed empty.
   - **Verdict:** Proven
7. Decisions that exist keep their numbers, and this repository's list holds every one of them with nothing lost.
   - **Did:** Compared both lists (decisions/ and first-fifty/) with main's, entry by entry, and looked for renamed files in the branch.
   - **Saw:** 65 and 48 entries on main are all there; no record is renamed. The only differences: 0075 gains '(superseded by 0077)', 0106 shows its full title, and 0992 is new.
   - **Verdict:** Proven
8. The rule is said where agents and people read how to record a decision, the lines about settling a clash of numbers are gone, and the choice is recorded as decision 0992.
   - **Did:** Read the diff of the how-to page, the record-learnings, session and resolve-conflicts guides and the new record, and searched the repository for 'next free number'.
   - **Saw:** The how-to (and its template) and record-learnings state the rule, the session guide says a decision takes its card's number, resolve-conflicts says decisions are never renumbered, and docs/decisions/0992-a-decision-takes-its-cards-number.md exists. No leftover line renumbers decisions.
   - **Verdict:** Proven
9. The pull request closes #680, #960 and #963 and says how the lists compare.
   - **Did:** Read the builder's pull request text in factory/runs/issue-992-built.md.
   - **Saw:** It starts with 'Closes #680, closes #960, closes #963.' and has a section comparing the lists line by line.
   - **Verdict:** Proven

<!-- software-factory:check {"promises":[{"promise":"A new decision takes the number of its card, also when a real agent writes it without being told the number.","verdict":"proven","did":"Made demo cards #913 and #914, each asking to record a decision 'the way the knowledge base says', naming no number. Switched Bolt on and let the real builder build both.","saw":"The builder wrote docs/decisions/0913-same-day-cut-off.md and 0914-show-prices-with-tax.md, and listed them as '0913: Close same-day orders at 6 pm' and '0914: Show prices with tax'. The demo's agents could not run check-docs (nothing installed there) and wrote the list line by hand; check-docs run on the merged result passes.","doubts":[3],"screenshots":["factory/runs/issue-992-914-review.png"]},{"promise":"Two cards' decisions never end in a clash: when only the list differs, it is written again from the records, without an agent.","verdict":"proven","did":"Merged #913 in Review while #914 was still building. #914 then showed 'Clashes with main'. Opened it and pressed Merge. Also ran packages/core/test/main-merge.test.ts.","saw":"A 'Bring in the latest main' commit appeared 3 seconds after the click and #914 was merged, with no agent run. Main's list holds 0000, 0913 and 0914 and has no conflict marker. The 8 merge tests pass, including another file clashing at the same time (only that file is left to the agent).","doubts":[1],"screenshots":["factory/runs/issue-992-914-clash.png","factory/runs/issue-992-914-merged.png"]},{"promise":"The same number twice is refused, saying which name to use; a second decision of a card is 0962b, then 0962c, and a number an older decision has starts at b.","verdict":"proven","did":"On a made-up young project, added a card's record numbered 0012 beside an older 0012 and ran the knowledge base check; renamed it as told and added 0012c. Ran packages/knowledge-base/test/decisions.test.ts.","saw":"'Decision number 0012 is taken by 0012-old.md: name this one 0012b-card-twelve.md'. With 0012b and 0012c the check reported nothing. The 7 tests pass."},{"promise":"The list is written from the records in number order, old ones first also where a young project's numbers mix, and 'superseded by' notes stay visible.","verdict":"proven","did":"Wrote the list of the made-up young project after adding card 3 beside older records 0012 and 0020; ran the decisions tests.","saw":"The order was 0000, 0012, 0020, then 0003, 0012b, 0012c, with '(partly superseded by 0020)' and '(extended by 0012b)' kept and taken from the records' status."},{"promise":"check-docs refuses a list that is out of date and check-docs --write writes it.","verdict":"proven","did":"Ran packages/server/test/top-commands.test.ts and packages/knowledge-base/test/check-docs.test.ts, and check-docs from this branch on this repository and on a clone of the demo's main.","saw":"The command test gets exit 1 naming 'check-docs --write', then exit 0 and 'Wrote the list of decisions'. Both repositories pass the check."},{"promise":"An upgrade brings the rule and the list, renames nothing and changes no record of the example project; notes that stood only in a list move into the record.","verdict":"proven","did":"Ran packages/server/test/upgrade-decision-numbers.test.ts, and the upgrade step on a made-up project whose list was grouped under two headings with notes.","saw":"The 3 tests pass: the example's records are unchanged, no file is renamed, and a note no record can hold is left to the owner with the list untouched. In the grouped list both notes moved into the records; all entries were gathered under the first heading and the second stayed empty.","mocked":"Made-up knowledge bases and the example project stand in for a company's project; no real company's upgrade was run.","doubts":[2]},{"promise":"Decisions that exist keep their numbers, and this repository's list holds every one of them with nothing lost.","verdict":"proven","did":"Compared both lists (decisions/ and first-fifty/) with main's, entry by entry, and looked for renamed files in the branch.","saw":"65 and 48 entries on main are all there; no record is renamed. The only differences: 0075 gains '(superseded by 0077)', 0106 shows its full title, and 0992 is new."},{"promise":"The rule is said where agents and people read how to record a decision, the lines about settling a clash of numbers are gone, and the choice is recorded as decision 0992.","verdict":"proven","did":"Read the diff of the how-to page, the record-learnings, session and resolve-conflicts guides and the new record, and searched the repository for 'next free number'.","saw":"The how-to (and its template) and record-learnings state the rule, the session guide says a decision takes its card's number, resolve-conflicts says decisions are never renumbered, and docs/decisions/0992-a-decision-takes-its-cards-number.md exists. No leftover line renumbers decisions."},{"promise":"The pull request closes #680, #960 and #963 and says how the lists compare.","verdict":"proven","did":"Read the builder's pull request text in factory/runs/issue-992-built.md.","saw":"It starts with 'Closes #680, closes #960, closes #963.' and has a section comparing the lists line by line."}]} -->

<!-- prettier-ignore-end -->
