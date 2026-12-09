// The explorations planned in Sprocket's window (decision 0062): the team
// sees Doodle's chat and the plan there, not the board. Sprocket's hand-off
// puts one here; opened on the canvas, it leaves. Doodle hears where the
// team is with each turn.

export class InWindow {
  private readonly planned = new Set<string>();

  // Sprocket brought it into its window.
  plan(id: string): void {
    this.planned.add(id);
  }

  // It was opened on its canvas.
  canvas(id: string): void {
    this.planned.delete(id);
  }

  has(id: string): boolean {
    return this.planned.has(id);
  }
}

// Doodle's first look at a change planned in the window.
export const WINDOW_START =
  "We start this exploration in Sprocket's window. Read the idea and what we heard, put what you understood into the plan and onto the board as you would on the canvas, and ask the one question that matters most, with quick answers.";

// Said to Doodle with each turn while the team plans in Sprocket's window.
// The board is kept in the background as on the canvas, so the team can
// move there at any moment and find all of it.
export const IN_WINDOW = `## Where the team is now

They plan this with you in Sprocket's small window, over another page of
Kobble: they see this chat and the plan, not the board. Keep working on the
board in the background exactly as you would on the canvas (the idea, what
you heard, screens, choices, prototypes): they can open the canvas at any
moment and should find everything there.

In the chat, ask one question at a time with quick answers, also for a
choice you put on the board, since they cannot pick it there from here.
When something only makes sense seen (a screen, two ways side by side, a
prototype), say in one line what it is and that "Open the canvas" shows it.
Never point at the board by colour or place, and never say "on the board"
as if they could see it.`;
