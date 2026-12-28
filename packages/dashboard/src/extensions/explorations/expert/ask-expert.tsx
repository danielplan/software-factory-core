// Asking the Expert from a button: under Doodle's question, on a card of the
// board and at a part of the plan. A press adds no message in the person's
// name.

import { useTranslation } from "react-i18next";

import { post } from "@/api/client";
import { cn } from "@/lib/utils";

import { ExpertHead } from "./expert-head";

export type Asked = Readonly<{
  words: string;
  // Under Doodle's question: it only says what it thinks.
  ask?: string;
  // On a card of the board, or at a part of the plan: its title.
  thing?: string;
  title?: string;
}>;

export const askExpert = (id: string, asked: Asked) =>
  post("/api/kobble/explorations/expert/ask", { id, ...asked });

// The quiet face button. `calm`: on a computer it shows only when the mouse
// is over what holds it (a `group/thing`), so a full board stays calm.
export function AskExpertButton({
  calm = false,
  className,
  onClick,
}: Readonly<{ calm?: boolean; className?: string; onClick: () => void }>) {
  const t = useTranslation().t;
  return (
    <button
      type="button"
      aria-label={t("expert.think")}
      title={t("expert.think")}
      onClick={onClick}
      className={cn(
        "nodrag grid size-7 flex-none place-items-center rounded-lg hover:bg-[#f1ecfd] focus-visible:opacity-100",
        calm && "lg:opacity-0 lg:group-hover/thing:opacity-100",
        className,
      )}
    >
      <ExpertHead />
    </button>
  );
}
