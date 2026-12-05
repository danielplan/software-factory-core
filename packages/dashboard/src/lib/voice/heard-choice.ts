// A quick question answered by voice (decision 0046): which of its answers
// the person means by what they said, and how the kobold says the answers
// out loud. Plain rules, in the call's languages, so they are checked.

// Saying the answer's own words counts first ("the fuel one"); a number or
// a place in the list ("the second", "zwei", "il primo") when no answer's
// words were said. Articles that are also "one" (un, una, uno) don't count.
const PLACES = [
  "1 one first eins erste ersten erstes primo prima premier premiere primero primera",
  "2 two second zwei zweite zweiten zweites due secondo seconda deux deuxieme dos segundo segunda",
  "3 three third drei dritte dritten drittes tre terzo terza trois troisieme tres tercero tercera",
  "4 four fourth vier vierte vierten viertes quattro quarto quarta quatre quatrieme cuatro cuarto cuarta",
].map((words) => new Set(words.split(" ")));

const YES = new Set(
  "yes yeah yep right correct exactly ja genau stimmt richtig si esatto giusto certo oui exact exactement claro correcto".split(
    " ",
  ),
);
const NOT = new Set("no not nope nein nicht non pas".split(" "));

// The words of a text, lower case, without accents or punctuation.
export function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

// An answer's words that say what it is: four letters or more.
const telling = (label: string) =>
  wordsOf(label).filter((word) => word.length >= 4);

// A heard word stands for an answer's word when they are the same, or one
// starts the other (refill, refills; Tankstand, Tankstands).
const same = (heard: string, word: string) =>
  heard === word ||
  (Math.min(heard.length, word.length) >= 4 &&
    (heard.startsWith(word) || word.startsWith(heard)));

function scoreOf(heard: string[], label: string): number {
  return telling(label).filter((word) => heard.some((one) => same(one, word)))
    .length;
}

// The answers meant (their places in the list): the one whose words were
// said most, or with `several` every one whose words were said; else the
// places named. None when it is not clear.
export function heardChoices(
  said: string,
  labels: string[],
  several = false,
): number[] {
  const heard = wordsOf(said);
  const scores = labels.map((label) => scoreOf(heard, label));
  const best = Math.max(0, ...scores);
  const meant = (score: number) => (several ? score > 0 : score === best);
  const byWords = scores.flatMap((score, at) => (meant(score) ? [at] : []));
  if (best > 0 && (several || byWords.length === 1)) return byWords;
  const named = labels.flatMap((_, at) =>
    heard.some((word) => PLACES[at]?.has(word)) ? [at] : [],
  );
  return several || named.length === 1 ? named : [];
}

// Whether what was said agrees to a statement: a yes, and no "not".
export function heardYes(said: string): boolean {
  const heard = wordsOf(said);
  return (
    heard.some((word) => YES.has(word)) && !heard.some((word) => NOT.has(word))
  );
}

// The answers as the kobold says them: "A, B or C?".
export function spokenChoices(labels: string[], or: string): string {
  const last = labels.at(-1) ?? "";
  const before = labels.slice(0, -1);
  return before.length > 0 ? `${before.join(", ")} ${or} ${last}?` : `${last}?`;
}
