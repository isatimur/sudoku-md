// Digit styles. The puzzle uses the digits 1 to 9; this file only changes how they look.

export const NUMERALS = {
  latin: '0123456789',
  'arabic-indic': '٠١٢٣٤٥٦٧٨٩',
  persian: '۰۱۲۳۴۵۶۷۸۹',
  devanagari: '०१२३४५६७८९',
  kanji: '〇一二三四五六七八九',
};
export const NUMERAL_IDS = Object.keys(NUMERALS);
export const DEFAULT_NUMERALS = 'latin';

/** Write every ASCII digit in a value with the chosen numerals. */
export function num(value, style = DEFAULT_NUMERALS) {
  const set = NUMERALS[style] || NUMERALS.latin;
  return String(value).replace(/[0-9]/g, (d) => [...set][Number(d)]);
}

/** Roman numerals for 1 to 3999. Larger numbers stay as digits. */
export function roman(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) return String(n);
  const table = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of table) while (n >= v) (out += s, (n -= v));
  return out;
}
