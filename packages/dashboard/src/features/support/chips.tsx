// Small pieces of the chat: the quick replies, one per row (the shared
// Choices, decision 0044), and the kobold thinking.

import { Choices } from "@/components/ai-elements/choices";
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
    <Choices
      className={
        align === "end"
          ? "w-[85%] self-end motion-safe:animate-rise"
          : "w-[85%] self-start motion-safe:animate-rise"
      }
      choices={choices.map((label) => ({ label }))}
      onAnswer={([choice]) => {
        if (choice) onPick(choice);
      }}
    />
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
