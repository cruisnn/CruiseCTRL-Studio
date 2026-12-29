(() => {
"use strict";

/* Local canvas for the simulated chart. */
const WIDE = 480, TALL = 378, SMALL = 235;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;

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
