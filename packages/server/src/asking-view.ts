// What the Factory page shows of a card the factory waits on, or the
// builder got stuck on (api.ts's WorkView carries both).

// A card the factory waits on: its question, in the shape the Factory page
// can answer when the agent wrote one (ask), else as text.
export type Asking = {
  number: number;
  title: string;
  url: string;
  text: string;
  ask: {
    about: string;
    where: string;
    question: string;
    answers: { key: string; answer: string; means: string }[];
    suggested: string | null;
  } | null;
};

// A card the builder got stuck on, waiting in Backlog for the owner: its
// last word on it (a question, or why it gave up, as the note says), the
// question in the page's shape when it asked one, and since when.
export type StuckView = Omit<Asking, "text"> & {
  text: string;
  note: string;
  since: string;
  // Its branch is open by hand in a copy outside the factory's: where, and
  // whether that copy has nothing uncommitted (then Take it back).
  heldIn?: { folder: string; clean: boolean } | null;
};
