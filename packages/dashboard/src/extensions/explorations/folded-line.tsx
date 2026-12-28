// Under a question that was answered without one of its answers.

import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import { foldedWords } from "./ask-words";

export function FoldedLine() {
  const t = useTranslation().t;
  return (
    <p className="flex items-center gap-1.5 text-[12px] text-faint">
      <Check aria-hidden className="size-[13px] text-[#16a34a]" />
      {foldedWords(t)}
    </p>
  );
}
