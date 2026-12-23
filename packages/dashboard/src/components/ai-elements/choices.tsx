// Answers to tap in a chat, one per row in one quiet group (decision
// 0044): an icon when it helps, the answer, a plain line under it. One
// answer is sent with a tap; with `several`, ticked ones are sent together
// (or "None of these"). With one to pick, "Own words…" is the last row and becomes a box to
// write in, right there. With `keys`, 1 to 4 pick a row while the person
// is not writing; the numbers show on hover. The same parts serve every
// chat: Doodle's questions, Sprocket's replies.

import { Loader2, PenLine, Send, X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { QUIET_BUTTON, SEND_BUTTON } from "./chat-buttons";
import { type ChoiceRow, choiceRows } from "./choices-sending";

export type Choice = { label: string; line?: string; icon?: ReactNode };

export function Choices({
  choices,
  several = false,
  keys = false,
  lit = null,
  sent = null,
  disabled: stopped = false,
  onAnswer,
  onOwnWords,
  className,
}: Readonly<{
  choices: Choice[];
  several?: boolean;
  keys?: boolean;
  // In a voice call: the answers heard so far, lit while the person
  // speaks; the numbers then always show, to be said.
  lit?: number[] | null;
  // What was tapped and is on its way: those answers load, the others
  // wait, until the question folds (choices-sending.ts).
  sent?: string[] | null;
  disabled?: boolean;
  onAnswer: (picked: string[]) => void;
  // Their own words, written in the last row; no row without it.
  onOwnWords?: (text: string) => void;
  className?: string;
}>) {
  const [ticked, setTicked] = useState<string[]>([]);
  const disabled = stopped || sent !== null;
  const rows = choiceRows(
    choices.map((choice) => choice.label),
    sent,
  );
  const pick = (label: string) => {
    if (!several) {
      onAnswer([label]);
      return;
    }
    setTicked((was) =>
      was.includes(label)
        ? was.filter((one) => one !== label)
        : [...was, label],
    );
  };
  useNumberKeys(keys && !disabled, choices, pick);
  return (
    <div
      role="group"
      className={cn(
        "group/choices max-w-[440px] overflow-hidden rounded-[12px] border border-[#e5e7eb] bg-white",
        className,
      )}
    >
      {choices.map((choice, at) => (
        <ChoiceRow
          key={choice.label}
          choice={choice}
          number={keys || lit !== null ? at + 1 : null}
          lit={lit === null ? null : lit.includes(at)}
          ticked={several ? ticked.includes(choice.label) : null}
          disabled={disabled}
          state={rows[at] ?? "idle"}
          onPick={() => {
            pick(choice.label);
          }}
        />
      ))}
      {onOwnWords && !several && (
        <OwnWordsRow disabled={disabled} onSend={onOwnWords} />
      )}
      {several && (
        <SeveralFoot
          ticked={ticked}
          disabled={disabled}
          onSend={() => {
            onAnswer(ticked);
          }}
          onNone={onOwnWords}
        />
      )}
    </div>
  );
}

// The mockup's measures (decision 0044), as drawn.
const ROW =
  "flex w-full items-center gap-[11px] border-[#eceef1] px-3 py-[9px] text-left transition-colors not-first:border-t";
const ICON = "size-4 shrink-0 [&_svg]:size-4 [&_svg]:stroke-[1.8]";

function ChoiceRow({
  choice,
  number,
  lit,
  ticked,
  disabled,
  state,
  onPick,
}: Readonly<{
  choice: Choice;
  number: number | null;
  // In a call: whether this answer is the one heard (null: no call).
  lit: boolean | null;
  ticked: boolean | null;
  disabled: boolean;
  state: ChoiceRow;
  onPick: () => void;
}>) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={ticked ?? undefined}
      aria-busy={state === "sending" || undefined}
      onClick={onPick}
      className={cn(
        ROW,
        "group/row hover:bg-[#8b8ff014] disabled:opacity-60",
        state === "sending" && "bg-[#8b8ff014] disabled:opacity-100",
        ticked && "bg-[#8b8ff014]",
        lit && "bg-[#8b8ff026]",
      )}
    >
      {ticked !== null && <Tick on={ticked} />}
      {choice.icon && (
        <span
          className={cn(
            ICON,
            "text-[#6b7280] group-hover/row:text-[#5b5fd6]",
            lit && "text-[#5b5fd6]",
          )}
        >
          {choice.icon}
        </span>
      )}
      <span className="grid min-w-0 flex-1">
        <span className="text-[13.5px] leading-[1.35] font-medium break-words text-[#0a0a0a]">
          {choice.label}
        </span>
        {choice.line && (
          <span className="text-[12.5px] leading-[1.35] break-words text-[#6b7280]">
            {choice.line}
          </span>
        )}
      </span>
      <RowEnd state={state} number={number} lit={lit} />
    </button>
  );
}

// The row's end: the spinner while its answer is sent, else its number.
function RowEnd({
  state,
  number,
  lit,
}: Readonly<{ state: ChoiceRow; number: number | null; lit: boolean | null }>) {
  if (state === "sending")
    return (
      <Loader2
        aria-hidden
        className="size-4 flex-none animate-spin text-[#5b5fd6]"
      />
    );
  if (number === null) return null;
  return (
    <kbd
      className={cn(
        "grid h-[18px] min-w-[18px] place-items-center rounded-[5px] border border-[#e5e7eb] font-sans text-[11px] text-[#9ca3af] opacity-0 transition-opacity group-hover/choices:opacity-100",
        lit !== null && "opacity-100",
        lit && "border-[#c7cbfb] text-[#5b5fd6]",
      )}
    >
      {number}
    </kbd>
  );
}

function Tick({ on }: Readonly<{ on: boolean }>) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4 flex-none place-items-center rounded-[4px] border-[1.5px] transition-colors",
        on ? "border-[#5b5fd6] bg-[#5b5fd6]" : "border-[#c4c7cf]",
      )}
    >
      {on && (
        <span className="h-1 w-2 -translate-y-px -rotate-45 border-b-2 border-l-2 border-white" />
      )}
    </span>
  );
}

// The last row: "Own words…", which becomes a box to write in; Enter sends.
function OwnWordsRow({
  disabled,
  onSend,
}: Readonly<{ disabled: boolean; onSend: (text: string) => void }>) {
  const t = useTranslation().t;
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  if (!writing)
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setWriting(true);
        }}
        className={cn(ROW, "text-[#6b7280] hover:bg-[#8b8ff014]")}
      >
        <PenLine aria-hidden className="size-4 stroke-[1.8]" />
        <span className="text-[13.5px] leading-[1.35]">
          {t("chat.ask.ownWords")}
        </span>
      </button>
    );
  return (
    <label className={cn(ROW, "text-[#6b7280]")}>
      <PenLine aria-hidden className="size-4 stroke-[1.8]" />
      <input
        autoFocus
        value={text}
        disabled={disabled}
        placeholder={t("chat.ask.ownPlaceholder")}
        aria-label={t("chat.ask.ownWords")}
        className="flex-1 bg-transparent text-[13.5px] text-[#0a0a0a] outline-none placeholder:text-[#9ca3af]"
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setWriting(false);
          if (event.key === "Enter" && text.trim()) onSend(text.trim());
        }}
      />
    </label>
  );
}

function SeveralFoot({
  ticked,
  disabled,
  onSend,
  onNone,
}: Readonly<{
  ticked: string[];
  disabled: boolean;
  onSend: () => void;
  onNone: ((text: string) => void) | undefined;
}>) {
  const t = useTranslation().t;
  return (
    <div className="flex items-center gap-2 border-t border-[#eceef1] bg-[#fcfcfd] py-2 pr-2.5 pl-3">
      <span className="min-w-0 flex-1 text-[12px] break-words text-[#9ca3af]">
        {ticked.length > 0 ? ticked.join(", ") : t("chat.ask.pickAny")}
      </span>
      {onNone && (
        <button
          type="button"
          className={QUIET_BUTTON}
          disabled={disabled}
          onClick={() => {
            onNone(t("chat.ask.none"));
          }}
        >
          <X aria-hidden />
          {t("chat.ask.none")}
        </button>
      )}
      <button
        type="button"
        className={SEND_BUTTON}
        disabled={disabled || ticked.length === 0}
        onClick={onSend}
      >
        <Send aria-hidden />
        {t("chat.ask.send", { count: ticked.length })}
      </button>
    </div>
  );
}

// 1 to 4 pick a row, unless the person is writing somewhere.
function useNumberKeys(
  on: boolean,
  choices: Choice[],
  pick: (label: string) => void,
): void {
  useEffect(() => {
    if (!on) return;
    const pressed = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isWriting(event.target)) return;
      const choice = choices[Number(event.key) - 1];
      if (!choice) return;
      event.preventDefault();
      pick(choice.label);
    };
    globalThis.addEventListener("keydown", pressed);
    return () => {
      globalThis.removeEventListener("keydown", pressed);
    };
  }, [on, choices, pick]);
}

function isWriting(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}
