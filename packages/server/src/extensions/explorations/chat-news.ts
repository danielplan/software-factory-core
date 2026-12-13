// What Doodle has not heard yet from the rest of the chat (its own
// builds, the Expert), by exploration: taken with its next turn, as lines of its
// prompt, and given back when that turn failed.

export class ChatNews {
  private readonly news = new Map<string, string[]>();

  add(id: string, words: string, first = false): void {
    const before = this.news.get(id) ?? [];
    this.news.set(id, first ? [words, ...before] : [...before, words]);
  }

  // None when there is nothing new.
  take(id: string): string[] {
    const words = this.news.get(id) ?? [];
    this.news.delete(id);
    return words;
  }

  giveBack(id: string, words: string[]): void {
    for (const one of words.toReversed()) this.add(id, one, true);
  }
}
