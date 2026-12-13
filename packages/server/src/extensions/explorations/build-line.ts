// One prototype built at a time in each exploration: the kobold builds them
// itself, one after another, and the team follows one build while the chat
// waits. A build asked while another one runs in the same exploration waits
// its turn here and starts by itself once that one is over, in the order
// asked. Explorations do not wait for each other.

type Build = () => Promise<void>;

export class BuildLine {
  private readonly busy = new Set<string>();
  private readonly waiting = new Map<string, Build[]>();

  // Starts the build now when nothing is built in the exploration, else
  // puts it in line.
  run(exploration: string, build: Build): "now" | "inLine" {
    if (this.busy.has(exploration)) {
      const line = this.waiting.get(exploration) ?? [];
      this.waiting.set(exploration, [...line, build]);
      return "inLine";
    }
    this.start(exploration, build);
    return "now";
  }

  // The builds still waiting in the exploration are not made any more (it
  // was handed off or dropped).
  drop(exploration: string): void {
    this.waiting.delete(exploration);
  }

  // The build is called at once (it says in the chat that it starts);
  // when it is over, however it ended, the next one in line starts.
  private start(exploration: string, build: Build): void {
    this.busy.add(exploration);
    void build()
      .catch(() => undefined)
      .finally(() => {
        this.busy.delete(exploration);
        this.next(exploration);
      });
  }

  private next(exploration: string): void {
    const [next, ...rest] = this.waiting.get(exploration) ?? [];
    if (rest.length > 0) this.waiting.set(exploration, rest);
    else this.waiting.delete(exploration);
    if (next) this.start(exploration, next);
  }
}
