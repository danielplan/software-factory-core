// Starts an exploration in Sprocket's window from anywhere on a page (New
// exploration, Explore on a signal or a waiting idea): the window opens at
// its bigger size with Doodle's chat and no canvas, over the page the team
// is on. The extension that draws the chat marks it as planned in the
// window (its Dock), so pages never reach into it.

const JOIN = "kobble:join-exploration";

export function joinExploration(id: string): void {
  window.dispatchEvent(new CustomEvent(JOIN, { detail: id }));
}

// Sprocket's window listens: it takes the exploration in.
export function onJoinExploration(listener: (id: string) => void): () => void {
  const heard = (event: Event) => {
    if (event instanceof CustomEvent && typeof event.detail === "string")
      listener(event.detail);
  };
  window.addEventListener(JOIN, heard);
  return () => {
    window.removeEventListener(JOIN, heard);
  };
}
