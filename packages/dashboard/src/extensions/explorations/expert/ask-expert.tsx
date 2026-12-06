// Ask the Expert for a look whenever the team wants one, on a choice card
// or a prototype card, about just that, or on the board, about all of it
// (top right): its face and "Get Expert opinion", a call to action in its
// colour. It says "@Expert …" in the chat, as typing
// it would. Also the Expert's thought on a choice's option, with its face,
// under the option it is about, before anything is picked.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { cn } from "@/lib/utils";

import { EXPERT } from "./expert-face";
import { useExpertAsk } from "./expert-looking";

function Face({
  size,
  busy = false,
}: Readonly<{ size: number; busy?: boolean }>) {
  return (
    <KoboldHead
      size={size}
      hat={EXPERT.hat}
      color={EXPERT.color}
      className={cn("flex-none", busy && "motion-safe:animate-bob")}
    />
  );
}

export function AskExpert({
  id,
  thing,
  about,
}: Readonly<{
  id: string;
  // The card it is on, or "board".
  thing: string;
  // The card's title; none: the whole board.
  about?: string;
}>) {
  const t = useTranslation().t;
  const [problem, setProblem] = useState<string | null>(null);
  const { asked, ask } = useExpertAsk();
  const looking = asked?.thing === thing;
  return (
    <button
      type="button"
      title={problem ?? undefined}
      disabled={asked !== null}
      aria-busy={looking}
      onClick={() => {
        ask({ thing, title: about ?? null });
        post("/api/kobble/explorations/say", {
          id,
          text: about
            ? t("explore.expert.askAbout", { title: about })
            : t("explore.expert.askBoard"),
          attached: [],
        }).then(
          () => {
            setProblem(null);
          },
          (error: unknown) => {
            ask(null);
            setProblem(messageOf(error));
          },
        );
      }}
      className={cn(
        "nodrag relative inline-flex h-7 flex-none items-center gap-1.5 overflow-hidden rounded-full border border-[#6d4ad8]/30 bg-[#f1ecfd] pr-2.5 pl-1 text-[12px] font-semibold whitespace-nowrap shadow-[0_1px_2px_rgb(109_74_216/0.15)] hover:bg-[#e8e0fc]",
        asked !== null && !looking && "opacity-50",
        looking && "border-[#6d4ad8]/50 motion-safe:animate-expert-glow",
        problem && "border-destructive/40",
      )}
      style={{ color: EXPERT.color }}
    >
      {looking && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent motion-safe:animate-run-light"
        />
      )}
      <Face size={20} busy={looking} />
      {looking && t("explore.expert.looking")}
      {!looking &&
        (about ? t("explore.expert.ask") : t("explore.expert.askAll"))}
    </button>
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
      aria-label={t("explore.expert.onOption")}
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
          {t("explore.expert.name")}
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
