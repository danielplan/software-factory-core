// One block of the plan's text; a click on a paragraph talks about it, and the
// Expert's face beside it asks what it thinks.

import { Markdown } from "@/components/markdown";

import { AskExpertButton } from "./expert/ask-expert";

import { aboutText } from "./plan-about.ts";

export function PlanParagraph({
  block,
  onAbout,
  onAsk,
}: Readonly<{
  block: string;
  onAbout?: (about: string) => void;
  onAsk?: (about: string) => void;
}>) {
  const about = onAbout ? aboutText(block) : null;
  const words = <Markdown text={block} pictures />;
  if (about === null) return words;
  const pick = (target: EventTarget) => {
    // A link in it is followed, and words being marked are not a click.
    if ((target as Element).closest("a")) return;
    if (window.getSelection()?.toString()) return;
    onAbout?.(about);
  };
  const paragraph = (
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
  if (!onAsk) return paragraph;
  return (
    <div className="group/thing relative grid pr-8">
      {paragraph}
      <AskExpertButton
        calm
        className="absolute top-0 right-0"
        onClick={() => {
          onAsk(about);
        }}
      />
    </div>
  );
}
