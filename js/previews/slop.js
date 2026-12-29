"use strict";
/* Slop Store: a cover flow of three covers on a dark glass floor.
   One number, p, says where the flow is: 0, 1, 2 are the covers and it wraps, so there is always a cover on each side.
   Every card is placed from its distance to p. One clock eases p to its target and ends when it arrives. */
(() => {
  const covers = [
    {name: "Hydra", file: "hydra-vj.svg", tint: "116 72 255", edge: "#2a1a63", back: "#2b1466,#0d0720"},
    {name: "Photopea", file: "photopea.svg", tint: "28 190 160", edge: "#1c4a49", back: "#14625c,#0a2226"},
    {name: "Strudel", file: "strudel-repl.svg", tint: "255 128 46", edge: "#5b2a1b", back: "#8a3514,#241024"}
  ];
  const COUNT = covers.length, STEPS = 8;
  const BEAT = 130, FLIP = 420;                    // ms per step, ms before the turned cover plays its row
  const RHYTHM = [1, 0, 1, 1, 0, 1, 0, 1];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t);
  const wrap = n => (n % COUNT + COUNT) % COUNT;
  const two = n => "0" + n;

  /* A gentle detent: the flow lingers on a cover and hurries between them. */
  function detent(u) {
    const whole = Math.floor(u), part = u - whole;
    return whole + lerp(part, smooth(part), .8);
  }

  const face = (cover, n) => `
    <span class="front"><img alt="" draggable="false" decoding="async"><i class="gloss"></i><i class="dim"></i></span>
    <span class="back"><b class="count">${two(n + 1)} / ${two(COUNT)}</b><b class="name">${cover.name}</b><span class="row">${"<i></i>".repeat(STEPS)}</span></span>`;
  const card = (cover, n) => `
    <span class="card c${n}" style="--tint:${cover.tint};--edge:${cover.edge};--back:${cover.back}">
      <span class="turn">${"<i class=\"slab\"></i>".repeat(4)}${face(cover, n)}<span class="mirror">${face(cover, n)}</span></span>
    </span>`;

  const lights = where => covers.map(cover => `<i class="${where}" style="--tint:${cover.tint}"></i>`).join("");

  CRUISE.preview("slop", (art, ctx) => {
    art.innerHTML = `
      ${lights("wall")}
      <span class="stage"><span class="flow">${covers.map(card).join("")}${lights("pool")}</span></span>
      <i class="veil"></i>
      <img class="logo" alt="" draggable="false" decoding="async">
      <span class="pager"><i class="prev"></i><b>01 / 03</b><i class="next"></i></span>`;
    const cards = [...art.querySelectorAll(".card")], walls = [...art.querySelectorAll(".wall")], pools = [...art.querySelectorAll(".pool")], pager = art.querySelector(".pager b");
    const rows = cards.map(node => [...node.querySelectorAll(".row")].map(row => [...row.children]));

    let p = 0, goal = 0, index = 0;
    let turned = false, played = null;             // the row on the back: {at, step}
    let grip = null, finger = false;               // how the pointer is mapped on to p while it is over the art
    let last = 0, halt = null;

    /* ---- placing the covers ---- */
    const away = n => wrap(n - p + COUNT / 2) - COUNT / 2;     // signed distance from the front, -1.5 to 1.5
    function render() {
      cards.forEach((node, n) => {
        const d = away(n), a = Math.abs(d), side = Math.sign(d);
        const out = Math.min(a, 1), behind = clamp((a - 1) * 2), swing = Math.sin(out * Math.PI / 2);
        const x = side * (lerp(0, 33.5, lerp(out, swing, .55)) - behind * 17);
        const z = lerp(0, -21, swing) - behind * 26, angle = -side * (swing * 47 - behind * 25);
        node.style.transform = `translate3d(${x.toFixed(3)}cqw,0,${z.toFixed(3)}cqw) rotateY(${angle.toFixed(2)}deg)`;
        node.style.setProperty("--fade", (1 - smooth(behind)).toFixed(3));
        node.style.setProperty("--dim", (swing * .3).toFixed(3));
        node.style.setProperty("--d", d.toFixed(3));
        walls[n].style.opacity = pools[n].style.opacity = smooth(clamp(1 - a)).toFixed(3);
      });
      const now = wrap(Math.round(p));
      if (now === index) return;
      index = now;
      turn(false);
      pager.textContent = two(index + 1) + " / " + two(COUNT);
      ctx.sfx("sleeve", {index});
      ctx.update();
    }

    /* ---- the back of a cover ---- */
    function light(step) {
      rows[index].forEach(row => row.forEach((cell, i) => cell.classList.toggle("hit", i === step)));
    }
    function turn(on) {
      if (played) {rows.forEach(pair => pair.forEach(row => row.forEach(cell => cell.classList.remove("hit")))); played = null;}
      turned = on;
      cards.forEach((node, n) => node.classList.toggle("is-turned", on && n === index));
    }
    function flip() {
      turn(!turned);
      ctx.sfx("whoosh");
      if (turned) {played = {at: undefined, step: -1}; wake();}
      return turned ? covers[index].name : covers[index].name + ", front cover";
    }

    /* ---- the only clock ---- */
    function tick(now, dt) {
      const gap = goal - p;
      p = Math.abs(gap) < .0015 ? goal : p + gap * (1 - Math.exp(-dt / 105));
      render();
      if (played) {
        played.at ??= now;
        const step = Math.floor((now - played.at - FLIP) / BEAT);
        if (step !== played.step) {
          played.step = step;
          light(step);
          if (step >= STEPS) played = null;
          else if (index === 2 && RHYTHM[step]) ctx.sfx("tick");
        }
      }
      if (p !== goal || played) return;
      halt = null;
      return false;
    }
    function land() {
      halt = null;
      p = goal;
      render();
      if (played) {light(-1); played = null;}
    }
    function wake() {
      if (halt) return;
      halt = ctx.loop(tick);
      if (!halt) land();
    }

    /* ---- moving through it ---- */
    function go(target) {
      goal = target;
      if (grip) grip = {...grip, x: last, base: target, held: true};
      wake();
      return covers[wrap(target)].name + ", " + (wrap(target) + 1) + " of " + COUNT;
    }
    /* A mouse sweeps the shelf: left edge Hydra, middle Photopea, right edge Strudel. A finger pushes the covers along. */
    function take(x) {
      if (finger) return {x, base: Math.round(goal), sweep: -1.5};
      const home = 1 + x;
      return {x: 0, base: 1 + COUNT * Math.round((p - home) / COUNT), sweep: 1.12};
    }
    /* The cover under a point of the art, as steps from the front cover. */
    function under(px, py) {
      const box = art.getBoundingClientRect(), x = box.left + (px + 1) / 2 * box.width, y = box.top + (py + 1) / 2 * box.height;
      const near = cards.map((node, n) => ({d: away(n), r: node.querySelector(".front").getBoundingClientRect()})).sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
      const hit = near.find(({r}) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
      if (hit) return hit.d;
      return Math.abs(px) < .46 ? 0 : Math.sign(px);
    }

    ctx.surface.addEventListener("pointerdown", event => {finger = event.pointerType === "touch";});
    ctx.surface.addEventListener("pointerenter", event => {finger = event.pointerType === "touch";});

    const controller = {
      hint: "Move across to flick through · ← → change cover · click the front cover to turn it over",
      hintTouch: "Drag across to flick through · tap the front cover to turn it over",
      status: () => two(index + 1) + "/" + two(COUNT) + " · " + covers[index].name,
      actions: [{id: "next", label: "Next cover", onClick: () => go(Math.round(goal) + 1)}],
      pose(x, y) {
        last = x;
        art.style.setProperty("--px", x.toFixed(3));
        art.style.setProperty("--py", y.toFixed(3));
        grip ??= take(x);
        if (grip.held) {
          /* A click or a key has just chosen a cover: keep it until the pointer really moves on. */
          if (Math.abs(x - grip.x) < .07) return;
          grip = {...grip, held: false};
        }
        const free = grip.base + (x - grip.x) * grip.sweep;
        goal = finger ? free : detent(finger ? free : clamp(free, grip.base - 1, grip.base + 1));
        wake();
      },
      rest() {
        art.style.setProperty("--px", "0");
        art.style.setProperty("--py", "0");
        if (!grip) return;
        const moved = goal - grip.base;
        /* A short push with a finger is enough to reach the next cover. */
        goal = finger && Math.abs(moved) > .15 && Math.abs(moved) < 1 ? grip.base + Math.sign(moved) : Math.round(goal);
        grip = null;
        wake();
      },
      step: dir => go(Math.round(goal) + dir),
      press(x, y) {
        const d = under(x, y), target = Math.round(p + d);
        if (wrap(target) !== index) return go(target);
        if (target !== goal) go(target);
        return flip();
      },
      mode(mode) {if (mode !== "stage" && turned) turn(false);},
      stop() {goal = Math.round(goal); grip = null; land();}
    };

    /* Every cover is decoded before the shelf is shown. */
    const logo = art.querySelector(".logo");
    logo.src = ctx.asset("slop.svg");
    cards.forEach((node, n) => node.querySelectorAll("img").forEach(img => {img.src = ctx.asset(covers[n].file);}));
    render();
    return Promise.all([...art.querySelectorAll("img")].map(img => img.decode().catch(() => {}))).then(() => {
      art.classList.add("is-ready");
      return controller;
    });
  });
})();
