// The screens a prototype is seen on: a computer's or a phone's (decision
// 0038). Its own file, so the page reads it without the products' files.

export const SCREENS = ["desktop", "phone"] as const;
export type Screen = (typeof SCREENS)[number];
