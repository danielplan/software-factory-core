// A statement to confirm with a yes or a change, after shadcn's AI
// Elements Confirmation pattern: an Item on a light tint, with a small
// label ("Is this right?"), the statement and its two buttons.

import type { ComponentProps, ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/components/ui/item";
import { cn } from "@/lib/utils";

export function Confirmation({
  className,
  ...props
}: Readonly<ComponentProps<typeof Item>>) {
  return (
    <Item
      size="sm"
      className={cn(
        "max-w-[440px] rounded-xl border-transparent bg-[#8b8ff0]/8",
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
    <ItemContent>
      {label !== undefined && (
        <span className="text-[11.5px] font-medium text-[#5b5fd6]">
          {label}
        </span>
      )}
      <ItemTitle className="w-full text-[13px] leading-snug">{title}</ItemTitle>
      {description !== undefined && (
        <ItemDescription className="text-xs">{description}</ItemDescription>
      )}
    </ItemContent>
  );
}

export function ConfirmationActions({
  className,
  ...props
}: Readonly<ComponentProps<typeof ItemActions>>) {
  return (
    <ItemActions className={cn("basis-full flex-wrap", className)} {...props} />
  );
}

export function ConfirmationAction(
  props: Readonly<ComponentProps<typeof Button>>,
) {
  return <Button type="button" size="sm" {...props} />;
}
