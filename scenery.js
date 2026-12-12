/* ASCII Garden — a backdrop for each animal: a colour mood and faint scenery made of keyboard characters */
(() => {
  'use strict';
  const AG = window.AG;
  const T = AG.T;
  const root = document.documentElement;
  const canvas = document.getElementById('scenery');
  const ctx = canvas.getContext('2d');
  const FONT = '700 13px "IBM Plex Mono", ui-monospace, monospace';
  const LINE = 16;    // px between rows of characters
  const FADE = 500;   // ms; matches the opacity transition on #scenery in style.css

  /* Each mood is two soft glows behind everything: `a` sits where the  *
   * scene's light comes from, `b` washes up from the bottom edge.      */
  const MOODS = {
    butterfly: { a: 'rgba(125, 95, 215, 0.17)', at: '22% 12%', b: 'rgba(70, 160, 105, 0.15)' },   // a meadow at dusk
    koi: { a: 'rgba(35, 150, 160, 0.17)', at: '72% 28%', b: 'rgba(20, 95, 130, 0.2)' },           // a deep green-blue pond
    jellyfish: { a: 'rgba(45, 95, 210, 0.2)', at: '50% -12%', b: 'rgba(170, 55, 155, 0.1)' },     // light from the surface, glow from below
    dragonfly: { a: 'rgba(70, 175, 120, 0.15)', at: '18% 22%', b: 'rgba(40, 120, 140, 0.17)' },   // reeds by still water
    frog: { a: 'rgba(140, 180, 60, 0.13)', at: '78% 18%', b: 'rgba(45, 130, 75, 0.18)' },         // a lily pond
    crane: { a: 'rgba(160, 180, 220, 0.13)', at: '50% -5%', b: 'rgba(115, 125, 170, 0.15)' },     // mist over mountains
    crab: { a: 'rgba(245, 140, 75, 0.15)', at: '82% 8%', b: 'rgba(225, 175, 105, 0.14)' },        // a beach at sunset
  };
  const NONE = { a: 'rgba(0, 0, 0, 0)', at: '50% 50%', b: 'rgba(0, 0, 0, 0)' };

  // a small seeded random, so the same tab redraws the same scene after a resize
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- scenes ---------- *
   * Each one gets the screen size, a character width `cw`, a seeded random *
   * `r`, and `put(char, x, y, alpha, colour)`. Keep alphas low: this sits  *
   * behind the animals and should read as texture, not as a picture.      */
  const SCENES = {
    // grass along the bottom with the odd flower, pollen drifting above
    butterfly({ W, H, cw, r, put, pick }) {
      const GRASS = 'rgb(150, 215, 160)', s1 = r() * 9, s2 = r() * 9;
      for (let i = 0, x = 0; x < W + cw; i++, x += cw) {
        const h = Math.round(2 + 2 * (1 + Math.sin(i * 0.07 + s1)) + 1.5 * (1 + Math.sin(i * 0.023 + s2)) + r() * 2.5);
        for (let j = 0; j < h; j++) {
          const top = j === h - 1;
          put(top ? pick("'`,.") : pick('||/\\|"!'), x, H - 8 - j * LINE * 0.8, 0.17 - 0.11 * (j / h), GRASS);
        }
        if (r() < 0.035) put(pick('*@o*'), x, H - 8 - h * LINE * 0.8, 0.3, r() < 0.5 ? 'rgb(244, 164, 210)' : 'rgb(250, 220, 120)');
      }
      const n = (W * H) / 9000;
      for (let k = 0; k < n; k++) put(pick('.·.'), r() * W, r() * H * 0.82, 0.05 + r() * r() * 0.16, 'rgb(250, 235, 170)');
    },

    // ripple rings on still water, and a few short streaks where the surface catches the light
    koi({ W, H, cw, r, put, pick }) {
      const WATER = 'rgb(150, 220, 225)';
      const rings = 4 + Math.round((W * H) / 260000);
      for (let k = 0; k < rings; k++) {
        const cx = r() * W, cy = r() * H, R0 = 26 + r() * 50, count = 1 + Math.floor(r() * 3);
        for (let m = 0; m < count; m++) {
          const R = R0 * (1 + m * 0.7), steps = Math.max(10, Math.round((Math.PI * 2 * R) / (cw * 1.5)));
          for (let s = 0; s < steps; s++) {
            if (r() < 0.25) continue;
            const a = (s / steps) * Math.PI * 2, c = Math.cos(a);
            const ch = Math.abs(c) > 0.86 ? (c > 0 ? ')' : '(') : pick('~-~');
            put(ch, cx + c * R, cy + Math.sin(a) * R * 0.62, 0.13 - m * 0.035, WATER);
          }
        }
      }
      const streaks = (W * H) / 30000;
      for (let k = 0; k < streaks; k++) {
        const x = r() * W, y = r() * H, len = 2 + Math.floor(r() * 4), a = 0.04 + r() * 0.06;
        for (let i = 0; i < len; i++) put(pick('~~-'), x + i * cw, y, a, WATER);
      }
    },

    // marine snow, bubbles rising in thin columns, light shafts from the surface
    jellyfish({ W, H, cw, r, put, pick }) {
      const SNOW = 'rgb(190, 215, 255)';
      const rays = 3 + Math.floor(r() * 3);
      for (let k = 0; k < rays; k++) {
        const x0 = r() * W * 1.1 - W * 0.2, slope = 0.22 + r() * 0.15, width = 2 + Math.floor(r() * 3), len = H * (0.35 + r() * 0.3);
        for (let y = 0; y < len; y += LINE) {
          const fade = 1 - y / len;
          for (let w = 0; w < width; w++) if (r() < 0.7) put('\\', x0 + y * slope + w * cw, y, 0.075 * fade, SNOW);
        }
      }
      const n = (W * H) / 2600;
      for (let k = 0; k < n; k++) put(pick(".·.,'`"), r() * W, r() * H, 0.03 + r() * r() * 0.14, SNOW);
      const columns = 3 + Math.floor(r() * 3);
      for (let k = 0; k < columns; k++) {
        let x = r() * W, y = H - r() * H * 0.2;
        const top = H * (0.15 + r() * 0.5), wob = r() * 9;
        while (y > top) {
          put(pick('o°.°'), x + Math.sin(y * 0.02 + wob) * 6, y, 0.04 + 0.12 * ((y - top) / H), 'rgb(200, 230, 255)');
          y -= LINE * (1.1 + r() * 1.6);
        }
      }
    },

    // reeds and cattails in the bottom corners, a waterline, midges
    dragonfly({ W, H, cw, r, put, pick }) {
      const REED = 'rgb(150, 205, 150)', WATER = 'rgb(140, 200, 215)';
      for (let x = 0; x < W + cw; x += cw) put(pick('~~-~'), x, H - 10, 0.1, WATER);
      for (let x = 0; x < W + cw; x += cw) if (r() < 0.45) put(pick('~-'), x, H - 10 - LINE * 0.9, 0.05, WATER);
      const clusters = [r() * W * 0.18, W - r() * W * 0.18];
      if (W > 1100) clusters.push(W * (0.25 + r() * 0.12), W * (0.63 + r() * 0.12));
      for (const cx of clusters) {
        const stalks = 6 + Math.floor(r() * 7);
        for (let k = 0; k < stalks; k++) {
          const sx = cx + (r() - 0.5) * 140, rows = 7 + Math.floor(r() * 16), lean = (r() - 0.5) * 0.5;
          const ch = lean > 0.13 ? '/' : lean < -0.13 ? '\\' : '|';
          let x = sx, y = H - 14;
          for (let j = 0; j < rows; j++) {
            put(ch, x, y, 0.16 - 0.08 * (j / rows), REED);
            x += lean * LINE * 0.55;
            y -= LINE * 0.8;
          }
          if (r() < 0.4) { put('0', x, y, 0.22, 'rgb(190, 140, 95)'); put('0', x + lean * LINE * 0.55, y - LINE * 0.8, 0.22, 'rgb(190, 140, 95)'); }
          else put("'", x, y, 0.12, REED);
        }
        for (let k = 0; k < 6; k++) put('.', cx + (r() - 0.5) * 200, H - LINE * (6 + r() * 18), 0.12, 'rgb(230, 230, 200)');
      }
    },

    // lily pads (kept out of the middle, where the widgets usually are), some with a flower
    frog({ W, H, cw, r, put, pick }) {
      const PAD = 'rgb(150, 210, 120)', FLOWER = 'rgb(245, 170, 210)';
      const PADS = [
        [" .-~~~-. ", "(   \\   )", " `-...-' "],
        ["  .--.  ", " (  /  )", "  `--'  "],
        [" .-~~~~-. ", "(    \\   )", " `--..--' "],
      ];
      const placed = [], want = 4 + Math.round((W * H) / 180000);
      for (let tries = 0; placed.length < want && tries < 300; tries++) {
        const x = r() * (W - 10 * cw), y = LINE + r() * (H - 4 * LINE);
        const midX = x + 5 * cw, midY = y + LINE;
        if (Math.abs(midX - W / 2) < W * 0.2 && Math.abs(midY - H * 0.47) < H * 0.28) continue;
        if (placed.some(p => Math.hypot(p[0] - midX, p[1] - midY) < 150)) continue;
        placed.push([midX, midY]);
        const art = PADS[Math.floor(r() * PADS.length)], a = 0.14 + r() * 0.08;
        art.forEach((line, row) => {
          for (let c = 0; c < line.length; c++) if (line[c] !== ' ') put(line[c], x + c * cw, y + row * LINE, a, PAD);
        });
        if (r() < 0.4) put('*', x + 3 * cw, y - LINE * 0.6, 0.32, FLOWER);
      }
      const streaks = (W * H) / 45000;
      for (let k = 0; k < streaks; k++) {
        const x = r() * W, y = r() * H, len = 2 + Math.floor(r() * 3);
        for (let i = 0; i < len; i++) put('~', x + i * cw, y, 0.05, 'rgb(160, 215, 200)');
      }
    },

    // two mountain ridges, mist between them, a few stars
    crane({ W, H, cw, r, put, pick }) {
      const ROCK = 'rgb(185, 195, 230)';
      const peak = t => 1 - Math.abs(Math.sin(t));
      const ridge = (base, amp, k1, k2, s1, s2) => x => base - amp * (0.62 * peak(x * k1 + s1) ** 1.6 + 0.38 * peak(x * k2 + s2) ** 1.3);
      const far = ridge(H * 0.7, H * 0.2, 0.0045, 0.011, r() * 9, r() * 9);
      const near = ridge(H * 0.86, H * 0.12, 0.0065, 0.017, r() * 9, r() * 9);
      const drawRidge = (y, alpha, fillTo) => {
        for (let x = 0; x < W + cw; x += cw) {
          const y0 = y(x), y1 = y(x + cw), prev = y(x - cw), dy = y1 - y0;
          const ch = y0 < prev && y0 < y1 ? '^' : dy < -3 ? '/' : dy > 3 ? '\\' : '_';
          put(ch, x, y0, alpha, ROCK);
          for (let k = 1; k < Math.abs(dy) / LINE; k++) put(dy < 0 ? '/' : '\\', x + cw * 0.5, y0 + Math.sign(dy) * k * LINE, alpha, ROCK);
          for (let fy = y0 + LINE; fy < fillTo(x); fy += LINE) if (r() < 0.16) put(pick('.:.'), x, fy, alpha * 0.45, ROCK);
        }
      };
      drawRidge(far, 0.08, x => near(x) - LINE);
      drawRidge(near, 0.13, () => H);
      const mist = 10 + Math.round(W / 140);
      for (let k = 0; k < mist; k++) {
        const x = r() * W, y = H * (0.5 + r() * 0.35), len = 3 + Math.floor(r() * 7);
        for (let i = 0; i < len; i++) if (r() < 0.8) put('-', x + i * cw, y, 0.05, 'rgb(220, 225, 240)');
      }
      const stars = (W * H) / 16000;
      for (let k = 0; k < stars; k++) put(pick('.·.'), r() * W, r() * H * 0.45, 0.04 + r() * r() * 0.15, 'rgb(235, 238, 255)');
    },

    // a shoreline with foam, sand thickening toward the bottom, a few shells
    crab({ W, H, cw, r, put, pick }) {
      const SAND = 'rgb(240, 205, 150)', FOAM = 'rgb(225, 240, 250)', s = r() * 9;
      const shore = x => H * 0.76 + Math.sin(x * 0.005 + s) * H * 0.035 + Math.sin(x * 0.019 + s * 2) * 7;
      for (let x = 0; x < W + cw; x += cw) {
        const y = shore(x);
        put(pick('~~-~'), x, y, 0.15, FOAM);
        if (r() < 0.6) put(pick('~-'), x, y - LINE * 1.3, 0.07, FOAM);
        if (r() < 0.3) put('~', x, y - LINE * 2.8, 0.04, FOAM);
        for (let fy = y + LINE; fy < H + LINE; fy += LINE * 0.75) {
          const t = (fy - y) / (H - y);
          if (r() < 0.18 + 0.4 * t) put(pick(".,:'`."), x + (r() - 0.5) * cw, fy, 0.06 + 0.08 * t, SAND);
        }
      }
      const shells = 3 + Math.floor(r() * 4);
      for (let k = 0; k < shells; k++) {
        const x = r() * W;
        put(pick('@@%'), x, shore(x) + LINE * (1.5 + r() * 4), 0.26, 'rgb(250, 190, 160)');
      }
      const waves = (W * H) / 40000;
      for (let k = 0; k < waves; k++) {
        const x = r() * W, y = r() * H * 0.7, len = 2 + Math.floor(r() * 4);
        for (let i = 0; i < len; i++) put('~', x + i * cw, y, 0.045, 'rgb(150, 205, 235)');
      }
    },
  };

  let species = null;
  let seed = (Math.random() * 2 ** 32) >>> 0;
  let fadeTimer = 0, resizeTimer = 0;
  let shown = false;   // the scene is on (or fading in)
  const fontReady = document.fonts && document.fonts.load ? document.fonts.load(FONT).catch(() => {}) : Promise.resolve();

  function setMood(m) {
    root.style.setProperty('--mood-a', m.a);
    root.style.setProperty('--mood-at', m.at);
    root.style.setProperty('--mood-b', m.b);
  }

  function draw() {
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const scene = species && SCENES[species.id];
    if (!scene) return;
    ctx.font = FONT;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const r = rng(seed);
    const pick = s => s[Math.floor(r() * s.length)];
    const put = (ch, x, y, a, colour) => {
      if (a <= 0.004) return;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = colour;
      ctx.fillText(ch, x, y);
    };
    scene({ W, H, cw: ctx.measureText('M').width, r, put, pick });
    ctx.globalAlpha = 1;
  }

  function show() {
    const on = T.scenery !== false && !!species && !!SCENES[species.id];
    shown = on;
    setMood(on ? MOODS[species.id] || NONE : NONE);
    clearTimeout(fadeTimer);
    canvas.style.opacity = '0';
    if (!on) return;
    // fade the old scene out, draw the new one, fade it in
    fadeTimer = setTimeout(() => fontReady.then(() => { if (!shown) return; draw(); canvas.style.opacity = '1'; }), canvas.dataset.shown ? FADE : 0);
    canvas.dataset.shown = '1';
  }

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (T.scenery !== false && species) draw(); }, 150);
  });

  AG.scenery = {
    // a new animal gets a new scene
    set(sp) { species = sp; seed = (Math.random() * 2 ** 32) >>> 0; show(); },
    // the setting may have been switched on or off; nothing happens if it wasn't
    refresh() { if ((T.scenery !== false) !== shown) show(); },
  };
})();
