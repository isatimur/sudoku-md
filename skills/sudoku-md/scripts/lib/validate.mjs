// Validate a book document. Zero dependencies: this mirrors schema/sudoku-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS } from './papers.mjs';
import { NUMERAL_IDS } from './numerals.mjs';
import { PER_PAGE } from './render.mjs';
import { KINDS } from './generate.mjs';
import { LABEL_KEYS, customList, inspectCustom, countsFor } from './book.mjs';
import { charCount } from './text.mjs';

export const LIMITS = { title: 120, subtitle: 120, footer: 120 };
export const REQUIRED = ['title'];
export const MAX_PER_KIND = 40;
export const MAX_TOTAL = 120;
export const MAX_CUSTOM = 60;
export const MAX_LABEL = 160;
const FIELDS = ['$schema', 'title', 'subtitle', 'footer', 'seed', 'lang', 'theme', 'paper', 'per_page', 'numerals', 'cover', 'solutions', 'mix', 'counts', 'custom', 'labels'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one object'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  for (const key of REQUIRED) {
    if (typeof doc[key] !== 'string' || doc[key].trim() === '') errors.push(`"${key}" is required and must be non-empty text`);
  }
  for (const key of ['$schema', 'subtitle', 'footer', 'theme', 'paper', 'lang', 'numerals']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const key of ['cover', 'solutions', 'mix']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'boolean') errors.push(`"${key}" must be true or false`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
  }
  if (doc.seed !== undefined && !(typeof doc.seed === 'string' ? doc.seed.trim() !== '' && charCount(doc.seed) <= 80 : Number.isFinite(doc.seed))) {
    errors.push('"seed" must be a number or up to 80 characters of text');
  }
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.paper === 'string' && !PAPER_IDS.includes(doc.paper)) errors.push(`"paper" is "${doc.paper}"; use one of: ${PAPER_IDS.join(', ')}`);
  if (typeof doc.numerals === 'string' && !NUMERAL_IDS.includes(doc.numerals)) errors.push(`"numerals" is "${doc.numerals}"; use one of: ${NUMERAL_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (doc.per_page !== undefined && !PER_PAGE.includes(doc.per_page)) errors.push(`"per_page" is ${JSON.stringify(doc.per_page)}; use one of: ${PER_PAGE.join(', ')}`);

  // counts: how many puzzles of each kind.
  let total = 0;
  if (doc.counts !== undefined) {
    if (!doc.counts || typeof doc.counts !== 'object' || Array.isArray(doc.counts)) {
      errors.push(`"counts" must list how many of each kind: ${KINDS.join(', ')}`);
    } else {
      for (const [kind, count] of Object.entries(doc.counts)) {
        if (!KINDS.includes(kind)) errors.push(`counts: unknown kind "${kind}" (use ${KINDS.join(', ')})`);
        else if (!Number.isInteger(count) || count < 0 || count > MAX_PER_KIND) errors.push(`counts.${kind} is ${JSON.stringify(count)}; use a whole number from 0 to ${MAX_PER_KIND}`);
        else total += count;
      }
    }
  }

  // custom: puzzles the user typed in. Each must have exactly one solution.
  const custom = doc.custom === undefined ? [] : customList(doc);
  if (doc.custom !== undefined && !Array.isArray(doc.custom) && typeof doc.custom !== 'string' && doc.custom !== null) {
    errors.push('"custom" must be a list of puzzle strings, or one block of text');
  } else if (custom.length > MAX_CUSTOM) {
    errors.push(`"custom" holds ${custom.length} puzzles; the limit is ${MAX_CUSTOM}`);
  } else {
    custom.forEach((text, i) => {
      const r = inspectCustom(text, i + 1);
      if (r.error) errors.push(r.error);
    });
  }
  total += custom.length;
  if (doc.counts === undefined && !custom.length) total = Object.values(countsFor(doc)).reduce((a, b) => a + b, 0);
  if (total > MAX_TOTAL) errors.push(`the book holds ${total} puzzles; the limit is ${MAX_TOTAL}`);
  if (total === 0 && !errors.length) errors.push('the book has no puzzles; set "counts" (for example easy: 2) or add "custom" puzzles');
  if (total > 60) warnings.push(`the book holds ${total} puzzles; making them takes a few seconds`);

  if (doc.labels !== undefined) {
    if (!doc.labels || typeof doc.labels !== 'object' || Array.isArray(doc.labels)) errors.push('"labels" must be a set of name: text lines');
    else {
      for (const [key, value] of Object.entries(doc.labels)) {
        if (!LABEL_KEYS.includes(key)) errors.push(`labels: unknown name "${key}" (allowed: ${LABEL_KEYS.join(', ')})`);
        else if (typeof value !== 'string') errors.push(`labels.${key} must be text`);
        else if (charCount(value) > MAX_LABEL) errors.push(`labels.${key} has ${charCount(value)} characters; the limit is ${MAX_LABEL}`);
      }
    }
  }
  return { errors, warnings };
}
