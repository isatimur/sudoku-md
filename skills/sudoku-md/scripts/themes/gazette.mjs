// Gazette: the puzzle page of a broadsheet. Newsprint grey, hard black rules, a Didone masthead,
// sans-serif clues. Every page opens with a double rule, as a daily paper does.

const INK = '#121212';
const PAPER = '#f2f1ec';
const GREY = '#6c6c66';

export default {
  id: 'gazette',
  label: 'Newspaper puzzle page',
  mood: 'A daily paper puzzle page: newsprint, double rules, a heavy masthead, black clues. Crisp and fast to read.',
  fonts: ['Playfair+Display:ital,wght@0,700;0,900;1,500', 'Libre+Franklin:wght@400;500;600;700;800', 'Source+Serif+4:ital,wght@0,400;0,600;1,400'],
  css: `
.theme-gazette{--u:calc(var(--k)*1mm);--thin:#7d7d77;--thin-w:.13;--box:${INK};--box-w:.8;--cage:${INK};--cage-w:.17;--cage-dash:.8 .7;
  --given:${INK};--given-size:6.4px;--given-weight:700;--fill:${GREY};--fill-size:6px;--fill-weight:400;--digit-font:"Libre Franklin","Helvetica Neue",Arial,sans-serif;
  --sum:${INK};--sum-size:2.8px;--sum-weight:700;--rg-a:.2;--pt:13mm;--px:15mm;--pb:11mm;--gap-x:9mm;--gap-y:7mm}
.theme-gazette .page{background:${PAPER};color:${INK};font-family:"Source Serif 4","Source Serif Pro",Georgia,"Times New Roman",serif}
.theme-gazette .run{border-top:calc(var(--u)*1.3) solid ${INK};border-bottom:calc(var(--u)*.35) solid ${INK};padding:calc(var(--u)*1.7) 0 calc(var(--u)*1.5);margin-bottom:calc(var(--u)*6);
  box-shadow:0 calc(var(--u)*.8) 0 -.0mm ${PAPER},0 calc(var(--u)*1.15) 0 0 ${INK}}
.theme-gazette .run-book{font-family:"Playfair Display","Didot",Georgia,serif;font-weight:900;font-size:1.75em;line-height:1;letter-spacing:.005em}
.theme-gazette .run-sec{font-family:"Libre Franklin",Arial,sans-serif;font-weight:800;font-size:.82em;letter-spacing:.24em;text-transform:uppercase}
.theme-gazette .cap{justify-content:flex-start;border-bottom:calc(var(--u)*.3) solid ${INK};padding-bottom:calc(var(--u)*1.1);margin-bottom:calc(var(--u)*2.4);gap:.8em}
.theme-gazette .cap .no{font-family:"Playfair Display",Georgia,serif;font-weight:900;font-size:1.7em;line-height:.9}
.theme-gazette .cap .no-w{font-family:"Libre Franklin",Arial,sans-serif;font-weight:700;font-size:.42em;letter-spacing:.2em;text-transform:uppercase;vertical-align:.5em;margin-inline-end:.3em}
.theme-gazette .cap .lv{font-family:"Libre Franklin",Arial,sans-serif;font-weight:700;font-size:.78em;letter-spacing:.2em;text-transform:uppercase}
.theme-gazette .cap .dots{margin-inline-start:auto;color:${INK}}
.theme-gazette .cap .dots i{border-radius:0;transform:rotate(45deg);width:.5em;height:.5em;opacity:.35}
.theme-gazette .cap .dots i.on{opacity:1}
.theme-gazette .run-foot{border-top:calc(var(--u)*.3) solid ${INK};padding-top:calc(var(--u)*1.7);margin-top:calc(var(--u)*5);font-size:.86em;font-style:italic;color:#34342f}
.theme-gazette .pn{font-family:"Playfair Display",Georgia,serif;font-style:normal;font-weight:900;font-size:1.4em;line-height:1;color:${INK}}
.theme-gazette .solutions .cap{margin-bottom:calc(var(--u)*1.4)}
.theme-gazette .solutions .cap .no{font-size:1.35em}
.theme-gazette .solutions .cap .dots{display:none}
.theme-gazette .solutions{--gap-y:5mm;--gap-x:7mm}
.theme-gazette .cover{padding:calc(var(--u)*13) calc(var(--u)*15) calc(var(--u)*13);text-align:center}
.theme-gazette .cover::before{content:"";order:-2;display:block;border-top:calc(var(--u)*2.4) solid ${INK};border-bottom:calc(var(--u)*.5) solid ${INK};height:calc(var(--u)*3.2);margin-bottom:calc(var(--u)*5)}
.theme-gazette .cover-text{order:-1;margin-bottom:calc(var(--u)*7)}
.theme-gazette .cover-title{font-family:"Playfair Display","Didot",Georgia,serif;font-weight:900;font-size:4.5em;line-height:.98;letter-spacing:-.01em;text-wrap:balance;margin:calc(var(--u)*3) 0 calc(var(--u)*3)}
.theme-gazette .cover-sub{font-style:italic;font-size:1.7em;line-height:1.2;margin-bottom:calc(var(--u)*5)}
.theme-gazette .cover-meta{font-family:"Libre Franklin",Arial,sans-serif;font-weight:800;font-size:.9em;letter-spacing:.22em;text-transform:uppercase;border-top:calc(var(--u)*.35) solid ${INK};border-bottom:calc(var(--u)*.35) solid ${INK};padding:calc(var(--u)*2.2) 0}
.theme-gazette .cover-note{margin-top:calc(var(--u)*3);font-style:italic;font-size:1.05em}
.theme-gazette .cover-art{width:calc(var(--u)*124);height:calc(var(--u)*124);margin:auto;border:calc(var(--u)*.35) solid ${INK};padding:calc(var(--u)*3);background:#fff}
.theme-gazette .cover-art .grid{--given-size:6.6px}
.theme-gazette .cover-foot{padding-top:calc(var(--u)*4);font-style:italic;font-size:1em;border-top:calc(var(--u)*.3) solid ${INK}}
.theme-gazette .gridbox{background:transparent}
`,
};
