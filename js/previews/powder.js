"use strict";
/* Love of Powder: a chairlift you can ride. The photograph stays in the DOM; one canvas over it draws the
   line, the towers, the chair and the snow through a small pinhole camera, so they share its perspective.
   World units: 1 is the distance to the chair at the base. Screen units: cqw (100 is the frame's width). */
(() => {
  const STOPS = [{at: 0, name: "base"}, {at: .5, name: "mid station"}, {at: 1, name: "summit"}];
  const LENS = 100, CX = 50, HORIZON = 12.5;
  const FAR = 2.2;                               /* depth of the summit; the base is at 1 */
  /* The line runs up and away to the right: x = SX * z + X0, y = SY * z + Y0 (y grows downwards). */
  const SX = .918, X0 = -1.228, SY = -.08, Y0 = .165;
  const TOWERS = [.93, 1.85, 2.75, 3.6], GAUGE = .12, DROP = .54, SAG = .042, LOAD = .013;
  const SIDE = Math.hypot(SX, 1), NX = -1 / SIDE, NZ = SX / SIDE;       /* unit vector across the line */
  const CHAIR = 43, BOX = 720, PIVOT = 50, HANG = 628;                   /* cqw tall at depth 1; lift.svg's own units */
  const RIDE = 2700, HOP = 1500;                 /* ms: the whole line, and the least a shorter trip takes */
  const HOLD = .16;                              /* how far the pointer must move to take the chair back after a ride */
  const LINGER = 6000;                           /* ms: snow stops under a pointer that has stopped moving */
  const FLAKES = 110;

  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const depth = p => 1 + (FAR - 1) * p;
  const nearest = p => STOPS.reduce((a, b) => Math.abs(b.at - p) < Math.abs(a.at - p) ? b : a);
  /* Which place on the line is under this frame x? Inverts the projection. */
  const under = x => clamp((LENS * X0 / (50 * x - LENS * SX) - 1) / (FAR - 1));

  CRUISE.preview("powder", async (art, ctx) => {
    art.innerHTML = `<img class="far" src="${ctx.asset("downhill.jpg")}" alt="" draggable="false" decoding="async">
      <img class="near" src="${ctx.asset("downhill.jpg")}" alt="" draggable="false" decoding="async">
      <span class="air"></span><span class="glow"></span><canvas class="line"></canvas>
      <svg class="drift" viewBox="0 0 110 26" preserveAspectRatio="none" focusable="false"><path class="back" d="M0 7C14 1 30 4 46 8S84 12 110 3V26H0Z"/><path class="front" d="M0 10C20 5 38 9 58 11S94 10 110 7V26H0Z"/></svg>
      <canvas class="snow"></canvas><img class="word" src="${ctx.asset("powder-wordmark.png")}" alt="" draggable="false" decoding="async">`;
    const $ = sel => art.querySelector(sel);
    const near = $(".near"), glow = $(".glow"), drift = $(".drift"), canvas = $(".line"), sky = $(".snow");
    const g = canvas.getContext("2d"), f = sky.getContext("2d");
    const lift = new Image();
    lift.decoding = "async";
    lift.src = ctx.asset("lift.svg");

    const now = {p: 0, x: 0, y: 0, swing: 0, spin: 0, snow: 0};
    const goal = {p: 0, x: 0, y: 0};
    let stop = 0;                                /* where the chair belongs when nobody is moving it */
    let trip = null, riding = false, held = null, over = false, halt = null, stirred = 0, clock = 0, calm = 0, told = "", snowed = false;
    let unit = 0, sprite = null, speed = 0;

    /* ---------- camera ---------- */
    function place(z, across = 0, lower = 0) {
      const wz = z + NZ * across, wx = SX * z + X0 + NX * across - now.x * .022, wy = SY * z + Y0 + lower - now.y * .012;
      return {x: CX + LENS * wx / wz, y: HORIZON + LENS * wy / wz, k: 1 / wz};
    }
    /* How far the rope hangs below the straight line between towers, with and without the chair's weight. */
    function slack(z, load) {
      let i = 0;
      while (i < TOWERS.length - 2 && z > TOWERS[i + 1]) i++;
      const a = TOWERS[i], span = TOWERS[i + 1] - a, u = clamp((z - a) / span);
      let y = SAG * span * 4 * u * (1 - u);
      if (load > a && load < a + span) {
        const c = (load - a) / span;
        y += LOAD * 4 * c * (1 - c) * (u < c ? u / c : (1 - u) / (1 - c));
      }
      return y;
    }

    /* ---------- drawing ---------- */
    const TAU = Math.PI * 2;
    /* Things further up the line fade towards the colour of the air. */
    function steel(tone, z, alpha = 1) {
      const t = clamp((z - 1) / 4.2), c = [[24, 34, 50], [58, 74, 97], [142, 160, 184], [250, 252, 255]][tone];
      return `rgb(${c.map((v, i) => Math.round(mix(v, [196, 212, 232][i], t))).join(" ")}/${alpha})`;
    }
    function line(points, width, colour) {
      g.strokeStyle = colour; g.lineWidth = Math.max(width, .7 / unit);
      g.beginPath();
      points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.stroke();
    }
    /* A tapering ribbon: dark steel with frost along the top. */
    function rope(across, load) {
      const steps = 72, spots = Array.from({length: steps + 1}, (_, i) => {const z = 1 / mix(1 / .8, 1 / 3.6, i / steps); return place(z, across, slack(z, load));});
      const a = spots[0], b = spots[steps], tint = tone => {const fade = g.createLinearGradient(a.x, 0, b.x, 0); fade.addColorStop(0, steel(tone, .8)); fade.addColorStop(1, steel(tone, 3.6)); return fade;};
      const ribbon = (top, foot, colour) => {
        const thin = .35 / unit;
        g.fillStyle = colour;
        g.beginPath();
        for (const s of spots) g.lineTo(s.x, s.y + Math.min(top * s.k, (top + foot) / 2 * s.k - thin));
        for (const s of [...spots].reverse()) g.lineTo(s.x, s.y + Math.max(foot * s.k, (top + foot) / 2 * s.k + thin));
        g.fill();
      };
      ribbon(-.28, .34, tint(0));
      ribbon(-.28, -.1, tint(2));
    }
    /* The wheels under the rope, hung from the end of the crossarm. */
    function sheaves(z, across) {
      const wheels = [-.056, -.028, 0, .028, .056].map(d => place(z + d * .8, across, .0095)), arm = place(z, across, -.036), k = arm.k;
      line([[arm.x, arm.y], [wheels[2].x, wheels[2].y + .3 * k]], .8 * k, steel(0, z));
      line([[wheels[0].x, wheels[0].y + .35 * k], [wheels[4].x, wheels[4].y + .35 * k]], .55 * k, steel(0, z));
      for (const w of wheels) {
        g.fillStyle = steel(0, z); g.beginPath(); g.arc(w.x, w.y, .68 * w.k, 0, TAU); g.fill();
        g.fillStyle = steel(2, z); g.beginPath(); g.arc(w.x, w.y, .26 * w.k, 0, TAU); g.fill();
      }
    }
    function tower(z) {
      const top = place(z, GAUGE, -.05), foot = place(z, GAUGE, DROP), k = top.k, w = 1.05 * k, base = 1.7 * k;
      if (top.x < -14 || top.x > 114) return;
      /* its shadow lies to the right, like the skier's */
      const cast = g.createLinearGradient(foot.x, 0, foot.x + 30 * k, 0);
      cast.addColorStop(0, "rgb(58 84 136/.4)"); cast.addColorStop(1, "rgb(58 84 136/0)");
      g.fillStyle = cast;
      g.beginPath(); g.moveTo(foot.x, foot.y - .8 * k); g.lineTo(foot.x + 30 * k, foot.y + 1.4 * k); g.lineTo(foot.x + 30 * k, foot.y + 2.6 * k); g.lineTo(foot.x, foot.y + .6 * k); g.fill();
      sheaves(z, GAUGE * 2);
      /* the mast, lit from the left; its foot disappears in blown snow */
      const lit = g.createLinearGradient(top.x - base, 0, top.x + base, 0);
      lit.addColorStop(.12, steel(2, z)); lit.addColorStop(.42, steel(1, z)); lit.addColorStop(1, steel(0, z));
      g.fillStyle = lit;
      g.beginPath(); g.moveTo(top.x - w, top.y); g.lineTo(top.x + w, top.y); g.lineTo(foot.x + base, foot.y); g.quadraticCurveTo(foot.x, foot.y + 1.2 * k, foot.x - base, foot.y); g.fill();
      const rail = [top.x + w + 1.1 * k, foot.x + base + 1.1 * k], rungs = 11;
      line([[rail[0], top.y + 5 * k], [rail[1], foot.y]], .24 * k, steel(0, z));
      for (let i = 1; i <= rungs; i++) {
        const u = mix(.1, .97, i / rungs), y = mix(top.y, foot.y, u);
        line([[mix(top.x + w, foot.x + base, u), y], [mix(rail[0], rail[1], u), y]], .24 * k, steel(0, z));
      }
      soft(foot.x + .4 * k, foot.y + .8 * k, 6.5 * k, 2.6 * k, "246 249 255", 1);
      /* the crossarm carries both ropes, with snow along its top */
      const l = place(z, GAUGE * 2.12, -.036), r = place(z, -GAUGE * .12, -.036);
      line([[l.x, l.y], [r.x, r.y]], 1.7 * k, steel(0, z));
      line([[l.x, l.y - .3 * k], [r.x, r.y - .3 * k]], .5 * k, steel(1, z));
      line([[l.x + .3 * k, l.y - 1 * k], [r.x - .3 * k, r.y - 1 * k]], .75 * k, steel(3, z));
      g.fillStyle = steel(3, z);
      g.beginPath(); g.moveTo(top.x - w * 1.3, top.y + .3 * k); g.bezierCurveTo(top.x - w * 1.3, top.y - 1.7 * k, top.x + w * 1.3, top.y - 1.7 * k, top.x + w * 1.3, top.y + .3 * k); g.fill();
      sheaves(z, 0);
    }
    function soft(x, y, rx, ry, colour, alpha) {
      g.save();
      g.translate(x, y); g.scale(rx, ry);
      const blur = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [at, a] of [[0, 1], [.35, .72], [.7, .22], [1, 0]]) blur.addColorStop(at, `rgb(${colour}/${(alpha * a).toFixed(3)})`);
      g.fillStyle = blur;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
    function draw() {
      if (!unit) return;
      const z = depth(now.p), sway = now.swing;
      near.style.transform = `skewX(${(now.x * .0404).toFixed(5)}rad) scaleY(${(1 - now.y * .022).toFixed(5)})`;
      drift.style.transform = `translate(${(-now.x * 3.4).toFixed(3)}cqw,${(-now.y * 1.2).toFixed(3)}cqw)`;
      glow.style.opacity = (now.p * now.p * (3 - 2 * now.p)).toFixed(3);

      g.setTransform(unit, 0, 0, unit, 0, 0);
      g.clearRect(0, 0, 100, 79);
      g.lineCap = "round"; g.lineJoin = "round";
      const [first, ...rest] = TOWERS;
      rope(GAUGE * 2, 0);
      for (const t of rest.reverse()) tower(t);
      const at = place(z, 0, slack(z, z)), k = at.k, ground = place(z, 0, DROP);
      soft(ground.x + 13 * k, ground.y + .6 * k, 13 * k, 2.3 * k, "44 72 128", .42);
      soft(at.x - 2 * k, at.y + 21 * k, 21 * k, 27 * k, "226 236 250", .46);      /* mist, so dark steel reads on dark trees */
      if (z > rest[rest.length - 1]) tower(rest[rest.length - 1]);
      rope(0, z);
      if (sprite) {
        g.save();
        g.translate(at.x, at.y); g.rotate(sway);
        const h = CHAIR * k, w = h / 2;
        g.imageSmoothingQuality = "high";
        g.drawImage(sprite, -w / 2, -h * PIVOT / BOX, w, h);
        g.restore();
      }
      tower(first);
    }

    /* ---------- snow: seeded flakes in a wrapped box, moved only while it is snowing ---------- */
    const seed = n => {const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s);};
    const flakes = Array.from({length: FLAKES}, (_, i) => ({x: seed(i) * 110 - 5, y: seed(i + 400) * 88 - 5, near: seed(i + 800) ** 2.2, turn: seed(i + 1200) * TAU}));
    let dot = null;
    function snowfall(dt) {
      f.setTransform(1, 0, 0, 1, 0, 0);
      if (snowed) f.clearRect(0, 0, sky.width, sky.height);
      snowed = now.snow > 0;
      if (!snowed) return;
      f.setTransform(unit, 0, 0, unit, 0, 0);
      const count = Math.round(FLAKES * clamp(.45 + sky.clientWidth / 900, .5, 1)), wind = 5 - speed * 26;
      for (let i = 0; i < count; i++) {
        const s = flakes[i], pace = .35 + s.near;
        s.turn += dt * .0016;
        s.x += (wind * pace + Math.sin(s.turn) * 2.6) * dt / 1000;
        s.y += (13 + 9 * s.near) * pace * dt / 1000;
        if (s.y > 82) {s.y = -4; s.x = seed(i + clock) * 110 - 5;}
        if (s.x > 105) s.x -= 110; else if (s.x < -5) s.x += 110;
        const size = Math.max(.42 + 1.7 * s.near, 1.5 * devicePixelRatio / unit);
        f.globalAlpha = now.snow * (.95 - .3 * s.near);
        f.drawImage(dot, s.x - size, s.y - size, size * 2, size * 2);
      }
      f.globalAlpha = 1;
    }

    /* ---------- the one clock ---------- */
    const snowing = () => riding || over && clock - stirred < LINGER;
    function run() {
      if (halt) return;
      halt = ctx.loop(frame);
      if (!halt) land();
    }
    function frame(time, dt) {
      clock = time;
      if (!stirred) stirred = time;
      const x0 = place(depth(now.p)).x, before = now.p;
      if (trip) {
        trip.start ??= time;
        const u = clamp((time - trip.start) / trip.time), e = u * u * u * (u * (6 * u - 15) + 10);
        now.p = mix(trip.from, trip.to, mix(e, u * u * (3 - 2 * u), .55));
        if (u === 1) arrive();
      } else now.p += (goal.p - now.p) * (1 - Math.exp(-dt / 150));
      if (Math.abs(goal.p - now.p) < .0004 && !trip) now.p = goal.p;
      now.x += (goal.x - now.x) * (1 - Math.exp(-dt / 130));
      now.y += (goal.y - now.y) * (1 - Math.exp(-dt / 130));

      /* The chair hangs from the rope: speeding up leaves it behind, braking swings it on. */
      const s = dt / 1000, pace = (place(depth(now.p)).x - x0) / Math.max(s, .001) / 100, pull = clamp((pace - speed) / Math.max(s, .001), -2.8, 2.8);
      speed = pace;
      calm = over || trip ? 0 : calm + s;          /* left alone, it settles faster and faster */
      for (let i = 0; i < 4; i++) {
        now.spin += (-26 * now.swing - (3.2 + 4.5 * calm) * now.spin + pull * 4.2) * s / 4;
        now.swing = clamp(now.swing + now.spin * s / 4, -.42, .42);
      }
      /* a knock as it runs over a tower */
      for (const t of TOWERS) if ((depth(before) - t) * (depth(now.p) - t) < 0) {now.spin += Math.sign(now.p - before) * .4; ctx.sfx("click", {gain: .35});}

      const wet = snowing() ? 1 : 0;
      now.snow = clamp(now.snow + (wet ? dt / 500 : -dt / 900));
      draw();
      snowfall(dt);
      tell(now.p === goal.p ? 1 : 10);
      const busy = trip || wet || now.snow || goal.p !== now.p || Math.abs(now.swing) > .002 || Math.abs(now.spin) > .012
        || Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > .004;
      if (busy) return;
      halt = null;
      land();
      return false;
    }
    /* Everything still, exactly where it was heading. */
    function land() {
      if (trip) {now.p = trip.to; arrive();}
      Object.assign(now, goal, {swing: 0, spin: 0, snow: 0});
      speed = stirred = calm = 0;
      draw();
      snowfall(0);
      tell(1);
    }
    /* Under way the shell hears about every tenth of the line, not every frame; on arrival it gets the exact place. */
    const percent = () => Math.round(now.p * 100);
    function tell(grain) {
      const next = Math.round(percent() / grain) + "/" + grain;
      if (next === told) return;
      told = next;
      ctx.update();
    }

    /* ---------- moving the chair ---------- */
    function send(to, ride) {
      const far = Math.abs(to - now.p);
      stop = goal.p = to;
      held = over ? goal.x : null;
      trip = {from: now.p, to, time: Math.max(ride ? 1900 : HOP, RIDE * far), start: null};
      riding = ride;
      run();
    }
    function arrive() {
      const rode = riding;
      trip = null; riding = false;
      if (rode) {ctx.sfx("tick"); ctx.update();}
    }
    function ride() {
      if (riding) {
        /* let it roll out over a short distance rather than freeze */
        trip = null; riding = false;
        stop = goal.p = clamp(now.p + clamp(speed * .12, -.07, .07));
        ctx.update();
        return "Chair stopped";
      }
      const to = now.p > .5 ? 0 : 1;
      ctx.sfx("whoosh");
      send(to, true);
      ctx.update();
      return `${ctx.reduced() ? "Chair at" : "Riding to"} the ${to ? "summit" : "base"}`;
    }

    const controller = {
      get hint() {return "Move across to ride the chair · ← → next station · click to ride";},
      hintTouch: "Drag across to ride the chair · tap to ride",
      status: () => `Base → summit ${percent()}%`,
      pose(x, y) {
        goal.x = x; goal.y = y;
        over = true; stirred = halt ? clock : 0;
        if (!riding && (held === null || Math.abs(x - held) > HOLD)) {
          held = null; trip = null;
          goal.p = under(x);
        }
        run();
      },
      rest() {
        const steered = over && held === null && !riding;
        over = false; held = null;
        goal.x = goal.y = 0;
        if (steered) stop = nearest(goal.p).at;       /* it settles at the station it was closest to */
        goal.p = stop;
        run();
      },
      step(dir) {
        const from = trip ? trip.to : goal.p;
        const next = dir > 0 ? STOPS.find(s => s.at > from + .02) || STOPS[2] : [...STOPS].reverse().find(s => s.at < from - .02) || STOPS[0];
        const rode = riding;
        ctx.sfx("tick");
        send(next.at, false);
        if (rode) ctx.update();
        return `Chair at the ${next.name}`;
      },
      press(x = 0) {
        const said = ride();
        if (held !== null) held = x;
        return said;
      },
      stop() {
        halt = null; over = false; held = null;
        goal.x = goal.y = 0;
        goal.p = stop;
        land();
      },
      destroy() {sized.disconnect();}
    };
    Object.defineProperty(controller, "actions", {enumerable: true, get: () => [riding
      ? {id: "ride", label: "Stop", ariaLabel: "Stop the Love of Powder chairlift", pressed: true, onClick: ride}
      : {id: "ride", label: "Ride", ariaLabel: "Ride the Love of Powder chairlift", pressed: false, onClick: ride}]});

    /* ---------- size ---------- */
    function fit() {
      const w = art.clientWidth, h = art.clientHeight;
      if (!w) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      if (canvas.width === Math.round(w * dpr) && canvas.height === Math.round(h * dpr) && sprite) return;
      for (const c of [canvas, sky]) {c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);}
      unit = canvas.width / 100;
      if (lift.naturalWidth) {
        /* 1,770 vector facets: draw them once per size, not once per frame */
        sprite = document.createElement("canvas");
        sprite.height = Math.ceil(CHAIR * unit * 1.05); sprite.width = Math.ceil(sprite.height / 2);
        sprite.getContext("2d").drawImage(lift, 0, 0, sprite.width, sprite.height);
      }
      dot = document.createElement("canvas");
      dot.width = dot.height = 48;
      const d = dot.getContext("2d"), fluff = d.createRadialGradient(24, 24, 0, 24, 24, 24);
      fluff.addColorStop(0, "#fff"); fluff.addColorStop(.35, "#fffffff2"); fluff.addColorStop(.62, "#ffffff70"); fluff.addColorStop(1, "#fff0");
      d.fillStyle = fluff; d.fillRect(0, 0, 48, 48);
      snowed = false;
      if (!halt) draw();
    }
    const sized = new ResizeObserver(fit);
    await Promise.all([lift, ...art.querySelectorAll("img")].map(img => img.decode().catch(() => {img.style.visibility = "hidden";})));
    fit();
    sized.observe(art);
    art.classList.add("ready");
    return controller;
  });
})();
