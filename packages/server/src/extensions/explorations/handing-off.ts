// The hand-offs under way: a hand-off is quiet (the page shows no stages
// and no steps), but the button stays busy while one runs, also after the
// page was opened again, and a second one is refused.

import { Refused } from "../../refused.ts";

export class HandOffs {
  private readonly now = new Set<string>();
  private readonly onChange: () => void;

  constructor(onChange: () => void) {
    this.onChange = onChange;
  }

  has(exploration: string): boolean {
    return this.now.has(exploration);
  }

  // Runs one hand-off; refused while one is under way.
  async run<T>(exploration: string, work: () => Promise<T>): Promise<T> {
    if (this.now.has(exploration))
      throw new Refused("It is being handed off already.");
    this.now.add(exploration);
    this.onChange();
    try {
      return await work();
    } finally {
      this.now.delete(exploration);
      this.onChange();
    }
  }
}
