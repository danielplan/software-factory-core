// What a turn needs besides its prompt: a browser, and what its session is
// told (env).

export type StepNeeds = { browser: boolean; env?: Record<string, string> };
