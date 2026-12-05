// Playground: a kids' activity book. Sky-blue pages, sticker panels with hard shadows,
// round type, and a colour for every digit so small hands can match them by eye.

const NAVY = '#1c1b3a';
const SKY = '#e4f4ff';
// Digit colours: [bright, deep]. The bright one tints the cell; the deep one draws the digit.
const D = [
  ['#ff6b6b', '#d62839'],
  ['#ffa94d', '#c75f00'],
  ['#ffd43b', '#8a6a00'],
  ['#69db7c', '#23863a'],
  ['#3bc9db', '#0a7a8c'],
  ['#4dabf7', '#1862b5'],
  ['#9775fa', '#5b35c9'],
  ['#f783ac', '#b81e5a'],
  ['#a9e34b', '#4f7d06'],
];
const digits = D.map(([bright, deep], i) => `.theme-playground .grid .cell.d${i + 1}{fill:${bright};fill-opacity:.42}\n.theme-playground .grid .g.d${i + 1},.theme-playground .grid .f.d${i + 1}{fill:${deep}}`).join('\n');

export default {
  id: 'playground',
  label: "Kids' colour book",
  mood: 'Bright sticker panels and a colour for every digit. Friendly for ages 5 to 9; works for grown-ups who like fun.',
  fonts: ['Fredoka:wght@400;500;600;700'],
  css: `
.theme-playground{--u:calc(var(--k)*1mm);--thin:#6f7aa8;--thin-w:.16;--box:${NAVY};--box-w:.8;--cage:${NAVY};--cage-w:.2;--cage-dash:.9 .7;
  --given:${NAVY};--given-size:6.4px;--given-weight:600;--fill:${NAVY};--fill-size:6px;--fill-weight:500;--digit-font:"Fredoka","Baloo 2","Nunito","Arial Rounded MT Bold",sans-serif;
  --sum:${NAVY};--sum-size:2.9px;--sum-weight:600;--rg-a:.34;--pt:13mm;--px:13mm;--pb:11mm;--gap-x:8mm;--gap-y:8mm}
.theme-playground .page{background:${SKY};color:${NAVY};font-family:"Fredoka","Baloo 2","Nunito","Arial Rounded MT Bold",sans-serif;font-weight:500;
  background-image:radial-gradient(circle at 98% 98%,#ffb3d1 0 calc(var(--u)*17),transparent calc(var(--u)*17.2))}
.theme-playground .run{margin-bottom:calc(var(--u)*6);align-items:center}
.theme-playground .run-book{font-weight:700;font-size:1.5em;letter-spacing:.01em}
.theme-playground .run-sec{background:${NAVY};color:#fff;border-radius:99em;padding:.3em 1.1em .35em;font-weight:600;font-size:1em;letter-spacing:.02em;box-shadow:calc(var(--u)*.9) calc(var(--u)*.9) 0 #ff6b6b}
.theme-playground .slot{background:#fff;border:calc(var(--u)*.75) solid ${NAVY};border-radius:calc(var(--u)*6);box-shadow:calc(var(--u)*1.5) calc(var(--u)*1.5) 0 ${NAVY};padding:calc(var(--u)*3.2) calc(var(--u)*3.6) calc(var(--u)*3)}
.theme-playground .gridbox{container-type:size;display:grid;place-items:center}
.theme-playground .gridbox .grid{position:static;width:min(100cqw,100cqh);height:min(100cqw,100cqh)}
.theme-playground .cap{margin-bottom:calc(var(--u)*2.2);align-items:center;gap:.7em}
.theme-playground .cap .no{background:#ffd43b;border:calc(var(--u)*.55) solid ${NAVY};border-radius:99em;padding:.05em .75em .12em;font-weight:700;font-size:1.25em;line-height:1.2}
.theme-playground .cap .no-w{display:none}
.theme-playground .cap .lv{font-weight:600;font-size:1.05em}
.theme-playground .cap .dots{margin-inline-start:auto}
.theme-playground .cap .dots i{width:.8em;height:.8em;border:calc(var(--u)*.45) solid ${NAVY};opacity:1;background:#fff}
.theme-playground .cap .dots i.on{background:#ff6b6b}
.theme-playground .run-foot{margin-top:calc(var(--u)*5);font-size:.92em;font-weight:500;align-items:center}
.theme-playground .pn{background:#fff;border:calc(var(--u)*.6) solid ${NAVY};border-radius:50%;min-width:2.1em;height:2.1em;display:grid;place-items:center;font-weight:700;box-shadow:calc(var(--u)*.7) calc(var(--u)*.7) 0 #4dabf7}
.theme-playground .solutions .slot{border-radius:calc(var(--u)*3.6);padding:calc(var(--u)*2) calc(var(--u)*2.2) calc(var(--u)*1.8);box-shadow:calc(var(--u)*.9) calc(var(--u)*.9) 0 ${NAVY}}
.theme-playground .solutions .cap{margin-bottom:calc(var(--u)*1.2)}
.theme-playground .solutions .cap .no{font-size:1em}
.theme-playground .solutions .cap .dots{display:none}
.theme-playground .solutions{--gap-y:5mm;--gap-x:6mm}
.theme-playground .cover{padding:calc(var(--u)*16) calc(var(--u)*14) calc(var(--u)*14);background-color:#ffd43b;
  background-image:radial-gradient(circle at 88% 10%,#ff6b6b 0 calc(var(--u)*18),transparent calc(var(--u)*18.2)),radial-gradient(circle at 6% 92%,#4dabf7 0 calc(var(--u)*22),transparent calc(var(--u)*22.2)),radial-gradient(circle at 96% 70%,#69db7c 0 calc(var(--u)*9),transparent calc(var(--u)*9.2))}
.theme-playground .cover-text{order:-1;margin-bottom:calc(var(--u)*10);position:relative;z-index:1}
.theme-playground .cover-title{font-weight:700;font-size:4.8em;line-height:.98;letter-spacing:-.005em;color:#fff;-webkit-text-stroke:calc(var(--u)*.9) ${NAVY};paint-order:stroke fill;text-shadow:calc(var(--u)*1.6) calc(var(--u)*1.6) 0 ${NAVY};text-wrap:balance}
.theme-playground .cover-sub{margin-top:calc(var(--u)*5);font-weight:600;font-size:1.7em;line-height:1.15}
.theme-playground .cover-meta{margin-top:calc(var(--u)*5);display:inline-block;background:${NAVY};color:#fff;border-radius:99em;padding:.4em 1.2em .45em;font-weight:600;font-size:1.05em}
.theme-playground .cover-note{margin-top:calc(var(--u)*3);font-weight:600;font-size:1em}
.theme-playground .cover-art{width:calc(var(--u)*112);height:calc(var(--u)*112);margin:auto;background:#fff;border:calc(var(--u)*.9) solid ${NAVY};border-radius:calc(var(--u)*8);box-shadow:calc(var(--u)*2.2) calc(var(--u)*2.2) 0 ${NAVY};padding:calc(var(--u)*4.5);transform:rotate(-2.2deg)}
.theme-playground .cover-foot{margin-top:calc(var(--u)*7);font-weight:600;font-size:1.05em;text-align:center}
${digits}
`,
};
