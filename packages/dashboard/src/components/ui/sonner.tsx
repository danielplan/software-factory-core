import { Toaster as Sonner, type ToasterProps } from "sonner";

// shadcn's toast (Sonner), in the page's own colours. Mounted once at the
// root of the app (app/app.tsx), so a toast outlives the window or page
// that made it.
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
