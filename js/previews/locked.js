(() => {
"use strict";

/* The pictures for the two locked tiles. Their titles and words live in index.html.
   Nothing here is real: the chart is a fixed-seed random walk made below, and no file is ever read. */

/* ---- Shared by both: one canvas in a 480 x 378 space, and values that ease to a target and stop. ---- */

const WIDE = 480, TALL = 378, SMALL = 235;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const rgb = (a, b, t, alpha = 1) => `rgba(${a.map((v, i) => Math.round(mix(v, b[i], t)))},${alpha})`;

function easel(art, ctx, start, draw) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d");
  const now = {...start}, to = {...start};
  let width = 0, halt = null, dead = false;
  art.append(canvas);

  function paint() {
    if (!width || dead) return;
    g.setTransform(canvas.width / WIDE, 0, 0, canvas.width / WIDE, 0, 0);
    g.clearRect(0, 0, WIDE, TALL + 1);
    draw(g, now, width <= SMALL, width / WIDE);
  }
  function fit() {
    const w = art.clientWidth, px = Math.round(w * Math.min(2, window.devicePixelRatio || 1));
    if (!w || px === canvas.width && w === width) return;
    width = w;
    canvas.width = px;
    canvas.height = Math.round(px * 100 / 127);
    paint();
  }
  function land() {
    Object.assign(now, to);
    paint();
  }
  function tick(_, dt) {
    let busy = false;
    const pull = 1 - Math.exp(-dt / 95);
    for (const k in to) {
      const gap = to[k] - now[k];
      if (Math.abs(gap) < .002) now[k] = to[k];
      else { now[k] += gap * pull; busy = true; }
    }
    paint();
    if (!busy) halt = null;
    return busy;
  }
  /* Give new targets; the loop runs until every value has arrived, then ends itself. */
  function ease(targets) {
    Object.assign(to, targets);
    if (halt || dead) return;
    halt = ctx.loop(tick);
    if (!halt) land();
  }
  const watch = new ResizeObserver(fit);
  watch.observe(art);
  Promise.all([document.fonts.load("700 20px Inter"), document.fonts.load("500 20px Inter")]).then(paint, () => {});
  return {
    to, ease, paint, fit,
    stop() { halt?.(); halt = null; land(); },
    destroy() { dead = true; halt?.(); halt = null; watch.disconnect(); canvas.remove(); }
  };
}

function write(g, text, x, y, size, color, {mono = false, weight = mono ? 600 : 700, align = "left", space = mono ? .04 : -.04} = {}) {
  g.font = `${weight} ${size}px ${mono ? 'Consolas,"Courier New",monospace' : "Inter,Arial,sans-serif"}`;
  g.letterSpacing = size * space + "px";
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillStyle = color;
  g.fillText(text, x, y);
}

/* ---- CStacK: four slabs on one turntable ---- */

const LAYERS = ["PROJECTS", "QUEUES", "TOOLS", "DEVICES"];
const spoken = l => LAYERS[l][0] + LAYERS[l].slice(1).toLowerCase();
const HALF = 95, THICK = 12;

function wind(ring) {
  let area = 0;
  ring.forEach(([u, v], i) => { const [p, q] = ring[(i + 1) % ring.length]; area += u * q - p * v; });
  return area > 0 ? ring : [...ring].reverse();
}
function rounded(u0, v0, u1, v1, r, n = 4) {
  const ring = [];
  [[u1 - r, v0 + r, -90], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180]].forEach(([u, v, from]) => {
    for (let i = 0; i <= n; i++) {
      const t = (from + i * 90 / n) * Math.PI / 180;
      ring.push([u + Math.cos(t) * r, v + Math.sin(t) * r]);
    }
  });
  return wind(ring);
}
const block = (u, v, w, d, h, kind, r = 4) => ({ring: rounded(u - w / 2, v - d / 2, u + w / 2, v + d / 2, r, r > 12 ? 7 : 3), u, v, h, kind});

const SLAB = rounded(-HALF, -HALF, HALF, HALF, 17, 6);
const GLYPH = wind([[42, -50], [-23, -50], [-50, -23], [-50, 27], [-23, 50], [42, 50], [42, 24], [-13, 24], [-23, 14], [-23, -14], [-13, -24], [42, -24]]
  .map(([u, v]) => [u * 1.16 + 4, v * 1.16]));
const FITTINGS = [
  [{ring: GLYPH, u: 0, v: 0, h: 13, kind: "bright"}],
  [-54, -18, 18, 54].flatMap((v, lane) => [4, 3, 5, 2].slice(lane, lane + 1).flatMap(many =>
    Array.from({length: many}, (_, i) => block(62 - i * 31, v, 25, 24, i ? 7 : 13, i ? "plain" : "bright", 5)))),
  [-52, 0, 52].flatMap((v, r) => [-52, 0, 52].map((u, c) => {
    const lit = (r + c) % 2 === 0;
    return block(u, v, 34, 34, lit ? 15 : 7, lit ? "bright" : "plain", lit ? 16.9 : 7);
  })),
  [block(-20, -34, 118, 66, 8, "screen", 7), block(-46, 45, 62, 62, 8, "screen", 7), block(31, 45, 34, 62, 8, "screen", 8), block(70, 45, 18, 26, 5, "bright", 5)]
];
const PAINT = {
  plain: {top: [[38, 116, 98], [56, 150, 126]], light: [42, 122, 103], dark: [13, 58, 52], edge: "rgba(160,255,222,.55)"},
  bright: {top: [[140, 250, 214], [190, 255, 232]], light: [73, 190, 154], dark: [24, 100, 84], edge: "rgba(240,255,248,.9)"},
  screen: {top: [[11, 44, 48], [18, 66, 66]], light: [60, 152, 130], dark: [18, 72, 64], edge: "rgba(150,255,222,.95)"}
};

CRUISE.preview("cstack", (art, ctx) => {
  let pick = 0, lifted = false, staged = false, over = false;
  const open = () => over ? 1 : staged ? .62 : .3;
  const board = easel(art, ctx, {x: 0, y: 0, fan: .3, pick: 0, lift: 0}, draw);

  function camera(l, s, small) {
    const turn = .74 + s.x * .62 + s.fan * s.x * (l - 1.5) * .09, tilt = .47 + s.y * .075;
    const k = small ? 1.24 : 1.04, gap = mix(26 + s.fan * 15, 17, s.lift) * k, near = Math.max(0, 1 - Math.abs(l - s.pick));
    const up = clamp(s.pick - l, 0, 1) * (s.fan * 13 + s.lift * 60), down = clamp(l - s.pick, 0, 1) * s.fan * 7;
    const rise = near * s.lift * (15 + 24 * Math.max(0, 1 - s.pick));
    const cos = Math.cos(turn), sin = Math.sin(turn), cx = small ? 240 : 200, cy = (small ? 217 : 213) + s.lift * 18 + (l - 1.5) * gap - up + down - rise;
    return {cos, sin, tilt, near, cx, cy, k, at: (u, v, h = 0) => [cx + (u * cos - v * sin) * k, cy + (u * sin + v * cos) * tilt * k - h * k]};
  }

  function trace(g, points) {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath();
  }

  function prism(g, cam, ring, h0, h1, light, dark) {
    const low = ring.map(([u, v]) => cam.at(u, v, h0)), rise = (h1 - h0) * cam.k, sides = [];
    low.forEach((p, i) => {
      const q = low[(i + 1) % low.length], dx = q[0] - p[0], dy = q[1] - p[1];
      if (dx < -.01) sides.push([p, q, (p[1] + q[1]) / 2, clamp(.52 - dy / Math.hypot(dx, dy) * .75, 0, 1)]);
    });
    sides.sort((a, b) => a[2] - b[2]).forEach(([p, q, , shade]) => {
      trace(g, [p, q, [q[0], q[1] - rise], [p[0], p[1] - rise]]);
      g.fillStyle = g.strokeStyle = rgb(dark, light, shade);
      g.lineWidth = .5;
      g.fill();
      g.stroke();
    });
    trace(g, low.map(([x, y]) => [x, y - rise]));
  }

  function slab(g, l, cam, small, u) {
    const near = cam.near, glow = near ** 1.5;
    prism(g, cam, SLAB, 0, THICK, rgb3([45, 128, 108], [96, 214, 176], glow), rgb3([9, 45, 43], [20, 92, 78], glow));
    const [, top] = cam.at(-HALF, -HALF, THICK), [, foot] = cam.at(HALF, HALF, THICK);
    const face = g.createLinearGradient(cam.cx - 90, top, cam.cx + 60, foot);
    face.addColorStop(0, rgb([25, 92, 79], [55, 168, 137], glow, .97));
    face.addColorStop(1, rgb([10, 48, 46], [23, 104, 87], glow, .97));
    g.fillStyle = face;
    g.fill();
    if (near > .05) { g.strokeStyle = `rgba(120,255,212,${near * .2})`; g.lineWidth = small ? 7 : 5; g.stroke(); }
    g.strokeStyle = rgb([84, 186, 156], [227, 255, 238], glow, .9);
    g.lineWidth = small ? 1.8 : 1.1;
    g.stroke();

    if (!small) {
      g.strokeStyle = `rgba(132,255,212,${.13 + near * .14})`;
      g.lineWidth = .9;
      g.beginPath();
      for (const j of [-78, -62, 62, 78]) {
        [[j, -84], [j, -72], [j * .9, -62], [j * .9, 84]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](...cam.at(a, b, THICK)));
      }
      g.stroke();
    }
    /* Status lights along the front edge, and the layer's name cut into it when there is room to read it. */
    for (let i = 0; i < 6; i++) {
      const [x, y] = cam.at(72 - i * 9, HALF, 6), hot = i % 3 === l % 3;
      g.fillStyle = hot ? near > .5 ? "#fff48a" : "#c9e07a" : "#58dfb2";
      g.beginPath();
      g.ellipse(x, y, small ? 2.2 : 1.6, small ? 2.6 : 1.9, 0, 0, 7);
      g.fill();
    }
    if (u > .95) {
      const [x, y] = cam.at(-80, HALF, 2.9);
      g.save();
      g.transform(cam.cos, cam.sin * cam.tilt, 0, 1, x, y);
      write(g, LAYERS[l], 0, 0, 8.6, rgb([150, 224, 199], [240, 255, 249], glow), {mono: true, weight: 700, space: .12});
      g.restore();
    }

    FITTINGS[l].map(f => [f.u * cam.sin + f.v * cam.cos, f]).sort((a, b) => a[0] - b[0]).forEach(([, f]) => {
      const tone = PAINT[f.kind];
      prism(g, cam, f.ring, THICK, THICK + f.h, tone.light, tone.dark);
      const [x, y] = cam.at(f.u, f.v, THICK + f.h), fill = g.createLinearGradient(x - 34, y - 26, x + 30, y + 26);
      fill.addColorStop(0, `rgb(${tone.top[1]})`);
      fill.addColorStop(1, `rgb(${tone.top[0]})`);
      g.fillStyle = fill;
      g.fill();
      g.strokeStyle = tone.edge;
      g.lineWidth = f.kind === "screen" ? 1.3 : .7;
      g.stroke();
    });
  }
  const rgb3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

  function draw(g, s, small, u) {
    const back = g.createRadialGradient(205, 190, 0, 230, 200, 320);
    back.addColorStop(0, "#1c6a56");
    back.addColorStop(.5, "#0d3b38");
    back.addColorStop(1, "#051316");
    g.fillStyle = back;
    g.fillRect(0, 0, WIDE, TALL + 1);

    const cams = LAYERS.map((_, l) => camera(l, s, small)), ground = {...cams[3], cy: cams[3].cy};
    g.fillStyle = "rgba(151,232,205,.3)";
    for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) {
      const far = Math.hypot(i, j);
      if (far > 9.6) continue;
      const [x, y] = ground.at(i * 27, j * 27, -10);
      g.globalAlpha = clamp(1.15 - far / 9.6, 0, 1);
      g.fillRect(x - .8, y - .6, 1.7, 1.3);
    }
    g.globalAlpha = 1;
    g.save();
    g.translate(cams[3].cx, cams[3].cy + 12);
    g.scale(1, cams[3].tilt);
    const shade = g.createRadialGradient(0, 0, 60, 0, 0, 165);
    shade.addColorStop(0, "rgba(1,10,11,.85)");
    shade.addColorStop(1, "rgba(1,10,11,0)");
    g.fillStyle = shade;
    g.fillRect(-170, -170, 340, 340);
    g.restore();

    for (let l = 3; l >= 0; l--) {
      slab(g, l, cams[l], small, u);
      if (!l) break;
      /* Links from this slab up to the next one; they stretch as the stack opens. */
      const bright = Math.max(cams[l].near, cams[l - 1].near);
      g.lineCap = "round";
      for (const [a, b] of [[-80, -80], [80, -80], [-80, 80], [80, 80]]) {
        const p = cams[l].at(a, b, THICK), q = cams[l - 1].at(a, b, 0);
        g.beginPath();
        g.moveTo(...p);
        g.lineTo(...q);
        g.strokeStyle = "rgba(4,30,29,.7)";
        g.lineWidth = 4.4;
        g.stroke();
        g.strokeStyle = `rgba(122,255,214,${.42 + bright * .5})`;
        g.lineWidth = 1.7;
        g.stroke();
      }
    }

    write(g, "CStacK", 21, small ? 40 : 36, small ? 30.7 : 24, "#f0fffa");
    if (small) {
      write(g, LAYERS[Math.round(s.pick)], 459, 36, 21, "#9dffdc", {mono: true, align: "right", space: 0});
      return;
    }
    LAYERS.forEach((name, l) => {
      const cam = cams[l], near = cam.near, y = cam.cy - 1;
      const edge = Math.max(...SLAB.map(([a, b]) => cam.at(a, b)[0]));
      g.strokeStyle = `rgba(150,255,220,${.28 + near * .6})`;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(edge + 4, y);
      g.lineTo(361, y);
      g.stroke();
      g.fillStyle = near > .5 ? "#f1fff9" : "#6fd8b4";
      g.beginPath();
      g.arc(361, y, 1.6 + near * 1.3, 0, 7);
      g.fill();
      write(g, name, 370, y + 5, 14.5 + near * 1.8, rgb([130, 205, 180], [244, 255, 251], near), {mono: true, weight: near > .5 ? 700 : 500, space: .02});
    });
    LAYERS.forEach((_, l) => {
      const near = cams[l].near;
      g.fillStyle = rgb([58, 112, 98], [160, 255, 222], near);
      g.beginPath();
      g.roundRect(21 + l * 21, 349, 16, 4.6, 2.3);
      g.fill();
    });
    write(g, `0${Math.round(s.pick) + 1} / 04`, 459, 355, 14, "#b2daca", {mono: true, align: "right"});
  }

  function choose(l) {
    if (l === pick) return;
    pick = l;
    ctx.update();
  }
  function lift() {
    lifted = !lifted;
    board.ease({lift: lifted ? 1 : 0, fan: open()});
    ctx.sfx(lifted ? "whoosh" : "click");
    ctx.update();
    return `${spoken(pick)} layer ${lifted ? "lifted" : "lowered"}`;
  }
  function move(dir) {
    choose(clamp(pick + dir, 0, 3));
    board.ease({pick, fan: Math.max(open(), .62)});
    ctx.sfx("tick");
    return `${spoken(pick)}, layer ${pick + 1} of 4${lifted ? ", lifted" : ""}`;
  }

  return {
    hint: "Move to turn and fan the stack · ← → choose a layer · Click to lift it",
    hintTouch: "Drag to turn and fan the stack · Tap to lift a layer",
    pose(x, y) {
      over = true;
      choose(Math.round((clamp(y, -1, 1) + 1) * 1.5));
      board.ease({x, y, pick, fan: 1});
    },
    rest() {
      over = false;
      if (!staged) { choose(0); lifted = false; }
      board.ease({x: 0, y: 0, pick, fan: open(), lift: lifted ? 1 : 0});
    },
    step: move,
    press: lift,
    key(event) {
      const dir = {ArrowUp: -1, ArrowDown: 1}[event.key];
      if (!dir || !staged) return false;
      ctx.announce(move(dir));
      return true;
    },
    mode(m) {
      staged = m === "stage";
      if (!staged) lifted = false;
      board.ease({fan: open(), lift: lifted ? 1 : 0});
    },
    get actions() {
      return [{id: "lift", label: "Lift layer", ariaLabel: `Lift the ${spoken(pick)} layer`, pressed: lifted, onClick: lift}];
    },
    status: () => `${spoken(pick)} · layer ${pick + 1} of 4${lifted ? " · lifted" : ""}`,
    stop: board.stop,
    destroy: board.destroy
  };
});

/* ---- Spooly: a tesseract and a synthetic candle chart ---- */

/* Fixed-seed random walk around 100. Made up here, the same on every load, and about nothing. */
const BARS = 128;
function walk(seed, swing, pull) {
  const next = () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  let last = 100, push = 0;
  return Array.from({length: BARS}, () => {
    push = push * .72 + (next() - .5) * swing;
    const open = last, close = open + push + (next() - .5) * swing * .8 + (100 - open) * pull;
    last = close;
    return {
      open, close, high: Math.max(open, close) + next() * swing * .55, low: Math.min(open, close) - next() * swing * .55,
      volume: clamp(.16 + next() * .42 + Math.abs(close - open) / swing * .5, .1, 1)
    };
  });
}
const SERIES = [walk(20417, 2.1, .035), walk(90210, 3, .06)];
const ZOOMS = [16, 24, 40, 60, 88];
const PLOT = {left: 21, right: 414, top: 104, floor: 252, base: 318};
const CORNERS = Array.from({length: 16}, (_, i) => [1, 2, 4, 8].map(bit => i & bit ? 1 : -1));
const EDGES = CORNERS.flatMap((_, i) => [1, 2, 4, 8].filter(bit => !(i & bit)).map(bit => [i, i | bit, bit === 8]));

CRUISE.preview("spooly", (art, ctx) => {
  let series = 0, zoom = 2, first = 60, spot = .64, staged = false, over = false, spin = 0, rolled = 0;
  const shown = () => ZOOMS[zoom];
  const bar = () => clamp(Math.floor(first + spot * shown()), 0, BARS - 1);
  const value = (i, k, m = series) => mix(SERIES[0][i][k], SERIES[1][i][k], m);

  function range(from, count) {
    let lo = Infinity, hi = -Infinity;
    for (let i = from; i < Math.min(BARS, from + count); i++) {
      lo = Math.min(lo, SERIES[series][i].low);
      hi = Math.max(hi, SERIES[series][i].high);
    }
    const air = (hi - lo) * .06;
    return {lo: lo - air, hi: hi + air};
  }
  const scene = () => ({first, count: shown(), bar: bar(), series, ...range(first, shown())});
  const board = easel(art, ctx, {...scene(), x: 0, y: 0, spin: 0, focus: 0}, draw);
  const go = extra => board.ease({...scene(), spin, ...extra});

  function tesseract(g, cx, cy, size, s, ghost) {
    const f = .5 + s.x * .7 + s.spin, h = .62 + s.y * .6, q = .42 + s.x * .35 + s.spin * .5;
    const [cf, sf, ch, sh, cq, sq] = [Math.cos(f), Math.sin(f), Math.cos(h), Math.sin(h), Math.cos(q), Math.sin(q)];
    const points = CORNERS.map(([a, b, d, w]) => {
      const a1 = a * cf - w * sf, w1 = a * sf + w * cf, b1 = b * ch - d * sh, d1 = b * sh + d * ch;
      const k = 1.62 / (2.5 - w1 * .8), x = (a1 * cq - d1 * sq) * k, z = (a1 * sq + d1 * cq) * k, near = 3.6 / (4.4 - z);
      return [cx + x * size * near, cy + (b1 * k + z * .22) * size * near, z];
    });
    g.lineCap = "round";
    [...EDGES].sort((m, n) => points[m[0]][2] + points[m[1]][2] - points[n[0]][2] - points[n[1]][2]).forEach(([i, j, link]) => {
      const p = points[i], r = points[j], depth = clamp((p[2] + r[2]) / 4 + .5, 0, 1);
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(r[0], r[1]);
      const tone = link ? "163,134,255" : "97,233,255";
      if (!ghost) { g.strokeStyle = `rgba(${tone},${.1 + depth * .14})`; g.lineWidth = 5; g.stroke(); }
      g.strokeStyle = `rgba(${tone},${ghost ? .05 + depth * .1 : .42 + depth * .58})`;
      g.lineWidth = ghost ? 1.4 : 1 + depth * .9;
      g.stroke();
    });
    if (ghost) return;
    points.forEach(([x, y, z]) => {
      g.fillStyle = z > 0 ? "#f0fcff" : "#8fb6e8";
      g.beginPath();
      g.arc(x, y, z > 0 ? 1.9 : 1.3, 0, 7);
      g.fill();
    });
  }

  function draw(g, s, small, u) {
    const back = g.createLinearGradient(0, 0, 0, TALL);
    back.addColorStop(0, "#121a38");
    back.addColorStop(1, "#080b18");
    g.fillStyle = back;
    g.fillRect(0, 0, WIDE, TALL + 1);
    for (const [x, y, r, tone] of [[56, 40, 200, "84,190,255"], [400, 250, 260, "126,84,255"]]) {
      const pool = g.createRadialGradient(x, y, 0, x, y, r);
      pool.addColorStop(0, `rgba(${tone},.24)`);
      pool.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = pool;
      g.fillRect(0, 0, WIDE, TALL + 1);
    }

    const {left, top} = PLOT, right = small ? 459 : PLOT.right, floor = small ? 268 : PLOT.floor, base = small ? 356 : PLOT.base;
    const count = small ? s.count * .6 : s.count, start = small ? s.first + s.count * .4 : s.first;
    const pitch = (right - left) / count, body = Math.max(1.4, pitch * .66);
    const X = i => left + (i - start + .5) * pitch, Y = v => floor - (v - s.lo) / (s.hi - s.lo) * (floor - top);
    const lean = {x: clamp(pitch * .2, .8, 3.4) * (1 - s.x * .5), y: clamp(pitch * .16, .7, 2.6) * (1 + s.y * .3)};
    tesseract(g, 236 - s.x * 9, 196 - s.y * 6, 118, s, true);

    const at = clamp(Math.round(s.bar), 0, BARS - 1), cross = X(s.bar), mark = Y(value(at, "close", s.series));
    const tidy = [.5, 1, 2, 5, 10].find(t => (s.hi - s.lo) / t <= 5.4) || 20;
    g.lineWidth = .8;
    for (let v = Math.ceil(s.lo / tidy) * tidy; v < s.hi; v += tidy) {
      const y = Y(v);
      g.strokeStyle = "rgba(122,146,212,.2)";
      g.beginPath();
      g.moveTo(left, y);
      g.lineTo(right, y);
      g.stroke();
      if (!small && Math.abs(y - mark) > 13) write(g, tidy < 1 ? v.toFixed(1) : String(Math.round(v)), 459, y + 4, 11.5, "#8e9bb9", {mono: true, weight: 500, align: "right", space: 0});
    }

    g.save();
    g.beginPath();
    g.rect(left, top - 8, right - left + pitch * .1, base - top + 10);
    g.clip();
    const band = g.createLinearGradient(0, top - 8, 0, base);
    band.addColorStop(0, "rgba(151,205,255,0)");
    band.addColorStop(.6, `rgba(151,205,255,${.16 + s.focus * .12})`);
    band.addColorStop(1, "rgba(151,205,255,.05)");
    g.fillStyle = band;
    g.fillRect(cross - pitch * .6, top - 8, pitch * 1.2, base - top + 8);

    for (let i = Math.max(0, Math.floor(start) - 1); i < Math.min(BARS, start + count + 1); i++) {
      const o = value(i, "open", s.series), c = value(i, "close", s.series), up = c >= o, x = X(i), hot = i === at;
      const y0 = Y(Math.max(o, c)), tall = Math.max(1.4, Math.abs(Y(o) - Y(c))), volume = value(i, "volume", s.series) * (base - floor - 14);
      const [face, side, lid] = up ? ["#61e9ff", "#1b7fa8", "#c4f8ff"] : ["#a586ff", "#503aa8", "#dccfff"];
      g.strokeStyle = hot ? "#ffffff" : up ? "#8df0ff" : "#c0aaff";
      g.lineWidth = clamp(pitch * .13, .8, 2);
      g.beginPath();
      g.moveTo(x, Y(value(i, "high", s.series)));
      g.lineTo(x, Y(value(i, "low", s.series)));
      g.stroke();
      const l = x - body / 2, r = x + body / 2;
      g.fillStyle = side;
      g.beginPath();
      g.moveTo(r, y0); g.lineTo(r + lean.x, y0 - lean.y); g.lineTo(r + lean.x, y0 + tall - lean.y); g.lineTo(r, y0 + tall);
      g.fill();
      g.fillStyle = lid;
      g.beginPath();
      g.moveTo(l, y0); g.lineTo(l + lean.x, y0 - lean.y); g.lineTo(r + lean.x, y0 - lean.y); g.lineTo(r, y0);
      g.fill();
      g.fillStyle = hot ? up ? "#c9f8ff" : "#d9ccff" : face;
      g.fillRect(l, y0, body, tall);
      g.globalAlpha = hot ? 1 : .5;
      g.fillStyle = face;
      g.fillRect(l, base - volume, body, volume);
      g.globalAlpha = 1;
    }
    g.restore();

    const close = value(at, "close", s.series), open = value(at, "open", s.series), y = mark;
    g.setLineDash([3, 3.4]);
    g.strokeStyle = `rgba(205,226,255,${.42 + s.focus * .45})`;
    g.lineWidth = small ? 1.6 : 1;
    g.beginPath();
    g.moveTo(cross, top - 6);
    g.lineTo(cross, base);
    if (!small) { g.moveTo(left, y); g.lineTo(right + 4, y); }
    g.stroke();
    g.setLineDash([]);

    tesseract(g, small ? 50 : 50, small ? 48 : 49, small ? 27 : 25, s, false);
    write(g, "Spooly", small ? 92 : 91, small ? 46 : 45, small ? 30.7 : 24, "#f1f6ff");
    write(g, "SIMULATED", 459, small ? 36 : 31, small ? 21 : 14, "#8cefff", {mono: true, align: "right", space: small ? 0 : .06});
    const tag = close.toFixed(2), n = String(at + 1).padStart(3, "0");
    if (small) {
      write(g, tag, 459, 74, 27, "#ffffff", {mono: true, align: "right", weight: 700, space: 0});
      return;
    }
    write(g, `SERIES ${s.series > .5 ? "B" : "A"}`, 91, 64, 12.5, "#b7a4ff", {mono: true});
    write(g, `BAR ${n}`, 459 - 104, 58, 14, "#a9b8da", {mono: true, align: "right", space: 0});
    write(g, `CLOSE ${tag}`, 459, 58, 14, "#ffffff", {mono: true, align: "right", weight: 700, space: 0});

    g.fillStyle = close >= open ? "#61e9ff" : "#b096ff";
    g.beginPath();
    g.roundRect(right + 3, y - 8.5, 43, 17, 4);
    g.fill();
    write(g, tag, right + 24.5, y + 4, 11.5, "#0a1024", {mono: true, weight: 700, align: "center", space: 0});

    /* The other values sit in one line above the chart, where they never cover a candle; they need a large frame. */
    if (u > 1.05) {
      let x = 459;
      [["VOLUME", String(Math.round(value(at, "volume", s.series) * 100))], ["LOW", value(at, "low", s.series).toFixed(2)],
        ["HIGH", value(at, "high", s.series).toFixed(2)], ["OPEN", open.toFixed(2)]].forEach(([name, v]) => {
        write(g, v, x, 80, 10.5, "#dfe8ff", {mono: true, align: "right", space: 0});
        x -= v.length * 5.8 + 5;
        write(g, name, x, 80, 10.5, "#8496c2", {mono: true, weight: 500, align: "right", space: 0});
        x -= name.length * 5.8 + 13;
      });
    }
    /* Overview: all 128 bars, with the visible window marked. */
    const y0 = 360, high = 26, step = (459 - left) / BARS, all = SERIES.map(set => [Math.min(...set.map(b => b.low)), Math.max(...set.map(b => b.high))]);
    const lo = mix(all[0][0], all[1][0], s.series), hi = mix(all[0][1], all[1][1], s.series);
    g.beginPath();
    g.moveTo(left, y0);
    for (let i = 0; i < BARS; i++) g.lineTo(left + (i + .5) * step, y0 - (value(i, "close", s.series) - lo) / (hi - lo) * high);
    g.lineTo(459, y0);
    g.fillStyle = "rgba(122,146,212,.24)";
    g.fill();
    g.fillStyle = "rgba(150,190,255,.16)";
    g.strokeStyle = "#a98cff";
    g.lineWidth = 1.3;
    g.beginPath();
    g.roundRect(left + s.first * step, y0 - high - 3, s.count * step, high + 6, 4);
    g.fill();
    g.stroke();
    g.fillStyle = "#e9f6ff";
    g.fillRect(left + (s.bar + .5) * step - .7, y0 - high, 1.4, high);
  }

  const read = () => `bar ${bar() + 1} of ${BARS}, close ${SERIES[series][bar()].close.toFixed(2)}`;

  function pan(by) {
    const was = first;
    first = clamp(first + by, 0, BARS - shown());
    spin += (first - was) * .045;
    return first !== was;
  }
  function step(dir) {
    if (!pan(dir)) spot = clamp((bar() - first + dir + .5) / shown(), .5 / shown(), 1 - .5 / shown());
    go({focus: 1});
    ctx.sfx("tick");
    return "Simulated " + read();
  }
  function magnify(dir) {
    const next = clamp(zoom + dir, 0, ZOOMS.length - 1);
    if (next === zoom) return dir < 0 ? "Closest zoom" : "Widest zoom";
    const held = bar();
    zoom = next;
    first = clamp(Math.round(held - spot * shown()), 0, BARS - shown());
    spot = clamp((held - first + .5) / shown(), 0, .999);
    go({focus: 1});
    ctx.sfx("tick");
    ctx.update();
    return `${shown()} candles in view`;
  }
  function swap() {
    series = 1 - series;
    spin += Math.PI / 2;
    go();
    ctx.sfx("whoosh");
    ctx.update();
    return `Simulated series ${series ? "B" : "A"}`;
  }
  /* Attached only while the preview is in the stage, so a tile never holds the page's scroll. */
  function wheel(event) {
    if (event.ctrlKey || event.metaKey) return;
    const size = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? 300 : 1;
    rolled += (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * size / 34;
    const whole = Math.trunc(rolled);
    rolled -= whole;
    const room = event.deltaY + event.deltaX < 0 ? first > 0 : first < BARS - shown();
    if (room) event.preventDefault();
    if (whole && pan(whole)) go({focus: 1});
  }

  return {
    hint: "Move to read a candle · Scroll or ← → to pan · ↑ ↓ to zoom · Click to swap series",
    hintTouch: "Drag to read a candle · Tap to swap series",
    pose(x, y) {
      over = true;
      spot = clamp(((x + 1) * WIDE / 2 - PLOT.left) / (PLOT.right - PLOT.left), 0, .999);
      go({x, y, focus: 1});
    },
    rest() {
      over = false;
      if (!staged) spot = .64;
      go({x: 0, y: 0, focus: staged ? .55 : 0});
    },
    step,
    press: swap,
    key(event) {
      const dir = {ArrowUp: -1, ArrowDown: 1}[event.key];
      if (!dir || !staged) return false;
      ctx.announce(magnify(dir));
      return true;
    },
    mode(m) {
      staged = m === "stage";
      ctx.surface.removeEventListener("wheel", wheel);
      if (staged) ctx.surface.addEventListener("wheel", wheel, {passive: false});
      else if (series || zoom !== 2 || first !== 60) { series = 0; zoom = 2; first = 60; spot = .64; }
      go({focus: over ? 1 : staged ? .55 : 0});
    },
    get actions() {
      return [
        {id: "series", label: series ? "Show series A" : "Show series B", onClick: swap},
        {id: "in", label: "Zoom in", disabled: zoom === 0, onClick: () => magnify(-1)},
        {id: "out", label: "Zoom out", disabled: zoom === ZOOMS.length - 1, onClick: () => magnify(1)}
      ];
    },
    status: () => `Simulated series ${series ? "B" : "A"} · ${shown()} candles`,
    stop: board.stop,
    destroy() {
      ctx.surface.removeEventListener("wheel", wheel);
      board.destroy();
    }
  };
});
})();
