// A statement to confirm with a yes or a change, after shadcn's AI
// Elements Confirmation pattern: an Item with the statement and its two
// buttons.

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
      variant="outline"
      size="sm"
      className={cn("bg-card", className)}
      {...props}
    />
  );
}

export function ConfirmationTitle({
  title,
  description,
}: Readonly<{ title: ReactNode; description?: ReactNode }>) {
  return (
    <ItemContent>
      <ItemTitle className="w-full text-[13px]">{title}</ItemTitle>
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
