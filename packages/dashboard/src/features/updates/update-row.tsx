// Updates in the sidebar, only when something needs the owner (see
// updateRow): changes ready to take, an update running, changes this folder
// cannot take yet, a newer Kobble and its upgrade, or that it
// just updated. Pressed, it opens what there is to know and do: the
// changes, Update, Look again, and the new Kobble's upgrade (Upgrade, or
// its pull request). Update and Upgrade close it: the row then says what
// happens.
// The "Update by itself" switch is in Settings › Updates.

import {
  ArrowDownToLine,
  CircleCheck,
  Download,
  ExternalLink,
  PackagePlus,
  RefreshCw,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { messageOf, post } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRead } from "@/api/query";
import { updatesViewSchema } from "@/api/schemas/updates";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/use-t";
import { messagesIn } from "@/i18n/messages";

import type { UpdatesView } from "@/api/schemas/updates";
import {
  type UpdateRow as Row,
  updateRow,
  updatesSummary,
  upgradeLine,
} from "./updates-model";

const ICON: Record<Row["tone"], ReactNode> = {
  busy: <RefreshCw aria-hidden className="animate-spin text-blue" />,
  new: <ArrowDownToLine aria-hidden className="text-blue" />,
  blocked: <TriangleAlert aria-hidden className="text-warning" />,
  release: <Sparkles aria-hidden className="text-blue" />,
  done: <CircleCheck aria-hidden className="text-success" />,
};

const FRAME: Record<Row["tone"], string> = {
  busy: "border-sidebar-border bg-card",
  new: "border-sidebar-border bg-card",
  blocked: "border-warning/40 bg-warning/10",
  release: "border-sidebar-border bg-card",
  done: "border-success/30 bg-success/10",
};

export function UpdateRow() {
  const { data } = useRead("/api/updates", updatesViewSchema);
  const [open, setOpen] = useState(false);
  const { locale } = useLanguage();
  const row = data ? updateRow(data, undefined, messagesIn(locale)) : null;
  if (!data || !row) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "mb-1.5 grid w-full gap-0.5 rounded-[10px] border px-3 py-2 text-left hover:brightness-[0.98]",
            FRAME[row.tone],
          )}
        >
          <span className="flex items-center gap-2 text-[13px] font-medium text-sidebar-strong [&_svg]:size-[14px] [&_svg]:flex-none">
            {ICON[row.tone]}
            {row.title}
          </span>
          {row.text && (
            <span className="line-clamp-2 text-xs text-sidebar-muted">
              {row.text}
            </span>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="grid max-w-[460px] gap-3.5">
        <UpdateDetails
          data={data}
          onStarted={() => {
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function UpdateDetails({
  data,
  onStarted,
}: Readonly<{ data: UpdatesView; onStarted: () => void }>) {
  const { problem, pressed, press } = usePress(onStarted);
  const { locale } = useLanguage();
  const m = messagesIn(locale);
  const summary = updatesSummary(data, { m, locale });
  const { release } = data;
  return (
    <>
      <DialogTitle className="text-base font-semibold">
        {summary.title}
      </DialogTitle>
      {summary.text && (
        <div className="text-[13px] text-foreground-2">
          <Markdown text={summary.text} />
        </div>
      )}
      {summary.changes.length > 0 && (
        <ul className="grid rounded-[10px] border border-line-soft text-[13px]">
          {summary.changes.map((change) => (
            <li
              key={change}
              className="border-t border-line-soft px-3 py-2 first:border-t-0"
            >
              {change}
            </li>
          ))}
        </ul>
      )}
      {summary.files.length > 0 && (
        <ul className="text-xs text-muted-foreground">
          {summary.files.map((file) => (
            <li key={file}>
              <code>{file}</code>
            </li>
          ))}
        </ul>
      )}
      {release.newest && (
        <ReleaseBox
          release={release}
          byItself={data.byItself}
          pressed={pressed}
          onUpgrade={() => press("/api/updates/upgrade-kobble", true)}
        />
      )}
      <Problem text={problem} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          className="h-8 px-3 text-[13px]"
          busy={data.looking}
          disabled={data.updating}
          onClick={() => press("/api/updates/look")}
        >
          <RefreshCw aria-hidden />
          {m("updates.lookAgain")}
        </Button>
        {summary.canUpdate && (
          <Button
            className="h-8 px-3 text-[13px]"
            disabled={pressed}
            onClick={() => press("/api/updates/update", true)}
          >
            <Download aria-hidden />
            {m("updates.updateNow")}
          </Button>
        )}
      </div>
    </>
  );
}

function Problem({ text }: Readonly<{ text: string | null }>) {
  return text ? <p className="text-[13px] text-destructive">{text}</p> : null;
}

// A press of a button: Look again stays open (its answer shows in the
// dialog); Update and Upgrade close it once the factory took them, and the
// row follows. The pressed button spins until then; the others wait.
function usePress(onStarted: () => void) {
  const [problem, setProblem] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const press = (path: string, close = false) => {
    setProblem(null);
    setPressed(true);
    return post(path)
      .then(() => {
        if (close) onStarted();
      })
      .catch((error: unknown) => {
        setProblem(messageOf(error));
      })
      .finally(() => {
        setPressed(false);
      });
  };
  return { problem, pressed, press };
}

// A newer Kobble: where its upgrade is, Upgrade (or Try again) while there
// is no pull request yet, and the pull request once there is one.
function ReleaseBox({
  release,
  byItself,
  pressed,
  onUpgrade,
}: Readonly<{
  release: UpdatesView["release"];
  byItself: boolean;
  pressed: boolean;
  onUpgrade: () => Promise<unknown>;
}>) {
  const m = messagesIn(useLanguage().locale);
  const { pullRequest, upgrading, problem } = release;
  const canStart = !pullRequest && !upgrading;
  return (
    <div className="grid gap-2 rounded-[10px] bg-surface px-3 py-2.5 text-[13px]">
      <span className="font-medium">
        {m("updates.release.out", { version: release.newest ?? "" })}
      </span>
      <span className="text-foreground-2">
        <Markdown text={upgradeLine(release, m, byItself)} />
      </span>
      {problem && !upgrading && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer">
            {m("updates.release.fullOutput")}
          </summary>
          <pre className="mt-1.5 max-h-60 overflow-auto whitespace-pre-wrap break-words">
            {problem.full}
          </pre>
        </details>
      )}
      {(canStart || pullRequest) && (
        <div className="flex flex-wrap items-center gap-3">
          {canStart && (
            <Button
              variant="outline"
              className="h-8 px-3 text-[13px]"
              disabled={pressed}
              onClick={onUpgrade}
            >
              <PackagePlus aria-hidden />
              {m(
                problem
                  ? "updates.release.tryAgain"
                  : "updates.release.upgrade",
              )}
            </Button>
          )}
          {pullRequest && (
            <OutLink href={pullRequest.url}>
              {m("updates.release.openPullRequest")}
            </OutLink>
          )}
        </div>
      )}
    </div>
  );
}

function OutLink({
  href,
  children,
}: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-blue hover:underline"
    >
      {children}
      <ExternalLink aria-hidden className="size-3" />
    </a>
  );
}
