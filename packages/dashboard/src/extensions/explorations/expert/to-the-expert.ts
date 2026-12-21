// Talking to the Expert directly: while the switch next to the box is on,
// everything typed goes to it, as if it started with @Expert (the way the
// team has always asked it). Said once, not twice.

export function toTheExpert(text: string, direct: boolean): string {
  const said = text.trim();
  if (!direct || said === "" || /^@expert\b/i.test(said)) return text;
  return `@Expert ${said}`;
}
