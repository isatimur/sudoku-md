// Folio: a coffee-table book. Bottle-green cloth cover with brass lettering, greige pages,
// roman numerals, small capitals and a lot of margin. Cormorant throughout.

const INK = '#1d2321';
const PAPER = '#efede8';
const BRASS = '#9a7a38';
const GREEN = '#12312c';
const IVORY = '#ece6d6';

export default {
  id: 'folio',
  label: 'Coffee-table book',
  mood: 'Green cloth, brass type, roman numerals and wide margins. Slow, handsome and made to be gifted.',
  fonts: ['Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600', 'Cormorant+SC:wght@500;600;700'],
  css: `
.theme-folio{--u:calc(var(--k)*1mm);--thin:#1d2321;--thin-w:.07;--box:${INK};--box-w:.42;--cage:${BRASS};--cage-w:.15;--cage-dash:.8 .7;
  --given:${INK};--given-size:7.4px;--given-weight:700;--fill:${BRASS};--fill-size:7px;--fill-weight:600;--digit-font:"Cormorant Garamond","EB Garamond",Georgia,serif;
  --sum:${BRASS};--sum-size:3.1px;--sum-weight:700;--rg-a:.12;--pt:22mm;--px:24mm;--pb:19mm;--gap-x:13mm;--gap-y:8mm}
.theme-folio .page{background:${PAPER};color:${INK};font-family:"Cormorant Garamond","EB Garamond","Iowan Old Style",Georgia,serif;font-weight:500;font-size:calc(var(--k)*11pt)}
.theme-folio .grid text{font-variant-numeric:lining-nums tabular-nums}
.theme-folio .run{font-family:"Cormorant SC","Cormorant Garamond",serif;font-weight:600;font-size:.82em;letter-spacing:.22em;text-transform:lowercase;font-variant:small-caps;padding-bottom:calc(var(--u)*2.4);border-bottom:calc(var(--u)*.22) solid ${BRASS};margin-bottom:calc(var(--u)*8)}
.theme-folio .run-book{font-style:italic;letter-spacing:.04em;font-variant:normal;text-transform:none;font-size:1.15em;font-weight:500}
.theme-folio .cap{flex-direction:column;align-items:center;gap:0;margin-bottom:calc(var(--u)*3.4);text-align:center}
.theme-folio .cap .no{display:none}
.theme-folio .cap .rn{display:block;font-style:italic;font-weight:500;font-size:2.1em;line-height:1;color:${BRASS};letter-spacing:.04em}
.theme-folio .cap .lv{font-family:"Cormorant SC","Cormorant Garamond",serif;font-weight:600;font-size:.88em;letter-spacing:.3em;font-variant:small-caps;text-transform:lowercase;margin-top:calc(var(--u)*1)}
.theme-folio .cap .dots{display:none}
.theme-folio .pp-4 .cap .rn,.theme-folio .pp-6 .cap .rn{font-size:1.7em}
.theme-folio .pp-4{--px:20mm;--gap-x:10mm}
.theme-folio .pp-6 .cap{margin-bottom:calc(var(--u)*2)}
.theme-folio .run-foot{margin-top:calc(var(--u)*7);font-style:italic;font-size:.92em;align-items:flex-end;color:#3c4440}
.theme-folio .rule{max-width:80%;line-height:1.35}
.theme-folio .pn{font-family:"Cormorant SC","Cormorant Garamond",serif;font-weight:600;font-style:normal;letter-spacing:.2em;font-size:1.05em;color:${BRASS}}
.theme-folio .pn::before,.theme-folio .pn::after{content:"\\2014";margin:0 .6em;opacity:.7}
.theme-folio .solutions .cap{flex-direction:row;justify-content:center;gap:.7em;align-items:baseline;margin-bottom:calc(var(--u)*1.8)}
.theme-folio .solutions .cap .rn{font-size:1.45em}
.theme-folio .solutions .cap .lv{margin-top:0;font-size:.78em}
.theme-folio .solutions{--gap-y:6mm;--gap-x:9mm}
.theme-folio .cover{background:${GREEN};color:${IVORY};padding:calc(var(--u)*26) calc(var(--u)*24) calc(var(--u)*24);text-align:center;align-items:center;
  --thin:#c9ad69;--thin-w:.09;--box:#e0c985;--box-w:.4;--given:${IVORY};--given-size:7.2px;--given-weight:600;--fill:#e0c985}
.theme-folio .cover::before{content:"";position:absolute;inset:calc(var(--u)*10);border:calc(var(--u)*.5) solid #c9ad69;pointer-events:none}
.theme-folio .cover::after{content:"";position:absolute;inset:calc(var(--u)*12.6);border:calc(var(--u)*.2) solid #c9ad69;pointer-events:none;opacity:.8}
.theme-folio .cover-text{order:-1;margin-bottom:calc(var(--u)*14)}
.theme-folio .cover-title{font-weight:500;font-size:4.5em;line-height:1;letter-spacing:.01em;color:#e6cd8a;text-wrap:balance}
.theme-folio .cover-title::after{content:"";display:block;width:calc(var(--u)*30);height:calc(var(--u)*.35);background:#c9ad69;margin:calc(var(--u)*8) auto calc(var(--u)*6)}
.theme-folio .cover-sub{font-style:italic;font-size:1.75em;line-height:1.2;color:${IVORY}}
.theme-folio .cover-meta{margin-top:calc(var(--u)*9);font-family:"Cormorant SC","Cormorant Garamond",serif;font-weight:600;font-size:1em;letter-spacing:.3em;font-variant:small-caps;text-transform:lowercase;color:#c9ad69}
.theme-folio .cover-note{margin-top:calc(var(--u)*2);font-style:italic;font-size:1em;color:#c9ad69}
.theme-folio .cover-art{width:calc(var(--u)*92);height:calc(var(--u)*92);margin:auto}
.theme-folio .cover-foot{margin-top:calc(var(--u)*8);font-style:italic;font-size:1.05em;color:#c9ad69}
`,
};
