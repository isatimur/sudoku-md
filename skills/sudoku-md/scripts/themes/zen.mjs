// Zen: Japanese minimal. Warm white paper, one hanko-red accent, hairlines, light gothic clues,
// a mincho title. Wide margins and a lot of quiet.

const INK = '#1b1b1a';
const RED = '#d4352a';
const PAPER = '#fcfcfa';
const MUTE = '#8a8a85';

export default {
  id: 'zen',
  label: 'Japanese minimal',
  mood: 'Hairlines, wide margins and a single red seal. Quiet, airy and calm to solve.',
  fonts: ['Zen+Kaku+Gothic+New:wght@300;400;500;700', 'Shippori+Mincho:wght@400;500;600'],
  css: `
.theme-zen{--u:calc(var(--k)*1mm);--thin:#c4c4bf;--thin-w:.1;--box:${INK};--box-w:.34;--cage:${RED};--cage-w:.15;--cage-dash:.7 .8;
  --given:${INK};--given-size:6px;--given-weight:400;--fill:${RED};--fill-size:5.6px;--fill-weight:400;--digit-font:"Zen Kaku Gothic New","Hiragino Sans","Yu Gothic",sans-serif;
  --sum:${RED};--sum-size:2.6px;--sum-weight:500;--rg-a:.1;--pt:22mm;--px:22mm;--pb:17mm;--gap-x:12mm;--gap-y:9mm}
.theme-zen .page{background:${PAPER};color:${INK};font-family:"Zen Kaku Gothic New","Hiragino Sans","Yu Gothic",sans-serif;font-weight:400}
.theme-zen .run{font-size:.74em;letter-spacing:.28em;text-transform:uppercase;color:${MUTE};margin-bottom:calc(var(--u)*9);font-weight:500}
.theme-zen .run-sec::before{content:"";display:inline-block;width:.8em;height:.8em;border-radius:50%;background:${RED};margin-inline-end:1em;vertical-align:-.05em}
.theme-zen .cap{gap:1.2em;margin-bottom:calc(var(--u)*3.4);font-weight:500}
.theme-zen .cap .no-w{display:none}
.theme-zen .cap .no{font-family:"Shippori Mincho","Hiragino Mincho ProN",serif;font-weight:500;font-size:1.9em;line-height:1;color:${INK}}
.theme-zen .cap .lv{font-size:.74em;letter-spacing:.26em;text-transform:uppercase;color:${MUTE}}
.theme-zen .cap .dots{display:none}
.theme-zen .run-foot{font-size:.72em;letter-spacing:.06em;color:${MUTE};margin-top:calc(var(--u)*7);align-items:flex-end;font-weight:400}
.theme-zen .rule{max-width:78%;line-height:1.55}
.theme-zen .pn{font-family:"Shippori Mincho",serif;font-size:1.5em;letter-spacing:.1em;color:${INK}}
.theme-zen .solutions .cap .no{font-size:1.4em}
.theme-zen .solutions{--gap-y:6mm;--gap-x:9mm}
.theme-zen .pp-4{--px:19mm;--gap-x:10mm}
.theme-zen .cover{padding:calc(var(--u)*24) calc(var(--u)*24) calc(var(--u)*20)}
.theme-zen .cover::before{content:"";position:absolute;top:calc(var(--u)*24);right:calc(var(--u)*24);width:calc(var(--u)*16);height:calc(var(--u)*16);border-radius:50%;background:${RED}}
.theme-zen .cover-text{order:-1;margin-top:calc(var(--u)*46);max-width:78%}
.theme-zen .cover-title{font-family:"Shippori Mincho","Hiragino Mincho ProN",serif;font-weight:500;font-size:3.9em;line-height:1.12;letter-spacing:.01em;text-wrap:balance}
.theme-zen .cover-sub{margin-top:calc(var(--u)*6);font-size:1.15em;font-weight:300;letter-spacing:.08em;color:#4a4a47}
.theme-zen .cover-meta{margin-top:calc(var(--u)*14);font-size:.74em;letter-spacing:.28em;text-transform:uppercase;color:${MUTE};font-weight:500}
.theme-zen .cover-note{margin-top:calc(var(--u)*2);font-size:.74em;letter-spacing:.12em;color:${MUTE}}
.theme-zen .cover-art{width:calc(var(--u)*86);height:calc(var(--u)*86);margin-top:auto;margin-inline-start:auto}
.theme-zen .cover-art .grid{--given-size:6.4px;--given-weight:300}
.theme-zen .cover-foot{position:absolute;left:calc(var(--u)*24);bottom:calc(var(--u)*20);font-size:.74em;letter-spacing:.1em;color:${MUTE};max-width:34%}
`,
};
