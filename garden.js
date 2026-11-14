/* ASCII Garden — the animals. Every creature is drawn from keyboard characters on a canvas. */
(() => {
  'use strict';
  const AG = window.AG;

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const T = AG.T;

  // Character grid metrics (CSS px)
  const CW = 6.2;
  const CH = 7.2;
  const FONT = '700 8.5px "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, "Courier New", monospace';
  // canvas text doesn't trigger web-font loading on its own, so ask for it up front
  if (document.fonts && document.fonts.load) document.fonts.load(FONT).catch(() => {});

  /* ------------------------------------------------------------------ *
   *  Sprites. Every creature faces UP (head on the top row) except the *
   *  crab, which walks sideways. Each letter is a palette key: colour, *
   *  the keyboard characters that fill it, and optional opacity.       *
   * ------------------------------------------------------------------ */
  const SPECIES = [
    {
      id: 'butterfly', label: 'Butterfly', swatch: '#60a5fa',
      density: 12, max: 28, scale: [1.0, 1.45], speed: [40, 70], spin: [6.5, 10],
      motion: 'flutter', deform: 'flap',
      rows: [
        '     a         a     ',
        '      a       a      ',
        '       a  k  a       ',
        '  BBBBB   k   BBBBB  ',
        ' BbbbbbB  k  BbbbbbB ',
        'BbblwbbbB k BbbbwlbbB',
        'BbllllbbbBkBbbbllllbB',
        'BbllwlbbbBkBbbblwllbB',
        'BbbllbbbbBkBbbbbllbbB',
        ' BbbbbbbBBkBBbbbbbbB ',
        '  BBBBBBB k BBBBBBB  ',
        '   BbbbbBBkBBbbbbB   ',
        '  BbblbbbBkBbbblbbB  ',
        '  BblwlbbBkBbblwlbB  ',
        '  BbblbbB k BbblbbB  ',
        '   BbbbB  k  BbbbB   ',
        '    BBB   k   BBB    ',
      ],
      palette: {
        a: ['#64748b', "'`/", 0.8],
        k: ['#475569', '#|%'],
        B: ['#2563eb', '#@%&'],
        b: ['#4f8ff7', '%*x+#'],
        l: ['#a5cdfd', '+=*:'],
        w: ['#f0f9ff', 'o*@'],
      },
      variants: [
        { weight: 6 },
        { weight: 2, B: '#1d4ed8', b: '#60a5fa', l: '#dbeafe' },
        { weight: 1, B: '#4338ca', b: '#818cf8', l: '#e0e7ff' },
      ],
    },
    {
      id: 'koi', label: 'Koi', swatch: '#facc15',
      density: 10, max: 24, scale: [1.15, 1.6], speed: [22, 42], spin: [4.5, 6.5],
      motion: 'cruise', deform: 'swim',
      rows: [
        '    www    ',
        '   kRRRk   ',
        '  wRRRRRw  ',
        '  wwRRwww  ',
        'ffwwwwRRwff',
        ' fwRRwRRwf ',
        '  wRRRwww  ',
        '  wwwRRww  ',
        '   wRRww   ',
        '   wwwRw   ',
        '    wRw    ',
        '    www    ',
        '     w     ',
        '    TwT    ',
        '   TT TT   ',
        '  TT   TT  ',
        '  T     T  ',
      ],
      palette: {
        w: ['#f1f5f9', '#@%8&'],
        R: ['#ef4444', '#@%'],
        k: ['#1f2937', 'o'],
        f: ['#fecaca', ':~-', 0.7],
        T: ['#e2e8f0', ':~;', 0.65],
      },
      variants: [
        { weight: 4 },
        { weight: 2, w: '#f97316', R: '#fed7aa', f: '#fdba74', T: '#fdba74' },
        { weight: 2, w: '#fbbf24', R: '#fff7ed', f: '#fde68a', T: '#fde68a' },
        { weight: 1, w: '#f8fafc', R: '#334155', f: '#cbd5e1' },
      ],
    },
    {
      id: 'jellyfish', label: 'Jellyfish', swatch: '#ec4899',
      density: 8, max: 18, scale: [1.0, 1.6], speed: [20, 34], spin: [1.6, 2.4],
      motion: 'pulse', deform: 'pulse', fixedHeading: true, noFlow: true,
      glow: { color: '192, 132, 252', radius: 60, at: -3, strength: 0.18 },
      tentacleRow: 6,
      rows: [
        '    PPPPP    ',
        '  PPpppppPP  ',
        ' PppqqqqqppP ',
        'PppqqpppqqppP',
        'PpppppppppppP',
        'PPPPPPPPPPPPP',
        ' t t t t t t ',
        ' t t t t t t ',
        ' t  t t t  t ',
        '  t t t t t  ',
        ' t  t t  t   ',
        '  t  t t  t  ',
        '    t   t    ',
        '   t     t   ',
      ],
      palette: {
        P: ['#c084fc', '#%@'],
        p: ['#e9d5ff', '+*='],
        q: ['#f0abfc', 'o'],
        t: ['#a78bfa', '|:!(', 0.8],
      },
      variants: [
        { weight: 3, P: '#f472b6', p: '#fbcfe8', q: '#f9a8d4', t: '#f9a8d4', glow: '244, 114, 182' },
        { weight: 2 },
        { weight: 2, P: '#22d3ee', p: '#cffafe', q: '#a5f3fc', t: '#67e8f9', glow: '34, 211, 238' },
      ],
    },
    {
      id: 'dragonfly', label: 'Dragonfly', swatch: '#4ade80',
      density: 12, max: 28, scale: [1.0, 1.45], speed: [30, 50], spin: [26, 34],
      motion: 'dart', deform: 'buzz',
      rows: [
        '      eGe      ',
        '       G       ',
        ' cccc  g  cccc ',
        'ccccccCgCcccccc',
        ' cccccCgCccccc ',
        '       G       ',
        ' cccccCgCccccc ',
        'ccccccCgCcccccc',
        ' ccc   g   ccc ',
        '       G       ',
        '       g       ',
        '       G       ',
        '       g       ',
        '       G       ',
        '       g       ',
        '       g       ',
        '       t       ',
      ],
      palette: {
        e: ['#bbf7d0', 'oO'],
        G: ['#22c55e', '#@%'],
        g: ['#4ade80', '=+*'],
        C: ['#16a34a', '+x'],
        c: ['#86efac', ':.-~', 0.55],
        t: ['#15803d', '.'],
      },
      variants: [
        { weight: 5 },
        { weight: 2, G: '#10b981', g: '#34d399', c: '#a7f3d0' },
      ],
    },
    {
      id: 'frog', label: 'Frog', swatch: '#84cc16',
      density: 11, max: 26, scale: [0.95, 1.35], speed: [0, 0], spin: [2, 3],
      motion: 'hop', deform: 'hop',
      rows: [
        '  oo     oo  ',
        ' oKKo   oKKo ',
        '  GGGGGGGGG  ',
        ' GGGgGGGgGGG ',
        ' GGGGGGGGGGG ',
        'LL GGgGgGG LL',
        'L  GGGGGGG  L',
        '   GgGGGgG   ',
        '  GGGGGGGGG  ',
        ' LL GGGGG LL ',
        'LL   GGG   LL',
        'L           L',
      ],
      palette: {
        o: ['#fde047', 'O0o'],
        K: ['#111827', '@'],
        G: ['#22c55e', '#@%&'],
        g: ['#166534', '*+'],
        L: ['#16a34a', '=/-'],
      },
      variants: [
        { weight: 5 },
        { weight: 2, G: '#84cc16', g: '#3f6212', L: '#65a30d' },
        { weight: 1, G: '#14b8a6', g: '#115e59', L: '#0d9488' },
      ],
    },
    {
      id: 'crane', label: 'Crane', swatch: '#f1f5f9',
      density: 9, max: 20, scale: [1.0, 1.4], speed: [50, 78], spin: [2.6, 3.6],
      motion: 'glide', deform: 'wingbeat',
      rows: [
        '           y           ',
        '           y           ',
        '           R           ',
        '           k           ',
        '           k           ',
        '           w           ',
        '          www          ',
        ' KK     wwwwwww     KK ',
        'KKWWWWWWWWwwwWWWWWWWWKK',
        ' KKKWWWWWWwwwWWWWWWKKK ',
        '   KKKKWWWwwwWWWKKKK   ',
        '        KKwwwKK        ',
        '          www          ',
        '           w           ',
        '          l l          ',
        '          l l          ',
        '         l   l         ',
      ],
      palette: {
        y: ['#fcd34d', '^|'],
        R: ['#ef4444', '@#'],
        k: ['#94a3b8', '|!'],
        w: ['#e2e8f0', '*=+'],
        W: ['#f8fafc', '#@%'],
        K: ['#94a3b8', '%#&'],
        l: ['#64748b', '|/'],
      },
      variants: [{ weight: 1 }],
    },
    {
      id: 'crab', label: 'Crab', swatch: '#f97316',
      density: 11, max: 26, scale: [0.95, 1.35], speed: [30, 55], spin: [14, 20],
      motion: 'scuttle', deform: 'scuttle', sideways: true,
      rows: [
        '  CC         CC  ',
        ' CccC       CccC ',
        ' CccC       CccC ',
        '  CC  e   e  CC  ',
        '   C  k   k  C   ',
        '    CRRRRRRRC    ',
        ' l CRRrRRRrRRC l ',
        'l lCRRRRRRRRRCl l',
        ' l CRRRrRrRRRC l ',
        'l  lCRRRRRRRCl  l',
        '  l  CCCCCCC  l  ',
        '     l     l     ',
      ],
      palette: {
        C: ['#dc2626', '#@%'],
        c: ['#f87171', '*+'],
        R: ['#ea580c', '#%&@'],
        r: ['#fdba74', 'o*'],
        e: ['#fde68a', 'o'],
        k: ['#f97316', '|'],
        l: ['#c2410c', '/\\-'],
      },
      variants: [
        { weight: 4 },
        { weight: 2, C: '#b91c1c', R: '#dc2626', r: '#fca5a5' },
      ],
    },
  ];

  /* ---------- compile sprites into cell lists grouped by colour ---------- */
  function hash(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function compileVariant(sp, variant, vi) {
    const rows = sp.rows;
    const h = rows.length;
    const w = Math.max(...rows.map(r => r.length));
    const cx = (w - 1) / 2;
    const cy = (h - 1) / 2;
    const groups = new Map();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const key = rows[y][x];
        if (!key || key === ' ') continue;
        const pal = sp.palette[key];
        if (!pal) continue;
        if (!groups.has(key)) {
          groups.set(key, { key, color: variant[key] || pal[0], alpha: pal[2] == null ? 1 : pal[2], cells: [] });
        }
        groups.get(key).cells.push({
          x: x - cx, y: y - cy, row: y,
          ch: pal[1][hash(x, y, vi + 1) % pal[1].length],
        });
      }
    }
    return {
      weight: variant.weight || 1,
      glow: variant.glow || (sp.glow && sp.glow.color),
      groups: [...groups.values()],
      halfW: (w / 2) * CW, halfH: (h / 2) * CH,
      rowsTotal: h, cy,
      cellCount: [...groups.values()].reduce((n, g) => n + g.cells.length, 0),
    };
  }

  for (const sp of SPECIES) {
    sp.compiled = sp.variants.map((v, i) => compileVariant(sp, v, i));
    sp.totalWeight = sp.compiled.reduce((s, v) => s + v.weight, 0);
  }

  /* ---------- glow sprites ---------- */
  const glowCache = new Map();
  function glowSprite(rgb) {
    if (glowCache.has(rgb)) return glowCache.get(rgb);
    const c = document.createElement('canvas');
    const S = 128;
    c.width = c.height = S;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    grd.addColorStop(0, `rgba(${rgb}, 0.9)`);
    grd.addColorStop(0.25, `rgba(${rgb}, 0.35)`);
    grd.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, S, S);
    glowCache.set(rgb, c);
    return c;
  }

  /* ---------- canvas ---------- */
  const canvas = document.getElementById('garden');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = 1;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    syncCount();
  }

  /* ---------- widgets as soft obstacles ---------- *
   * Every visible widget is a box the animals flow around, so the clock and   *
   * search stay readable. The boxes add up to a smooth "hill"; animals slide  *
   * downhill, so one caught between two stacked widgets escapes sideways.     */
  let obstacles = [];
  const OB_PAD = 6;

  function refreshObstacles() {
    obstacles = [];
    if (T.focus) return;
    for (const el of document.querySelectorAll('.slots .widget')) {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      obstacles.push({
        cx: r.left + r.width / 2, cy: r.top + r.height / 2,
        hw: r.width / 2 + OB_PAD, hh: r.height / 2 + OB_PAD,
      });
    }
  }

  // signed distance from a point to a box (negative inside)
  function boxDist(o, x, y) {
    const qx = Math.abs(x - o.cx) - o.hw, qy = Math.abs(y - o.cy) - o.hh;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
  }

  // 0 when clear of every widget, rising as you get closer, above 1 inside one
  function hill(x, y, zone) {
    let p = 0;
    for (const o of obstacles) {
      const d = boxDist(o, x, y);
      if (d < zone) { const f = (zone - d) / zone; p += f * f; }
    }
    return p;
  }

  const bodyRadius = e => Math.max(e.v.halfW, e.v.halfH) * renderScale(e) * 0.9;
  const avoidZone = e => bodyRadius(e) + 40;

  // sets e.avoidS (how hard to avoid, 0..2.5) and e.avoidX/Y (unit direction to steer)
  function sense(e) {
    e.avoidS = 0;
    if (!obstacles.length) return;
    const zone = avoidZone(e);
    const p = hill(e.x, e.y, zone);
    if (p <= 0) return;
    const D = 3;
    let gx = hill(e.x - D, e.y, zone) - hill(e.x + D, e.y, zone);
    let gy = hill(e.x, e.y - D, zone) - hill(e.x, e.y + D, zone);
    const gl = Math.hypot(gx, gy);
    if (gl < 1e-6) return;
    gx /= gl; gy /= gl;
    // heading into the widget? also slide along its edge the way the animal is already going
    const vx = e.vx + e.kx, vy = e.vy + e.ky;
    const vl = Math.hypot(vx, vy) || 1;
    const into = Math.max(0, -(vx * gx + vy * gy) / vl);
    let tx = -gy, ty = gx;
    if (tx * vx + ty * vy < 0) { tx = -tx; ty = -ty; }
    const dx = gx + tx * into * 1.2, dy = gy + ty * into * 1.2;
    const dl = Math.hypot(dx, dy) || 1;
    e.avoidX = dx / dl;
    e.avoidY = dy / dl;
    e.avoidS = Math.min(p, 2.5);
  }

  /* ---------- creatures ---------- */
  let current = null;
  let creatures = [];
  const ripples = [];
  const mouse = { x: -9999, y: -9999, active: false };
  const flowAngle = () => (T.direction * Math.PI) / 180;

  function pickVariant(sp) {
    let r = Math.random() * sp.totalWeight;
    for (const v of sp.compiled) { r -= v.weight; if (r <= 0) return v; }
    return sp.compiled[0];
  }

  function targetCount(sp) {
    const n = Math.round((W * H) / 1e6 * sp.density * T.density);
    return clamp(n, 3, Math.round(sp.max * Math.max(1, T.density)));
  }

  // depth: 1 = close to the glass, small values = far away
  function renderScale(e) { return e.scale * T.size * (0.32 + 0.78 * e.z); }

  function spawn(sp, opts = {}) {
    const ang = T.flow && !sp.noFlow ? flowAngle() + rand(-0.6, 0.6) : rand(0, TAU);
    const z = T.depth + (1 - T.depth) * Math.pow(Math.random(), 1.35);
    const base = rand(sp.speed[0], sp.speed[1]) * (reducedMotion ? 0.4 : 1);
    const e = {
      sp,
      v: pickVariant(sp),
      z,
      x: opts.x != null ? opts.x : rand(0, W),
      y: opts.y != null ? opts.y : rand(0, H),
      vx: 0, vy: 0, kx: 0, ky: 0,
      ax: 0, ay: 0, avoidS: 0, avoidX: 0, avoidY: 0, detour: 0,
      heading: ang, wander: ang, turn: 0,
      base, speedMul: 1,
      scale: rand(sp.scale[0], sp.scale[1]),
      phase: rand(0, TAU),
      spin: rand(sp.spin[0], sp.spin[1]),
      seed: Math.random() * 1000,
      timer: rand(0.2, 3),
      hop: 0,
      alpha: opts.fade ? 0 : 1,
      delay: opts.delay || 0,   // seconds to wait before fading in
      initialFade: !!opts.delay, // slower, gentler fade on a fresh tab
      target: 1,
      leaving: false,
      trail: [], trailT: 0,
      sparkle: [],
    };
    e.vx = Math.cos(ang) * base * (0.4 + 0.6 * z);
    e.vy = Math.sin(ang) * base * (0.4 + 0.6 * z);
    if (sp.fixedHeading) e.heading = -Math.PI / 2;
    // don't spawn on top of a widget
    if (opts.x == null && opts.y == null && obstacles.length) {
      const zone = avoidZone(e);
      for (let i = 0; i < 16 && hill(e.x, e.y, zone) > 0; i++) { e.x = rand(0, W); e.y = rand(0, H); }
    }
    return e;
  }

  function addCreature(e) {
    // keep the list sorted far → near so nearer creatures draw on top
    let i = creatures.length;
    while (i > 0 && creatures[i - 1].z > e.z) i--;
    creatures.splice(i, 0, e);
  }

  function syncCount() {
    if (!current || !W) return;
    const live = creatures.filter(c => !c.leaving && c.sp === current);
    const want = targetCount(current);
    if (live.length < want) {
      for (let i = live.length; i < want; i++) addCreature(spawn(current, { fade: true }));
    } else if (live.length > want) {
      for (let i = want; i < live.length; i++) { live[i].leaving = true; live[i].target = 0; }
    }
  }

  function setSpecies(id, initial) {
    const sp = SPECIES.find(s => s.id === id) || SPECIES[0];
    if (sp === current) return;
    for (const c of creatures) {
      if (c.leaving) continue;
      c.leaving = true;
      c.target = 0;
      const dx = c.x - W / 2, dy = c.y - H / 2;
      const d = Math.hypot(dx, dy) || 1;
      c.kx += (dx / d) * 140;
      c.ky += (dy / d) * 140;
    }
    current = sp;
    const n = targetCount(sp);
    // on a fresh tab they fade in one by one; when switching animals they fade in together
    for (let i = 0; i < n; i++) addCreature(spawn(sp, { fade: true, delay: initial ? rand(0.15, 1.4) : 0 }));
    AG.store.set('species', sp.id);
    if (AG.onSpecies) AG.onSpecies(sp);
  }

  /* ---------- motion ---------- */
  function steerWander(e, dt, jitter, steer) {
    e.turn += (Math.random() - 0.5) * jitter * dt;
    e.turn *= Math.pow(0.35, dt);
    e.turn = clamp(e.turn, -2.2, 2.2);
    e.wander += e.turn * dt;
    // (the flow pull pauses while going around a widget, so the flow can't pin them into a nook)
    if (T.flow && !e.sp.noFlow && e.detour <= 0) e.wander += angDiff(e.wander, flowAngle()) * Math.min(1, dt * 0.5);
    // turn away from widgets (stronger than the flow pull, so they go around and then carry on)
    if (e.avoidS > 0) e.wander += angDiff(e.wander, Math.atan2(e.avoidY, e.avoidX)) * Math.min(1, dt * 2.2 * e.avoidS);
    const s = e.base * e.speedMul * T.speed * (0.4 + 0.6 * e.z);
    const k = Math.min(1, steer * dt);
    e.vx += (Math.cos(e.wander) * s - e.vx) * k;
    e.vy += (Math.sin(e.wander) * s - e.vy) * k;
  }

  const MOTION = {
    flutter(e, dt) { steerWander(e, dt, 14, 2.4); },
    cruise(e, dt) { steerWander(e, dt, 3.2, 0.9); },
    glide(e, dt) { steerWander(e, dt, 2.2, 0.8); },
    dart(e, dt) {
      e.timer -= dt;
      if (e.timer <= 0) {
        if (e.speedMul < 1.5) { e.speedMul = rand(4.5, 7); e.wander += rand(-1.6, 1.6); e.timer = rand(0.25, 0.6); }
        else { e.speedMul = rand(0.05, 0.35); e.timer = rand(0.6, 2.2); }
      }
      steerWander(e, dt, 6, e.speedMul > 1.5 ? 6 : 3);
    },
    scuttle(e, dt) {
      e.timer -= dt;
      if (e.timer <= 0) {
        if (e.speedMul > 0.5) { e.speedMul = 0.02; e.timer = rand(0.4, 1.6); }
        else { e.speedMul = rand(1, 1.8); e.timer = rand(0.8, 2.4); if (Math.random() < 0.3) e.wander += Math.PI; }
      }
      steerWander(e, dt, 2, 4);
    },
    hop(e, dt) {
      const f = Math.exp(-dt * 5.5);
      e.vx *= f; e.vy *= f;
      e.hop = Math.max(0, e.hop - dt / 0.45);
      const kick = Math.hypot(e.kx, e.ky);
      e.timer -= dt;
      if (kick > 40 && e.hop < 0.3) {
        leap(e, Math.atan2(e.ky, e.kx), Math.min(520, 200 + kick * 0.9));
        e.kx = e.ky = 0;
      } else if (e.avoidS > 0.35 && e.hop < 0.3) {
        // landed too close to a widget: hop clear of it
        leap(e, Math.atan2(e.avoidY, e.avoidX) + rand(-0.35, 0.35), rand(200, 280));
      } else if (e.timer <= 0) {
        let a = e.heading + rand(-0.9, 0.9);
        if (T.flow) a += angDiff(a, flowAngle()) * 0.5;
        if (e.avoidS > 0) a += angDiff(a, Math.atan2(e.avoidY, e.avoidX)) * Math.min(1, e.avoidS * 2);
        leap(e, a, rand(160, 270) * (0.5 + 0.5 * e.z) * T.speed);
      }
    },
    pulse(e, dt, t) {
      const c = Math.max(0, Math.sin(e.phase));
      const s = e.base * e.speedMul * T.speed * (0.4 + 0.6 * e.z);
      e.vy = -c * s * 1.7 + 7;
      e.vx = Math.sin(t * 0.25 + e.seed) * 9;
      e.heading = -Math.PI / 2 + Math.sin(t * 0.6 + e.seed) * 0.16 + clamp(e.kx / 400, -0.5, 0.5);
    },
  };

  function leap(e, angle, power) {
    e.heading = angle;
    e.vx = Math.cos(angle) * power;
    e.vy = Math.sin(angle) * power;
    e.hop = 1;
    e.timer = rand(1.2, 4.2) / Math.max(0.3, T.speed);
  }

  function update(e, dt, t) {
    const sp = e.sp;
    if (e.delay > 0) e.delay -= dt;
    else e.alpha += (e.target - e.alpha) * Math.min(1, dt * (e.leaving ? 2.2 : e.initialFade ? 1.1 : 1.6));

    const kd = Math.exp(-dt * 1.9);
    e.kx *= kd; e.ky *= kd;

    if (mouse.active) {
      const dx = e.x - mouse.x, dy = e.y - mouse.y;
      const d = Math.hypot(dx, dy);
      const R = 70 + 60 * e.z;
      if (d < R && d > 0.01) {
        const push = (1 - d / R) * 900 * dt;
        e.kx += (dx / d) * push;
        e.ky += (dy / d) * push;
      }
    }

    sense(e);
    e.detour = e.avoidS > 0.05 ? 1.6 : e.detour - dt;
    MOTION[sp.motion](e, dt, t);

    // a gentle push out of the widgets' space (frogs hop away instead of sliding)
    const push = sp.motion === 'hop' ? 0 : e.avoidS * (110 + e.base * 1.5);
    const ease = Math.min(1, dt * 5);
    e.ax += (e.avoidX * push - e.ax) * ease;
    e.ay += (e.avoidY * push - e.ay) * ease;

    e.x += (e.vx + e.kx + e.ax) * dt;
    e.y += (e.vy + e.ky + e.ay) * dt;

    if (!sp.fixedHeading && sp.motion !== 'hop') {
      const tvx = e.vx + e.kx + e.ax, tvy = e.vy + e.ky + e.ay;
      if (tvx * tvx + tvy * tvy > 9) {
        const a = Math.atan2(tvy, tvx);
        e.heading += angDiff(e.heading, a) * Math.min(1, dt * (sp.sideways ? 2.5 : 6));
      }
    }

    // wrap around the edges (clear the trail so it doesn't streak across)
    const m = Math.max(e.v.halfW, e.v.halfH) * renderScale(e) + 20;
    let wrapped = false;
    if (e.x < -m) { e.x = W + m; wrapped = true; } else if (e.x > W + m) { e.x = -m; wrapped = true; }
    if (e.y < -m) { e.y = H + m; wrapped = true; } else if (e.y > H + m) { e.y = -m; wrapped = true; }
    if (wrapped) e.trail.length = 0;

    // trail samples
    e.trailT += dt;
    if (T.trail > 0 && e.trailT > 0.045) {
      e.trailT = 0;
      e.trail.push(e.x, e.y);
      const maxPts = Math.round(10 * T.trail) * 2;
      while (e.trail.length > maxPts) e.trail.splice(0, 2);
    }

    const excite = Math.min(2.5, Math.hypot(e.kx, e.ky) / 140);
    e.phase += dt * e.spin * (1 + excite) * (reducedMotion ? 0.5 : 1) * (0.6 + 0.4 * T.speed);
  }

  /* ---------- deformation (animation of the character grid) ---------- */
  const out = { x: 0, y: 0, a: 1 };
  const DEFORM = {
    flap(c, g, e) {
      const s = 0.2 + 0.8 * Math.abs(Math.cos(e.phase));
      out.x = c.x === 0 ? 0 : c.x * s;
      out.y = c.y - (c.x === 0 ? 0 : (1 - s) * 0.6);
      out.a = 1;
    },
    buzz(c, g, e) {
      if (g.key === 'c' || g.key === 'C') {
        out.x = c.x * (0.72 + 0.28 * Math.abs(Math.cos(e.phase + c.y * 0.6)));
        out.a = 0.55 + 0.45 * Math.abs(Math.sin(e.phase * 0.5 + c.x));
      } else {
        out.x = c.x;
        out.a = 1;
      }
      out.y = c.y;
    },
    swim(c, g, e) {
      const tail = (c.y + e.v.cy) / e.v.rowsTotal;
      out.x = c.x + Math.sin(e.phase - c.y * 0.42) * 2.4 * Math.pow(tail, 1.6);
      if (g.key === 'f') out.x += Math.sign(c.x) * Math.sin(e.phase * 1.3) * 0.5;
      out.y = c.y;
      out.a = 1;
    },
    hop(c, g, e) {
      const h = Math.sin(e.hop * Math.PI);
      if (g.key === 'L') {
        out.x = c.x * (1 - h * 0.35);
        out.y = c.y + h * 2.6 * (c.y > 0 ? 1 : 0.4);
      } else {
        out.x = c.x * (1 - h * 0.06);
        out.y = c.y * (1 + h * 0.14);
      }
      out.x *= 1 + h * 0.18;
      out.y *= 1 + h * 0.18;
      out.a = 1;
    },
    wingbeat(c, g, e) {
      const ax = Math.abs(c.x);
      if (ax >= 2 && c.row >= 7 && c.row <= 11) {
        const beat = 0.5 + 0.5 * Math.cos(e.phase);
        out.x = c.x * (0.42 + 0.58 * beat);
        out.y = c.y + (1 - beat) * ax * 0.12;
      } else {
        out.x = c.x;
        out.y = c.y;
      }
      out.a = 1;
    },
    pulse(c, g, e) {
      const contract = Math.sin(e.phase);
      const sp = e.sp;
      if (c.row < sp.tentacleRow) {
        out.x = c.x * (0.9 - 0.12 * contract);
        out.y = c.y * (1 + 0.06 * contract);
      } else {
        const depth = c.row - sp.tentacleRow;
        out.x = c.x * (0.95 - 0.08 * contract) + Math.sin(e.phase * 0.9 - depth * 0.75) * (0.4 + depth * 0.18);
        out.y = c.y + depth * 0.12 * (1 + contract);
      }
      out.a = 1;
    },
    scuttle(c, g, e) {
      out.x = c.x;
      out.y = c.y;
      const moving = e.speedMul > 0.5 ? 1 : 0.15;
      if (g.key === 'l') {
        out.y += Math.sin(e.phase + c.x * 1.7 + (c.row % 2) * Math.PI) * 0.7 * moving;
      } else if (g.key === 'C' || g.key === 'c') {
        if (c.row <= 2) out.y += Math.sin(e.phase * 0.35 + Math.sign(c.x)) * 0.5; // claws snip
      }
      out.a = 1;
    },
  };

  /* ---------- render ---------- */
  const SPARK_CHARS = ['+', '*', '·', '✦'];

  function drawTrail(e, s) {
    const n = e.trail.length / 2;
    if (n < 2 || T.trail <= 0) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = e.sp.swatch;
    const chars = '·.-~';
    for (let i = 0; i < n - 1; i++) {
      const f = (i + 1) / n;
      ctx.globalAlpha = e.alpha * f * 0.22 * (0.4 + 0.6 * e.z);
      ctx.fillText(chars[i % chars.length], e.trail[i * 2], e.trail[i * 2 + 1]);
    }
  }

  function drawCreature(e) {
    if (e.alpha < 0.01) return;
    const sp = e.sp;
    const v = e.v;
    const s = renderScale(e);
    const rot = sp.sideways ? e.heading : e.heading + Math.PI / 2;
    const cos = Math.cos(rot) * s, sin = Math.sin(rot) * s;
    const fade = 0.3 + 0.7 * e.z;

    drawTrail(e, s);

    let ox = 0, oy = 0;
    if (sp.deform === 'flap') oy = Math.sin(e.phase) * 2.2 * s;
    if (sp.deform === 'hop') oy = -Math.sin(e.hop * Math.PI) * 6 * s;

    if (v.glow) {
      const level = 0.7 + 0.3 * Math.sin(e.phase);
      const gx = e.x + ox - sin * sp.glow.at * CH;
      const gy = e.y + oy + cos * sp.glow.at * CH;
      const r = sp.glow.radius * s * (0.8 + 0.3 * level);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalAlpha = e.alpha * level * (sp.glow.strength || 0.85) * fade;
      ctx.drawImage(glowSprite(v.glow), gx - r, gy - r, r * 2, r * 2);
    }

    ctx.setTransform(cos * DPR, sin * DPR, -sin * DPR, cos * DPR, (e.x + ox) * DPR, (e.y + oy) * DPR);
    const deform = DEFORM[sp.deform];
    const base = e.alpha * fade;
    for (const g of v.groups) {
      ctx.fillStyle = g.color;
      for (const c of g.cells) {
        deform(c, g, e);
        const a = base * g.alpha * out.a;
        if (a < 0.02) continue;
        ctx.globalAlpha = a;
        ctx.fillText(c.ch, out.x * CW, out.y * CH);
      }
    }

    // sparkle: occasional bright glyphs that pop on the body
    if (T.sparkle > 0 && e.z > 0.45) {
      if (Math.random() < T.sparkle * 0.25) {
        const g = v.groups[(Math.random() * v.groups.length) | 0];
        const c = g.cells[(Math.random() * g.cells.length) | 0];
        e.sparkle.push({ c, g, life: 1, ch: SPARK_CHARS[(Math.random() * SPARK_CHARS.length) | 0] });
      }
      ctx.fillStyle = '#ffffff';
      for (let i = e.sparkle.length - 1; i >= 0; i--) {
        const sk = e.sparkle[i];
        sk.life -= 0.05;
        if (sk.life <= 0) { e.sparkle.splice(i, 1); continue; }
        deform(sk.c, sk.g, e);
        ctx.globalAlpha = base * sk.life;
        ctx.fillText(sk.ch, out.x * CW, out.y * CH);
      }
    }
  }

  const RIPPLE_CHARS = ['·', '*', 'o', '+', '.', '°'];
  function drawRipples(dt) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#e4e4e7';
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.t += dt;
      const life = r.t / 0.9;
      if (life >= 1) { ripples.splice(i, 1); continue; }
      const rad = 14 + Math.pow(life, 0.6) * 230;
      const n = Math.max(10, Math.floor((TAU * rad) / 16));
      ctx.globalAlpha = (1 - life) * 0.55;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU + r.seed;
        ctx.fillText(RIPPLE_CHARS[(k + r.k) % RIPPLE_CHARS.length], r.x + Math.cos(a) * rad, r.y + Math.sin(a) * rad);
      }
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = creatures.length - 1; i >= 0; i--) {
      const e = creatures[i];
      update(e, dt, t);
      if (e.leaving && e.alpha < 0.02) creatures.splice(i, 1);
    }
    for (const e of creatures) drawCreature(e);

    drawRipples(dt);
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  /* ---------- interaction ---------- */
  function scatter(x, y) {
    ripples.push({ x, y, t: 0, seed: Math.random() * TAU, k: (Math.random() * 6) | 0 });
    for (const e of creatures) {
      const dx = e.x - x, dy = e.y - y;
      const d = Math.hypot(dx, dy) || 1;
      const force = (980 * Math.exp(-d / 240) + 70) * (0.5 + 0.5 * e.z);
      e.kx += (dx / d) * force;
      e.ky += (dy / d) * force;
      const k = Math.hypot(e.kx, e.ky);
      if (k > 1100) { e.kx *= 1100 / k; e.ky *= 1100 / k; }
      e.wander = Math.atan2(dy, dx) + rand(-0.4, 0.4);
      if (e.sp.motion === 'dart') { e.speedMul = 5; e.timer = rand(0.3, 0.7); }
      if (e.sp.motion === 'scuttle') { e.speedMul = 2.2; e.timer = rand(0.8, 1.4); }
    }
  }

  const isUI = el => el && el.closest && el.closest('.ui');

  window.addEventListener('pointerdown', ev => {
    if (isUI(ev.target)) return;
    scatter(ev.clientX, ev.clientY);
  });
  window.addEventListener('pointermove', ev => { mouse.x = ev.clientX; mouse.y = ev.clientY; mouse.active = true; });
  document.addEventListener('pointerleave', () => { mouse.active = false; });
  window.addEventListener('blur', () => { mouse.active = false; });



  window.addEventListener('resize', () => { resize(); refreshObstacles(); });
  resize();
  // widgets change size now and then (fonts loading, the clock ticking, notes growing)
  setInterval(refreshObstacles, 1000);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshObstacles);

  AG.garden = {
    SPECIES,
    setSpecies,
    syncCount,
    scatter,
    refreshObstacles,
    get current() { return current; },
    start(id) {
      if (!id) {
        const last = AG.store.get('species', 'butterfly');
        if (T.randomAnimal) {
          // a different animal from last time, picked at random on every new tab
          const others = SPECIES.filter(s => s.id !== last);
          id = others[(Math.random() * others.length) | 0].id;
        } else {
          id = last;
        }
      }
      setSpecies(id, true);
      requestAnimationFrame(t => { last = t; frame(t); });
    },
  };
})();
