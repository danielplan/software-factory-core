// Sprocket at the bottom of every page, while Kobble is set up and after:
// the bar, floating over the page, which grows into Sprocket's window (and,
// for a plan made with Doodle there, into a wide one in the middle). What the window holds is the support kobold's
// conversation (features/support) or, while Kobble is set up, the setup
// coach's (features/setup).

import { ArrowUp, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";
import { Face } from "@/components/meet/face";
import { Button } from "@/components/ui/button";
import type { DockSize } from "@/lib/page-module";
import { cn } from "@/lib/utils";

// How the page behind dims, and how the window looks, at each size.
const DIM: Record<DockSize, string> = {
  bar: "pointer-events-none opacity-0",
  window: "opacity-[0.06]",
  wide: "opacity-[0.16]",
};
const LOOK: Record<DockSize, string> = {
  bar: "w-[35rem] rounded-2xl shadow-[0_10px_30px_-12px_rgb(20_24_36/0.32),0_0_0_4px_rgb(255_255_255/0.5)] hover:border-[#d4d4da] has-[textarea:focus]:shadow-[0_12px_34px_-12px_rgb(20_24_36/0.4),0_0_0_4px_var(--wash)]",
  window:
    "w-[30rem] rounded-[20px] bg-card shadow-[0_30px_70px_-22px_rgb(20_24_36/0.36)]",
  wide: "w-[min(940px,calc(100vw-16rem))] rounded-[20px] bg-card shadow-[0_30px_80px_-20px_rgb(20_24_36/0.4)]",
};
const HEIGHT: Record<DockSize, number | string> = {
  bar: 56,
  window: "auto",
  wide: "min(640px, 82dvh)",
};

// The bar and the window it grows into: as tall as what it shows, up to a
// maximum, then what it shows scrolls inside. Wide, it stands in the
// middle of the page, with room for a plan beside the talk. Open, the page
// behind dims a little, so the window is what you look at; a click on the
// page shrinks it back to the bar.
export function SprocketDock({
  open,
  size = open ? "window" : "bar",
  onShrink,
  children,
}: Readonly<{
  open: boolean;
  size?: DockSize;
  onShrink?: () => void;
  children: ReactNode;
}>) {
  const roomy = Math.min(window.innerHeight * 0.8, 640);
  const wide = size === "wide";
  return (
    <>
      {onShrink && (
        <div
          aria-hidden
          onClick={onShrink}
          className={cn(
            "fixed inset-0 bg-foreground transition-opacity duration-300",
            open ? "z-40" : "z-20",
            DIM[size],
          )}
        />
      )}
      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 flex justify-center px-4 transition-[bottom] duration-500 md:left-56",
          // Open, above the sidebar (z-30), so the dim covers it too.
          open ? "z-40" : "z-20",
          wide
            ? "bottom-[max(1rem,calc((100dvh-min(640px,82dvh))/2))]"
            : "bottom-4",
        )}
      >
        <section
          aria-label="Sprocket"
          className={cn(
            "pointer-events-auto flex max-w-full flex-col overflow-hidden border [interpolate-size:allow-keywords] border-border bg-card/95 backdrop-blur transition-[width,height,border-radius,box-shadow] duration-500 ease-[cubic-bezier(0.2,0.9,0.3,1)]",
            LOOK[size],
          )}
          style={{
            height: HEIGHT[size],
            maxHeight: wide ? undefined : roomy,
          }}
        >
          {children}
        </section>
      </div>
    </>
  );
}

// The closed window when nothing is going on: Sprocket's face and a box to
// type into right away (a question, or what should change), sent with
// Enter; ⌘J puts the cursor there.
export function SprocketAsk({
  working,
  placeholder,
  onSend,
}: Readonly<{
  working: boolean;
  placeholder: string;
  onSend: (text: string) => void;
}>) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "j") {
        event.preventDefault();
        box.current?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, []);
  const send = () => {
    const said = text.trim();
    if (!said) return;
    setText("");
    onSend(said);
  };
  return (
    <div className="flex h-full w-full flex-none items-center gap-2 pr-2.5 pl-2">
      <Face id="support" className="flex-none">
        <KoboldHead size={34} className={cn(working && "animate-breathe")} />
      </Face>
      <textarea
        ref={box}
        id="sprocket-ask"
        rows={1}
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            send();
          }
        }}
        className="h-6 min-w-0 flex-1 resize-none bg-transparent text-[14px] leading-6 outline-none placeholder:text-muted-foreground"
      />
      {text.trim() === "" ? (
        <kbd className="rounded-md border border-border px-1.5 py-0.5 font-sans text-[11px] text-faint">
          ⌘J
        </kbd>
      ) : (
        <Button
          size="icon-sm"
          className="rounded-full"
          aria-label={placeholder}
          onClick={send}
        >
          <ArrowUp aria-hidden className="size-4" />
        </Button>
      )}
    </div>
  );
}

// The closed window: Sprocket's face, breathing while it works, and one
// line: what it does now, or "Ask Sprocket anything".
export function SprocketBar({
  working,
  line,
  onOpen,
}: Readonly<{ working: boolean; line: string; onOpen: () => void }>) {
  const t = useTranslation().t;
  return (
    <div className="flex h-full w-full flex-none items-center gap-1 pl-2">
      <Face id="support" className="flex-none">
        <KoboldHead size={34} className={cn(working && "animate-breathe")} />
      </Face>
      <button
        type="button"
        onClick={onOpen}
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 pr-2 pl-1 text-left"
      >
        <span className="grid min-w-0 flex-1">
          <span className="truncate text-[13px] font-semibold text-foreground">
            Sprocket{" "}
            <span className="font-normal text-muted-foreground">
              · {t("meet.roles.support")}
            </span>
          </span>
          <span className="truncate text-xs text-muted-foreground">{line}</span>
        </span>
        <kbd className="rounded-md border border-border px-1.5 py-0.5 font-sans text-[11px] text-faint">
          ⌘J
        </kbd>
      </button>
    </div>
  );
}

// The open window's top: Sprocket's face and name, what the window adds
// there (such as Start over), and Close.
export function SprocketHead({
  onClose,
  children,
}: Readonly<{ onClose: () => void; children?: ReactNode }>) {
  const t = useTranslation().t;
  return (
    <header className="flex flex-none items-center gap-2 py-3 pr-2.5 pl-4">
      <Face id="support" className="flex-none">
        <KoboldHead size={30} />
      </Face>
      <span className="grid min-w-0">
        <span className="truncate text-[13px] font-semibold text-foreground">
          Sprocket{" "}
          <span className="font-normal text-muted-foreground">
            · {t("meet.roles.support")}
          </span>
        </span>
      </span>
      <span className="flex-1" />
      {children}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("feedback.close")}
        onClick={onClose}
      >
        <X aria-hidden className="size-4" />
      </Button>
    </header>
  );
}
