# The feature check gets its own test data

Before, the check could leave something untried because it had no starting state to try it in. Now each check of Kobble gets a test project of its own beside the card's copy, sets it up, and it is removed afterwards. No screen changes; the check's page only gets one more line, saying what it started from.

**What I started from:** this copy's demo project, with a made-up board standing in for GitHub and the real Claude. In it I ran one small card, "Give the Till a test project", through a whole build and check with this card's new instructions.

![The demo card's page: Mimic says it started from an empty test till Kobble made](issue-1215-page.png)

On a phone the line wraps:

![The same page at phone width](issue-1215-phone.png)

- [x] A whole feature check starts from its test data and says so on the card's page

  The demo check was given an empty test till, added two sales and listed both. Its page says what it started from and that nothing stood in.

- [x] The check can set up test data in its test project, and nowhere else

  In this copy's demo I made, moved, listed and showed cards with the new setup tool's own code. It refused a file from outside the copy, and a command that is not on the list.

- [x] The test project is removed after the check

  After the demo check, no test till was left beside its copy.

- [~] When no GitHub project for trying is set up, the card says where to set it up and waits for you if the change needs it

  You rely on the check following this instruction; I have not seen it happen. The wording is covered by a test, which passes. On this computer the project is set up, so the missing case did not come up.

## What turned out differently from the plan

- **The refused commands.** Build took them to be the ones behind #1297 (a second folder for a demo) and #1002 (a trial script refused as "undermining oversight"). Neither report keeps the exact command.
- **Allowing them.** A permission rule cannot do it: Claude Code does not check a command that runs in another folder, and refused it with or without a rule for it. So the check now has a tool that runs only the setup commands the product names, only in the test project.
- **Scripts (#1002).** The factory's permission instructions now also cover setting up test data in those folders. The refusal could not be reproduced, so it may still happen.
- **No new words to translate.** The line on the card's page is written by the check itself.
- **The time limit is unchanged,** as decided.

## For other companies

A product can name a test project in `product.json` (`testProject`, optional). Nobody has to change anything.

## Not tried

- Codex running the new tool.
- A command on real GitHub: this card does not change merging.
