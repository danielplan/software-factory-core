// What a Reply under the Expert's words puts in the box: @Expert in front of
// what is typed (the way the team has always asked it), for the person to
// write after or to delete. Said once, not twice.

export function toTheExpert(text: string): string {
  if (/^\s*@expert\b/i.test(text)) return text;
  return `@Expert ${text.trimStart()}`;
}
