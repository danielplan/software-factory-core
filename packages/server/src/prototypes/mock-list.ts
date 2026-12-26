// What is not real in a running prototype, for the page and the hand-off:
// each mock by its name, and whether the whole backend is made up.

export type MockList = {
  // No real backend runs behind the app: everything is made up.
  whole: boolean;
  list: {
    name: string;
    // It reads, it saves, or it stays made up because it would leave the
    // computer.
    kind: "read" | "write" | "outside";
    // What does not know it yet, or why it is made up.
    notYet?: string;
  }[];
};
