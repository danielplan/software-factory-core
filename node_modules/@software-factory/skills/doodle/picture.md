# The picture of an idea

A small, simple drawing on the idea's card, so a person knows at a glance which idea it is.

**Style:**

- Flat and calm: white things with thin grey lines (`#d5d9e2`, 2 wide), rounded corners.
- At most one or two of the app's colours beside them: blue `#3156d8`, violet `#6f45c4`, green `#1f9d6b`, amber `#e9a23b`, red `#d9463e`.
- Text is drawn as short grey bars (`#cfd4de`). Hardly any words: one short one at most, when the idea is about it.
- One thing, large in the middle, with air around it. No gradients, no shadows, no glow, no background rectangle.

**The SVG:** `viewBox="0 0 240 140"`, only `rect`, `circle`, `ellipse`, `line`, `path`, `polygon`, `text` and `g`. No scripts, styles, links, images or anything from outside.

## Two examples

A “New” tag that never covers words: a white sheet with grey text lines and a tag sitting on its top corner, clear of the text.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 140">
  <rect x="62" y="24" width="116" height="100" rx="10" fill="#fff" stroke="#d5d9e2" stroke-width="2"/>
  <g fill="#cfd4de">
    <rect x="78" y="52" width="70" height="7" rx="3.5"/>
    <rect x="78" y="70" width="84" height="7" rx="3.5"/>
    <rect x="78" y="88" width="56" height="7" rx="3.5"/>
  </g>
  <rect x="150" y="12" width="46" height="24" rx="12" fill="#3156d8"/>
  <text x="173" y="29" font-family="sans-serif" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">New</text>
</svg>
```

Doodle remembers what you like: Doodle's face beside a small white card with a red heart outline.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 140">
  <path d="M55 74 Q33 72 30 100 Q46 99 57 89 Z M107 74 Q129 72 132 100 Q116 99 105 89 Z" fill="#c6d3ff"/>
  <ellipse cx="81" cy="80" rx="30" ry="27" fill="#c6d3ff"/>
  <circle cx="71" cy="82" r="5" fill="#1b2236"/>
  <circle cx="91" cy="82" r="5" fill="#1b2236"/>
  <ellipse cx="79" cy="55" rx="30" ry="10" fill="#e9a23b"/>
  <circle cx="79" cy="43" r="4" fill="#e9a23b"/>
  <rect x="146" y="38" width="62" height="72" rx="10" fill="#fff" stroke="#d5d9e2" stroke-width="2"/>
  <path d="M177 89 C160 77 160 62 170 61 C175 61 177 65 177 68 C177 65 179 61 184 61 C194 62 194 77 177 89 Z" fill="none" stroke="#d9463e" stroke-width="3" stroke-linejoin="round"/>
</svg>
```
