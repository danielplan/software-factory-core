// The running app on a card: a row of its addresses by name, the app itself
// at its screen's size (Open in a new tab and Start over in its corner), on
// your phone, and how it runs. Full screen (full-screen.tsx) shows the same
// app over the board; both places keep the same address. The frame is
// Kobble's and only opens addresses of this copy; Doodle writes none of it.

import { ChevronLeft } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, post } from "@/api/client";

import { appPicture } from "../plan-pieces.ts";
import type { AppCard } from "../running.ts";
import { type Address, AddressIcon } from "./address-icons";
import { commitBefore, shownAt } from "./card-app-picks";
import { isClosed } from "./closed.ts";
import { useBoardDo } from "./frame";
import { FullScreenView } from "./full-screen";
import { useFullScreen } from "./full-screen-state";
import { OnYourPhone } from "./prototype-phone";
import { RunState } from "./prototype-run-state";
import { Segment } from "./prototype-switches";
import { Shown, shownOf } from "./prototype-view";
import { ScreenContext } from "./screen-kind";
import { StartNotes, startNotes } from "./start-setup";
import { SwitchContext } from "./switch-reload";

// Sent or dropped, its copy is gone: how the app looked last.
function AppAsItWas({
  card,
  exploration,
}: Readonly<{ card: AppCard; exploration: string }>) {
  const t = useTranslation().t;
  const src = appPicture(card, exploration);
  return (
    <div className="grid gap-1.5">
      {src && (
        <img
          src={src}
          alt={card.title}
          className="w-full rounded-xl border border-line-soft"
        />
      )}
      <p className="text-[12.5px] text-muted-foreground">
        {t("explore.card.notRunning")}
      </p>
    </div>
  );
}

export function CardApp(
  props: Readonly<{ card: AppCard; page: ExplorationPage }>,
) {
  const { card, page } = props;
  return isClosed(page.exploration.status) ? (
    <AppAsItWas card={card} exploration={page.exploration.id} />
  ) : (
    <RunningApp card={card} page={page} />
  );
}

function RunningApp({
  card,
  page,
}: Readonly<{ card: AppCard; page: ExplorationPage }>) {
  const act = useBoardDo(page.exploration.id);
  const full = useFullScreen();
  const [picked, setPicked] = useState<string | null>(null);
  // A name picked again opens its address again.
  const [again, setAgain] = useState(0);
  const run = page.runs.find((one) => one.version === card.key);
  const addresses = card.moments ?? [];
  const opens = shownAt(addresses, picked) ?? card.opens;
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  const tryStart = () => act("open", { key: card.key });
  const startOver =
    open && page.canStartOver
      ? () => act("start-over", { key: card.key })
      : null;
  const notes = startNotes(card, run);
  const pick = (one: Address) => {
    setPicked(one.name);
    setAgain((count) => count + 1);
    // For the usage log, which may be off: nothing to show.
    post("/api/kobble/explorations/opened-address", {
      id: page.exploration.id,
      key: card.key,
      name: one.name,
    }).catch(() => undefined);
  };
  const row = <AddressRow addresses={addresses} opens={opens} onPick={pick} />;
  const shown = shownOf(run, opens, { variant: "", state: "" });
  return (
    <ScreenContext value={card.screen}>
      <div className="grid justify-items-stretch gap-2">
        {row}
        <SwitchContext value={page.situations.switches + again}>
          <Shown
            run={run}
            shown={shown}
            title={card.title}
            at={0}
            start={open && notes.reason === null ? tryStart : null}
            startOver={startOver}
            row={row}
            dataMade={null}
            panel={false}
          />
          {full.key === card.key && (
            <FullScreenView
              card={card}
              page={page}
              run={run}
              url={run?.state === "running" ? (shown?.url ?? null) : null}
              addresses={addresses}
              opens={opens}
              onPick={pick}
              retry={tryStart}
              startOver={startOver}
            />
          )}
        </SwitchContext>
        <OnYourPhone run={run} title={card.title} />
        <StartNotes notes={notes} retry={tryStart} />
        <RunState run={run} retry={tryStart} />
      </div>
    </ScreenContext>
  );
}

// What is shown, one tap each; none for a single address.
function AddressRow({
  addresses,
  opens,
  onPick,
}: Readonly<{
  addresses: readonly Address[];
  opens: string | undefined;
  onPick: (address: Address) => void;
}>) {
  const t = useTranslation().t;
  if (addresses.length < 2) return null;
  return (
    <div
      role="group"
      aria-label={t("explore.card.show")}
      className="nodrag flex flex-wrap gap-0.5 justify-self-start rounded-[9px] bg-[#f3f4f7] p-0.5"
    >
      {addresses.map((one) => (
        <Segment
          key={one.name}
          on={one.opens === opens}
          {...(one.about ? { title: one.about } : {})}
          onPick={() => {
            onPick(one);
          }}
        >
          <AddressIcon
            address={one}
            className="size-3.5 flex-none [[aria-pressed=true]_&]:text-wash-foreground"
          />
          {one.name}
        </Segment>
      ))}
    </div>
  );
}

// The app as it was one change before, as a new change on top.
export function AppVersionBefore({
  card,
  page,
}: Readonly<{ card: AppCard; page: ExplorationPage }>) {
  const t = useTranslation().t;
  const act = useBoardDo(page.exploration.id);
  const commit = commitBefore(card.history ?? []);
  if (!commit) return null;
  return (
    <button
      type="button"
      aria-label={t("explore.card.versionBefore")}
      title={t("explore.card.versionBefore")}
      className="nodrag grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-hover hover:text-foreground"
      onClick={() => {
        void act("go-back", { key: card.key, commit });
      }}
    >
      <ChevronLeft aria-hidden className="size-3.5" />
    </button>
  );
}
