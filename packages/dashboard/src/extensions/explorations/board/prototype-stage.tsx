// The prototype panel: Bigger opens a prototype over the board's part of
// the page only, so the chat beside it stays in view and can be used while
// the team tries the prototype. The board's part of the page is the stage;
// without one (a page with no chat), the panel covers the window.

import { X } from "lucide-react";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

const Stage = createContext<HTMLElement | null>(null);

// The board's part of the page, where a prototype panel opens.
export function PrototypeStage({
  className,
  children,
}: Readonly<{ className?: string; children: ReactNode }>) {
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setStage} className={className}>
      <Stage.Provider value={stage}>{children}</Stage.Provider>
    </div>
  );
}

// The stage's height, and again when it changes (the window's without one).
export function useStageHeight(): number {
  const stage = useContext(Stage);
  return useSyncExternalStore(
    (changed) => {
      if (!stage) {
        window.addEventListener("resize", changed);
        return () => {
          window.removeEventListener("resize", changed);
        };
      }
      const watch = new ResizeObserver(changed);
      watch.observe(stage);
      return () => {
        watch.disconnect();
      };
    },
    () => stage?.clientHeight ?? window.innerHeight,
  );
}

// A prototype over the board: "Prototype" and its name on top, closed by
// its X or Escape.
export function PrototypePanel({
  title,
  note,
  onClose,
  children,
}: Readonly<{
  title: string;
  note?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}>) {
  const t = useTranslation().t;
  const stage = useContext(Stage);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);
  return createPortal(
    <section
      aria-label={t("explore.prototypePanel", { title })}
      className={cn(
        "z-30 flex flex-col gap-2 rounded-xl bg-card p-3 shadow-card",
        stage ? "absolute inset-3" : "fixed inset-4",
      )}
    >
      <header className="flex items-center gap-3 text-[13px]">
        <span className="text-xs font-medium text-muted-foreground">
          {t("explore.prototype")}
        </span>
        <span className="min-w-0 truncate font-semibold">{title}</span>
        {note}
        <button
          type="button"
          aria-label={t("explore.closePrototype")}
          onClick={onClose}
          className="ml-auto inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X aria-hidden className="size-4" />
        </button>
      </header>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        {children}
      </div>
    </section>,
    stage ?? document.body,
  );
}
