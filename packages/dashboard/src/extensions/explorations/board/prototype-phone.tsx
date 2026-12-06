// A running prototype on the owner's phone: a button under its screen that
// opens a QR code of the address the prototype's start command gave for a
// phone on the same network (server/src/prototypes/mode.ts, phone). An
// Expo app opens in Expo Go and changes there live while Tinker works; a web
// app opens in the phone's browser; a variant's box, that variant. Only
// while it runs and says where.
//
// Once a phone opened it, the phone follows the board
// (server/src/extensions/explorations/phone-links.ts): the variant it shows
// has a green phone button and says so under its row ("On Anna's iPhone"),
// and the phone button of another variant switches the phone there at once
// ("Show on your phone"), no QR code needed.

import { Smartphone } from "lucide-react";
import type { TFunction } from "i18next";
import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { IconTip } from "./icon-tip";

const ON_PHONE =
  "border-success/40 bg-success/10 text-success hover:bg-success/15 hover:text-success";

export function OnYourPhone({
  run,
  title,
  variant,
  compact = false,
  toPhone,
}: Readonly<{
  run: VersionRun | undefined;
  title: string;
  // One variant's box: that variant on the phone.
  variant?: string;
  // Only the icon, its words in a tooltip (beside Choose this one).
  compact?: boolean;
  // Shows this variant on the phones that follow the board.
  toPhone?: () => void;
}>) {
  const t = useTranslation().t;
  const phone = phoneOf(run, variant);
  const link = toPhone ? run?.phoneLink : undefined;
  if (!phone) return null;
  // A phone follows the board and shows another variant: one tap switches.
  if (link && (link.shows ?? undefined) !== variant) {
    const words = phoneWords(t, link.phones, "show");
    return tipped(
      words,
      compact,
      phoneButton({ words, compact, onClick: toPhone }),
    );
  }
  return (
    <PhoneCode
      phone={phone}
      title={title}
      compact={compact}
      follows={toPhone !== undefined}
      link={link}
    />
  );
}

// The phone's button opens the address as a QR code; green on the variant
// the phones show.
function PhoneCode({
  phone,
  title,
  compact,
  follows,
  link,
}: Readonly<{
  phone: NonNullable<VersionRun["phone"]>;
  title: string;
  compact: boolean;
  // Whether the phone follows the board once opened (variants to switch).
  follows: boolean;
  link: VersionRun["phoneLink"];
}>) {
  const t = useTranslation().t;
  const on = link !== undefined;
  const words = link
    ? phoneWords(t, link.phones, "showing")
    : t("explore.phone.open");
  const expoGo = /^exps?:\/\//.test(phone.url);
  return (
    <Dialog>
      {tipped(
        words,
        compact,
        <DialogTrigger asChild>
          {phoneButton({ words, compact, on })}
        </DialogTrigger>,
      )}
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-[400px]">
        <DialogTitle>{t("explore.phone.title", { title })}</DialogTitle>
        <DialogDescription>
          {t(expoGo ? "explore.phone.expoGo" : "explore.phone.browser")}
          {follows && ` ${t("explore.phone.follows")}`}
        </DialogDescription>
        <QrCode qr={phone.qr} label={phone.url} />
        <code className="truncate rounded-md bg-muted px-2 py-1.5 text-center text-xs">
          {phone.url}
        </code>
      </DialogContent>
    </Dialog>
  );
}

// The phone's address of a running prototype (a variant's own, when it
// has one); none otherwise.
function phoneOf(run: VersionRun | undefined, variant?: string) {
  const own = variant ? run?.phones?.[variant] : undefined;
  return run?.state === "running" ? (own ?? run.phone) : null;
}

// Under the row of the variant the phones show: which phone shows it.
export function PhoneShows({
  run,
  variant,
}: Readonly<{ run: VersionRun | undefined; variant: string }>) {
  const t = useTranslation().t;
  const link = run?.phoneLink;
  if (run?.state !== "running" || !variant || link?.shows !== variant)
    return null;
  return (
    <p className="flex items-center gap-1.5 text-xs font-medium text-success">
      <Smartphone className="size-3.5" aria-hidden />
      {phoneWords(t, link.phones, "here")}
    </p>
  );
}

// The phone's button: only the icon beside Choose this one (its words in a
// tooltip), otherwise the icon and its words; green on the variant the
// phones show.
function phoneButton({
  words,
  compact,
  on = false,
  onClick,
}: {
  words: string;
  compact: boolean;
  on?: boolean;
  onClick?: () => void;
}) {
  return (
    <Button
      size={compact ? "icon-sm" : "sm"}
      variant="outline"
      className={cn(
        "nodrag",
        compact ? "size-[30px]" : "self-start",
        on && ON_PHONE,
      )}
      aria-label={compact ? words : undefined}
      onClick={onClick}
    >
      <Smartphone aria-hidden />
      {!compact && words}
    </Button>
  );
}

function tipped(words: string, compact: boolean, button: ReactElement) {
  return compact ? <IconTip words={words}>{button}</IconTip> : button;
}

// The phone named by its own name when one phone follows the board,
// otherwise just "your phone".
function phoneWords(
  t: TFunction,
  phones: string[],
  words: "show" | "showing" | "here",
): string {
  const [name] = phones;
  return phones.length === 1 && name
    ? t(`explore.phone.${words}On`, { name })
    : t(`explore.phone.${words}`);
}
