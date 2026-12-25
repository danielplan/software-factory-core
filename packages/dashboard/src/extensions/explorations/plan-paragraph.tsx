// One block of the plan's text; a click on a paragraph talks about it.

import { Markdown } from "@/components/markdown";

import { aboutText } from "./plan-about.ts";

export function PlanParagraph({
  block,
  onAbout,
}: Readonly<{ block: string; onAbout?: (about: string) => void }>) {
  const about = onAbout ? aboutText(block) : null;
  const words = <Markdown text={block} pictures />;
  if (about === null) return words;
  const pick = (target: EventTarget) => {
    // A link in it is followed, and words being marked are not a click.
    if ((target as Element).closest("a")) return;
    if (window.getSelection()?.toString()) return;
    onAbout?.(about);
  };
  return (
    <div
      role="button"
      tabIndex={0}
      className="-mx-2 cursor-pointer rounded-lg px-2 py-0.5 hover:bg-wash focus-visible:outline-2 focus-visible:outline-blue"
      onClick={(event) => {
        pick(event.target);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        pick(event.target);
      }}
    >
      {words}
    </div>
  );
}
