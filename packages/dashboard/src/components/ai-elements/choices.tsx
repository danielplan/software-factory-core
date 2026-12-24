// Answers to tap in a chat, each a button of its own with a little space
// between (decisions 0044, 0110): its number (or an icon when it helps), the
// answer, a plain line under it, and "Recommended" in words on the one
// recommended. One answer is sent with a tap; with `several`, ticked ones are
// sent together (or "None of these"). With one to pick, their own words are
// set apart below and become a box to write in, right there. With `keys`, 1
// to 4 pick an answer while the person is not writing, and every number
// shows. The same parts serve every chat: Doodle's questions, Sprocket's
// replies.

import { Loader2, PenLine, Send, X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { QUIET_BUTTON, SEND_BUTTON } from "./chat-buttons";
import { type ChoiceRow, choiceRows } from "./choices-sending";

export type Choice = {
  label: string;
  line?: string;
  icon?: ReactNode;
  recommended?: boolean;
};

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
    <div role="group" className={cn("grid max-w-[440px] gap-[7px]", className)}>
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

// The agreed look's measures (decision 0110), as drawn.
export const ANSWER =
  "flex min-h-12 w-full items-center gap-[11px] rounded-[11px] border px-3 py-2.5 text-left";
export const NUMBER =
  "grid size-6 flex-none place-items-center rounded-[7px] text-[12.5px] font-semibold";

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
  const marked = state === "sending" || ticked === true || lit === true;
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={ticked ?? undefined}
      aria-busy={state === "sending" || undefined}
      onClick={onPick}
      className={cn(
        ANSWER,
        "group/row border-[#d5d9e4] bg-card transition-colors hover:border-blue hover:bg-[#f7f9ff] disabled:opacity-60",
        marked && "border-blue bg-[#f7f9ff]",
        state === "sending" && "disabled:opacity-100",
      )}
    >
      {ticked !== null && <Tick on={ticked} />}
      <RowStart number={number} icon={choice.icon} lit={lit} />
      <span className="grid min-w-0 flex-1">
        <span className="text-[13.5px] leading-[1.35] font-semibold break-words text-foreground">
          {choice.label}
          {choice.recommended && <Recommended />}
        </span>
        {choice.line && (
          <span className="text-[12.5px] leading-[1.4] break-words text-muted-foreground">
            {choice.line}
          </span>
        )}
      </span>
      {state === "sending" && (
        <Loader2
          aria-hidden
          className="size-4 flex-none animate-spin text-blue"
        />
      )}
    </button>
  );
}

function Recommended() {
  const t = useTranslation().t;
  return (
    <span className="ml-1.5 inline-block rounded-full bg-blue/10 px-[7px] py-px align-middle text-[11px] font-semibold whitespace-nowrap text-blue">
      {t("chat.ask.recommended")}
    </span>
  );
}

// The row's start: its number, else its icon.
function RowStart({
  number,
  icon,
  lit,
}: Readonly<{ number: number | null; icon: ReactNode; lit: boolean | null }>) {
  if (number !== null)
    return (
      <kbd
        className={cn(
          NUMBER,
          "bg-ground font-sans text-[#475067] group-hover/row:bg-blue group-hover/row:text-white",
          lit && "bg-blue text-white",
        )}
      >
        {number}
      </kbd>
    );
  if (!icon) return null;
  return (
    <span className="size-4 shrink-0 text-muted-foreground [&_svg]:size-4 [&_svg]:stroke-[1.8]">
      {icon}
    </span>
  );
}

function Tick({ on }: Readonly<{ on: boolean }>) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4 flex-none place-items-center rounded-[4px] border-[1.5px] transition-colors",
        on ? "border-blue bg-blue" : "border-[#c4c7cf]",
      )}
    >
      {on && (
        <span className="h-1 w-2 -translate-y-px -rotate-45 border-b-2 border-l-2 border-white" />
      )}
    </span>
  );
}

// Their own words, set apart below; it becomes a box to write in; Enter sends.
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
        className="min-h-10 justify-self-start px-1 py-2.5 text-left text-[13px] text-muted-foreground hover:text-foreground"
      >
        {t("chat.ask.ownWords")}
      </button>
    );
  return (
    <label className={cn(ANSWER, "border-[#d5d9e4] text-muted-foreground")}>
      <PenLine aria-hidden className="size-4 stroke-[1.8]" />
      <input
        autoFocus
        value={text}
        disabled={disabled}
        placeholder={t("chat.ask.ownPlaceholder")}
        aria-label={t("chat.ask.ownWords")}
        className="min-w-0 flex-1 bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-faint"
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
    <div className="flex items-center gap-2 py-1">
      <span className="min-w-0 flex-1 text-[12px] break-words text-faint">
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
