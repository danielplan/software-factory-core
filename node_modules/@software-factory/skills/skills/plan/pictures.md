# Pictures in the chat

Read this before the first picture of a talk. [Back to the skill](SKILL.md).

## Where they go

One HTML file for the whole talk, `factory/scratch/plan-<topic>/index.html`: everything in it, nothing loaded from outside.
Open it in their browser with the first picture (`open`, `xdg-open` or `start`) and change that same file afterwards; say when to reload.
Put nothing on the web, a claude.ai artifact included, unless they ask for it.

**On a phone** (Remote Control) a file or a `localhost` address of the computer does not open. Ask once, with the first picture, how they want to see it:

- **On the same Wi-Fi:** serve only that folder to the network (`python3 -m http.server <a free port> --directory factory/scratch/plan-<topic>`) and give the link with the computer's address in the network, not `localhost`.
  Everybody on that Wi-Fi can open it while it runs, so say so, and stop it when the talk ends.
- **Anywhere else:** a small text sketch in the chat, no wider than 36 characters. The file is there for when they are back at the computer.

Every picture also has its point said in the chat: nothing is decided only on the page.

## What is on it

How to draw is in Doodle's guide, with examples in `doodle/cards/` (each says in its first line what it is for; open one when it helps). Here also:

- Before drawing, read the design pages of the parts in the picture, and draw by them.
- The newest picture on top, the earlier ones below it. No plan, no explanations.
- While planning, draw a screen at a computer's size only, not also for a phone, unless the change is about the phone.
- The page still opens on a phone, without scrolling sideways: ways beside each other go under each other there.
- An example's ready styles (`side`, `phone`, `data-new` for the circle) come from Kobble's board: write what you use into the file.
- Look at it yourself before you say it is there.

## When a drawing is not enough

Doodle's guide says when the running app comes next. Then make no drawing: offer, in one question, a prototype in the real app ([`prototype`](../prototype/SKILL.md)), which needs a card in the backlog and a copy.
It runs on the computer: for somebody on a phone, put pictures of it into the file, step by step, and say that clicking through it has to wait until they are at the computer.
