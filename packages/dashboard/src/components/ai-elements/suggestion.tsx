// Short answers sent with one tap, after shadcn's AI Elements Suggestion
// pattern: each a Button with the answer as its label. In a narrow chat
// they wrap onto more lines instead of scrolling sideways, so every
// answer is seen and reached by touch.

import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Suggestions({
  className,
  ...props
}: Readonly<ComponentProps<"div">>) {
  return (
    <div
      role="group"
      className={cn("flex flex-wrap gap-1.5", className)}
      {...props}
    />
  );
}

export function Suggestion({
  className,
  variant = "outline",
  size = "sm",
  ...props
}: Readonly<ComponentProps<typeof Button>>) {
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={cn(
        "h-auto min-h-8 max-w-full rounded-full px-3 py-1.5 text-left whitespace-normal",
        className,
      )}
      {...props}
    />
  );
}
