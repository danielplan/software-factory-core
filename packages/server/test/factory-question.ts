export function ownerQuestion(text: string, authority = false): string {
  const ask = JSON.stringify({
    question: text,
    where:
      "The approved implementation needs this input before it can continue.",
    ...(authority
      ? { needs: "authority" }
      : {
          answers: [
            { answer: "Blue", means: "Show a blue background." },
            { answer: "Green", means: "Show a green background." },
          ],
        }),
  });
  return [
    text,
    "<!-- software-factory:ask",
    ask,
    "-->",
    "STATUS: blocked",
  ].join("\n");
}
