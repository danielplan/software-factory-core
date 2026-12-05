// A statement to confirm with a yes or a change, after shadcn's AI
// Elements Confirmation pattern, drawn as the mockup has it
// (decision 0044): a light tint, a small label ("Is
// this right?"), the statement, and its two buttons.

import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { QUIET_BUTTON, SEND_BUTTON } from "./chat-buttons";

export function Confirmation({
  className,
  ...props
}: Readonly<ComponentProps<"div">>) {
  return (
    <div
      className={cn(
        "max-w-[440px] rounded-[12px] bg-[#8b8ff014] px-3.5 py-3",
        className,
      )}
      {...props}
    />
  );
}

export function ConfirmationTitle({
  label,
  title,
  description,
}: Readonly<{ label?: ReactNode; title: ReactNode; description?: ReactNode }>) {
  return (
    <div className="grid">
      {label !== undefined && (
        <span className="mb-[3px] text-[12px] font-medium text-[#5b5fd6]">
          {label}
        </span>
      )}
      <span className="text-[14px] leading-[1.45] font-medium text-[#0a0a0a]">
        {title}
      </span>
      {description !== undefined && (
        <span className="mt-0.5 text-[12px] text-[#6b7280]">{description}</span>
      )}
    </div>
  );
}

export function ConfirmationActions({
  className,
  ...props
}: Readonly<ComponentProps<"div">>) {
  return (
    <div
      className={cn("mt-2.5 flex flex-wrap gap-1.5", className)}
      {...props}
    />
  );
}

export function ConfirmationAction({
  kind,
  className,
  ...props
}: Readonly<ComponentProps<"button"> & { kind: "send" | "quiet" }>) {
  return (
    <button
      type="button"
      className={cn(kind === "send" ? SEND_BUTTON : QUIET_BUTTON, className)}
      {...props}
    />
  );
}
