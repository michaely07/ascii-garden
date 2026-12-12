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
    sky: true,
    scenery: true,
    lowPower: false,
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

  /* ------------------------------------------------------------------ *
   *  Sync. localStorage stays the fast copy every new tab starts from;  *
   *  each setting is also mirrored to chrome.storage.sync, so settings,  *
   *  todos and notes follow you to other computers on the same browser   *
   *  profile, and open new tabs update each other.                       *
   * ------------------------------------------------------------------ */
  const sync = (window.chrome && chrome.storage && chrome.storage.sync) || null;
  const LOCAL_ONLY = new Set(['focus', 'lowPower']); // these differ per computer
  const SYNC_PREFIX = 'T.';
  const CHUNK = 2000;       // chars per item, well under sync's 8 KB per-item limit
  const FLUSH_DELAY = 2500; // ms; keeps writes under sync's 120/minute and 1800/hour limits
  const synced = {};        // key -> JSON last written to / read from sync
  const chunkCount = {};    // key -> number of chunk items it last used (0 = stored whole)
  const dirty = new Set(store.get('syncDirty', [])); // changed here, not yet written to sync
  let flushTimer = 0;
  let pullTimer = 0;
  let ready = false;        // the first pull from sync has finished

  const syncKeys = () => Object.keys(DEFAULTS).filter(k => !LOCAL_ONLY.has(k));
  const persistDirty = () => store.set('syncDirty', [...dirty]);

  // one item per setting; a big one (long notes, many todos) is split into chunks
  function encode(k, json, entries, stale) {
    const key = SYNC_PREFIX + k;
    const prev = chunkCount[k] || 0;
    let n = 0;
    if (json.length <= CHUNK) entries[key] = json;
    else {
      n = Math.ceil(json.length / CHUNK);
      entries[key] = { chunks: n };
      for (let i = 0; i < n; i++) entries[`${key}#${i}`] = json.slice(i * CHUNK, (i + 1) * CHUNK);
    }
    for (let i = n; i < prev; i++) stale.push(`${key}#${i}`);
    chunkCount[k] = n;
  }

  function decodeAll(items) {
    const out = {};
    for (const k of syncKeys()) {
      const item = items[SYNC_PREFIX + k];
      try {
        let json;
        if (typeof item === 'string') { json = item; chunkCount[k] = 0; }
        else if (isObj(item) && typeof item.chunks === 'number') {
          const parts = [];
          for (let i = 0; i < item.chunks; i++) {
            const p = items[`${SYNC_PREFIX}${k}#${i}`];
            if (typeof p !== 'string') throw new Error('missing chunk');
            parts.push(p);
          }
          json = parts.join('');
          chunkCount[k] = item.chunks;
        } else continue;
        JSON.parse(json);
        out[k] = json;
      } catch (_) { /* half-written or damaged: skip it; it gets rewritten on the next change */ }
    }
    return out;
  }

  function flush() {
    clearTimeout(flushTimer);
    flushTimer = 0;
    if (!sync || !ready || !dirty.size) return;
    const keys = [...dirty];
    const entries = {}, stale = [];
    for (const k of keys) {
      const json = JSON.stringify(AG.T[k]);
      encode(k, json, entries, stale);
      synced[k] = json;
    }
    dirty.clear();
    persistDirty();
    sync.set(entries)
      .then(() => (stale.length ? sync.remove(stale) : null))
      .catch(err => {
        console.warn('ASCII Garden: couldn\'t sync settings (they are still saved on this computer).', err);
        for (const k of keys) { dirty.add(k); delete synced[k]; }
        persistDirty();
      });
  }

  // apply settings that changed on another computer or in another tab
  function applyRemote(remote) {
    const changed = [];
    for (const [k, json] of Object.entries(remote)) {
      if (dirty.has(k) || json === synced[k]) continue; // ours is newer, or it's our own write echoing back
      synced[k] = json;
      if (json === JSON.stringify(AG.T[k])) continue;
      AG.T[k] = merge({ [k]: DEFAULTS[k] }, { [k]: JSON.parse(json) })[k];
      changed.push(k);
    }
    if (changed.length) {
      AG.T.splash.text = stripName(AG.T.splash.text);
      store.set('tweaks', AG.T);
      if (AG.onRemoteSettings) AG.onRemoteSettings(changed);
    }
  }

  AG.syncAvailable = !!sync;
  AG.save = () => {
    store.set('tweaks', AG.T);
    if (!sync || !ready) return;
    for (const k of syncKeys()) if (JSON.stringify(AG.T[k]) !== synced[k]) dirty.add(k);
    if (!dirty.size) return;
    persistDirty();
    if (!flushTimer) flushTimer = setTimeout(flush, FLUSH_DELAY);
  };

  if (sync) {
    sync.get(null).then(items => {
      const remote = decodeAll(items);
      if (Object.keys(remote).length && !store.get('syncedBefore', false) && store.get('tweaks', null)) {
        // first sync on a computer that already had its own settings: keep a copy, just in case
        store.set('tweaksBeforeSync', store.get('tweaks', null));
      }
      applyRemote(remote);
      store.set('syncedBefore', true);
      ready = true;
      // upload anything sync doesn't have yet, plus changes made here that never got sent
      for (const k of syncKeys()) if (!(k in remote)) dirty.add(k);
      flush();
    }).catch(err => console.warn('ASCII Garden: couldn\'t read synced settings.', err));

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'sync' || !ready || !Object.keys(changes).some(k => k.startsWith(SYNC_PREFIX))) return;
      clearTimeout(pullTimer);
      pullTimer = setTimeout(() => sync.get(null).then(items => applyRemote(decodeAll(items))).catch(() => {}), 150);
    });
    // send pending changes before the tab goes away
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }

  AG.replaceSettings = next => {
    const fresh = merge(DEFAULTS, next);
    fresh.splash.text = stripName(fresh.splash.text);
    for (const k of Object.keys(AG.T)) delete AG.T[k];
    Object.assign(AG.T, fresh);
    AG.save();
  };
})();
