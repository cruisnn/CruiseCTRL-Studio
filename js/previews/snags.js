"use strict";
/* Snags: a retro television you can tune.
   The set is CSS 3D: flat panels wrapped round a rounded cabinet, sized in cqw. The screen is one canvas.
   The six channels are six moments of the Snags logo film. The film is the Snags site's own renderer
   (assets/snags-motion.js), copied unchanged and drawn exactly as that site draws it.
   One clock (tick) runs only while a channel is tuning in, and ends itself. */
(() => {
  const TAU = Math.PI * 2;
  const BURST = 300;     // ms of static after a channel change
  const LOCK = 240;      // ms for the picture to stop rolling
  const POWER = {on: 420, off: 620};

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => 1 - (1 - t) ** 3;
  const smooth = t => t * t * (3 - 2 * t);
  const two = n => "0" + n;

  function seeded(seed) {
    return () => {
      seed = seed + 0x6d2b79f5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function sheet(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  /* ---- Shared, read-only textures ---- */
  let walnut = "", snow = null;

  /* Walnut veneer: wrapped value noise bent into rings, grain running left to right. */
  function wood() {
    if (walnut) return walnut;
    const w = 512, h = 256, c = sheet(w, h);
    // Read back once, so it stays in main memory and the page does not wait for the GPU.
    const g = c.getContext("2d", {willReadFrequently: true}), data = g.createImageData(w, h);
    const random = seeded(11), lattice = Float32Array.from({length: 4096}, random);
    const at = (x, y) => lattice[(x * 37 + y * 101 + x * y * 7) & 4095];
    const noise = (x, y, px, py) => {
      const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
      const x0 = xi % px, x1 = (xi + 1) % px, y0 = yi % py, y1 = (yi + 1) % py;
      return lerp(lerp(at(x0, y0), at(x1, y0), u), lerp(at(x0, y1), at(x1, y1), u), v);
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const bend = noise(u * 3, v * 4, 3, 4) * 1.5 + noise(u * 7, v * 9, 7, 9) * .35;
      const ring = Math.sin((v * 7 + bend) * TAU) * .5 + .5;
      const streak = noise(u * 5, v * 84, 5, 84);
      const pore = noise(u * 22, v * 128, 22, 128);
      const tone = clamp(.2 + ring * .34 + streak * .42 - (pore > .76 ? .22 : 0));
      const i = (y * w + x) * 4;
      data.data[i] = lerp(66, 190, tone);
      data.data[i + 1] = lerp(32, 116, tone);
      data.data[i + 2] = lerp(17, 64, tone);
      data.data[i + 3] = 255;
    }
    g.putImageData(data, 0, 0);
    return walnut = "url(" + c.toDataURL("image/jpeg", .82) + ")";
  }
  /* Four frames of television snow. */
  function flakes() {
    if (snow) return snow;
    const random = seeded(29);
    return snow = Array.from({length: 4}, () => {
      const c = sheet(200, 164), g = c.getContext("2d"), data = g.createImageData(200, 164);
      for (let i = 0; i < data.data.length; i += 4) {
        const v = Math.min(255, random() ** 2.1 * 330);
        data.data[i] = v; data.data[i + 1] = v; data.data[i + 2] = Math.min(255, v * 1.08); data.data[i + 3] = 255;
      }
      g.putImageData(data, 0, 0);
      return c;
    });
  }

  function shine(g, x, y, r, stops, inner = 0) {
    const s = g.createRadialGradient(x, y, inner, x, y, r);
    stops.forEach(([at, colour]) => s.addColorStop(at, colour));
    return s;
  }

  /* ---- The six channels ----
     Tuning to a channel plays the stretch of film (in film seconds) that leads into its moment, then holds there.
     Stepping forward from 1 round to 1 again plays the whole film in order. */
  const stages = [
    {name: "the Snags wordmark", from: 4.1, to: 5.5},
    {name: "the Snags S", from: 5.5, to: 6.599},
    {name: "three snags", from: 0, to: 2.3},
    {name: "snags sorted", from: 2.3, to: 2.9},
    {name: "on the barbecue", from: 2.9, to: 3.54},
    {name: "hood down", from: 3.54, to: 4.1}
  ];
  const COUNT = stages.length;


  /* ---- The set ---- */
  const BODY = {w: 60, h: 41, d: 25, r: 5};

  /* One flat panel on the skin of the cabinet. deg is the way it faces: 0 up, 90 right, -90 left. */
  function panel(cx, cy, deg, out, length, along) {
    const lit = Math.cos((deg + 24) * Math.PI / 180);
    const dark = clamp(.4 - .4 * lit, 0, .74).toFixed(3), gleam = clamp((lit - .8) * .9, 0, .2).toFixed(3);
    return `<i class="skin" style="width:${length.toFixed(3)}cqw;margin-left:${(-length / 2).toFixed(3)}cqw;--dark:${dark};--gleam:${gleam};--along:${(-along).toFixed(2)}cqw;` +
      `transform:translate3d(${cx}cqw,${cy}cqw,0) rotateZ(${deg}deg) translateY(${(-out).toFixed(3)}cqw) rotateX(90deg)"></i>`;
  }
  function cabinet() {
    const {w, h, r} = BODY, steps = 6, half = 45 / steps, out = r * Math.cos(half * Math.PI / 180), chord = 2 * r * Math.sin(half * Math.PI / 180) + .14;
    const flat = w - 2 * r, tall = h - 2 * r, arc = r * Math.PI / 2;
    let html = panel(0, 0, 0, h / 2, flat + .1, 0) + panel(0, 0, 90, w / 2, tall + .1, flat + arc) + panel(0, 0, -90, w / 2, tall + .1, -tall - arc);
    for (const [sx, sy, from, start] of [[1, -1, 0, flat], [-1, -1, -90, -arc], [1, 1, 90, flat + arc + tall], [-1, 1, -180, -arc * 2 - tall]]) {
      for (let i = 0; i < steps; i++) html += panel(sx * (w / 2 - r), sy * (h / 2 - r), from + half * (2 * i + 1), out, chord, start + arc * i / steps);
    }
    return html;
  }
  /* The tube outline: a superellipse, so all four edges bow like real glass. */
  const outline = "polygon(" + Array.from({length: 72}, (_, i) => {
    const a = i / 72 * TAU, c = Math.cos(a), s = Math.sin(a), n = 2 / 6.4;
    return (50 + 50 * Math.sign(c) * Math.abs(c) ** n).toFixed(2) + "% " + (50 + 50 * Math.sign(s) * Math.abs(s) ** n).toFixed(2) + "%";
  }).join(",") + ")";

  const markup = () => `
    <span class="wall"></span><span class="room"></span><span class="halo"></span>
    <span class="set">
      <i class="shade"></i><i class="pool"></i>
      <i class="leg bl"></i><i class="leg br"></i><i class="leg fl"></i><i class="leg fr"></i>
      <i class="rod left"><b></b></i><i class="rod right"><b></b></i><i class="dome"></i>
      ${cabinet()}
      <i class="lip a"></i><i class="lip b"></i>
      <span class="face">
        <span class="mask"><span class="tube"><canvas></canvas><b class="osd"></b><i class="shine"></i></span></span>
        <span class="deck">
          <span class="dial big">${[1, 2, 3, 4, 5, 6].map(n => `<b class="num" style="--at:${(n - 1) * 60}deg">${n}</b>`).join("")}<i class="side"></i><i class="side"></i><i class="side"></i><i class="cap"></i><i class="mark"></i></span>
          <span class="dial small"><i class="side"></i><i class="side"></i><i class="cap"></i><i class="mark"></i></span>
          <i class="grille"></i>
          <span class="badge"><img alt="" draggable="false" decoding="async"></span>
          <i class="lamp"></i>
        </span>
      </span>
    </span>`;

  CRUISE.preview("snags", (art, ctx) => {
    art.innerHTML = markup();
    const find = sel => art.querySelector(sel);
    const tube = find(".tube"), canvas = find("canvas"), osd = find(".osd"), badge = find(".badge img");
    const view = canvas.getContext("2d"), pic = sheet(1, 1), brush = pic.getContext("2d");
    find(".set").style.setProperty("--wood", wood());
    tube.style.clipPath = outline;

    let index = 0, on = true, turn = 0;
    let anim = null;                     // {kind: "tune" | "on" | "off", from, at, span}
    let halt = null, film = null, drawn = NaN, lines = null, vignette = null;

    /* ---- screen ---- */
    function size() {
      const ratio = Math.min(2, (window.devicePixelRatio || 1) * 1.12);
      const w = Math.round(tube.clientWidth * ratio), h = Math.round(tube.clientHeight * ratio);
      if (!w || !h || w === canvas.width && h === canvas.height) return;
      canvas.width = pic.width = w; canvas.height = pic.height = h;
      drawn = NaN;
      const pitch = Math.max(3, Math.round(h / 130)), strip = sheet(1, pitch), g = strip.getContext("2d");
      g.fillStyle = "#04080c"; g.globalAlpha = .17; g.fillRect(0, 0, 1, Math.max(1, Math.round(pitch * .4)));
      lines = h > 260 ? view.createPattern(strip, "repeat") : null;
      vignette = view.createRadialGradient(w * .5, h * .47, h * .34, w * .5, h * .5, w * .68);
      vignette.addColorStop(0, "#05080c00"); vignette.addColorStop(.62, "#05080c1c"); vignette.addColorStop(1, "#05080ca6");
      paint(performance.now());
    }
    /* The film at film second t. It is drawn again only when t changes. */
    function picture(t) {
      if (t === drawn) return;
      drawn = t;
      const w = pic.width, h = pic.height;
      if (film) return film.drawFrame(brush, w, h, t, "roll", "sweep");
      /* The film did not load: the logo file on the brand's paper. */
      const wide = w * .73, tall = wide * 100 / 378;
      brush.fillStyle = "#faf8f4"; brush.fillRect(0, 0, w, h);
      if (badge.naturalWidth) brush.drawImage(badge, (w - wide) / 2, (h - tall) / 2, wide, tall);
    }
    function hiss(amount, now) {
      const w = canvas.width, h = canvas.height, tiles = flakes(), frame = Math.floor(now / 34), random = seeded(frame);
      const cell = Math.max(1.4, w / 176), dx = random() * 60 * cell, dy = random() * 40 * cell;
      view.globalAlpha = amount;
      view.imageSmoothingEnabled = false;
      for (let px = -dx; px < w; px += 200 * cell) for (let py = -dy; py < h; py += 164 * cell) view.drawImage(tiles[frame % 4], px, py, 200 * cell, 164 * cell);
      view.imageSmoothingEnabled = true;
      for (let i = 0; i < 3; i++) {
        view.globalAlpha = amount * (.12 + random() * .3);
        view.fillStyle = i ? "#000" : "#fff";
        view.fillRect(0, random() * h, w, h * (.03 + random() * .12));
      }
      view.globalAlpha = 1;
    }
    function paint(now) {
      const w = canvas.width, h = canvas.height, e = anim ? now - (anim.at ?? now) : 0;
      if (!w || !lines && !vignette) return;
      view.setTransform(1, 0, 0, 1, 0, 0);
      const idle = view.createRadialGradient(w * .42, h * .38, 0, w * .5, h * .5, w * .64);
      idle.addColorStop(0, "#3b443f"); idle.addColorStop(.6, "#1e2523"); idle.addColorStop(1, "#0a0d0d");
      view.fillStyle = idle; view.fillRect(0, 0, w, h);
      if (!on && !anim) return;

      const stage = stages[index];
      let t = stage.to, wide = 1, tall = 1, white = 0, roll = 0, noise = 0;
      if (anim?.kind === "tune") {
        if (e < BURST) {
          t = e < BURST * .3 ? stages[anim.from].to : stage.from;
          noise = e < 50 ? .7 : .94;
          roll = e / BURST * .5;
        } else {
          /* The picture locks on the first frame of the stretch, then the film runs at its own speed. */
          const lock = clamp((e - BURST) / LOCK);
          t = Math.min(stage.to, stage.from + Math.max(0, e - BURST - LOCK) / 1000);
          roll = (1 - ease(lock)) * .62; noise = (1 - lock) * .55; white = (1 - lock) * .3;
        }
      } else if (anim?.kind === "off") {
        const a = clamp(e / 130), b = clamp((e - 120) / 190);
        tall = Math.max(.012, 1 - a * a); wide = Math.max(.016, 1 - smooth(b)); white = a;
        if (e > 310) {
          const c = clamp((e - 310) / 310), r = h * lerp(.07, .012, c);
          view.fillStyle = shine(view, w / 2, h / 2, r * 3, [[0, `rgb(255 255 255 / ${1 - c * c})`], [.25, `rgb(220 240 255 / ${.8 * (1 - c)})`], [1, "rgb(190 220 255 / 0)"]]);
          view.fillRect(0, 0, w, h);
          return;
        }
      } else if (anim?.kind === "on") {
        const a = clamp(e / 110), b = clamp((e - 100) / 200);
        wide = Math.max(.02, ease(a)); tall = Math.max(.012, ease(b)); white = 1 - smooth(clamp((e - 120) / 300));
        t = Math.min(stage.to, stage.from + Math.max(0, e - POWER.on) / 1000);
      }
      picture(t);
      const pw = w * wide, ph = h * tall, px = (w - pw) / 2, py = (h - ph) / 2;
      if (roll) {
        const slip = roll * h, bar = h * .07;
        view.fillStyle = "#06080a"; view.fillRect(0, 0, w, h);
        view.drawImage(pic, 0, slip); view.drawImage(pic, 0, slip - h - bar);
      } else view.drawImage(pic, px, py, pw, ph);
      if (noise) hiss(noise, now);
      if (white) {view.fillStyle = `rgb(240 248 255 / ${white * .92})`; view.fillRect(px, py, pw, ph);}
      if (lines) {view.fillStyle = lines; view.fillRect(px, py, pw, ph);}
      view.fillStyle = vignette; view.fillRect(px, py, pw, ph);
    }

    /* ---- the only clock ---- */
    function tick(now) {
      if (anim) {
        anim.at ??= now;
        if (now - anim.at >= anim.span) anim = null;
      }
      paint(now);
      if (anim) return;
      halt = null;
      return false;
    }
    function land() {
      halt = null; anim = null;
      paint(0);
    }
    function run(kind, span, from) {
      anim = {kind, span, from, at: undefined};
      if (halt) return;
      halt = ctx.loop(tick);
      if (!halt) land();
    }

    /* ---- controls ---- */
    const reel = () => (stages[index].to - stages[index].from) * 1000;
    function dress() {
      art.style.setProperty("--night", on ? 0 : .3);
      art.style.setProperty("--turn", turn + "deg");
      art.classList.toggle("is-off", !on);
      ctx.update();
    }
    function caption() {
      osd.textContent = "CH " + two(index + 1);
      osd.classList.add("now");
      osd.getBoundingClientRect();       // commit the bright state, then let CSS fade it
      osd.classList.remove("now");
    }
    function tune(next, way) {
      const from = index, wasOn = on;
      index = (next + COUNT) % COUNT;
      on = true;
      turn += 60 * (way || (((index - from + COUNT + 2) % COUNT) - 2));
      dress(); caption();
      ctx.sfx("click"); ctx.sfx("static", {dur: BURST / 1000});
      if (wasOn) run("tune", BURST + LOCK + reel(), from); else run("on", POWER.on + reel());
      return "Channel " + (index + 1) + ", " + stages[index].name;
    }
    function power() {
      on = !on;
      dress(); ctx.sfx("click");
      if (on) {caption(); run("on", POWER.on + reel());} else run("off", POWER.off);
      return on ? "Television on, channel " + (index + 1) : "Television off";
    }

    const controller = {
      hint: "Move to turn the set · ← → or 1–6 change channel · click for the next one",
      hintTouch: "Drag to turn the set · tap for the next channel",
      status: () => on ? "CH " + two(index + 1) : "Off",
      get actions() {
        return [
          {id: "next", label: "Next channel", onClick: () => tune(index + 1, 1)},
          {id: "power", label: "Power", pressed: on, onClick: power}
        ];
      },
      /* Turning the set is CSS alone; the picture does not move with the pointer. */
      pose(px, py) {
        art.classList.add("is-live");
        art.style.setProperty("--px", px.toFixed(3));
        art.style.setProperty("--py", py.toFixed(3));
      },
      rest() {
        art.classList.remove("is-live");
        art.style.setProperty("--px", "0");
        art.style.setProperty("--py", "0");
      },
      step: dir => tune(index + dir, dir),
      press: () => on ? tune(index + 1, 1) : power(),
      key(event) {
        if (/^[1-6]$/.test(event.key)) {
          if (!on || index !== event.key - 1) ctx.announce(tune(event.key - 1));
          return true;
        }
        if (ctx.mode === "stage" && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
          const dir = event.key === "ArrowUp" ? 1 : -1;
          ctx.announce(tune(index + dir, dir));
          return true;
        }
      },
      stop() {land();},
      destroy() {watcher.disconnect();}
    };

    const watcher = new ResizeObserver(size);
    watcher.observe(tube);
    dress();

    /* The film and the deck badge are ready before the first picture is shown. */
    badge.src = ctx.asset("snags.svg");
    return Promise.all([
      ctx.script("assets/snags-motion.js").then(() => {film = SnagsLogo;})
        .catch(() => console.info("The Snags film is missing; the set shows the logo instead.")),
      badge.decode().catch(() => {})
    ]).then(() => {
      drawn = NaN;                       // anything painted while loading was the stand-in
      size(); paint(0);
      art.classList.add("is-ready");
      return controller;
    });
  });
})();
