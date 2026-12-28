// Needs setup: what the products need from their owner that is not set yet,
// above the columns, beside what waits for the owner. Each says what it is
// for: the app (a sign-in with Google's keys, a service's API key) or only
// trying (a test account, an empty project), which "Not now" puts away. The
// builder named each in its product.json, with how to get it, and built on
// with a stand-in. "Set it up" opens the popup (setup-dialog.tsx); no agent
// sees a key, and the page never gets one back. Settings › Connections lists
// every entry (ProductKeys), set or not, where a set one can be changed.
// Beside them, the phone simulator this computer lacks (phone-setup.tsx).

import { Check, KeyRound, Clock } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { post, type ProductView } from "@/api/client";
import { useStateRead } from "@/api/live";
import { Topic } from "@/components/settings-card";
import { Button } from "@/components/ui/button";

import { PhoneNeed, usePhone, warns } from "./phone-setup";
import { ForLabel, idOf, type Open, SetupDialog } from "./setup-dialog";

export function SetupList({ products }: Readonly<{ products: ProductView[] }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState<Open | null>(null);
  // Saved ones leave the list at once; the next state has them as set.
  const [saved, setSaved] = useState<string[]>([]);
  const phone = usePhone();
  const needs = products.flatMap((product) =>
    product.setup
      .filter(
        (need) =>
          !need.set && !need.hidden && !saved.includes(idOf(product, need)),
      )
      .map((need) => ({ product, need })),
  );
  if (needs.length === 0 && !warns(phone)) return null;
  return (
    <section
      aria-label={t("factory.setup.title")}
      className="grid gap-3 rounded-xl border border-warning/40 bg-warning/[0.07] px-4 py-3.5"
    >
      <h2 className="flex items-center gap-2 text-[13px] font-semibold">
        <KeyRound aria-hidden className="size-[15px] text-warning" />
        {t("factory.setup.title")}
        {needs.length > 0 && (
          <span className="text-xs font-normal text-muted-foreground">
            {t("factory.setup.count", { count: needs.length })}
          </span>
        )}
      </h2>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {warns(phone) && <PhoneNeed phone={phone} />}
        {needs.map((one) => (
          <SetupCard
            key={idOf(one.product, one.need)}
            open={one}
            onStart={() => {
              setOpen(one);
            }}
            onNotNow={() => {
              setSaved((was) => [...was, idOf(one.product, one.need)]);
            }}
          />
        ))}
      </div>
      {open && (
        <SetupDialog
          open={open}
          onClose={() => {
            setOpen(null);
          }}
          onSaved={() => {
            setSaved((was) => [...was, idOf(open.product, open.need)]);
            setOpen(null);
          }}
        />
      )}
    </section>
  );
}

// One entry in the box: its product, what it is for, and how to set it up.
function SetupCard({
  open,
  onStart,
  onNotNow,
}: Readonly<{ open: Open; onStart: () => void; onNotNow: () => void }>) {
  const t = useTranslation().t;
  const { product, need } = open;
  const notNow = () => {
    void post("/api/product-keys/not-now", {
      product: product.id,
      key: need.key,
    }).then(onNotNow);
  };
  return (
    <article className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-card px-3 py-2.5 break-words">
      <ForLabel need={need} />
      <p className="text-xs text-muted-foreground">
        {product.name}
        {need.card !== undefined && (
          <span className="ml-2 font-medium">
            {t("factory.setup.forCard", { n: need.card })}
          </span>
        )}
      </p>
      <p className="text-[13px] leading-[1.35] font-medium">{need.name}</p>
      <p className="text-xs leading-snug text-muted-foreground">{need.why}</p>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Button size="sm" variant="ring" onClick={onStart}>
          <KeyRound aria-hidden className="size-3.5" />
          {t("factory.setup.start")}
        </Button>
        {need.for === "trying" && (
          <Button size="sm" variant="ghost" onClick={notNow}>
            <Clock aria-hidden />
            {t("factory.setup.notNow")}
          </Button>
        )}
      </div>
    </article>
  );
}

// Settings › Connections: every key the products ask for, set or not;
// Change (or Set it up) opens the same popup. A new key replaces the one
// saved; the saved one is never shown.
export function ProductKeys() {
  const t = useTranslation().t;
  const state = useStateRead();
  const [open, setOpen] = useState<Open | null>(null);
  const products = state?.mode === "factory" ? state.products : [];
  const keys = products.flatMap((product) =>
    product.setup.map((need) => ({ product, need })),
  );
  return (
    <Topic
      title={t("settings.sections.productKeys")}
      about={t("settings.productKeys.about")}
    >
      {keys.length === 0 && (
        <p className="text-[13px] text-muted-foreground">
          {t("settings.productKeys.none")}
        </p>
      )}
      <ul className="grid divide-y divide-border">
        {keys.map((one) => (
          <li
            key={idOf(one.product, one.need)}
            className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <div className="grid min-w-0 flex-1 basis-56 gap-0.5 break-words">
              <p className="text-[13px] font-medium">{one.need.name}</p>
              <p className="text-xs text-muted-foreground">
                {one.product.name}
                <span className="ml-2 font-mono break-all">{one.need.key}</span>
              </p>
              <ForLabel need={one.need} />
            </div>
            <KeyState set={one.need.set} />
            <Button
              size="sm"
              variant="ring"
              onClick={() => {
                setOpen(one);
              }}
            >
              <KeyRound aria-hidden className="size-3.5" />
              {one.need.set
                ? t("factory.setup.change")
                : t("factory.setup.start")}
            </Button>
          </li>
        ))}
      </ul>
      {open && (
        <SetupDialog
          open={open}
          onClose={() => {
            setOpen(null);
          }}
          onSaved={() => {
            setOpen(null);
          }}
        />
      )}
    </Topic>
  );
}

function KeyState({ set }: Readonly<{ set: boolean }>) {
  const t = useTranslation().t;
  return set ? (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <Check aria-hidden className="size-3.5 text-success" />
      {t("factory.setup.set")}
    </span>
  ) : (
    <span className="text-xs font-medium text-warning">
      {t("factory.setup.notSet")}
    </span>
  );
}
