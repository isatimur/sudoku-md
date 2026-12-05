// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import gazette from './gazette.mjs';
import zen from './zen.mjs';
import playground from './playground.mjs';
import folio from './folio.mjs';
import arcade from './arcade.mjs';

export const THEMES = Object.fromEntries([gazette, zen, playground, folio, arcade].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'gazette';
