// Trying a flow of screens: one screen at a time, the parts that lead on
// marked and taking the team to the next, the step to the next screen as a
// button when no part leads there, back, and done to see them all again.

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { GoTo, USE } from "./drawing-part";

const PLAIN =
  "nodrag nopan flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium transition-colors duration-200";

export function TryFlow({
  at,
  of,
  then,
  go,
  back,
  done,
  children,
}: Readonly<{
  at: number;
  of: number;
  // The step to the next screen, when there is one.
  then: string | undefined;
  go: (screen: number) => void;
  back: (() => void) | undefined;
  done: () => void;
  children: ReactNode;
}>) {
  const t = useTranslation().t;
  return (
    <div className="grid w-[300px] gap-2">
      <div className="flex items-center justify-between gap-2">
        {back ? (
          <button
            type="button"
            {...USE}
            className={`${PLAIN} text-label hover:bg-hover`}
            onClick={back}
          >
            <ChevronLeft aria-hidden className="size-3.5" />
            {t("sketch.part.back")}
          </button>
        ) : (
          <span />
        )}
        <span className="text-[11px] text-faint">
          {t("sketch.part.screenOf", { at: at + 1, of })}
        </span>
        <button
          type="button"
          {...USE}
          className={`${PLAIN} text-label hover:bg-hover`}
          onClick={done}
        >
          <X aria-hidden className="size-3.5" />
          {t("sketch.part.done")}
        </button>
      </div>
      <GoTo value={go}>{children}</GoTo>
      {then && (
        <button
          type="button"
          {...USE}
          className={`${PLAIN} justify-self-center bg-wash text-blue hover:bg-blue hover:text-white`}
          onClick={() => {
            go(at + 1);
          }}
        >
          {then}
          <ChevronRight aria-hidden className="size-3.5" />
        </button>
      )}
    </div>
  );
}
