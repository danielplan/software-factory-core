// The small set of ready styles every card's frame has, so cards look like one
// product without types. They use the frame's look (colours, font, corner),
// which takes the product's own when it has one. The example cards in the
// skills' doodle/cards/ show each.

// A product's theme names a pale background --muted and --accent, so the strong
// names are asked first, then the frame's own.
export const CARD_STYLES = `
:root{--quiet:var(--muted-foreground,var(--muted));--strong:var(--primary,var(--accent));--on-strong:var(--primary-foreground,#fff);--edge:var(--border,var(--line))}
body{font-family:var(--font-sans,var(--font))}
h1,h2,h3,p,ul,ol{margin:0 0 8px}h1{font-size:17px}h2{font-size:15px}h3{font-size:13.5px}
ul,ol{padding-left:18px}
.muted{color:var(--quiet)}
.stack{display:grid;gap:10px}
.side{display:flex;gap:14px;align-items:flex-start}
.side>*{flex:1 1 0;min-width:200px}
@media(max-width:360px){.side{flex-wrap:wrap}.side>*{flex-basis:100%;min-width:0}}
.box{border:1px solid var(--edge);border-radius:var(--radius);padding:10px;background:var(--bg)}
.line{display:flex;justify-content:space-between;gap:8px}
.phone{width:220px;max-width:100%;margin:0 auto;border:1px solid var(--edge);border-radius:20px;overflow:hidden;background:var(--bg);font-size:12px}
.phone>header{background:var(--strong);color:var(--on-strong);font-weight:600;padding:9px 12px}
.phone>main{display:grid;gap:8px;align-content:start;padding:11px;min-height:220px}
button,.button{font:inherit;cursor:pointer;border:1px solid var(--edge);border-radius:var(--radius);background:var(--bg);color:var(--text);padding:6px 12px;min-height:32px;text-align:center}
button.main,.button.main{background:var(--strong);border-color:var(--strong);color:var(--on-strong);font-weight:600}
button:focus-visible,input:focus-visible{outline:2px solid var(--strong);outline-offset:2px}
.note{background:#fff3df;color:#7a4b00;border-radius:8px;padding:5px 8px}
.plus,.minus{display:grid;grid-template-columns:16px 1fr;gap:6px;margin:0 0 5px}
.plus::before{content:"\\2713";color:#0b7a6d;font-weight:700}
.minus::before{content:"!";color:#a86a10;font-weight:700;text-align:center}
.flow{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.flow>b{font-weight:500;background:var(--surface);border:1px solid var(--edge);border-radius:8px;padding:6px 9px}
.flow>i{color:var(--quiet);font-style:normal}
.flow>b.new{border-color:#e9a23b;background:#fffaf0}
table{width:100%;border-collapse:collapse}th,td{text-align:left;vertical-align:top;padding:6px 8px;border-top:1px solid var(--edge)}tr:first-child>*{border-top:0}
.days{display:flex;flex-wrap:wrap;gap:2px;background:var(--surface);border-radius:9px;padding:2px}
.days>button{flex:1;border:0;background:none;min-height:28px;padding:3px 8px;color:var(--quiet)}
.days>button[aria-pressed=true]{background:var(--bg);color:var(--text);font-weight:600;box-shadow:0 1px 2px rgb(20 24 36/.12)}
`;
