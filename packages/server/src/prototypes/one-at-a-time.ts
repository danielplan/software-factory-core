// A version's starting, stopping and starting again, one at a time. They
// come from several places (the card, the keeper's crash and idle sweeps,
// catching up with main, a situation switch), and two overlapping left a
// stack nobody tracked next to the one the card showed. Each version has a
// lane: what is asked of it waits for what came before.

export class OneAtATime {
  private readonly lanes = new Map<string, Promise<unknown>>();

  run<T>(key: string, work: () => Promise<T>): Promise<T> {
    const before = this.lanes.get(key) ?? Promise.resolve();
    const now = before.then(work, work);
    const settled = now.then(
      () => undefined,
      () => undefined,
    );
    this.lanes.set(key, settled);
    void settled.then(() => {
      if (this.lanes.get(key) === settled) this.lanes.delete(key);
    });
    return now;
  }
}
