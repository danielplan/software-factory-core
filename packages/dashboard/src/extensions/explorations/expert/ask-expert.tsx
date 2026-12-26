// The Expert's thought on a choice's option, with its face, under the option
// it is about.

import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";
import { cn } from "@/lib/utils";

import { EXPERT } from "./expert-face";

function Face({ size }: Readonly<{ size: number }>) {
  return (
    <KoboldHead
      size={size}
      hat={EXPERT.hat}
      color={EXPERT.color}
      className="flex-none"
    />
  );
}

// The Expert's thought on one option: a consequence nobody named, or a
// claim that does not hold, under the option, as a small card of its own:
// its face and name on top, the note in plain words below (a short lead it
// opens with, "Good to know: …", in bold).
export function OnOption({
  text,
  className,
}: Readonly<{ text?: string; className?: string }>) {
  const t = useTranslation().t;
  if (!text) return null;
  const { lead, words } = leadOf(text);
  return (
    <div
      role="note"
      aria-label={t("expert.onOption")}
      className={cn(
        "mt-1.5 grid gap-1 rounded-lg border border-[#6d4ad8]/20 bg-[#f7f4fe] px-2 py-1.5 text-left",
        className,
      )}
    >
      <span className="flex min-w-0 items-center gap-1">
        <Face size={14} />
        <span
          className="text-[10.5px] font-semibold tracking-wide uppercase"
          style={{ color: EXPERT.color }}
        >
          {t("expert.name")}
        </span>
      </span>
      <p className="text-[11.5px] leading-snug font-normal text-foreground-2">
        {lead && (
          <span className="font-semibold text-foreground">{lead}: </span>
        )}
        {words}
      </p>
    </div>
  );
}

// A short lead the note opens with ("Good to know: …"), apart from its
// words; none when it has none.
const MOST_LEAD = 24;

function leadOf(text: string): { lead: string | null; words: string } {
  const words = text.trim();
  const colon = words.indexOf(": ");
  const lead = colon > 1 ? words.slice(0, colon) : "";
  if (!lead || lead.length > MOST_LEAD || /[.!?]/.test(lead))
    return { lead: null, words };
  return { lead, words: words.slice(colon + 2) };
}
