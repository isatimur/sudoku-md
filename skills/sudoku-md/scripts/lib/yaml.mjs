// A small YAML reader for puzzle files. It reads the part of YAML a puzzle needs:
//   key: value        text, numbers, true/false, null, "quoted" and 'quoted' text
//   key: [a, b, c]    short lists on one line
//   key:              followed by "- item" lines
//   key: |            followed by indented lines (one item per line for "words")
//   key:              followed by indented "name: value" lines (one level, for "labels")
//   # comments
// Anything else is an error that names the line. JSON files never come here.

export class YamlError extends Error {}

const fail = (n, msg) => {
  throw new YamlError(`line ${n}: ${msg}`);
};

/** Cut a trailing comment: a # that starts the line or follows a space, outside quotes. */
function stripComment(line) {
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\' && quote === '"') i++;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      if (i === 0 || /[\s[,:]/.test(line[i - 1])) quote = ch;
    } else if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

/** Read one scalar: quoted text, number, boolean, null or plain text. */
function scalar(raw, n) {
  const s = raw.trim();
  if (s === '') return '';
  if (s[0] === '"') {
    if (s.length < 2 || s.at(-1) !== '"') fail(n, `unclosed quote in ${s}`);
    try {
      return JSON.parse(s);
    } catch {
      return fail(n, `cannot read the quoted text ${s}`);
    }
  }
  if (s[0] === "'") {
    if (s.length < 2 || s.at(-1) !== "'") fail(n, `unclosed quote in ${s}`);
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (/^(true|yes|on)$/i.test(s)) return true;
  if (/^(false|no|off)$/i.test(s)) return false;
  if (/^(null|~)$/i.test(s)) return null;
  // A long run of digits, or one with a leading zero, is a puzzle or a code, not a number.
  if (/^[-+]?\d+$/.test(s) && (s.replace(/^[-+]/, '').length > 9 || /^[-+]?0\d/.test(s))) return s;
  if (/^[-+]?\d+$/.test(s)) return Number(s);
  if (/^[-+]?\d*\.\d+$/.test(s)) return Number(s);
  return s;
}

/** Split "a, b, 'c, d'" on commas that sit outside quotes. */
function splitList(inner, n) {
  const items = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      cur += ch;
      if (ch === '\\' && quote === '"') cur += inner[++i] ?? '';
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === ',') {
      items.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (quote) fail(n, 'unclosed quote in a list');
  if (cur.trim() !== '' || items.length) items.push(cur);
  return items.filter((s, i, a) => s.trim() !== '' || i < a.length - 1).map((s) => scalar(s, n));
}

const indentOf = (line) => line.length - line.trimStart().length;

/** Parse a puzzle file written in the YAML subset above. Returns a plain object. */
export function parseYaml(text) {
  const lines = String(text).replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');
  const doc = {};
  let i = 0;
  const skippable = (l) => stripComment(l).trim() === '' || /^(---|\.\.\.)\s*$/.test(l.trim());
  while (i < lines.length) {
    const raw = lines[i];
    const n = i + 1;
    if (skippable(raw)) {
      i++;
      continue;
    }
    if (indentOf(raw) !== 0) fail(n, 'unexpected indent; top-level keys start at the left edge');
    const body = stripComment(raw).trimEnd();
    const m = body.match(/^([^\s:#"'[\]-][^:]*?|"[^"]*"):(?:\s+(.*)|\s*)$/);
    if (!m) fail(n, `expected "key: value", found "${body.trim()}"`);
    const key = m[1].replace(/^"|"$/g, '');
    if (key in doc) fail(n, `the key "${key}" appears twice`);
    const rest = (m[2] ?? '').trim();
    i++;
    if (rest === '|' || rest === '>' || rest === '|-' || rest === '>-') {
      const block = [];
      while (i < lines.length && (lines[i].trim() === '' || indentOf(lines[i]) > 0)) block.push(lines[i++]);
      const pad = Math.min(...block.filter((l) => l.trim() !== '').map(indentOf), Infinity);
      const used = block.map((l) => l.slice(Number.isFinite(pad) ? pad : 0));
      while (used.length && used.at(-1).trim() === '') used.pop();
      doc[key] = rest[0] === '>' ? used.join(' ').trim() : used.join('\n');
    } else if (rest === '') {
      // A nested list, a nested map, or an empty value.
      const nested = [];
      while (i < lines.length && (skippable(lines[i]) || indentOf(lines[i]) > 0 || /^-\s/.test(lines[i]))) nested.push([lines[i], i++ + 1]);
      const real = nested.filter(([l]) => !skippable(l));
      if (!real.length) doc[key] = null;
      else if (real.every(([l]) => /^\s*-(\s|$)/.test(l))) {
        doc[key] = real.map(([l, ln]) => {
          const item = stripComment(l).trim().replace(/^-\s*/, '');
          if (/^[^"'[]*:\s/.test(item) || /^[^"'[]*:$/.test(item)) fail(ln, 'lists of maps are not supported; write each item as plain text');
          return scalar(item, ln);
        });
      } else if (real.every(([l]) => !/^\s*-(\s|$)/.test(l))) {
        const map = {};
        for (const [l, ln] of real) {
          const mm = stripComment(l).trim().match(/^([^\s:#"'[\]-][^:]*?|"[^"]*"):(?:\s+(.*)|\s*)$/);
          if (!mm) fail(ln, `expected "name: value", found "${l.trim()}"`);
          if (mm[2] === undefined || mm[2].trim() === '') fail(ln, 'only one level of nesting is supported');
          map[mm[1].replace(/^"|"$/g, '')] = scalar(mm[2], ln);
        }
        doc[key] = map;
      } else fail(real[0][1], 'mixed list and map under one key');
    } else if (rest[0] === '[') {
      if (rest.at(-1) !== ']') fail(n, 'a list on one line must end with ]');
      doc[key] = splitList(rest.slice(1, -1), n);
    } else if (rest[0] === '{') {
      fail(n, 'inline maps are not supported; put each name on its own indented line');
    } else if (/^[&*!]/.test(rest)) {
      fail(n, 'anchors, aliases and tags are not supported');
    } else doc[key] = scalar(rest, n);
  }
  return doc;
}
