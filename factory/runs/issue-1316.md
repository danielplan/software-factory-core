# Kobble tells a switched-off computer apart from a real failure

When Kobble ends without writing why, the next start now notes what can still be known. If the computer has started since Kobble's last sign of life and no crash was seen, the log says **"The computer was switched off or restarted"** and no error goes into Signals. Every other unexplained end is still reported, now with what is known about it.

![A card's line after the computer was switched off](issue-1316-cut-off.png)

- [x] A switched-off computer is written down as that and is not reported as an error

  The computer itself was not restarted. A leftover "still running" file, dated before the computer's last start, stood in for it: the log said "switched off or restarted", the open build was cut off with that reason, and nothing was marked for Signals.

- [x] Any other unexplained end is still reported, with what is known about it

  Tried with a real throwaway Kobble that was forced to end:

  - Kobble and its watching process ended at once: "the computer has not started again since".
  - Told to stop, then hung and was forced: the same, plus "told to stop".
  - Only Kobble ended: the report says how it crashed.
  - A normal stop reported nothing.

  The entry in Signals itself was not looked at on screen. Only Kobble's own project keeps these.

- [x] A cut-off card says the computer was switched off, in English, Italian and German

  Checked wide and phone-sized. On screen the cut-off was fed into the demo card's data by the browser; the words and layout are the real ones.

- [x] Kobble notes every minute that it still runs

  Watched on a real Kobble for a little over a minute.

**Different from the plan**

- The log and the error report in Signals stay in English, like everything else in them. Only the card's line is translated.

**Good to know**

- As agreed, a forced end followed by a restart of the computer, and a computer that crashed, count as switched off.
- On Windows, a shutdown with "fast startup" may not count as a new start of the computer. That end would then be reported as it is today. This was not tried.
- Every normal stop now has one extra line in the log and the terminal: the watching process was told to stop.
- What ended Kobble on 29 December was **not** looked into. If it happens again, the report will say more.
