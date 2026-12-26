// The runs in the history of the cards tested together (merge-group.ts): each
// card has one of its own, saying what it shared.

import { BuildRun } from "./build-runs.ts";
import { cardCopyName } from "./card-folders.ts";
import type { BoardCard } from "./decide.ts";

export class GroupRecords {
  private readonly records = new Map<number, BuildRun>();

  // A new run for each card; none when runs are not kept.
  start(file: string | undefined, cards: BoardCard[], now: () => Date): void {
    if (!file) return;
    for (const { number } of cards)
      this.records.set(
        number,
        new BuildRun(file, number, now, cardCopyName(number), "merge"),
      );
  }

  // A step starts for the cards it is about.
  begin(step: string, cards: BoardCard[]): void {
    for (const { number } of cards) this.records.get(number)?.begin(step);
  }

  // Ends the step that is on in one card's run.
  end(number: number, ...ending: Parameters<BuildRun["end"]>): void {
    this.records.get(number)?.end(...ending);
  }

  // Ends the step that is on in each card's run.
  endAll(...ending: Parameters<BuildRun["end"]>): void {
    for (const record of this.records.values()) record.end(...ending);
  }

  // Stop on one or more of them: the others start again.
  stopped(cards: BoardCard[], itself: (number: number) => boolean): void {
    for (const { number } of cards)
      if (itself(number))
        this.end(number, "stopped", "Stopped by the owner.", "owner-paused");
      else
        this.end(
          number,
          "stopped",
          "A card of the group was stopped: the others start again.",
        );
  }

  finish(): void {
    for (const record of this.records.values()) record.finish();
  }
}
