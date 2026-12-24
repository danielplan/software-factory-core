// The copy's products moved to ports of its own place (copy-env.ts), so two
// copies started at once never meet, nor the owner's app.

import type { Part } from "@software-factory/core";

import { PORTS_EACH } from "./copy-env.ts";

// Each product with a fixed port moves to one of the copy's, counted down
// from the last of its hundred (the first ones are its tests': E2E_PORT),
// and the port written in its products' commands and settings with it. Their
// extra ports come after, each also given to the product in its setting.
export function onOwnPorts(parts: Part[], first: number): Part[] {
  const moved = new Map<number, number>();
  const move = (port: number) => {
    if (!moved.has(port)) moved.set(port, first + PORTS_EACH - 1 - moved.size);
  };
  const products = parts.filter(movable);
  for (const part of products)
    if (part.port && "fixed" in part.port) move(part.port.fixed);
  for (const part of products)
    Object.values(part.extraPorts ?? {}).forEach(move);
  const swap = (text: string) =>
    text.replace(/\d+/g, (n) => String(moved.get(Number(n)) ?? n));
  return parts.map((part) => {
    if (!movable(part)) return part;
    const to =
      part.port && "fixed" in part.port ? moved.get(part.port.fixed) : null;
    // Its extra ports on the copy's numbers, each told to it in its setting.
    const extra = Object.entries(part.extraPorts ?? {}).map(
      ([setting, port]) => [setting, moved.get(port) ?? port] as const,
    );
    const env = Object.fromEntries([
      ...Object.entries(part.env ?? {}).map(([k, v]) => [k, swap(v)] as const),
      ...extra.map(([setting, port]) => [setting, String(port)] as const),
    ]);
    return {
      ...part,
      ...(to ? { port: { fixed: to } } : {}),
      ...(part.run ? { run: part.run.map(swap) } : {}),
      ...(part.env || part.extraPorts ? { env } : {}),
      ...(part.extraPorts ? { extraPorts: Object.fromEntries(extra) } : {}),
    };
  });
}

export const movable = (part: Part) =>
  part.area === "products" && Boolean(part.run);

// A product people open in a browser: one the factory starts, with a page.
export const isScreen = (part: Part) => movable(part) && Boolean(part.open);
