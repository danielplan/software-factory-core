#!/usr/bin/env node
// software-factory [folder] [--port <port>] [--no-open] [--local]
// software-factory new <name>
// software-factory card … (the board's cards, for planning in a coding agent)
// software-factory prototype … (a card's prototype, in its own copy of the code)
// software-factory upgrade (the project's factory, to this core's version)
// software-factory check (the checks of Kobble's files) · check-docs (the
// knowledge base's checks) · verify and check-format (each product's checks,
// as the project's git hooks run them) · help (--help, -h) · --version (-v)
//
// An option a command does not know, or one missing its value, is said in a
// line with the command's usage, and the command ends with exit code 2.
//
// Run in a project, starts its factory on this computer and opens it in the
// browser. The factory lives in the project, in its factory/ folder, found
// from anywhere inside it. Where there is none yet, the browser sets one up
// with the owner: the coach reads the project's code (the top of its git
// repository, or the folder) and drafts the factory on a canvas. `new`
// makes a folder for a new idea and sets it up there.

await import("./command.ts");
