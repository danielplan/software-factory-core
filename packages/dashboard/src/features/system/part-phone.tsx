// A phone app's "On your phone" button on the System map: it opens the
// app's QR code, which the phone's camera opens in Expo Go (the server's
// served-parts.ts). Only while the app runs and the factory lets devices
// on the network in.

import { Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { PartView } from "@/api/client";
import { QrCode } from "@/components/qr-code";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function PartPhone({ part }: Readonly<{ part: PartView }>) {
  const t = useTranslation().t;
  const phone = part.phone;
  if (!phone) return null;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="h-7 rounded-lg px-2.5 text-xs font-normal"
        >
          <Smartphone aria-hidden />
          {t("system.part.phone")}
        </Button>
      </DialogTrigger>
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-[400px]">
        <DialogTitle>
          {t("system.part.phoneTitle", { name: part.name })}
        </DialogTitle>
        <DialogDescription>{t("system.part.phoneAbout")}</DialogDescription>
        <QrCode qr={phone.qr} label={phone.url} />
        <code className="truncate rounded-md bg-muted px-2 py-1.5 text-center text-xs">
          {phone.url}
        </code>
      </DialogContent>
    </Dialog>
  );
}
