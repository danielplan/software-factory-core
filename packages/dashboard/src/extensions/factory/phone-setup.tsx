// The phone simulator in Needs setup: what it is for, how big it is, the
// steps, Check again and Not on this computer. The same popup opens from Try
// it and from a card that was tried without it.

import { useQuery } from "@tanstack/react-query";
import { RefreshCw, Smartphone } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { queryClient, readOf } from "@/api/query";
import {
  type PhoneView,
  phoneViewSchema,
  type PlatformState,
} from "@/api/schemas/phone";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

const PATH = "/api/kobble/factory/phone";
// Asked again while a start is under way.
const CHECKING_MS = 2000;

export function usePhone(): PhoneView | null {
  const { data } = useQuery({
    ...readOf(PATH, phoneViewSchema),
    refetchInterval: (read) =>
      read.state.data?.platforms.some((one) => one.state === "checking")
        ? CHECKING_MS
        : false,
  });
  return data ?? null;
}

// Whether Needs setup warns: a phone app, no simulator that works, and not
// put away.
export const warns = (phone: PhoneView | null): phone is PhoneView =>
  phone !== null &&
  phone.phoneApp &&
  !phone.dismissed &&
  !phone.platforms.some((one) => one.state === "ready");

export function PhoneNeed({ phone }: Readonly<{ phone: PhoneView }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const broken = phone.platforms.find((one) => one.state === "broken");
  return (
    <article className="flex flex-col gap-1.5 rounded-lg border border-border bg-card px-3 py-2.5">
      <p className="text-[13px] leading-[1.35] font-medium">
        {t("phone.name")}
      </p>
      <p className="text-xs leading-snug text-muted-foreground">
        {broken ? t(`phone.why.${broken.why ?? "other"}`) : t("phone.warning")}
      </p>
      <Button
        size="pill-sm"
        className="mt-auto self-start"
        onClick={() => {
          setOpen(true);
        }}
      >
        <Smartphone aria-hidden className="size-3.5" />
        {t("factory.setup.start")}
      </Button>
      {open && (
        <PhoneDialog
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </article>
  );
}

export function PhoneDialog({ onClose }: Readonly<{ onClose: () => void }>) {
  const t = useTranslation().t;
  const phone = usePhone();
  const [problem, setProblem] = useState<string | null>(null);
  const send = (path: string, body: object, then?: () => void) => {
    setProblem(null);
    post<PhoneView>(path, body).then(
      (view) => {
        queryClient.setQueryData([PATH], view);
        then?.();
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <Dialog
      open
      onOpenChange={(still) => {
        if (!still) onClose();
      }}
    >
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <div className="grid gap-1">
          <DialogTitle className="text-base">{t("phone.name")}</DialogTitle>
          <DialogDescription className="text-[13px]">
            {t("phone.about")}
          </DialogDescription>
        </div>
        {phone?.platforms.map((one) => (
          <OneKind
            key={one.platform}
            kind={one}
            onCheck={() => {
              send(`${PATH}/check`, { platform: one.platform });
            }}
          />
        ))}
        {problem && <p className="text-xs text-destructive">{problem}</p>}
        <Button
          size="pill-sm"
          variant="outline"
          className="w-fit"
          onClick={() => {
            send(`${PATH}/dismiss`, {}, onClose);
          }}
        >
          {t("phone.notHere")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

// The steps of one kind, the pieces it lacks first; Expo Go on the phone is
// always the last.
function OneKind({
  kind,
  onCheck,
}: Readonly<{ kind: PlatformState; onCheck: () => void }>) {
  const t = useTranslation().t;
  const { platform, state, missing } = kind;
  const checking = state === "checking";
  return (
    <section aria-label={t(`phone.kind.${platform}`)} className="grid gap-2">
      <h3 className="text-[13px] font-semibold">
        {t(`phone.kind.${platform}`)}
      </h3>
      <p className="text-xs leading-snug text-muted-foreground">
        {t(`phone.size.${platform}`)}
      </p>
      {state === "ready" ? (
        <p role="status" className="text-[13px]">
          {t("phone.ready")}
        </p>
      ) : (
        <ol className="grid list-decimal gap-1.5 pl-5 text-[13px] leading-snug">
          {missing.map((one) => (
            <li key={one}>
              <Markdown text={t(`phone.step.${one}`)} inline />
            </li>
          ))}
          <li>
            <Markdown text={t(`phone.step.expoGo.${platform}`)} inline />
          </li>
        </ol>
      )}
      {state === "broken" && (
        <div role="alert" className="grid gap-1 text-xs text-destructive">
          <p>{t(`phone.why.${kind.why ?? "other"}`)}</p>
          <p className="font-mono break-all">{kind.detail}</p>
        </div>
      )}
      <Button
        size="pill-sm"
        className="w-fit"
        busy={checking}
        onClick={onCheck}
      >
        <RefreshCw aria-hidden className="size-3.5" />
        {checking ? t("phone.checking") : t("phone.check")}
      </Button>
    </section>
  );
}
