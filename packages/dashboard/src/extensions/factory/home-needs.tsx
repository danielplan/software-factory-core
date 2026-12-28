// Needs you on Home: everything that waits for a person, one row each, with
// the kobold who asks. The widget lists them; each row comes from the
// extension whose kind of thing it is (lib/page-module.ts), and the
// Factory's own are here: Bolt switched off, a question, a card to look at,
// a key a product still needs.

import { Check } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { useStateRead } from "@/api/live";
import { useRead } from "@/api/query";
import { factoryViewSchema } from "@/api/schemas/factory";
import { HomeBox, HomeEmpty } from "@/components/home/box";
import { NeedsRow } from "@/components/home/needs-row";
import { ProblemBox } from "@/components/layout/problem-box";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { WaitingItem } from "@/lib/home-view";
import type { WaitingRows } from "@/lib/page-module";
import type { Stuck } from "@/lib/stuck-view";
import { cn } from "@/lib/utils";

import { SetupDialog } from "./setup-dialog";
import { StuckPopup } from "./stuck-popup";

// So many rows are shown before "and 3 more".
const SHOWN = 6;

export function NeedsYou({
  waiting,
  rows,
}: Readonly<{ waiting: WaitingItem[]; rows: WaitingRows }>) {
  const t = useTranslation().t;
  const [all, setAll] = useState(false);
  const drawn = waiting.filter((item) => rows[item.kind]);
  const shown = all ? drawn : drawn.slice(0, SHOWN);
  const count = drawn.length;
  return (
    <HomeBox
      title={t("market.blocks.waiting")}
      className={cn(count > 0 && "ring-1 ring-warning/60")}
      note={
        count > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-warning px-1.5 text-xs font-semibold text-[#3d2503] tabular-nums">
            {count}
          </span>
        )
      }
    >
      {shown.map((item) => {
        const Row = rows[item.kind];
        return Row ? <Row key={item.id} item={item} /> : null;
      })}
      {drawn.length > shown.length && (
        <button
          type="button"
          onClick={() => {
            setAll(true);
          }}
          className="border-t border-border-soft px-4 py-2.5 text-left text-xs font-medium text-muted-foreground hover:bg-surface hover:text-foreground"
        >
          {t("home.needs.more", { count: drawn.length - shown.length })}
        </button>
      )}
      {count === 0 && (
        <HomeEmpty words={t("home.needs.clear")}>
          <Check aria-hidden className="size-5 text-success" />
        </HomeEmpty>
      )}
    </HomeBox>
  );
}

type Props = Readonly<{ item: WaitingItem }>;

function OffRow({ item }: Props) {
  const t = useTranslation().t;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <NeedsRow
      who="builder"
      asleep
      whole={problem !== null}
      title={item.title}
      about={problem ?? item.about}
      action={t("home.needs.switchOn")}
      onPress={
        busy
          ? undefined
          : () => {
              setBusy(true);
              setProblem(null);
              post("/api/builder", { on: true }).catch((error: unknown) => {
                setBusy(false);
                setProblem(messageOf(error));
              });
            }
      }
    />
  );
}

function DecideRow({ item }: Props) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  return (
    <>
      <NeedsRow
        who="builder"
        title={item.title}
        about={item.about}
        action={t("home.needs.decide")}
        onPress={() => {
          setOpen(true);
        }}
      />
      {open && item.number !== null && (
        <Answer
          number={item.number}
          title={item.title}
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

// The question, with the suggested answers and a line for one's own words:
// the same window as on the Factory page, from the board as it reads it.
function Answer({
  number,
  title,
  onClose,
}: Readonly<{ number: number; title: string; onClose: () => void }>) {
  const { data, problem } = useRead(
    "/api/kobble/factory?from=home",
    factoryViewSchema,
  );
  const asked = data?.waiting.find((one) => one.number === number);
  const one: Stuck | undefined =
    data?.stuck.find((each) => each.number === number) ??
    (asked ? { ...asked, note: "", since: "" } : undefined);
  if (one) return <StuckPopup one={one} onClose={onClose} onSent={onClose} />;
  if (!problem) return null;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        <ProblemBox title={problem} />
      </DialogContent>
    </Dialog>
  );
}

function ReviewRow({ item }: Props) {
  const t = useTranslation().t;
  return (
    <NeedsRow
      who="tester"
      title={item.title}
      about={item.about}
      action={t("home.needs.lookAt")}
      to={`/factory?open=${String(item.number)}`}
    />
  );
}

function KeyRow({ item }: Props) {
  const t = useTranslation().t;
  const state = useStateRead();
  const [open, setOpen] = useState(false);
  const products = state?.mode === "factory" ? state.products : [];
  const product = products.find((one) => one.id === item.key?.product);
  const need = product?.setup.find((one) => one.key === item.key?.key);
  return (
    <>
      <NeedsRow
        who="builder"
        title={item.title}
        about={item.about}
        action={t("home.needs.add")}
        onPress={() => {
          setOpen(true);
        }}
      />
      {open && product && need && (
        <SetupDialog
          open={{ product, need }}
          onClose={() => {
            setOpen(false);
          }}
          onSaved={() => {
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

export const factoryWaits: WaitingRows = {
  off: OffRow,
  decide: DecideRow,
  review: ReviewRow,
  key: KeyRow,
};
