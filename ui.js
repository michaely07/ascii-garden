/* ASCII Garden — widgets (Tabliss-style), settings panel, Tabliss import. */
(() => {
  'use strict';
  const AG = window.AG;
  const T = AG.T;
  const garden = AG.garden;

  const $ = id => document.getElementById(id);
  const h = (tag, props, ...kids) => {
    const el = document.createElement(tag);
    if (props) {
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k in el && typeof v !== 'string') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
    return el;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const save = () => AG.save();

  /* ================================================================== *
   *  Widgets                                                            *
   * ================================================================== */
  const WIDGETS = ['clock', 'greeting', 'splash', 'search', 'links', 'todos', 'notes'];
  const WIDGET_NAMES = {
    clock: 'Clock', greeting: 'Greeting', splash: 'Splash text', search: 'Search box',
    links: 'Quick links', todos: 'Todos', notes: 'Notes',
  };
  const slots = {};
  const slotsEl = $('slots');
  for (const pos of AG.POSITIONS) {
    slots[pos] = h('div', { class: `slot ${pos}` });
    slotsEl.append(slots[pos]);
  }

  const refs = {};          // live elements the clock / greeting tick updates
  let splashLine = '';

  function frame(cfg, cls, ...kids) {
    return h('div', {
      class: `widget ${cls}${cfg.weight ? ' weight-override' : ''}`,
      style: {
        fontSize: `${cfg.size}px`,
        fontFamily: cfg.font || '',
        fontWeight: cfg.weight ? String(cfg.weight) : '',
        color: cfg.colour || '',
      },
    }, ...kids);
  }

  /* ---------- clock ---------- */
  function buildClock(cfg) {
    refs.clock = {};
    let body;
    if (cfg.mode === 'analogue') {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('class', 'analogue');
      const add = (name, attrs) => {
        const el = document.createElementNS(NS, name);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        svg.append(el);
        return el;
      };
      add('circle', { cx: 50, cy: 50, r: 46, class: 'bezel' });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        add('circle', { cx: 50 + Math.sin(a) * 40, cy: 50 - Math.cos(a) * 40, r: i % 3 === 0 ? 1.6 : 0.9, class: 'tick' });
      }
      refs.clock.hour = add('line', { x1: 50, y1: 50, x2: 50, y2: 26, class: 'hours' });
      refs.clock.min = cfg.minutes ? add('line', { x1: 50, y1: 50, x2: 50, y2: 14, class: 'minutes' }) : null;
      refs.clock.sec = cfg.seconds ? add('line', { x1: 50, y1: 56, x2: 50, y2: 10, class: 'seconds' }) : null;
      add('circle', { cx: 50, cy: 50, r: 2.2, class: 'pin' });
      body = svg;
    } else {
      refs.clock.hm = h('span');
      refs.clock.s = h('span', { class: 'sec' });
      refs.clock.ap = h('span', { class: 'ampm' });
      body = h('h1', { class: 'time' }, refs.clock.hm, refs.clock.s, refs.clock.ap);
    }
    refs.clock.date = cfg.date ? h('div', { class: 'date' }) : null;
    const label = cfg.label ? h('h2', { class: 'clock-label' }, cfg.label) : null;
    return frame(cfg, 'clock-widget', body, label, refs.clock.date);
  }

  function timeParts(tz) {
    const now = new Date();
    const opts = { hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' };
    if (tz) opts.timeZone = tz;
    let parts;
    try { parts = new Intl.DateTimeFormat('en-US', opts).formatToParts(now); }
    catch (_) { delete opts.timeZone; parts = new Intl.DateTimeFormat('en-US', opts).formatToParts(now); }
    const get = t => parseInt((parts.find(p => p.type === t) || {}).value || '0', 10);
    return { now, h: get('hour') % 24, m: get('minute'), s: get('second') };
  }

  function tickClock() {
    const cfg = T.clock;
    const r = refs.clock;
    if (!cfg.on || !r) return;
    const { now, h: hh, m, s } = timeParts(cfg.timeZone);
    if (cfg.mode === 'analogue') {
      const rot = (el, deg) => el && el.setAttribute('transform', `rotate(${deg} 50 50)`);
      rot(r.hour, (hh % 12) * 30 + m * 0.5);
      rot(r.min, m * 6 + s * 0.1);
      rot(r.sec, s * 6);
    } else {
      const mm = String(m).padStart(2, '0');
      if (cfg.hour24) {
        r.hm.textContent = cfg.minutes ? `${String(hh).padStart(2, '0')}:${mm}` : String(hh).padStart(2, '0');
        r.ap.textContent = '';
      } else {
        const h12 = hh % 12 || 12;
        r.hm.textContent = cfg.minutes ? `${h12}:${mm}` : String(h12);
        r.ap.textContent = cfg.dayPeriod ? (hh >= 12 ? 'PM' : 'AM') : '';
      }
      r.s.textContent = cfg.seconds ? String(s).padStart(2, '0') : '';
    }
    if (r.date) {
      const o = { weekday: 'long', month: 'long', day: 'numeric' };
      if (cfg.timeZone) o.timeZone = cfg.timeZone;
      try { r.date.textContent = now.toLocaleDateString([], o); }
      catch (_) { r.date.textContent = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }); }
    }
  }

  /* ---------- greeting ---------- */
  function greetingFor(hour) {
    if (T.greeting.style === 'tabliss') {
      return hour <= 2 ? 'Sleep well' : hour <= 5 ? 'Rise and shine' : hour <= 9 ? 'Good morning' :
        hour <= 13 ? 'Hello' : hour <= 17 ? 'Good afternoon' : hour <= 21 ? 'Good evening' : 'Good night';
    }
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 22) return 'Good evening';
    return 'Still up?';
  }

  function buildGreeting(cfg) {
    refs.greeting = h('h2');
    return frame(cfg, 'greeting-widget', refs.greeting);
  }

  function tickGreeting() {
    const el = refs.greeting;
    if (!T.greeting.on || !el) return;
    const word = greetingFor(timeParts(T.clock.timeZone).h);
    if (el.textContent !== word) el.textContent = word;
  }

  /* ---------- splash text (Tabliss "Message") ---------- */
  const splashLines = () => String(T.splash.text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  function pickSplash() {
    const lines = splashLines();
    if (!lines.length) { splashLine = ''; return; }
    let next = lines[(Math.random() * lines.length) | 0];
    for (let i = 0; i < 10 && lines.length > 1 && next === splashLine; i++) next = lines[(Math.random() * lines.length) | 0];
    splashLine = next;
  }
  function splashContent() {
    return T.splash.mode === 'random' ? splashLine : String(T.splash.text || '');
  }
  function buildSplash(cfg) {
    const el = h('h3', {
      class: `splash${cfg.mode === 'random' ? ' ui clickable' : ''}`,
      title: cfg.mode === 'random' ? 'Click for another one' : null,
      onclick: () => { if (T.splash.mode === 'random') { pickSplash(); renderSplashText(); } },
    });
    refs.splash = el;
    const w = frame(cfg, 'splash-widget', el);
    renderSplashText();
    return w;
  }
  function renderSplashText() {
    if (!refs.splash) return;
    refs.splash.textContent = splashContent();
  }

  /* ---------- search ---------- */
  const ENGINES = [
    { name: 'Google', url: 'https://www.google.com/search?q=' },
    { name: 'ChatGPT', url: 'https://chatgpt.com/?q=', ai: true },
    { name: 'Claude', url: 'https://claude.ai/new?q=', ai: true },
    { name: 'Perplexity', url: 'https://www.perplexity.ai/search?q=', ai: true },
    { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
    { name: 'Bing', url: 'https://www.bing.com/search?q=' },
    { name: 'Gemini', url: 'https://gemini.google.com/app?q=', ai: true }, // appended so saved choices keep their index
  ];
  // order shown in the engine menu and the settings dropdown
  const ENGINE_ORDER = ['Google', 'ChatGPT', 'Claude', 'Gemini', 'Perplexity', 'DuckDuckGo', 'Bing']
    .map(n => ENGINES.findIndex(e => e.name === n));
  const engineAt = i => ENGINES[clamp(i | 0, 0, ENGINES.length - 1)];
  const placeholderFor = e => (e.ai ? `Ask ${e.name} anything…` : `Search ${e.name} or type a URL`);

  // switch engine in place (no re-render, so the typed text and focus stay put)
  function setEngine(i) {
    T.search.engine = i;
    save();
    const r = refs.search;
    if (!r) return;
    const e = engineAt(i);
    r.input.placeholder = placeholderFor(e);
    r.label.textContent = e.name;
    r.chip.title = `Searching with ${e.name}. Press Tab in the box to switch.`;
    for (const opt of r.menu.children) opt.setAttribute('aria-selected', String(Number(opt.dataset.engine) === i));
    r.chip.classList.remove('bump');
    void r.chip.offsetWidth; // restart the animation
    r.chip.classList.add('bump');
  }
  function stepEngine(dir) {
    const at = ENGINE_ORDER.indexOf(T.search.engine | 0);
    setEngine(ENGINE_ORDER[(at + dir + ENGINE_ORDER.length) % ENGINE_ORDER.length]);
  }

  function openEngineMenu(open) {
    const r = refs.search;
    if (!r) return;
    if (open) {
      // open upwards when there isn't room below (e.g. search placed in a bottom slot)
      const rect = r.chip.getBoundingClientRect();
      r.menu.classList.toggle('up', rect.bottom + 270 > window.innerHeight);
    }
    r.menu.hidden = !open;
    r.chip.setAttribute('aria-expanded', String(open));
    if (open) {
      const sel = r.menu.querySelector('[aria-selected="true"]') || r.menu.firstChild;
      sel.focus();
    }
  }

  function buildSearch(cfg) {
    const eng = engineAt(cfg.engine);
    const input = h('input', {
      id: 'q', type: 'text', autocomplete: 'off', spellcheck: 'false',
      placeholder: placeholderFor(eng),
      'aria-label': 'Search or type a URL',
      onkeydown: ev => {
        if (ev.key === 'Tab' && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
          ev.preventDefault();
          stepEngine(ev.shiftKey ? -1 : 1);
        } else if (ev.key === 'Escape') input.blur();
      },
    });
    const label = h('span', null, eng.name);
    const chip = h('button', {
      type: 'button', class: 'chip engine-chip', 'aria-haspopup': 'listbox', 'aria-expanded': 'false',
      title: `Searching with ${eng.name}. Press Tab in the box to switch.`,
      onclick: () => openEngineMenu(menu.hidden),
    }, label, svgIcon('M7 10l5 5 5-5', 'chev'));
    const pick = i => { setEngine(i); openEngineMenu(false); input.focus(); };
    const menu = h('div', {
      class: 'engine-menu', role: 'listbox', 'aria-label': 'Search with', hidden: true,
      onkeydown: ev => {
        const opts = [...menu.children];
        const at = opts.indexOf(document.activeElement);
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          opts[(at + (ev.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length].focus();
        } else if (ev.key === 'Escape' || ev.key === 'Tab') {
          ev.preventDefault();
          ev.stopPropagation();
          openEngineMenu(false);
          chip.focus();
        }
      },
    }, ENGINE_ORDER.map(i => h('button', {
      type: 'button', role: 'option', class: 'engine-opt', 'data-engine': String(i),
      'aria-selected': String(i === (cfg.engine | 0)),
      onclick: () => pick(i),
    }, ENGINES[i].name, h('small', null, ENGINES[i].ai ? 'ask' : 'search'))));
    refs.search = { input, label, chip, menu };
    const form = h('form', {
      class: 'search ui', autocomplete: 'off',
      onsubmit: ev => {
        ev.preventDefault();
        const text = input.value.trim();
        if (!text) { input.focus(); return; }
        const looksLikeUrl = !/\s/.test(text) && /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i.test(text);
        window.location.href = looksLikeUrl
          ? (/^https?:\/\//i.test(text) ? text : 'https://' + text)
          : engineAt(T.search.engine).url + encodeURIComponent(text);
      },
    },
      h('div', { class: 'search-row' },
        svgIcon('M11 4.5a6.5 6.5 0 1 1 0 13a6.5 6.5 0 0 1 0-13zM20 20l-4.2-4.2', 'search-icon'),
        input),
      h('div', { class: 'search-meta' },
        h('div', { class: 'engine-picker' }, chip, menu),
        h('button', { type: 'submit', class: 'send', 'aria-label': 'Search' }, svgIcon('M12 19V5M6 11l6-6 6 6'))),
    );
    return frame(cfg, 'search-widget', form);
  }

  function svgIcon(d, cls) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    if (cls) svg.setAttribute('class', cls);
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    svg.append(p);
    return svg;
  }

  /* ---------- quick links ---------- */
  function hostOf(url) { try { return new URL(url).hostname; } catch (_) { return ''; } }
  function normaliseUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : 'https://' + u;
  }
  function buildLinks(cfg) {
    const items = cfg.items.filter(l => l.url);
    const list = h('div', { class: 'links ui', style: { gridTemplateColumns: `repeat(${clamp(cfg.columns | 0, 1, 6)}, auto)` } },
      items.map(l => {
        const url = normaliseUrl(l.url);
        const host = hostOf(url);
        const icon = host ? h('img', { src: `https://icons.duckduckgo.com/ip3/${host}.ico`, alt: '', onerror: ev => ev.target.remove() }) : null;
        return h('a', { href: url, target: cfg.newTab ? '_blank' : null, rel: cfg.newTab ? 'noopener noreferrer' : null },
          icon, h('span', null, l.name || host || url));
      }));
    return frame(cfg, 'links-widget', list);
  }

  /* ---------- todos ---------- */
  let focusTodoInput = false;
  function buildTodos(cfg) {
    const list = h('ul', { class: 'todo-list' },
      cfg.items.map((it, i) => h('li', { class: it.done ? 'done' : '' },
        h('button', {
          type: 'button', class: 'todo-check', 'aria-label': it.done ? 'Mark not done' : 'Mark done',
          onmousedown: ev => { ev.preventDefault(); it.done = !it.done; save(); renderWidgets(); },
        }, it.done ? '●' : '○'),
        h('span', {
          class: 'todo-text', contenteditable: 'true', spellcheck: 'false',
          onkeydown: ev => { if (ev.key === 'Enter') { ev.preventDefault(); ev.target.blur(); } },
          onblur: ev => {
            const v = ev.target.textContent.trim();
            if (v) it.text = v; else cfg.items.splice(i, 1);
            save(); renderWidgets();
          },
        }, it.text),
        h('button', {
          type: 'button', class: 'todo-del', 'aria-label': 'Delete',
          onmousedown: ev => { ev.preventDefault(); cfg.items.splice(i, 1); save(); renderWidgets(); },
        }, '×'))));
    const add = h('input', {
      id: 'todoInput', class: 'todo-add', type: 'text', placeholder: '+ add a todo (T)',
      onkeydown: ev => {
        if (ev.key === 'Enter' && ev.target.value.trim()) {
          cfg.items.push({ text: ev.target.value.trim(), done: false });
          save();
          focusTodoInput = true;
          renderWidgets();
        } else if (ev.key === 'Escape') ev.target.blur();
      },
    });
    return frame(cfg, 'todos-widget', h('div', { class: 'todos panel ui' }, list, add));
  }

  /* ---------- notes ---------- */
  function buildNotes(cfg) {
    let timer = 0;
    const ta = h('textarea', {
      class: 'notes-text', placeholder: 'Jot something down…', spellcheck: 'false', rows: 4,
      oninput: ev => {
        cfg.text = ev.target.value;
        clearTimeout(timer);
        timer = setTimeout(save, 300);
        autosize(ev.target);
      },
    });
    ta.value = cfg.text;
    requestAnimationFrame(() => autosize(ta));
    return frame(cfg, 'notes-widget', h('div', { class: 'notes panel ui' }, ta));
  }
  function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, window.innerHeight * 0.4) + 'px'; }

  /* ---------- layout ---------- */
  const BUILDERS = {
    clock: buildClock, greeting: buildGreeting, splash: buildSplash, search: buildSearch,
    links: buildLinks, todos: buildTodos, notes: buildNotes,
  };

  function renderWidgets() {
    const active = document.activeElement;
    const keepSearch = active && active.id === 'q' ? active.value : null;
    for (const pos of AG.POSITIONS) slots[pos].textContent = '';
    for (const k of Object.keys(refs)) delete refs[k];
    const list = WIDGETS.filter(k => T[k].on).sort((a, b) => T[a].order - T[b].order);
    for (const k of list) {
      const pos = AG.POSITIONS.includes(T[k].pos) ? T[k].pos : 'middleCentre';
      slots[pos].append(BUILDERS[k](T[k]));
    }
    document.body.classList.toggle('focus', T.focus);
    tickClock();
    tickGreeting();
    if (keepSearch !== null && $('q')) { $('q').value = keepSearch; $('q').focus(); }
    if (focusTodoInput && $('todoInput')) { $('todoInput').focus(); focusTodoInput = false; }
    applyCustomCss();
    garden.refreshObstacles();
  }

  // settings changed on another computer or in another tab (via sync)
  AG.onRemoteSettings = keys => {
    const a = document.activeElement;
    // don't yank a todo / note out from under someone typing in it; it catches up on the next render
    const typingInWidget = a && a.id !== 'q' && a.closest && a.closest('.slots') &&
      (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable);
    if (keys.includes('density')) garden.syncCount();
    if (keys.includes('splash') && T.splash.mode === 'random' && !splashLines().includes(splashLine)) pickSplash();
    updateSky();
    if (keys.includes('scenery')) AG.scenery.refresh();
    if (!typingInWidget) renderWidgets();
    if (!panel.hidden && !panel.contains(a)) refreshPanel();
  };

  // close the engine menu when clicking anywhere else
  document.addEventListener('pointerdown', ev => {
    const r = refs.search;
    if (r && !r.menu.hidden && !ev.target.closest('.engine-picker')) openEngineMenu(false);
  });

  function applyCustomCss() { $('customCss').textContent = T.customCss || ''; }

  /* ================================================================== *
   *  Sky: the background follows the time of day (your local time)      *
   * ================================================================== */
  // [hour, background rgb, glow rgba, grid-line alpha]
  const SKY = [
    [0, [6, 8, 17], [45, 60, 130, 0.13], 0.026],     // night: deep navy, moonlit
    [4.5, [6, 8, 17], [45, 60, 130, 0.13], 0.026],
    [6, [15, 11, 21], [200, 95, 130, 0.17], 0.032],  // dawn: rose
    [7.5, [12, 12, 18], [235, 160, 95, 0.09], 0.036],
    [10, [11, 12, 17], [0, 0, 0, 0], 0.04],          // day: the original neutral
    [16, [11, 12, 17], [0, 0, 0, 0], 0.04],
    [18, [17, 12, 12], [235, 125, 55, 0.18], 0.036], // dusk: amber
    [19.5, [14, 10, 19], [160, 75, 150, 0.14], 0.032], // plum
    [21.5, [7, 9, 18], [45, 60, 130, 0.13], 0.028],
    [24, [6, 8, 17], [45, 60, 130, 0.13], 0.026],
  ];
  const DEFAULT_SKY = { bg: '#0b0c11', glow: 'rgba(0, 0, 0, 0)', line: 'rgba(255, 255, 255, 0.04)' };

  function skyAt(hour) {
    let i = 0;
    while (i < SKY.length - 2 && hour >= SKY[i + 1][0]) i++;
    const [h0, b0, g0, l0] = SKY[i], [h1, b1, g1, l1] = SKY[i + 1];
    const f = clamp((hour - h0) / (h1 - h0), 0, 1);
    const mix = (a, b) => a + (b - a) * f;
    const bg = b0.map((v, k) => Math.round(mix(v, b1[k])));
    // blend glow colours; when one end has no glow, keep the other's colour and just fade it
    const glowA = mix(g0[3], g1[3]);
    const rgb = !g0[3] ? g1 : !g1[3] ? g0 : g0.map((v, k) => mix(v, g1[k]));
    return {
      bg: `rgb(${bg.join(', ')})`,
      glow: `rgba(${rgb.slice(0, 3).map(Math.round).join(', ')}, ${glowA.toFixed(3)})`,
      line: `rgba(255, 255, 255, ${mix(l0, l1).toFixed(3)})`,
    };
  }

  function updateSky() {
    const now = new Date();
    const s = T.sky ? skyAt(now.getHours() + now.getMinutes() / 60) : DEFAULT_SKY;
    const root = document.documentElement.style;
    root.setProperty('--bg', s.bg);
    root.setProperty('--glow', s.glow);
    root.setProperty('--line', s.line);
    root.background = s.bg; // the inline first-paint colour in newtab.html
  }

  /* ================================================================== *
   *  Animal picker                                                      *
   * ================================================================== */
  const picker = $('picker');
  function renderPicker() {
    picker.textContent = '';
    garden.SPECIES.forEach((sp, i) => {
      picker.append(h('button', {
        type: 'button', title: `${sp.label} (${i + 1})`,
        class: sp === garden.current ? 'active' : '',
        onclick: () => garden.setSpecies(sp.id),
      },
        h('span', { class: 'dot', style: { background: sp.swatch, color: sp.swatch } }),
        h('span', { class: 'label' }, sp.label)));
    });
  }
  AG.onSpecies = renderPicker;

  /* ================================================================== *
   *  Settings panel                                                     *
   * ================================================================== */
  const panel = $('tweaks');
  const body = $('tweaksBody');
  const openSections = new Set(AG.store.get('openSections', ['Animals']));
  let statusEl = null;

  const fmt = (v, step) => (step >= 1 ? String(Math.round(v)) : Number(v).toFixed(2));

  function section(title, ...content) {
    const d = h('details', { open: openSections.has(title) },
      h('summary', null, title), h('div', { class: 'sec-body' }, ...content));
    d.addEventListener('toggle', () => {
      if (d.open) openSections.add(title); else openSections.delete(title);
      AG.store.set('openSections', [...openSections]);
    });
    return d;
  }
  const changed = (rerender = true) => { save(); if (rerender) renderWidgets(); };

  function toggle(obj, key, label, after) {
    const cb = h('input', { type: 'checkbox', checked: !!obj[key],
      onchange: () => { obj[key] = cb.checked; changed(); if (after) after(); } });
    return h('label', { class: 'row toggle' }, h('span', null, label), cb);
  }
  function range(obj, key, label, min, max, step, onlive) {
    const out = h('output', null, fmt(obj[key], step));
    const r = h('input', { type: 'range', min, max, step, value: obj[key],
      oninput: () => { obj[key] = parseFloat(r.value); out.textContent = fmt(obj[key], step); if (onlive) onlive(); changed(!onlive); } });
    return h('label', { class: 'row slider' }, h('span', null, label), out, r);
  }
  function select(obj, key, label, options, numeric) {
    const s = h('select', { onchange: () => { obj[key] = numeric ? Number(s.value) : s.value; changed(); refreshPanel(); } },
      options.map(([v, t]) => h('option', { value: String(v), selected: String(obj[key]) === String(v) }, t)));
    return h('label', { class: 'row' }, h('span', null, label), s);
  }
  function text(obj, key, label, placeholder, opts = {}) {
    const i = h('input', { type: 'text', value: obj[key] || '', placeholder: placeholder || '', list: opts.list || null,
      onchange: () => { obj[key] = i.value.trim(); changed(); } });
    return h('label', { class: 'row stack' }, h('span', null, label), i);
  }
  function area(obj, key, label, rows, opts = {}) {
    const ta = h('textarea', { rows, spellcheck: 'false', class: opts.mono ? 'mono' : '',
      oninput: () => { obj[key] = ta.value; save(); if (opts.live) opts.live(); } });
    ta.value = obj[key] || '';
    return h('label', { class: 'row stack' }, h('span', null, label), ta, opts.note ? h('p', { class: 'note' }, opts.note) : null);
  }

  function displayControls(cfg) {
    const grid = h('div', { class: 'pos-grid' },
      AG.POSITIONS.map(p => h('button', {
        type: 'button', class: cfg.pos === p ? 'on' : '', title: p.replace(/([A-Z])/g, ' $1').toLowerCase(),
        onclick: () => { cfg.pos = p; changed(); refreshPanel(); },
      })));
    const colour = h('input', { type: 'color', value: cfg.colour || '#ffffff',
      oninput: () => { cfg.colour = colour.value; changed(); } });
    const clearColour = h('button', { type: 'button', class: 'mini', onclick: () => { cfg.colour = ''; changed(); refreshPanel(); } }, 'default');
    return h('div', { class: 'display' },
      h('div', { class: 'row' }, h('span', null, 'Position'), grid),
      range(cfg, 'size', 'Size', 2, 100, 1),
      text(cfg, 'font', 'Font', 'Default (e.g. Georgia, Space Mono)'),
      select(cfg, 'weight', 'Weight', [[0, 'Default'], [100, 'Thin'], [300, 'Light'], [400, 'Regular'], [500, 'Medium'], [700, 'Bold'], [900, 'Black']], true),
      h('div', { class: 'row' }, h('span', null, 'Colour'), h('span', { class: 'inline' }, colour, clearColour)),
      h('div', { class: 'row order' }, h('span', null, 'Order'),
        h('span', { class: 'inline' },
          h('button', { type: 'button', class: 'mini', onclick: () => moveWidget(cfg, -1) }, '↑ up'),
          h('button', { type: 'button', class: 'mini', onclick: () => moveWidget(cfg, 1) }, '↓ down'))),
    );
  }

  function moveWidget(cfg, dir) {
    const list = WIDGETS.slice().sort((a, b) => T[a].order - T[b].order);
    const i = list.findIndex(k => T[k] === cfg);
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((k, n) => { T[k].order = n; });
    changed();
  }

  function widgetSection(key, ...specific) {
    const cfg = T[key];
    return section(WIDGET_NAMES[key],
      toggle(cfg, 'on', 'Show', refreshPanel),
      ...(cfg.on ? [...specific, h('h4', null, 'Display'), displayControls(cfg)] : []));
  }

  let tzList = null;
  function timeZoneList() {
    if (tzList) return tzList;
    let zones = [];
    try { zones = Intl.supportedValuesOf('timeZone'); } catch (_) { /* older browsers */ }
    tzList = h('datalist', { id: 'tzList' }, zones.map(z => h('option', { value: z })));
    document.body.append(tzList);
    return tzList;
  }

  function linksEditor() {
    const cfg = T.links;
    const rows = cfg.items.map((l, i) => h('div', { class: 'link-row' },
      h('input', { type: 'text', value: l.name || '', placeholder: 'Name', onchange: ev => { l.name = ev.target.value.trim(); changed(); } }),
      h('input', { type: 'text', value: l.url || '', placeholder: 'https://…', onchange: ev => { l.url = ev.target.value.trim(); changed(); } }),
      h('button', { type: 'button', class: 'mini', title: 'Remove', onclick: () => { cfg.items.splice(i, 1); changed(); refreshPanel(); } }, '×')));
    return h('div', { class: 'links-editor' }, rows,
      h('button', { type: 'button', class: 'mini', onclick: () => { cfg.items.push({ name: '', url: '' }); save(); refreshPanel(); } }, '+ Add link'));
  }

  function lowPowerToggle() {
    const cb = h('input', { type: 'checkbox', checked: garden.lowPower,
      onchange: () => { garden.setLowPower(cb.checked); save(); refreshPanel(); } });
    return h('div', null,
      h('label', { class: 'row toggle' }, h('span', null, 'Low power (30 fps, fewer animals)'), cb),
      garden.autoLow && !T.lowPower
        ? h('p', { class: 'note' }, 'Switched on automatically because the animation was running slowly on this computer. Untick to always use full quality here.')
        : null);
  }
  AG.onAutoLowPower = () => { if (!panel.hidden) refreshPanel(); };

  function buildPanel() {
    body.textContent = '';
    const c = T.clock;

    body.append(
      section('Animals',
        range(T, 'density', 'Density', 0.3, 2.5, 0.05, () => garden.syncCount()),
        range(T, 'speed', 'Speed', 0.2, 2.5, 0.05, () => {}),
        range(T, 'size', 'Size', 0.5, 2.2, 0.05, () => {}),
        range(T, 'depth', 'Farthest depth', 0.1, 1, 0.01, () => {}),
        range(T, 'trail', 'Trail', 0, 2.5, 0.05, () => {}),
        range(T, 'sparkle', 'Sparkle', 0, 1, 0.01, () => {}),
        toggle(T, 'randomAnimal', 'Random animal on every new tab'),
        toggle(T, 'flow', 'Corner to corner'),
        range(T, 'direction', 'Direction (°)', 0, 359, 1, () => {}),
        toggle(T, 'focus', 'Focus mode (hide widgets)'),
        toggle(T, 'sky', 'Sky follows the time of day', updateSky),
        toggle(T, 'scenery', 'Colour and scenery for each animal', () => AG.scenery.refresh()),
        lowPowerToggle(),
        h('p', { class: 'note' }, 'Hold the cursor still and something comes to look. Double-click to drop food.'),
      ),
      widgetSection('clock',
        select(c, 'mode', 'Style', [['digital', 'Digital'], ['analogue', 'Analogue']]),
        c.mode === 'digital' ? toggle(c, 'hour24', '24-hour time', refreshPanel) : null,
        c.mode === 'digital' && !c.hour24 ? toggle(c, 'dayPeriod', 'Show AM / PM') : null,
        toggle(c, 'minutes', 'Show minutes'),
        toggle(c, 'seconds', 'Show seconds'),
        toggle(c, 'date', 'Show date'),
        text(c, 'label', 'Label under the time', 'Optional, e.g. Toronto'),
        text(c, 'timeZone', 'Time zone', 'Local time (or e.g. Asia/Tokyo)', { list: timeZoneList().id }),
      ),
      widgetSection('greeting',
        select(T.greeting, 'style', 'Phrasing', [['garden', 'Garden (Good morning … Still up?)'], ['tabliss', 'Tabliss (Rise and shine / Hello …)']]),
      ),
      widgetSection('splash',
        select(T.splash, 'mode', 'Show', [['random', 'One random line per new tab'], ['all', 'All of it, as written (like Tabliss)']]),
        area(T.splash, 'text', T.splash.mode === 'random' ? 'Lines (one per line)' : 'Message', 6, {
          live: () => { if (T.splash.mode === 'random' && !splashLines().includes(splashLine)) pickSplash(); renderSplashText(); },
          note: T.splash.mode === 'random' ? 'Click the text on the page to shuffle.' : null,
        }),
      ),
      widgetSection('search',
        select(T.search, 'engine', 'Search with', ENGINE_ORDER.map(i => [i, ENGINES[i].name]), true),
        h('p', { class: 'note' }, 'Press Tab in the search box to switch engines.'),
      ),
      widgetSection('links',
        range(T.links, 'columns', 'Columns', 1, 6, 1),
        toggle(T.links, 'newTab', 'Open links in a new tab'),
        linksEditor(),
      ),
      widgetSection('todos',
        h('p', { class: 'note' }, 'Press T anywhere to add one. Click a todo to edit it.'),
        T.todos.items.some(i => i.done) ? h('button', { type: 'button', class: 'mini',
          onclick: () => { T.todos.items = T.todos.items.filter(i => !i.done); changed(); refreshPanel(); } }, 'Clear finished') : null,
      ),
      widgetSection('notes',
        h('p', { class: 'note' }, 'Type straight into the note on the page. It saves as you go.'),
      ),
      section('Custom CSS',
        area(T, 'customCss', 'CSS snippet', 5, { mono: true, live: applyCustomCss,
          note: 'Advanced: style anything on the page, e.g. .greeting-widget h2 { letter-spacing: .1em }' }),
      ),
      section('Import & export',
        AG.syncAvailable ? h('p', { class: 'note' }, 'Settings, todos and notes sync on their own to other computers signed in to this browser profile (with sync on). Export is for moving them anywhere else.') : null,
        h('p', { class: 'note' }, 'Bring your Tabliss setup over: in Tabliss open Settings, click "export" at the bottom, then import that tabliss.json here.'),
        h('div', { class: 'inline wrap' },
          h('button', { type: 'button', class: 'mini primary', onclick: () => pickFile(importTabliss) }, 'Import Tabliss settings'),
          h('button', { type: 'button', class: 'mini', onclick: exportOurs }, 'Export ASCII Garden'),
          h('button', { type: 'button', class: 'mini', onclick: () => pickFile(importOurs) }, 'Import ASCII Garden')),
        statusEl = h('p', { class: 'status', role: 'status' }),
      ),
    );
  }

  function refreshPanel() {
    const scroll = panel.scrollTop;
    buildPanel();
    panel.scrollTop = scroll;
  }

  $('tweaksBtn').addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) refreshPanel();
  });
  $('tweaksClose').addEventListener('click', () => { panel.hidden = true; });
  $('tweaksReset').addEventListener('click', () => {
    if (!window.confirm('Reset every setting back to the defaults? Your todos and notes are kept.')) return;
    const keep = { todos: T.todos.items, notes: T.notes.text };
    AG.replaceSettings({});
    T.todos.items = keep.todos;
    T.notes.text = keep.notes;
    save();
    garden.syncCount();
    updateSky();
    AG.scenery.refresh();
    pickSplash();
    renderWidgets();
    refreshPanel();
  });

  /* ================================================================== *
   *  Import / export                                                    *
   * ================================================================== */
  function pickFile(handler) {
    const input = h('input', { type: 'file', accept: '.json,application/json', style: { display: 'none' } });
    input.addEventListener('change', () => {
      const f = input.files && input.files[0];
      input.remove();
      if (!f) return;
      f.text().then(txt => {
        let data;
        try { data = JSON.parse(txt); } catch (e) { setStatus(`That file isn't valid JSON (${e.message}).`, true); return; }
        handler(data);
      });
    });
    document.body.append(input);
    input.click();
  }

  function setStatus(msg, bad) {
    if (!statusEl || !statusEl.isConnected) { refreshPanel(); }
    statusEl.textContent = msg;
    statusEl.classList.toggle('bad', !!bad);
  }

  const TABLISS_POS = new Set(AG.POSITIONS);
  function tablissDisplay(target, disp) {
    if (!disp) return;
    if (TABLISS_POS.has(disp.position)) target.pos = disp.position;
    target.size = typeof disp.fontSize === 'number' ? disp.fontSize : 24; // Tabliss default size
    target.font = typeof disp.fontFamily === 'string' ? disp.fontFamily : '';
    target.weight = typeof disp.fontWeight === 'number' ? disp.fontWeight : 0;
    target.colour = typeof disp.colour === 'string' ? disp.colour : '';
  }

  function importTabliss(json) {
    if (!json || typeof json !== 'object' || !Object.keys(json).some(k => k.startsWith('widget/'))) {
      setStatus("This doesn't look like a Tabliss export (no widgets found). In Tabliss: Settings → \"export\".", true);
      return;
    }
    const widgets = Object.entries(json)
      .filter(([k, v]) => k.startsWith('widget/') && v && typeof v === 'object' && v.key)
      .map(([, v]) => v)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    const dataOf = w => json[`data/${w.id}`] || {};
    const imported = [];
    const skipped = new Set();
    const seen = new Set();
    const messages = [];
    let order = 0;
    const place = (key, w) => { T[key].on = true; T[key].order = order++; tablissDisplay(T[key], w.display); };

    // anything not in their Tabliss gets switched off, to match it
    for (const k of ['clock', 'greeting', 'splash', 'links', 'todos', 'notes']) T[k].on = false;

    for (const w of widgets) {
      const d = dataOf(w);
      switch (w.key) {
        case 'widget/time': {
          if (seen.has('clock')) { skipped.add('extra Time widgets'); break; }
          seen.add('clock');
          place('clock', w);
          const c = T.clock;
          c.mode = d.mode === 'analogue' ? 'analogue' : 'digital';
          c.hour24 = d.hour12 !== true; // Tabliss defaults to 24-hour
          c.seconds = !!d.showSeconds;
          c.minutes = d.showMinutes !== false;
          c.dayPeriod = d.showDayPeriod !== false;
          c.date = !!d.showDate;
          c.label = typeof d.name === 'string' ? d.name : '';
          c.timeZone = typeof d.timeZone === 'string' ? d.timeZone : (typeof json.timeZone === 'string' ? json.timeZone : '');
          imported.push('Time');
          break;
        }
        case 'widget/greeting': {
          if (seen.has('greeting')) break;
          seen.add('greeting');
          place('greeting', w);
          T.greeting.style = 'tabliss';
          imported.push('Greeting');
          break;
        }
        case 'widget/message': {
          const m = Array.isArray(d.messages) ? d.messages[0] : undefined;
          const text = typeof m === 'string' ? m : 'Write something fun';
          if (!seen.has('splash')) { seen.add('splash'); place('splash', w); }
          messages.push(text);
          break;
        }
        case 'widget/search': {
          T.search.on = true;
          T.search.order = order++;
          tablissDisplay(T.search, w.display);
          const map = { google: 0, duckduckgo: 4, bing: 5 };
          if (d.searchEngine && d.searchEngine in map) T.search.engine = map[d.searchEngine];
          imported.push('Search Box');
          break;
        }
        case 'widget/links': {
          if (seen.has('links')) break;
          seen.add('links');
          place('links', w);
          T.links.items = (Array.isArray(d.links) ? d.links : AG.DEFAULTS.links.items)
            .map(l => ({ name: l.name || '', url: l.url || '' })).filter(l => l.url);
          T.links.columns = clamp(d.columns | 0 || 1, 1, 6);
          T.links.newTab = !!d.linkOpenStyle;
          imported.push('Quick Links');
          break;
        }
        case 'widget/todo': {
          if (seen.has('todos')) break;
          seen.add('todos');
          place('todos', w);
          if (Array.isArray(d.items)) T.todos.items = d.items.map(i => ({ text: String(i.contents || ''), done: !!i.completed })).filter(i => i.text);
          imported.push('Todos');
          break;
        }
        case 'widget/notes': {
          if (seen.has('notes')) break;
          seen.add('notes');
          place('notes', w);
          const n = Array.isArray(d.notes) && d.notes[0] ? d.notes[0].contents : '';
          T.notes.text = typeof n === 'string' ? n : '';
          imported.push('Notes');
          break;
        }
        case 'widget/css': {
          T.customCss = typeof d.input === 'string' ? d.input : '';
          imported.push('Custom CSS');
          break;
        }
        default: {
          const names = {
            'widget/weather': 'Weather', 'widget/quote': 'Quotes', 'widget/literature-clock': 'Literature Clock',
            'widget/nba': 'NBA Scores', 'widget/github': 'GitHub Calendar', 'widget/ipInfo': 'IP Info', 'widget/workHours': 'Work Hours',
          };
          skipped.add(names[w.key] || w.key.replace('widget/', ''));
        }
      }
    }
    if (messages.length) {
      T.splash.mode = 'all';
      T.splash.text = messages.join('\n\n');
      imported.push(messages.length > 1 ? `Message ×${messages.length}` : 'Message');
    }
    if (typeof json.focus === 'boolean') T.focus = json.focus;
    if (!T.search.on) T.search.on = true;
    // keep the search box below everything else in its spot unless Tabliss had one
    if (!imported.includes('Search Box')) T.search.order = order++;
    save();
    pickSplash();
    renderWidgets();
    refreshPanel();
    let msg = imported.length ? `Imported: ${imported.join(', ')}.` : 'No widgets ASCII Garden understands were found.';
    if (skipped.size) msg += ` Not available here: ${[...skipped].join(', ')}.`;
    msg += ' Background settings are replaced by the animals.';
    setStatus(msg);
  }

  function exportOurs() {
    const data = { app: 'ascii-garden', version: 2, settings: T, species: garden.current && garden.current.id };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = h('a', { href: url, download: 'ascii-garden-settings.json', style: { display: 'none' } });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Exported ascii-garden-settings.json.');
  }

  function importOurs(json) {
    if (!json || json.app !== 'ascii-garden' || typeof json.settings !== 'object') {
      if (json && Object.keys(json).some(k => k.startsWith('widget/'))) { importTabliss(json); return; }
      setStatus("That isn't an ASCII Garden settings file.", true);
      return;
    }
    AG.replaceSettings(json.settings);
    if (json.species) garden.setSpecies(json.species);
    garden.syncCount();
    updateSky();
    AG.scenery.refresh();
    pickSplash();
    renderWidgets();
    refreshPanel();
    setStatus('Settings imported.');
  }

  /* ================================================================== *
   *  Keyboard                                                           *
   * ================================================================== */
  window.addEventListener('keydown', ev => {
    const a = document.activeElement;
    const typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable);
    if (ev.key === 'Escape' && !panel.hidden && !typing) { panel.hidden = true; return; }
    if (typing || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const n = parseInt(ev.key, 10);
    if (n >= 1 && n <= garden.SPECIES.length) garden.setSpecies(garden.SPECIES[n - 1].id);
    else if (ev.key === ' ') { ev.preventDefault(); garden.scatter(window.innerWidth / 2, window.innerHeight / 2); }
    else if (ev.key === '/') { const q = $('q'); if (q) { ev.preventDefault(); q.focus(); } }
    else if ((ev.key === 't' || ev.key === 'T') && T.todos.on && !T.focus) { const t = $('todoInput'); if (t) { ev.preventDefault(); t.focus(); } }
  });

  /* ================================================================== *
   *  Go                                                                 *
   * ================================================================== */
  updateSky();
  pickSplash();
  renderWidgets(); // lay out widgets first so the animals spawn around them
  garden.start();
  renderPicker();
  setInterval(() => { tickClock(); tickGreeting(); }, 1000);
  setInterval(updateSky, 60000);
})();
