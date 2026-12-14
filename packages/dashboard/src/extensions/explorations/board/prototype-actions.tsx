// What can be done with a running prototype, as one row of icons with no
// words of their own (each has them in a tooltip and for a screen reader):
// Bigger, Open in a new tab and Start over. The row sits in the picture's
// corner (prototype-screen.tsx) and, without Bigger, in the Bigger panel's
// header (prototype-bigger.tsx).

import { ExternalLink, Maximize2, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { IconTip } from "./icon-tip";

// On the picture, a small round button; in a panel's header, a quiet one.
const LOOKS = {
  corner: "size-7 rounded-full bg-card/95 shadow-card",
  header:
    "size-7 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground",
};

const BUTTON = "inline-flex items-center justify-center";

export function ScreenActions({
  url,
  tone,
  onBigger,
  onStartOver,
}: Readonly<{
  // Where it runs: Open in a new tab goes there.
  url: string;
  tone: keyof typeof LOOKS;
  // None in the Bigger panel, which is bigger already.
  onBigger?: () => void;
  // None while the project cannot start a prototype over (no reset command).
  onStartOver: (() => unknown) | null;
}>) {
  const t = useTranslation().t;
  const look = cn(BUTTON, LOOKS[tone]);
  const icon = "size-3.5";
  const [bigger, open, over] = [
    t("explore.bigger"),
    t("explore.openInTab"),
    t("explore.startOver"),
  ];
  return (
    <div className="flex items-center gap-1.5">
      {onBigger && (
        <IconTip words={bigger}>
          <button
            type="button"
            aria-label={bigger}
            className={look}
            onClick={onBigger}
          >
            <Maximize2 aria-hidden className={icon} />
          </button>
        </IconTip>
      )}
      <IconTip words={open}>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label={open}
          className={look}
        >
          <ExternalLink aria-hidden className={icon} />
        </a>
      </IconTip>
      {onStartOver && (
        <IconTip words={over}>
          <button
            type="button"
            aria-label={over}
            className={look}
            onClick={() => {
              void onStartOver();
            }}
          >
            <RotateCcw aria-hidden className={icon} />
          </button>
        </IconTip>
      )}
    </div>
  );
}
