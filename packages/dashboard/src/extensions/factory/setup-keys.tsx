// Needs setup: the keys the products need from their owner (a sign-in with
// Google's keys, a service's API key) that are not set yet, above the
// columns, beside what waits for the owner. The builder named each in its
// product.json, with how to get it; it built on with a stand-in. "Set it up"
// opens the steps and a field for the key, which the factory keeps in the
// product's own .env on this computer. No agent ever sees it, and the page
// never gets it back: once saved, the key only shows as set, and the box
// leaves the page.

import { ArrowUpRight, KeyRound, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post, type ProductView } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type Need = ProductView["setup"][number];
type Open = { product: ProductView; need: Need };

export function SetupList({ products }: Readonly<{ products: ProductView[] }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState<Open | null>(null);
  // Saved ones leave the list at once; the next state has them as set.
  const [saved, setSaved] = useState<string[]>([]);
  const needs = products.flatMap((product) =>
    product.setup
      .filter((need) => !need.set && !saved.includes(idOf(product, need)))
      .map((need) => ({ product, need })),
  );
  if (needs.length === 0) return null;
  return (
    <section
      aria-label={t("factory.setup.title")}
      className="grid gap-3 rounded-xl border border-warning/40 bg-warning/[0.07] px-4 py-3.5"
    >
      <h2 className="flex items-center gap-2 text-[13px] font-semibold">
        <KeyRound aria-hidden className="size-[15px] text-warning" />
        {t("factory.setup.title")}
        <span className="text-xs font-normal text-muted-foreground">
          {t("factory.setup.count", { count: needs.length })}
        </span>
      </h2>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {needs.map((one) => (
          <article
            key={idOf(one.product, one.need)}
            className="flex flex-col gap-1.5 rounded-lg border border-border bg-card px-3 py-2.5"
          >
            <p className="text-xs text-muted-foreground">
              {one.product.name}
              {one.need.card !== undefined &&
                ` · ${t("factory.setup.forCard", { n: one.need.card })}`}
            </p>
            <p className="text-[13px] leading-[1.35] font-medium">
              {one.need.name}
            </p>
            <p className="text-xs leading-snug text-muted-foreground">
              {one.need.why}
            </p>
            <Button
              size="pill-sm"
              className="mt-auto self-start"
              onClick={() => {
                setOpen(one);
              }}
            >
              <KeyRound aria-hidden className="size-3.5" />
              {t("factory.setup.start")}
            </Button>
          </article>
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

function idOf(product: ProductView, need: Need): string {
  return `${product.id}/${need.key}`;
}

// The steps to get the key, its page, and the field it is pasted in.
function SetupDialog({
  open,
  onClose,
  onSaved,
}: Readonly<{ open: Open; onClose: () => void; onSaved: () => void }>) {
  const t = useTranslation().t;
  const { product, need } = open;
  return (
    <Dialog
      open
      onOpenChange={(still) => {
        if (!still) onClose();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <div className="grid gap-1">
          <DialogTitle className="text-base">{need.name}</DialogTitle>
          <DialogDescription className="text-[13px]">
            {product.name} · {need.why}
          </DialogDescription>
        </div>
        <ol className="grid list-decimal gap-1.5 pl-5 text-[13px] leading-snug">
          {need.steps.map((step) => (
            <li key={step}>
              <Markdown text={step} inline />
            </li>
          ))}
        </ol>
        {need.link && (
          <Button asChild size="pill-sm" variant="outline" className="w-fit">
            <a href={need.link} target="_blank" rel="noreferrer">
              {t("factory.setup.openPage")}
              <ArrowUpRight aria-hidden className="size-3.5" />
            </a>
          </Button>
        )}
        <KeyForm open={open} onSaved={onSaved} />
      </DialogContent>
    </Dialog>
  );
}

// The field for the key, hidden as it is typed, and Save.
function KeyForm({
  open,
  onSaved,
}: Readonly<{ open: Open; onSaved: () => void }>) {
  const t = useTranslation().t;
  const { product, need } = open;
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const save = () => {
    setSaving(true);
    setProblem(null);
    post("/api/product-keys", {
      product: product.id,
      key: need.key,
      value,
    }).then(onSaved, (error: unknown) => {
      setSaving(false);
      setProblem(messageOf(error));
    });
  };
  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <label className="grid gap-1 text-xs font-medium">
        {t("factory.setup.paste", { key: need.key })}
        <Input
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
          }}
        />
      </label>
      <p className="flex items-start gap-1.5 text-xs leading-snug text-muted-foreground">
        <LockKeyhole aria-hidden className="mt-px size-3.5 flex-none" />
        {t("factory.setup.private")}
      </p>
      {problem && <p className="text-xs text-destructive">{problem}</p>}
      <Button
        type="submit"
        size="pill-sm"
        className="justify-self-end"
        busy={saving}
        disabled={value.trim() === ""}
      >
        {saving ? t("factory.setup.saving") : t("factory.setup.save")}
      </Button>
    </form>
  );
}
