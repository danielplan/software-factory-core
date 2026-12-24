// What a setting's choice box shows (setting-input.tsx). A choice may be the
// empty value ("Wait for your review"): it is shown as itself. Only when what
// is set names no choice does the box show the default, else the first one.

export function choiceShown(
  shown: string,
  field: { default?: string; choices?: { value: string }[] },
): string {
  if (field.choices?.some((choice) => choice.value === shown)) return shown;
  return shown || field.default || field.choices?.[0]?.value || "";
}
