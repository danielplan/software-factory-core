// Small pieces of the chat: the quick replies as chips (shadcn AI
// Elements' Suggestion pattern), and the kobold thinking.

import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { KoboldHead } from "@/components/kobold-face";

export function Chips({
  choices,
  onPick,
  align = "end",
}: Readonly<{
  choices: string[];
  onPick: (choice: string) => void;
  align?: "start" | "end";
}>) {
  return (
    <Suggestions className={align === "end" ? "justify-end" : "justify-start"}>
      {choices.map((choice, at) => (
        <Suggestion
          key={choice}
          onClick={() => {
            onPick(choice);
          }}
          style={{ animationDelay: `${String(at * 60)}ms` }}
          className="min-h-0 px-2.5 py-1 text-[12px] font-normal text-foreground-2 hover:border-[#c7cbfb] hover:bg-[#8b8ff0]/8 motion-safe:animate-rise"
        >
          {choice}
        </Suggestion>
      ))}
    </Suggestions>
  );
}

export function Thinking() {
  return (
    <div className="flex items-center gap-2 self-start text-muted-foreground motion-safe:animate-rise">
      <KoboldHead size={18} className="motion-safe:animate-bob" />
      <span className="flex gap-1">
        {[0, 1, 2].map((at) => (
          <span
            key={at}
            className="size-1.5 rounded-full bg-current motion-safe:animate-breathe"
            style={{ animationDelay: `${String(at * 0.2)}s` }}
          />
        ))}
      </span>
    </div>
  );
}
