// The page in the tab "Try it" opened, so the tab is never empty: which card,
// what is being started and the step it is on, and why it could not start. It
// presses Try it itself (the same copy is joined when it is there already)
// and follows the copy on its own, so it works when the card was closed
// meanwhile; once the copy runs the tab goes to its address. A phone app's
// tab stays instead, with its code (phone-try.tsx).

import { useQuery } from "@tanstack/react-query";
import { FlaskConical, LoaderCircle } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { queryClient, readOf, useRead } from "@/api/query";
import {
  factoryViewSchema,
  type TryItView,
  tryItViewSchema,
} from "@/api/schemas/factory";
import { Markdown } from "@/components/markdown";

import { PhoneTry } from "./phone-try";
import { type TryTab, tryTabOf } from "./try-tab";

const EVERY_MS = 1500;
// A phone app's tab stays: it hears when the copy stops.
const POLL: Partial<Record<TryItView["state"], number>> = {
  starting: EVERY_MS,
  running: 30_000,
};

export function TryPage({ number }: Readonly<{ number: number }>) {
  const t = useTranslation().t;
  const tab = useTryTab(number);
  const title = useCardTitle(number);
  const url = tab.show === "there" ? tab.url : null;
  useEffect(() => {
    // Replaced, so Back does not come here and start it again.
    if (url !== null) window.location.replace(url);
  }, [url]);
  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-xl content-center justify-items-center gap-4 px-6 py-10 text-center break-words">
      <FlaskConical aria-hidden className="size-8" />
      <h1 className="text-[20px] font-semibold">
        #{number}
        {title && ` ${title}`}
      </h1>
      {tab.show === "phone" ? (
        <PhoneTry number={number} phone={tab.phone} simulator={tab.simulator} />
      ) : (
        <Said tab={tab} />
      )}
      {(tab.show === "starting" || tab.show === "there") && (
        <p className="text-[13px] text-muted-foreground">
          {t("tryIt.tab.wait")}
        </p>
      )}
    </div>
  );
}

function Said({ tab }: Readonly<{ tab: Exclude<TryTab, { show: "phone" }> }>) {
  const t = useTranslation().t;
  if (tab.show === "failed")
    return (
      <>
        <Failure>
          <strong>{t("tryIt.couldNot")}:</strong>
          <Markdown text={tab.problem} />
        </Failure>
        <p className="text-muted-foreground">{t("tryIt.tab.again")}</p>
      </>
    );
  if (tab.show === "stopped")
    return <p role="status">{t("tryIt.tab.stopped")}</p>;
  return (
    <div role="status" className="grid justify-items-center gap-2">
      <p className="flex items-center gap-2 font-medium">
        <LoaderCircle aria-hidden className="size-4 flex-none animate-spin" />
        {t("tryIt.starting")}
      </p>
      <p className="text-muted-foreground">
        {tab.show === "there"
          ? t("tryIt.tab.opening")
          : t(`tryIt.step.${tab.step ?? "copy"}`)}
      </p>
    </div>
  );
}

function Failure({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div
      role="alert"
      className="grid w-full min-w-0 gap-1 rounded-xl border bg-card p-4 text-left text-[13px] text-destructive"
    >
      {children}
    </div>
  );
}

const STARTING = new Set(["waiting", "starting"]);

// Sooner while a simulator starts.
const everyOf = (view: TryItView | undefined): number | false =>
  STARTING.has(view?.simulator?.state ?? "")
    ? EVERY_MS
    : (POLL[view?.state ?? "idle"] ?? false);

// Presses Try it once for this tab, then asks again while the copy starts.
function useTryTab(number: number): TryTab {
  const path = `/api/kobble/factory/try-it?number=${String(number)}`;
  const [asked, setAsked] = useState<{ problem: string | null } | null>(null);
  const pressed = useRef(false);
  useEffect(() => {
    if (pressed.current) return;
    pressed.current = true;
    post<TryItView>("/api/kobble/factory/try-it", { number }).then(
      (view) => {
        queryClient.setQueryData([path], view);
        setAsked({ problem: null });
      },
      (error: unknown) => {
        setAsked({ problem: messageOf(error) });
      },
    );
  }, [number, path]);
  const query = useQuery({
    ...readOf(path, tryItViewSchema),
    enabled: asked !== null && asked.problem === null,
    refetchInterval: (read) => everyOf(read.state.data),
  });
  return tryTabOf(query.data ?? null, asked);
}

// The card's title as the board has it; only its number until it is read.
function useCardTitle(number: number): string | null {
  const { data } = useRead("/api/kobble/factory", factoryViewSchema);
  const cards = data?.columns.flatMap((column) => column.cards);
  return cards?.find((card) => card.number === number)?.title ?? null;
}
