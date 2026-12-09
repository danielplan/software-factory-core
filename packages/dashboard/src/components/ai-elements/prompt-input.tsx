// The box a person talks to a kobold in, after shadcn's AI Elements Prompt
// Input pattern: an Input Group with the text, growing with the words up to
// a few lines, and the buttons below it (or beside it, in a small window).
// Enter sends and Shift+Enter starts a new line. Soft: round corners, a
// light border that darkens a little and lifts while typing, no ring.

import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
} from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { cn } from "@/lib/utils";

export function PromptInput({
  onSend,
  className,
  children,
  ...props
}: Readonly<
  Omit<ComponentProps<"form">, "onSubmit"> & {
    onSend: () => void;
    children: ReactNode;
  }
>) {
  return (
    <form
      {...props}
      className={cn("flex-none", className)}
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <InputGroup className="rounded-2xl border-border bg-card shadow-[0_1px_3px_rgb(20_24_36/0.06)] transition-[border-color,box-shadow] duration-200 has-[[data-slot=input-group-control]:focus-visible]:border-[#d4d4da] has-[[data-slot=input-group-control]:focus-visible]:ring-0 has-[[data-slot=input-group-control]:focus-visible]:shadow-[0_2px_10px_-2px_rgb(20_24_36/0.12)]">
        {children}
      </InputGroup>
    </form>
  );
}

export function PromptInputTextarea({
  text,
  onText,
  onSend,
  inputRef,
  ready,
  className,
  ...props
}: Readonly<
  Omit<ComponentProps<"textarea">, "value" | "onChange" | "ref"> & {
    text: string;
    onText: (text: string) => void;
    onSend: () => void;
    // Whether Enter sends: when there are words, unless said otherwise
    // (pictures may go without words).
    ready?: boolean;
    inputRef?: RefObject<HTMLTextAreaElement | null>;
  }
>) {
  // It grows with the words, up to its highest, and shrinks when sent.
  const own = useRef<HTMLTextAreaElement>(null);
  const grow = inputRef ?? own;
  useEffect(() => {
    const box = grow.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${String(box.scrollHeight)}px`;
  }, [text, grow]);
  return (
    <InputGroupTextarea
      ref={grow}
      value={text}
      onChange={(event) => {
        onText(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.shiftKey) return;
        event.preventDefault();
        if (ready ?? text.trim() !== "") onSend();
      }}
      className={cn(
        "max-h-48 min-h-11 overflow-y-auto px-3 py-2.5 text-[13px] leading-relaxed placeholder:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

// The buttons under the words, or beside them (`inline-end`) in a small
// box.
export function PromptInputFooter({
  className,
  align = "block-end",
  ...props
}: Readonly<ComponentProps<typeof InputGroupAddon>>) {
  return (
    <InputGroupAddon
      align={align}
      className={cn("cursor-default gap-1 px-2 pb-2", className)}
      {...props}
    />
  );
}
