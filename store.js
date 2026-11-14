/* ASCII Garden — settings store shared by garden.js and ui.js */
(() => {
  'use strict';
  const AG = (window.AG = window.AG || {});
  const PREFIX = 'ascii-garden:';

  const store = {
    get(k, d) { try { const v = localStorage.getItem(PREFIX + k); return v === null ? d : JSON.parse(v); } catch (_) { return d; } },
    set(k, v) { try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (_) { /* storage unavailable */ } },
  };

  const POSITIONS = [
    'topLeft', 'topCentre', 'topRight',
    'middleLeft', 'middleCentre', 'middleRight',
    'bottomLeft', 'bottomCentre', 'bottomRight',
  ];

  // Per-widget display settings, same idea as Tabliss: position, size (px base), font, weight, colour.
  const display = (pos, order, size) => ({ pos, order, size, font: '', weight: 0, colour: '' });

  const DEFAULT_SPLASH = [
    'stay curious.',
    'one tab at a time.',
    "you've got this.",
    'drink some water.',
    'build something weird today.',
    "click anywhere. they don't bite.",
    'ship it.',
  ].join('\n');

  const DEFAULTS = {
    // animals
    density: 1, speed: 1, size: 1.2, trail: 1, sparkle: 0.12,
    flow: true, direction: 49, depth: 0.25,
    randomAnimal: true,
    focus: false,
    customCss: '',
    // widgets
    clock: {
      on: true, mode: 'digital', hour24: false, seconds: false, minutes: true, dayPeriod: true,
      date: true, label: '', timeZone: '', ...display('middleCentre', 0, 26),
    },
    greeting: { on: true, style: 'garden', ...display('middleCentre', 1, 19) },
    splash: { on: true, mode: 'random', text: DEFAULT_SPLASH, ...display('middleCentre', 2, 10) },
    search: { on: true, engine: 0, ...display('middleCentre', 3, 16) },
    links: {
      on: false, columns: 1, newTab: false,
      items: [
        { name: 'YouTube', url: 'https://www.youtube.com' },
        { name: 'Gmail', url: 'https://mail.google.com' },
        { name: 'GitHub', url: 'https://github.com' },
      ],
      ...display('topLeft', 4, 15),
    },
    todos: { on: false, items: [], ...display('topRight', 5, 15) },
    notes: { on: false, text: '', ...display('bottomLeft', 6, 15) },
  };

  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const clone = v => JSON.parse(JSON.stringify(v));

  // Merge stored values onto defaults, ignoring anything whose type no longer matches.
  function merge(def, src) {
    const out = clone(def);
    if (!isObj(src)) return out;
    for (const k of Object.keys(def)) {
      if (!(k in src)) continue;
      const d = def[k], s = src[k];
      if (isObj(d)) out[k] = merge(d, s);
      else if (Array.isArray(d)) { if (Array.isArray(s)) out[k] = clone(s); }
      else if (typeof d === typeof s) out[k] = s;
    }
    return out;
  }

  // "you've got this, {name}." -> "you've got this."   "{name}, ship it." -> "ship it."
  const stripName = s => String(s).replace(/\{name\}[ \t]*,[ \t]*/gi, '').replace(/,?[ \t]*\{name\}/gi, '');

  function load() {
    const raw = store.get('tweaks', {});
    const T = merge(DEFAULTS, raw);
    // carry over settings from the first version (flat clock / splash keys)
    if (raw && typeof raw.clock === 'boolean') {
      T.clock.on = raw.clock;
      if (typeof raw.hour24 === 'boolean') T.clock.hour24 = raw.hour24;
      if (typeof raw.seconds === 'boolean') T.clock.seconds = raw.seconds;
      if (typeof raw.date === 'boolean') T.clock.date = raw.date;
      if (typeof raw.greeting === 'boolean') T.greeting.on = raw.greeting;
      if (typeof raw.splash === 'boolean') T.splash.on = raw.splash;
      if (typeof raw.splashText === 'string') T.splash.text = raw.splashText;
    }
    const oldEngine = store.get('engine', null);
    if (typeof oldEngine === 'number' && !(isObj(raw.search) && 'engine' in raw.search)) T.search.engine = oldEngine;
    // names are gone: drop the stored one and any {name} placeholders in saved splash text
    try { localStorage.removeItem(PREFIX + 'name'); } catch (_) { /* storage unavailable */ }
    T.splash.text = stripName(T.splash.text);
    return T;
  }

  AG.store = store;
  AG.POSITIONS = POSITIONS;
  AG.DEFAULTS = DEFAULTS;
  AG.merge = merge;
  AG.clone = clone;
  AG.T = load();
  AG.save = () => store.set('tweaks', AG.T);
  AG.replaceSettings = next => {
    const fresh = merge(DEFAULTS, next);
    fresh.splash.text = stripName(fresh.splash.text);
    for (const k of Object.keys(AG.T)) delete AG.T[k];
    Object.assign(AG.T, fresh);
    AG.save();
  };
})();
