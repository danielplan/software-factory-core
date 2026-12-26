// Full screen's bar. From the left: leave, the card's title, the version with
// one step back, and what Doodle is doing; then what is mocked, what is
// shown, the screen size, Start over, Open in a new tab and the talk. Each
// looks like what it does, thin lines keeping the groups apart.

import {
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LoaderCircle,
  Minimize,
  PanelRightClose,
  RotateCcw,
} from "lucide-react";
import { type ComponentProps, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";
import { Button } from "@/components/ui/button";
import { KOBOLDS } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

import { type Screen } from "./full-screen-sizes";
import { Sizes } from "./full-screen-size-switch";
import type { Note } from "./full-screen-note";
import type { Versions } from "./full-screen-versions";
import { IconTip } from "./icon-tip";

export function FullScreenBar({
  title,
  onLeave,
  versions,
  busy,
  onVersion,
  note,
  mocked,
  shown,
  screens,
  screen,
  onScreen,
  onStartOver,
  url,
  talk,
  waiting,
  onTalk,
}: Readonly<{
  title: string;
  onLeave: () => void;
  versions: Versions;
  busy: boolean;
  onVersion: (commit: string) => void;
  note: Note | null;
  mocked: ReactNode;
  shown: ReactNode;
  screens: Screen[];
  screen: Screen;
  onScreen: (screen: Screen) => void;
  onStartOver: (() => void) | null;
  url: string | null;
  talk: boolean;
  // A question from Doodle waits for an answer.
  waiting: boolean;
  onTalk: (shown: boolean) => void;
}>) {
  const t = useTranslation().t;
  return (
    <header className="@container/bar flex flex-none flex-wrap items-center gap-2 border-b border-border px-3.5 py-2 lg:flex-nowrap max-sm:gap-1.5 max-sm:p-2">
      <Quiet
        words={t("explore.full.leaveHint")}
        label={t("explore.full.leave")}
        onClick={onLeave}
      >
        <Minimize aria-hidden className="size-4" />
      </Quiet>
      <span
        title={title}
        className="ml-1 max-w-96 min-w-16 truncate text-[13px] font-semibold max-sm:hidden"
      >
        {title}
      </span>
      <VersionSteps versions={versions} busy={busy} onVersion={onVersion} />
      <Doing note={note} />
      <span className="ml-auto flex flex-wrap items-center justify-end gap-1.5 lg:flex-nowrap">
        {mocked}
        {shown}
        <Sizes screens={screens} screen={screen} onScreen={onScreen} />
        <Line />
        <Again onStartOver={onStartOver} url={url} />
        <Line />
        <TalkToggle talk={talk} waiting={waiting} onTalk={onTalk} />
      </span>
    </header>
  );
}

// The version shown, with one step back and the way back again.
function VersionSteps({
  versions,
  busy,
  onVersion,
}: Readonly<{
  versions: Versions;
  busy: boolean;
  onVersion: (commit: string) => void;
}>) {
  const t = useTranslation().t;
  const { back, forward, number } = versions;
  return (
    <span className="inline-flex flex-none items-center">
      <Quiet
        words={t("explore.card.versionBefore")}
        disabled={!back || busy}
        onClick={() => {
          if (back) onVersion(back);
        }}
      >
        <ChevronLeft aria-hidden className="size-3.5" />
      </Quiet>
      <span className="text-xs whitespace-nowrap text-muted-foreground">
        {t("explore.full.version", { number })}
      </span>
      {forward && (
        <Quiet
          words={t("explore.card.versionAfter")}
          disabled={busy}
          onClick={() => {
            onVersion(forward);
          }}
        >
          <ChevronRight aria-hidden className="size-3.5" />
        </Quiet>
      )}
    </span>
  );
}

// Start over, and the app in a tab of its own.
function Again({
  onStartOver,
  url,
}: Readonly<{ onStartOver: (() => void) | null; url: string | null }>) {
  const t = useTranslation().t;
  return (
    <>
      {onStartOver && (
        <Quiet words={t("explore.startOver")} onClick={onStartOver}>
          <RotateCcw aria-hidden className="size-3.5" />
        </Quiet>
      )}
      {url && (
        <IconTip words={t("explore.openInTab")}>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            aria-label={t("explore.openInTab")}
            className={cn(QUIET, "max-sm:hidden")}
          >
            <ExternalLink aria-hidden className="size-3.5" />
          </a>
        </IconTip>
      )}
    </>
  );
}

const QUIET =
  "inline-flex size-7 flex-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50";

// A quiet icon button, its words in a tooltip and for a screen reader.
function Quiet({
  words,
  label = words,
  children,
  ...props
}: Readonly<
  {
    words: string;
    label?: string;
    children: ReactNode;
  } & ComponentProps<"button">
>) {
  return (
    <IconTip words={words}>
      <button type="button" aria-label={label} className={QUIET} {...props}>
        {children}
      </button>
    </IconTip>
  );
}

const Line = () => (
  <span
    aria-hidden
    className="mx-0.5 h-[18px] w-px flex-none bg-border max-sm:hidden"
  />
);

// What Doodle is doing, on one line so the bar keeps its height.
function Doing({ note }: Readonly<{ note: Note | null }>) {
  return (
    <span role="status" className="flex min-w-24 flex-1 basis-0">
      {note && (
        <span
          className={cn(
            "flex min-w-0 items-center gap-1.5 rounded-md px-2 py-[3px] text-xs font-medium",
            note.kind === "work"
              ? "bg-wash text-wash-foreground"
              : "bg-[#e3f6f2] text-[#0b6d61]",
          )}
        >
          {note.kind === "work" ? (
            <LoaderCircle
              aria-hidden
              className="size-3 flex-none animate-spin"
            />
          ) : (
            <Check aria-hidden className="size-3 flex-none" />
          )}
          <span title={note.text} className="truncate">
            {note.text}
          </span>
        </span>
      )}
    </span>
  );
}

function TalkToggle({
  talk,
  waiting,
  onTalk,
}: Readonly<{
  talk: boolean;
  waiting: boolean;
  onTalk: (shown: boolean) => void;
}>) {
  const t = useTranslation().t;
  const explorer = KOBOLDS.find((one) => one.id === "explorer");
  if (talk)
    return (
      <Quiet
        words={t("explore.full.hideTalk")}
        onClick={() => {
          onTalk(false);
        }}
      >
        <PanelRightClose aria-hidden className="size-4" />
      </Quiet>
    );
  return (
    <Button
      variant="ring"
      size="pill-sm"
      className="relative"
      onClick={() => {
        onTalk(true);
      }}
    >
      <KoboldHead
        size={16}
        hat={explorer?.hat}
        color={explorer?.color ?? "#e9a23b"}
      />
      {t("explore.full.showTalk")}
      {waiting && (
        <>
          <span
            aria-hidden
            className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-card bg-blue"
          />
          <span className="sr-only">{t("explore.full.questionWaiting")}</span>
        </>
      )}
    </Button>
  );
}
