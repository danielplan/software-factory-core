// On a card's page: the phone app was tried in the browser only, and why.

import { Smartphone } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

import { PhoneDialog } from "./phone-setup";

export function BrowserOnly({
  why,
}: Readonly<{ why: "setup" | "memory" | "own-build" }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  return (
    <div className="grid justify-items-start gap-1.5 rounded-lg border border-warning/40 bg-warning/[0.07] px-3 py-2">
      <p className="flex items-start gap-2">
        <Smartphone
          aria-hidden
          className="mt-0.5 size-4 flex-none text-warning"
        />
        {t(`phone.only.${why}`)}
      </p>
      {why === "setup" && (
        <Button
          size="pill-sm"
          variant="outline"
          onClick={() => {
            setOpen(true);
          }}
        >
          {t("phone.how")}
        </Button>
      )}
      {open && (
        <PhoneDialog
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
