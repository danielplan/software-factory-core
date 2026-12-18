// Where a prototype's frame opens it: an address in the running app.
// Picking a state only changes this address, so nothing starts again.

// Where the prototype shows: at the moment picked (its own address), else on
// the page the change is on, with the variant picked (?variant=), chosen
// outside the app.
export function shownUrl(
  url: string,
  opens: string | undefined,
  picked: Picked,
) {
  const address = new URL(picked.address ?? opens ?? "", url);
  if (picked.variant) address.searchParams.set("variant", picked.variant);
  if (picked.state) address.searchParams.set("state", picked.state);
  return address.toString();
}

export type Picked = { variant: string; state: string; address?: string };
