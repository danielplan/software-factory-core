# On a Mac, a script can no longer pass for your browser by taking its name

**What is different:** on a Mac, Kobble now asks which file is really running (`lsof`), not what the program was started as (`ps`). If the Mac gives no answer, the browser is let in by hand, as before. Linux and Windows behave as before.

**Before you merge: none of this was tried on a Mac, because there is none here.** The new Mac lookup has never run. The risk is mainly that your own browser is no longer let in by itself and you have to press **Connect**.

- [x] On Linux, a script cut loose from Kobble and started under Chrome's name is refused
    Tried with the real lookup and a real connection. The process list showed `/opt/google/chrome/chrome`, Kobble saw that the file running was `node`, and said no. Linux already did this before the change.
- [x] The automatic tests for which programs count and who may press pass (27 of 27)
    This includes a new test that starts a program under Chrome's name and checks that the real file is found. On Linux it would also pass without the change. Only on a Mac can it show the fix.
- [ ] You asked to see the fault happen first
    Not seen. It needs a Mac: this computer runs Linux.
- [ ] On a Mac, the script is refused
    Quickest check there: `npm run test:file -- packages/server/test/own-browser.test.ts`. It should fail without the change and pass with it.
- [ ] On a Mac, Safari and one other browser (with what pages keep cleared) can press at once, without **Connect**
    Open Kobble in each, press any button, and see that nothing asks you to connect.
- [ ] On a Mac, the program itself is the first file `lsof` names, also for Safari, Firefox and a web view inside another app
    This is how `lsof` should work, not something seen. This computer does not have it where a Mac does, so its answer was only tested with made-up text.

**Unsure**

- A program built on purpose to load a browser's file ahead of its own could perhaps still fool this, at least on older Intel Macs. A plain script cannot.
- Chrome on a Mac keeps a second copy of its main program elsewhere. Its connections should come from a helper that has no such copy, but this needs the Mac check above.

**Different from the plan:** the new test also runs on Linux, not only on a Mac.

Nothing to do for teams.
