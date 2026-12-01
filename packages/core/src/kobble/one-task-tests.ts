// A test written before tests had days (a mission: one task) reads as a
// test of one day with that task as its only situation.
export function fromOneTask(value: unknown): unknown {
  if (typeof value !== "object" || value === null || !("task" in value))
    return value;
  const { task, ...rest } = value as Record<string, unknown>;
  return {
    title: task,
    story: "",
    days: [{ title: "", situations: [task] }],
    ...rest,
  };
}
