# What you answer with, for a ticket

End with JSON and nothing else. One of these:

The plan (`parts` holds `product`, `tech` and `ux` for a wish, or `wrong`, `why`, `fix`, `elsewhere` and `proof` for a bug; a bug's plan also holds `"cause"` and `"here"` beside `parts`):

```json
{
  "plan": {
    "lines": ["Pull its edge, and it stays that wide."],
    "picture": "<div>…</div>",
    "parts": {
      "product": "…",
      "tech": "…",
      "ux": "…"
    }
  }
}
```

Two or three ways, the one you suggest first.
`parts` holds the same parts as a plan's, with only what is true for every way; `build` says how this way is built and used, for the builder.
A `name` is a few words, a `hint` one short line on what it means for people. Leave `details` out where picking the way settles it:

```json
{
  "ways": {
    "ask": "Where should the notice go?",
    "parts": { "product": "…", "tech": "…", "ux": "…" },
    "ways": [
      {
        "name": "Above the basket",
        "hint": "Stays where you look",
        "lines": ["The notice sits above the basket and covers nothing."],
        "picture": "<div>…</div>",
        "build": "…",
        "details": [
          {
            "ask": "How long does it stay?",
            "answers": [
              { "label": "Until the next step" },
              { "label": "Ten seconds", "picture": "<div>…</div>" }
            ]
          }
        ]
      },
      {
        "name": "In the top corner",
        "hint": "Away from the basket",
        "lines": ["The notice shows at the top right."],
        "picture": "<div>…</div>",
        "build": "…"
      }
    ]
  }
}
```

A question, with two to four answers to tap, your own pick first. Where an answer leads to a further question, prepare it as `next`, so the team gets it at once:

```json
{
  "question": {
    "ask": "Who should hear about it first?",
    "answers": [
      {
        "label": "The customer, at once",
        "hint": "An email goes out by itself",
        "next": {
          "ask": "How late is late?",
          "answers": [
            { "label": "One day", "hint": "Small delays stay quiet" },
            { "label": "Any delay", "hint": "Also a few hours" }
          ]
        }
      },
      { "label": "The team first", "hint": "Somebody reads it, then sends it" }
    ]
  }
}
```

Or that it is explored together, with the question that says where to go and two to four answers, each with a sketch of what it would lead to. The team's answer opens the exploration, with your sketches on its board:

```json
{
  "explore": {
    "ask": "When is the list in your way?",
    "answers": [
      {
        "label": "While I read",
        "hint": "It covers the last lines",
        "picture": "<div>…</div>"
      },
      {
        "label": "All the time",
        "hint": "Also when I don't need it",
        "picture": "<div>…</div>"
      }
    ]
  }
}
```
