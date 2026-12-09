// Small pieces of the chat: the quick replies, one per row (the shared
// Choices, decision 0044), and the kobold thinking.

import { useTranslation } from "react-i18next";

import { ChatStatus } from "@/components/ai-elements/chat";
import { Choices } from "@/components/ai-elements/choices";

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

// The kobold thinking: the same line as in every chat with a kobold.
export function Thinking() {
  const t = useTranslation().t;
  return <ChatStatus>{t("support.thinking")}</ChatStatus>;
}
