// A release's changes, each with its kind as a chip, New first; shown the
// same way for the coming release and for a past one folded open.

import { useTranslation } from "react-i18next";

import type { ReleaseChange } from "@/api/schemas/releases";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

const KINDS = ["New", "Changed", "Fixed"] as const;

const CHIP = {
  New: "bg-[#0f7a56]/10 text-[#0f7a56]",
  Changed: "bg-[#3156d8]/10 text-[#3156d8]",
  Fixed: "bg-[#c9343f]/10 text-[#c9343f]",
};

export function Changes({
  changes,
}: Readonly<{ changes: readonly ReleaseChange[] }>) {
  const t = useTranslation().t;
  const ordered = KINDS.flatMap((kind) =>
    changes.filter((change) => change.kind === kind),
  );
  return (
    <ul className="grid gap-3">
      {ordered.map((change, index) => (
        <li
          key={`${change.title}-${String(index)}`}
          className="flex items-start gap-2.5 text-[13px] leading-relaxed"
        >
          <span
            className={cn(
              "mt-0.5 flex-none rounded-full px-2 text-[11.5px] font-semibold",
              CHIP[change.kind],
            )}
          >
            {t(`releases.kinds.${change.kind}`)}
          </span>
          <span className="grid min-w-0 gap-0.5 break-words">
            <span className="font-medium">
              <Markdown text={change.title.replace(/\.$/, "")} inline />
            </span>
            {change.text && (
              <span className="text-muted-foreground">
                <Markdown text={change.text} inline />
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
