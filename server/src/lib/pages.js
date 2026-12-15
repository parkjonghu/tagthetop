// What each page shows, set in the admin under Pages and Ads (2026-12-15).
// Everything lives in the one 'home' settings row that every page already reads (GET /api/home),
// so a page draws its options at once from the copy it keeps. Unknown keys are dropped; every
// value is checked against its list or range and falls back to the default.

export const PAGE_DEFAULTS = {
  live: { on: true, rows: 5, which: 'all', phone: true },
  strip: { on: true },
  list: { firstTab: 'popular', slots: false },
  game: { rows: 10, when: true, flags: true, simBy: 'genre', simCount: 3, simHideEmpty: false, msgLen: 20, shareAfter: false, about: true, scoring: true, controls: true },
  hof: { top: 'both', games: true, countries: true, firstTab: 'games', list: 'all', order: 'newest', countryRows: 20, empty: true },
  shop: { hero: true, heroItems: ['avatar_champ', 'avatar_astro', 'avatar_ninja'], heroTitle: 'New avatars', order: 'skin,avatar,pack', firstTab: 'popular', packsSoon: true, newDays: 14 },
  record: { main: 'beat', ranking: true, history: true, views: true, tpls: true, preview: 'card' },
  ads: { code: '', video: true, videoLen: 30, firstFree: true, every: 1, noAdmins: true, noBuyers: false },
};
export const BANNER_PLACES = ['home', 'game', 'hof', 'shop', 'member'];
export const SLIDE_DEFAULTS = { tagOn: true, headOn: true, textOn: true, btnOn: true, pc: 'middle', phone: 'left', ink: 'dark' };

// Allowed values for the options that are not plain yes/no.
const CHOICES = {
  'live.rows': [5, 8, 10], 'live.which': ['all', 'first', 'top10'],
  'list.firstTab': ['popular', 'newest'],
  'game.rows': [10, 20, 50], 'game.simBy': ['genre', 'played', 'newest'], 'game.simCount': [3, 6], 
  'hof.top': ['first', 'live', 'both'], 'hof.firstTab': ['games', 'countries'], 'hof.list': ['all', 'champ'], 'hof.order': ['newest', 'reign', 'az'], 'hof.countryRows': [10, 20, 0],
  'shop.heroTitle': ['New avatars', 'New card templates', 'This week'], 'shop.order': ['skin,avatar,pack', 'avatar,skin,pack'], 'shop.firstTab': ['popular', 'new'],
  'record.main': ['beat', 'play'], 'record.preview': ['card', 'site'],
  'ads.videoLen': [15, 30],
};
const RANGES = { 'game.msgLen': [10, 40], 'shop.newDays': [0, 90], 'ads.every': [1, 10] };

const pick = (path, value, fallback) => {
  const list = CHOICES[path];
  if (list) {
    const hit = list.find((x) => String(x) === String(value));
    return hit === undefined ? fallback : hit;
  }
  const range = RANGES[path];
  if (range) {
    const n = Math.round(Number(value));
    return Number.isFinite(n) ? Math.min(range[1], Math.max(range[0], n)) : fallback;
  }
  if (typeof fallback === 'boolean') return typeof value === 'boolean' ? value : fallback;
  return fallback;
};

export function cleanPages(value) {
  const out = {};
  for (const [part, defs] of Object.entries(PAGE_DEFAULTS)) {
    const given = value && typeof value[part] === 'object' && value[part] ? value[part] : {};
    out[part] = {};
    for (const [key, fallback] of Object.entries(defs)) {
      const path = `${part}.${key}`;
      if (path === 'shop.heroItems') {
        const ids = Array.isArray(given.heroItems) ? given.heroItems : fallback;
        out[part][key] = [...new Set(ids.map(String).filter((id) => /^(avatar|skin|pack)_[a-z0-9_]{1,30}$/.test(id)))].slice(0, 3);
      } else if (path === 'ads.code') {
        out[part][key] = typeof given.code === 'string' ? given.code.slice(0, 4000) : '';
      } else {
        out[part][key] = pick(path, given[key], fallback);
      }
    }
  }
  return out;
}

export function cleanSlide(s) {
  const out = {};
  for (const [key, fallback] of Object.entries(SLIDE_DEFAULTS)) {
    if (key === 'pc') out.pc = ['top', 'middle', 'bottom'].includes(s.pc) ? s.pc : fallback;
    else if (key === 'phone') out.phone = ['left', 'center'].includes(s.phone) ? s.phone : fallback;
    else if (key === 'ink') out.ink = ['dark', 'light'].includes(s.ink) ? s.ink : fallback;
    else out[key] = typeof s[key] === 'boolean' ? s[key] : fallback;
  }
  return out;
}

export function cleanBanners(value) {
  const out = {};
  for (const place of BANNER_PLACES) {
    const b = value && value[place] && typeof value[place] === 'object' ? value[place] : {};
    const type = ['network', 'image', 'off'].includes(b.type) ? b.type : 'network';
    const href = String(b.href || '').trim();
    const day = (d) => (/^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) ? String(d) : '');
    out[place] = { type, img: String(b.img || '').startsWith('/api/images/') ? String(b.img) : '', href: /^https:\/\/[^\s"'<>]+$/.test(href) ? href : '', from: day(b.from), until: day(b.until), phone: typeof b.phone === 'boolean' ? b.phone : true };
  }
  return out;
}

// The saved page options with defaults filled in, for server code (message length, link previews).
export function pagesOf(home) {
  return cleanPages(home || {});
}
