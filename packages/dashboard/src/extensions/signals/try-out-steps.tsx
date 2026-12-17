// The numbered steps of a try-out, or of a bug found on the way: long steps
// wrap, and nothing runs out of the box.

export function TryOutSteps({ steps }: Readonly<{ steps: readonly string[] }>) {
  return (
    <ol className="m-0 grid list-decimal gap-1 pl-5 text-[13px] marker:text-muted-foreground">
      {steps.map((step, at) => (
        <li key={`${String(at)}-${step}`} className="min-w-0 break-words">
          {step}
        </li>
      ))}
    </ol>
  );
}
