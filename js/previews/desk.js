"use strict";
/* DESK R11: one finding, followed from mismatch to verified. Everything on screen is a function of one
   number p (0 Review, 1 Fix, 2 Verify). The pointer scrubs p; keys, clicks and the button play it on. */
(() => {
  const STEPS = [
    {name: "Review", check: "Mismatch", sum: "12 × $49 ≠ $540", image: "review.webp", ink: [209, 36, 27]},
    {name: "Fix", check: "Correction", sum: "$540 → $588", image: "fix.webp", ink: [24, 88, 201]},
    {name: "Verify", check: "Verified", sum: "12 × $49 = $588", image: "verify.webp", ink: [0, 122, 84]}
  ];
  const LAST = STEPS.length - 1;
  const NEXT = 1250, JUMP = 760;                 /* ms: a step played for show, and one asked for by key */
  const HOLD = .16;                              /* how far the pointer must move to take over after a click */
  /* "$588" as a pen writes it: one path per stroke, with its share of the writing time. */
  const HAND = [
    ["M20 11C16 5 6 6 6 13C6 21 20 20 20 29C20 37 8 38 3 32", 3], ["M15 2L10 42", 1],
    ["M36 9L33 21C40 16 49 20 48 29C47 38 36 39 31 34", 2.4], ["M36 9L49 7", .8],
    ["M72 12C68 5 58 7 59 14C60 21 73 23 73 31C73 39 59 40 59 32C59 24 72 20 72 12", 3],
    ["M97 11C93 4 83 6 84 13C85 20 98 22 98 30C98 38 84 39 84 31C84 23 97 19 97 11", 3]
  ];
  const HAND_TOTAL = HAND.reduce((sum, [, share]) => sum + share, 0);

  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const part = (t, a, b) => clamp((t - a) / (b - a));
  const ramp = (t, a, b) => {const u = part(t, a, b); return u * u * (3 - 2 * u);};
  const spring = u => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;      /* eases out a little past 1 */
  /* Pointer to p: each stop sits under its third of the frame and holds still around it. */
  function scrub(x) {
    const u = clamp((x + 1) * 1.5 - .5, 0, LAST), i = Math.min(LAST - 1, Math.floor(u));
    return i + part(u - i, .2, .8);
  }

  const bars = list => list.map(([x, y, w, tone = ""]) => `<i class="bar ${tone}" style="left:${x}cqw;top:${y}cqw;width:${w}cqw"></i>`).join("");

  CRUISE.preview("desk", async (art, ctx) => {
    art.innerHTML = `<span class="glow"></span>
      <span class="rig"><i class="floor"></i>${STEPS.map(s => `<img class="unit" src="${ctx.asset(s.image)}" alt="" draggable="false" decoding="async">`).join("")}<i class="scan"></i></span>
      <span class="sheet under"></span>
      <span class="sheet"><i class="stamp"></i><i class="code"></i>
        ${bars([[4, 9.4, 21, "dark"], [4, 13.6, 31], [4, 16.2, 28.5], [4, 18.8, 17], [4, 38, 31], [4, 40.6, 27], [4, 43.2, 30], [4, 45.8, 24], [4, 48.4, 29]])}
        <span class="row"><i class="bar gist"></i><b class="src">12 × $49</b><span class="fig"><b class="old">$540</b><b class="new">$588</b>
          <svg class="strike" viewBox="0 0 100 40" preserveAspectRatio="none" focusable="false"><path pathLength="1" d="M2 25C22 17 40 25 58 19S88 15 98 18"/></svg>
          <svg class="hand" viewBox="0 0 102 44" focusable="false">${HAND.map(([d]) => `<path pathLength="1" d="${d}"/>`).join("")}</svg></span></span></span>
      <span class="card"><span class="roll say">${STEPS.map(s => `<b>${s.check}</b>`).join("")}</span><span class="roll sum">${STEPS.map(s => `<b>${s.sum.replace("→", "<i>→</i>")}</b>`).join("")}</span></span>
      <svg class="trace" viewBox="0 0 100 78.74" focusable="false"><path class="halo" pathLength="1"/><path class="line" pathLength="1"/><circle class="from" r=".95"/></svg>
      <span class="tick"><i></i><svg viewBox="0 0 24 24" focusable="false"><path pathLength="1" d="M6.4 12.6l3.9 3.9 7.4-8.6"/></svg></span>
      <span class="name"><img src="${ctx.asset("desk.svg")}" alt="" draggable="false" decoding="async">DESK R11</span>
      <span class="rail"><i class="done"></i>${STEPS.map((s, i) => `<span class="stop" style="left:${i * 50}%"><i></i><b>${s.name}</b></span>`).join("")}<i class="mark"></i></span>`;
    const $ = sel => art.querySelector(sel), all = sel => [...art.querySelectorAll(sel)];
    const units = all(".unit"), stops = all(".stop"), pen = all(".hand path"), rolls = all(".roll");
    const says = all(".say b"), sums = all(".sum b"), lines = all(".trace path");
    const [rig, scan, under, sheet, fig, old, fresh, strike, hand, card, from, tick, ring, done, mark, glow] =
      [".rig", ".scan", ".under", ".sheet:not(.under)", ".fig", ".old", ".new", ".strike path", ".hand", ".card", ".from", ".tick", ".tick i", ".done", ".mark", ".glow"].map($);
    const tickPath = $(".tick path");

    const now = {p: 0, x: 0, y: 0, pulse: 0};    /* what is drawn */
    const goal = {p: 0, x: 0, y: 0};             /* where it is heading */
    let index = 0, play = null, held = null, halt = null, spot = null, over = false, mode = "tile";

    /* ---------- the trace: from the finding on the card, up the gutter, to the figure in the passage ---------- */
    /* Anchor points in cqw, read from the layout. They move only when the frame changes size. */
    function measure() {
      const a = art.getBoundingClientRect();
      if (!a.width) return;
      const u = 100 / a.width, shift = sheetShift();
      const box = el => {const r = el.getBoundingClientRect(); return {l: (r.left - a.left) * u, r: (r.right - a.left) * u, t: (r.top - a.top) * u, b: (r.bottom - a.top) * u};};
      const f = box(fig), h = box(sheet);
      spot = {
        from: says.map(el => box(el).r + 2.6),
        y: box(card).t + Number(getComputedStyle(card).getPropertyValue("--say")),   /* middle of the label */
        gutter: (h.l - shift[0]) - 3.4,
        figX: f.l - shift[0], rowY: f.b - shift[1] + .16
      };
    }
    const sheetShift = () => [-now.x * 1.1, -now.y * .7];
    function route(step) {
      const [dx, dy] = sheetShift(), {y, gutter} = spot, x = Math.min(spot.from[step], gutter - 3);
      const gx = gutter + dx * .5, ry = spot.rowY + dy, fx = spot.figX + dx, r = 2.2;
      return {x, d: `M${x} ${y}H${gx - r}Q${gx} ${y} ${gx} ${y - r}V${ry + r}Q${gx} ${ry} ${gx + r} ${ry}H`, end: fx + 1.2};
    }

    /* ---------- one picture for any p ---------- */
    const dash = (el, u) => {el.style.strokeDashoffset = 1 - u; el.style.visibility = u > .002 ? "" : "hidden";};
    function draw() {
      const {p, x, y} = now, fix = clamp(p), sure = clamp(p - 1), t = p > 1 ? sure : fix, i = p > 1 ? 1 : 0;
      const swap = ramp(t, .16, .7), ink = STEPS[i].ink.map((c, n) => Math.round(c + (STEPS[i + 1].ink[n] - c) * ramp(t, .2, .34)));
      art.style.setProperty("--ink", ink.join(" "));

      /* The three stations share one base, so a wipe swaps only the tool standing on it. */
      const edge = w => w <= 0 ? 0 : w >= 1 ? 100 : 5 + w * 90;
      const cut = [edge(i ? 1 : swap), edge(i ? swap : 0)];
      units[0].style.clipPath = `inset(0 0 0 ${cut[0]}%)`;
      units[1].style.clipPath = `inset(0 ${100 - cut[0]}% 0 ${cut[1]}%)`;
      units[2].style.clipPath = `inset(0 ${100 - cut[1]}% 0 0)`;
      scan.style.opacity = Math.min(1, Math.sin(Math.PI * swap) * 2.2).toFixed(3);
      scan.style.left = cut[i] + "%";
      rig.style.transform = `translate(${(x * 1.5).toFixed(3)}cqw,${(y * .9).toFixed(3)}cqw)`;
      const [dx, dy] = sheetShift();
      sheet.style.transform = `translate(${dx.toFixed(3)}cqw,${dy.toFixed(3)}cqw)`;
      under.style.transform = `translate(${(dx * .5).toFixed(3)}cqw,${(dy * .5).toFixed(3)}cqw) rotate(2.6deg)`;
      glow.style.transform = `translate(${(x * 5).toFixed(2)}cqw,${(y * 3).toFixed(2)}cqw)`;

      /* The card rolls to the next line. */
      const line = i + ramp(t, .2, .52);
      for (const roll of rolls) roll.style.transform = `translateY(${(-line * 100 / STEPS.length).toFixed(3)}%)`;
      [says, sums].forEach(set => set.forEach((el, n) => {el.style.opacity = clamp(1.15 - Math.abs(line - n) * 1.7).toFixed(3);}));

      /* The trace lets go, changes colour and finds the figure again. */
      const reach = Math.max(1 - ramp(t, .02, .2), ramp(t, .24, .56));
      if (spot) {
        const path = route(t < .22 ? i : i + 1);
        /* the halo stops short, so it never nicks the figure's box */
        lines.forEach((el, n) => {el.setAttribute("d", path.d + (path.end - (n ? 0 : 2.4))); dash(el, reach);});
        from.setAttribute("cx", path.x); from.setAttribute("cy", spot.y);
      }
      fig.style.setProperty("--lit", ramp(reach, .86, 1).toFixed(3));

      /* Struck out, written in, then set in type and ticked. */
      dash(strike, ramp(fix, .5, .64));
      let left = part(fix, .62, .97) * HAND_TOTAL;
      pen.forEach((el, n) => {dash(el, clamp(left / HAND[n][1])); left -= HAND[n][1];});
      const gone = ramp(sure, .36, .54), drop = ramp(sure, .4, .68);
      old.style.opacity = ((1 - .45 * ramp(fix, .5, .7)) * (1 - gone)).toFixed(3);
      strike.style.opacity = (1 - gone).toFixed(3);
      hand.style.setProperty("--drop", drop.toFixed(3));
      hand.style.opacity = (1 - ramp(sure, .56, .68)).toFixed(3);
      fresh.style.opacity = ramp(sure, .56, .7).toFixed(3);
      const land = part(sure, .64, .84);
      tick.style.transform = `translate(${dx.toFixed(3)}cqw,${dy.toFixed(3)}cqw) scale(${land ? spring(land).toFixed(3) : 0})`;
      tick.style.visibility = land ? "" : "hidden";
      dash(tickPath, ramp(sure, .74, 1));
      ring.style.opacity = (now.pulse * .7).toFixed(3);
      ring.style.transform = `scale(${(1 + (1 - now.pulse) * 1.7).toFixed(3)})`;

      /* The rail. */
      mark.style.left = done.style.width = (p * 50).toFixed(2) + "%";
      stops.forEach((el, n) => {el.classList.toggle("past", n < p - .3); el.classList.toggle("on", n === Math.round(p));});
    }

    /* ---------- the one clock ---------- */
    function run() {
      if (halt) return;
      halt = ctx.loop(frame);
      if (!halt) land();
    }
    function frame(time, dt) {
      const near = 1 - Math.exp(-dt / 95), soft = 1 - Math.exp(-dt / 120);
      if (play) {
        play.start ??= time;
        const u = clamp((time - play.start) / play.time);
        now.p = play.from + (goal.p - play.from) * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI) * .55);
        if (u === 1) {if (goal.p === LAST && play.show) now.pulse = 1; play = null;}
      } else now.p += (goal.p - now.p) * near;
      now.x += (goal.x - now.x) * soft;
      now.y += (goal.y - now.y) * soft;
      now.pulse = Math.max(0, now.pulse - dt / 620);
      const busy = play || now.pulse || Math.abs(goal.p - now.p) + Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > .004;
      if (busy) {draw(); return;}
      halt = null;
      land();
      return false;
    }
    /* Jump to where everything was heading. */
    function land() {
      play = null;
      Object.assign(now, goal, {pulse: 0});
      draw();
    }

    /* ---------- steps ---------- */
    const read = () => {const s = STEPS[index]; return `${s.name}: ${s.check}, ${s.sum}`;};
    function choose(next) {
      if (next === index) return false;
      index = next;
      ctx.update();
      return true;
    }
    function go(next, time, show = false) {
      held = over ? goal.x : null;
      choose(next);
      goal.p = next;
      play = {from: now.p, time: time * (Math.abs(next - now.p) > 1.2 ? 1.1 : 1), show, start: null};
      ctx.sfx("press", {index});
      if (show && next === LAST) ctx.sfx("chime", {gain:.46, delay:.08});
      run();
      return read();
    }
    const advance = () => go((index + 1) % STEPS.length, index === LAST ? JUMP : NEXT, true);

    const controller = {
      get hint() {return "Move across to scrub the review · ← → change step · click for the next step";},
      hintTouch: "Drag across to scrub the review · tap for the next step",
      status: () => `${index + 1}/${STEPS.length} · ${STEPS[index].name}`,
      pose(x, y) {
        over = true;
        goal.x = x; goal.y = y;
        /* After a click the step stays put until the pointer really moves on. */
        if (held === null || Math.abs(x - held) > HOLD) {
          held = null; play = null;
          goal.p = scrub(x);
          if (choose(Math.round(goal.p))) ctx.sfx("press", {index});
        }
        run();
      },
      rest() {
        held = null; over = false;
        goal.x = goal.y = 0;
        goal.p = index;
        run();
      },
      step: dir => go((index + dir + STEPS.length) % STEPS.length, JUMP),
      press(x = 0, y = 0) {
        held = x;
        /* A tap on the rail goes straight to that stop. */
        const stop = y > .74 ? Math.round(clamp((x + 1) * 1.5 - .5, 0, LAST)) : -1;
        if (stop >= 0) return go(stop, JUMP);
        const said = advance();
        held = x;
        return said;
      },
      key(event) {
        if (mode !== "stage" || !/^[1-3]$/.test(event.key)) return false;
        ctx.announce(go(event.key - 1, JUMP));
        return true;
      },
      mode(next) {mode = next; art.classList.toggle("is-stage", next === "stage"); measure(); draw();},
      stop() {
        halt = held = null; over = false;
        goal.x = goal.y = 0;
        goal.p = index;
        land();
      },
      destroy() {sized.disconnect();}
    };
    Object.defineProperty(controller, "actions", {enumerable: true, get: () => [
      {id: "next", label: index === LAST ? "Start again" : "Next step", onClick: advance}
    ]});

    const refit = () => {measure(); if (!halt) draw();};
    const sized = new ResizeObserver(refit);
    sized.observe(art);
    document.fonts?.ready.then(refit);
    draw();
    await Promise.all(all("img").map(img => img.decode().catch(() => {img.style.visibility = "hidden";})));
    art.classList.add("ready");
    return controller;
  });
})();
