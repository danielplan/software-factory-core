// A card's building sessions in a row. A session that ends with "continue"
// (the agreed scope is not finished and nothing blocks it) is followed by the
// next one, which carries on from the run file, with no question to the
// owner, and a short note on the card says how far it is. It gives up when
// sessions add no commit twice in a row, or when the last of CONTINUE_SESSIONS
// still ends with "continue".

// Sessions in a row on one card before the builder stops and asks.
export const CONTINUE_SESSIONS = 3;
// Sessions in a row that may add no commit.
const STALLED_SESSIONS = 2;

export type Answer = { status: string; text: string };

// Why it stopped: sessions that added nothing (failed), or all its sessions
// used and the work not finished yet (out-of-sessions).
export type GaveUp = { text: string; note: "failed" | "out-of-sessions" };

export type SessionSteps = {
  // One session (the n-th in a row); true when earlier work on the branch
  // exists.
  session: (continued: boolean, n: number) => Promise<Answer>;
  // The commit the branch is on.
  head: () => Promise<string>;
  // Tells the owner how far it is.
  progress: (session: number, of: number, text: string) => Promise<void>;
};

export async function runSessions(
  continued: boolean,
  steps: SessionSteps,
): Promise<{ answer: Answer; gaveUp: GaveUp | null }> {
  let stalled = 0;
  // The commit after the last session; the first has nothing to compare with
  // (the copy is only made on the card's branch as it starts).
  let last: string | null = null;
  for (let n = 1; ; n++) {
    const answer = await steps.session(continued || n > 1, n);
    if (answer.status !== "continue") return { answer, gaveUp: null };
    const head = await steps.head();
    stalled = head === last ? stalled + 1 : 0;
    last = head;
    if (stalled >= STALLED_SESSIONS)
      return {
        answer,
        gaveUp: {
          text: `${answer.text}\n\nThe builder said it was not finished, but ${String(STALLED_SESSIONS)} sessions in a row added nothing, so it stopped.`,
          note: "failed",
        },
      };
    if (n >= CONTINUE_SESSIONS)
      return {
        answer,
        gaveUp: {
          text: `${answer.text}\n\nThe builder worked ${String(CONTINUE_SESSIONS)} sessions in a row and is still not finished: ${String(CONTINUE_SESSIONS)} sessions were not enough, so it stopped. Press **Continue** on the Factory page, or move the card to **To do**, to give it ${String(CONTINUE_SESSIONS)} more sessions, or split the card.`,
          note: "out-of-sessions",
        },
      };
    await steps.progress(n, CONTINUE_SESSIONS, answer.text);
  }
}
