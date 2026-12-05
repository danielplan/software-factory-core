// A running prototype on the owner's phone: a button under its screen that
// opens a QR code of the address the prototype's start command gave for a
// phone on the same network (server/src/prototypes/mode.ts, phone). An
// Expo app opens in Expo Go and changes there live while Tinker works; a web
// app opens in the phone's browser; a variant's box, that variant. Only
// while it runs and says where.

import { Smartphone } from "lucide-react";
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

import { IconTip } from "./icon-tip";

export function OnYourPhone({
  run,
  title,
  variant,
  compact = false,
}: Readonly<{
  run: VersionRun | undefined;
  title: string;
  // One variant's box: that variant on the phone.
  variant?: string;
  // Only the icon, its words in a tooltip (beside Choose this one).
  compact?: boolean;
}>) {
  const t = useTranslation().t;
  const own = variant ? run?.phones?.[variant] : undefined;
  const phone = run?.state === "running" ? (own ?? run.phone) : null;
  if (!phone) return null;
  const expoGo = /^exps?:\/\//.test(phone.url);
  const words = t("explore.phone.open");
  return (
    <Dialog>
      {compact ? (
        <IconTip words={words}>
          <DialogTrigger asChild>
            <Button
              size="icon-sm"
              variant="outline"
              className="nodrag size-[30px]"
              aria-label={words}
            >
              <Smartphone aria-hidden />
            </Button>
          </DialogTrigger>
        </IconTip>
      ) : (
        <DialogTrigger asChild>
          <Button size="sm" variant="outline" className="nodrag self-start">
            <Smartphone aria-hidden /> {words}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-[400px]">
        <DialogTitle>{t("explore.phone.title", { title })}</DialogTitle>
        <DialogDescription>
          {t(expoGo ? "explore.phone.expoGo" : "explore.phone.browser")}
        </DialogDescription>
        <QrCode qr={phone.qr} label={phone.url} />
        <code className="truncate rounded-md bg-muted px-2 py-1.5 text-center text-xs">
          {phone.url}
        </code>
      </DialogContent>
    </Dialog>
  );
}
