// Arcade: a coin-op cabinet on paper. Night-blue page, scanlines, neon cyan and magenta lines,
// pixel type, yellow digits. It prints dark, so it uses a lot of ink; it is made for the screen
// and for one-off prints.

const BG = '#0a0920';
const CYAN = '#2af0ff';
const PINK = '#ff3fd0';
const YELLOW = '#ffe347';
const TEXT = '#d8f6ff';

export default {
  id: 'arcade',
  label: 'Retro arcade',
  mood: 'Night-blue screen, scanlines, neon lines and pixel type. Loud, playful and nostalgic. Prints dark.',
  fonts: ['Press+Start+2P', 'VT323'],
  css: `
.theme-arcade{--u:calc(var(--k)*1mm);--thin:${CYAN};--thin-w:.1;--box:${PINK};--box-w:.65;--cage:${CYAN};--cage-w:.16;--cage-dash:.7 .6;
  --given:${YELLOW};--given-size:4.8px;--given-weight:400;--fill:${CYAN};--fill-size:4.6px;--fill-weight:400;--digit-font:"Press Start 2P","VT323","Courier New",monospace;
  --sum:#8dfbff;--sum-size:2.2px;--sum-weight:400;--sum-font:"VT323","Press Start 2P",monospace;--rg-a:.22;--pt:13mm;--px:14mm;--pb:11mm;--gap-x:8mm;--gap-y:7mm}
.theme-arcade .page{background-color:${BG};color:${TEXT};font-family:"VT323","Courier New",monospace;font-size:calc(var(--k)*13pt);
  background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(var(--u)*.55),rgba(42,240,255,.05) calc(var(--u)*.55),rgba(42,240,255,.05) calc(var(--u)*.8)),radial-gradient(ellipse at 50% 0,#2a1b66 0,transparent 60%)}
.theme-arcade .grid .thin{opacity:.42}
.theme-arcade .grid .box{filter:drop-shadow(0 0 .5px ${PINK})}
.theme-arcade .grid .g{filter:drop-shadow(0 0 .35px ${YELLOW})}
.theme-arcade .run{font-family:"Press Start 2P","Courier New",monospace;font-size:.62em;letter-spacing:.04em;text-transform:uppercase;border-bottom:calc(var(--u)*.5) dashed ${CYAN};padding-bottom:calc(var(--u)*2.6);margin-bottom:calc(var(--u)*6);align-items:center;line-height:1.5}
.theme-arcade .run-book{color:${PINK}}
.theme-arcade .run-sec{color:${YELLOW}}
.theme-arcade .slot{border:calc(var(--u)*.55) solid ${CYAN};box-shadow:0 0 calc(var(--u)*2.4) rgba(42,240,255,.38),inset 0 0 calc(var(--u)*2.4) rgba(42,240,255,.14);padding:calc(var(--u)*3) calc(var(--u)*3.4) calc(var(--u)*2.6);background:rgba(8,6,36,.7)}
.theme-arcade .gridbox{container-type:size;display:grid;place-items:center}
.theme-arcade .gridbox .grid{position:static;width:min(100cqw,100cqh);height:min(100cqw,100cqh)}
.theme-arcade .cap{margin-bottom:calc(var(--u)*2.4);align-items:center;font-family:"Press Start 2P","Courier New",monospace;font-size:.62em;line-height:1.4;gap:1.1em}
.theme-arcade .cap .no{color:${YELLOW}}
.theme-arcade .cap .no-w{color:${PINK};margin-inline-end:.4em}
.theme-arcade .cap .lv{color:${CYAN};text-transform:uppercase}
.theme-arcade .cap .dots{margin-inline-start:auto;color:${PINK}}
.theme-arcade .cap .dots i{border-radius:0;width:.9em;height:.9em;opacity:.3}
.theme-arcade .cap .dots i.on{opacity:1;box-shadow:0 0 .6em ${PINK}}
.theme-arcade .run-foot{margin-top:calc(var(--u)*5);font-size:.98em;line-height:1.1;align-items:flex-end;color:#9fdfee}
.theme-arcade .rule{max-width:82%}
.theme-arcade .pn{font-family:"Press Start 2P",monospace;font-size:.62em;color:${YELLOW}}
.theme-arcade .solutions .slot{padding:calc(var(--u)*2) calc(var(--u)*2.4) calc(var(--u)*1.8)}
.theme-arcade .solutions .cap{font-size:.5em;margin-bottom:calc(var(--u)*1.4)}
.theme-arcade .solutions .cap .dots{display:none}
.theme-arcade .solutions{--gap-y:5mm;--gap-x:6mm}
.theme-arcade .cover{padding:calc(var(--u)*20) calc(var(--u)*16) calc(var(--u)*14);text-align:center;align-items:center}
.theme-arcade .cover-text{order:-1;margin-bottom:calc(var(--u)*11)}
.theme-arcade .cover-title{font-family:"Press Start 2P","Courier New",monospace;font-weight:400;font-size:2.2em;line-height:1.35;color:${PINK};text-shadow:calc(var(--u)*.9) calc(var(--u)*.9) 0 ${CYAN},0 0 calc(var(--u)*5) rgba(255,63,208,.55);text-wrap:balance;text-transform:uppercase}
.theme-arcade .cover-sub{margin-top:calc(var(--u)*8);font-size:1.8em;line-height:1.1;color:${CYAN}}
.theme-arcade .cover-meta{margin-top:calc(var(--u)*8);display:inline-block;font-family:"Press Start 2P",monospace;font-size:.62em;line-height:1.6;color:${YELLOW};border:calc(var(--u)*.5) solid ${YELLOW};padding:calc(var(--u)*2.4) calc(var(--u)*4);text-transform:uppercase}
.theme-arcade .cover-note{margin-top:calc(var(--u)*4);font-size:1.1em;color:#9fdfee}
.theme-arcade .cover-art{width:calc(var(--u)*104);height:calc(var(--u)*104);margin:auto;padding:calc(var(--u)*3);border:calc(var(--u)*.7) solid ${CYAN};box-shadow:0 0 calc(var(--u)*4) rgba(42,240,255,.5),inset 0 0 calc(var(--u)*3) rgba(42,240,255,.2);background:rgba(8,6,36,.8)}
.theme-arcade .cover-art .grid{--given-size:5px}
.theme-arcade .cover-foot{margin-top:calc(var(--u)*7);font-size:1.15em;color:#9fdfee}
`,
};
