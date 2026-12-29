(() => {
"use strict";

/* PCSK/Jarvis: a small desk whose four shortcuts change the picture, and only the picture.
   The scene is drawn in cqw (frame = 100 x 78.74). Still parts are SVG images built once and shared;
   the pointer only sets two CSS variables. Styles: css/previews/jarvis.css. */

const SHORTCUTS = [
  {id: "bed", label: "Bed Mode", on: "Bed Mode on", off: "Bed Mode off",
    icon: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>'},
  {id: "keys", label: "Key Lights Off", on: "Keyboard lights off", off: "Keyboard lights on",
    icon: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8"/>'},
  {id: "off", label: "Screen Off", on: "Screen off", off: "Screen on",
    icon: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8m-4-4v4M4 2l16 19"/>'},
  {id: "lock", label: "Lock PC", on: "Lock PC on", off: "Lock PC off",
    icon: '<rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>'}
];

/* ---- Still artwork ---- */

const n = v => Math.round(v * 1000) / 1000;
const image = (box, body) => "data:image/svg+xml," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>`);

/* One camera for everything on the desk: x across, h up from the desk top, z away from the viewer. */
const project = (x, h, z) => [n(50 + x * 100 / z), n(-9.5 + (1 - h) * 100 / z)];
const quad = points => "M" + points.map(p => p.join(" ")).join("L") + "Z";

const RAINBOW = [[95, 240, 255], [111, 140, 255], [176, 123, 255], [250, 117, 201], [255, 189, 118]];
function hue(t, dark = 0, light = 0) {
  const at = Math.min(.9999, Math.max(0, t)) * (RAINBOW.length - 1), i = Math.floor(at), f = at - i;
  return "rgb(" + RAINBOW[i].map((c, k) => {
    const v = c + (RAINBOW[i + 1][k] - c) * f;
    return Math.round((v + (255 - v) * light) * (1 - dark) + [13, 17, 31][k] * dark);
  }).join() + ")";
}

const UNIT = .0383, FRONT = 1.4948, BACK = 1.688, EDGE = .008, CASE = .012, CAP = .0125;
const ROWS = [
  [..."`1234567890-="].map(k => [1, k]).concat([[2, ""]]),
  [[1.5, ""], ...[..."QWERTYUIOP[]"].map(k => [1, k]), [1.5, "\\"]],
  [[1.75, ""], ...[..."ASDFGHJKL;'"].map(k => [1, k]), [2.25, ""]],
  [[2.25, ""], ...[..."ZXCVBNM,./"].map(k => [1, k]), [2.75, ""]],
  [[1.25, ""], [1.25, ""], [1.25, ""], [6.25, ""], [1.25, ""], [1.25, ""], [1.25, ""], [1.25, ""]]
];

function keyboard(lit) {
  const half = 7.68 * UNIT, deep = (BACK - FRONT - EDGE * 2) / 5;
  const top = (x, z, h = CASE) => project(x, h, z);
  let art = `<defs><linearGradient id="r" x1="0" x2="1">${RAINBOW.map((c, i) =>
    `<stop offset="${i / 4}" stop-color="rgb(${c})"/>`).join("")}</linearGradient>
    <linearGradient id="c" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#39435e"/><stop offset="1" stop-color="#1c2338"/></linearGradient></defs>`;
  const shell = [top(-half, BACK), top(half, BACK), top(half, FRONT), top(-half, FRONT)];
  const foot = [project(half, 0, FRONT), project(-half, 0, FRONT)];
  art += `<path d="${quad([shell[0], shell[1], shell[2], ...foot, shell[3]])}" fill="#090c16" stroke="#090c16" stroke-width=".9" stroke-linejoin="round"/>`;
  art += `<path d="${quad(shell)}" fill="url(#c)" stroke="url(#c)" stroke-width=".7" stroke-linejoin="round"/>`;
  const well = 7.52 * UNIT;
  art += `<path d="${quad([top(-well, BACK - .004), top(well, BACK - .004), top(well, FRONT + .004), top(-well, FRONT + .004)])}" fill="${lit ? "url(#r)" : "#0a0d18"}"/>`;
  ROWS.forEach((row, r) => {
    let at = -7.5;
    const zb = BACK - EDGE - r * deep, zf = zb - deep;
    row.forEach(([wide, mark]) => {
      const x0 = at * UNIT, x1 = (at + wide) * UNIT, t = (at + wide / 2 + 7.5) / 15;
      at += wide;
      const g = .07 * UNIT, s = .15 * UNIT, h = CASE + CAP;
      const base = [top(x0 + g, zb - .002), top(x1 - g, zb - .002), top(x1 - g, zf + .002), top(x0 + g, zf + .002)];
      const face = [top(x0 + s, zb - .005, h), top(x1 - s, zb - .005, h), top(x1 - s, zf + .009, h), top(x0 + s, zf + .009, h)];
      const side = lit ? hue(t, .5) : "#131829", cap = lit ? hue(t, .77) : "#262d42", rim = lit ? hue(t, .25) : "#333c55";
      art += `<path d="${quad([base[3], base[2], face[2], face[3]])}${quad([base[0], base[3], face[3], face[0]])}${quad([base[1], base[2], face[2], face[1]])}" fill="${side}"/>`;
      art += `<path d="${quad(face)}" fill="${cap}" stroke="${rim}" stroke-width=".16" stroke-linejoin="round"/>`;
      const mx = (face[0][0] + face[1][0] + face[2][0] + face[3][0]) / 4, my = (face[0][1] + face[2][1]) / 2;
      const ink = lit ? hue(t, 0, .5) : "#56607d";
      art += mark
        ? `<text transform="translate(${n(mx)} ${n(my + .33)}) scale(1 .8)" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="1.12" fill="${ink}">${mark}</text>`
        : wide < 5 ? `<path d="M${n(mx - .5)} ${n(my)}h1" stroke="${ink}" stroke-width=".2" stroke-linecap="round" opacity=".75"/>` : "";
    });
  });
  return image("26 44 48 18", art);
}

function desk() {
  let seed = 11, grain = "";
  const next = () => {
    seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  for (let i = 0; i < 34; i++) {
    const y = 45 + (i / 34) ** 1.5 * 36, x = -12 + next() * 60, w = 30 + next() * 60, b = (next() - .5) * 1.2;
    grain += `<path d="M${n(x)} ${n(y)}q${n(w / 2)} ${n(b)} ${n(w)} 0" stroke="${next() > .45 ? "#120a10" : "#a3705a"}" stroke-opacity="${n(.1 + next() * .16)}" stroke-width="${n(.12 + i * .009)}"/>`;
  }
  const mat = [[-.445, 1.735], [.56, 1.735], [.56, 1.463], [-.445, 1.463]];
  const plane = h => mat.map(([x, z]) => project(x, h, z));
  return image("-12 44 124 40", `<defs>
    <linearGradient id="w" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#5b3d38"/><stop offset=".3" stop-color="#432b2b"/><stop offset="1" stop-color="#1d1319"/></linearGradient>
    <radialGradient id="v" cx=".5" cy="0" r=".62" gradientTransform="matrix(1 0 0 1 0 0)"><stop stop-color="#0b0710" stop-opacity="0"/><stop offset="1" stop-color="#0b0710" stop-opacity=".55"/></radialGradient>
    <linearGradient id="m" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#252d44"/><stop offset="1" stop-color="#151a2b"/></linearGradient>
    <radialGradient id="s"><stop stop-color="#05060c" stop-opacity=".7"/><stop offset="1" stop-color="#05060c" stop-opacity="0"/></radialGradient>
    <linearGradient id="b" x1="0" x2=".7" y1="0" y2="1"><stop stop-color="#59657f"/><stop offset="1" stop-color="#1a2034"/></linearGradient></defs>
    <path d="M-12 44.4h124v40H-12z" fill="url(#w)"/><g fill="none" stroke-linecap="round">${grain}</g>
    <path d="M-12 44.4h124v40H-12z" fill="url(#v)"/><path d="M-12 44.6h124" stroke="#a7786a" stroke-opacity=".55" stroke-width=".35"/>
    <ellipse cx="50" cy="47" rx="16" ry="1.9" fill="url(#s)"/>
    <path d="${quad(plane(-.006))}" fill="#07090f" stroke="#07090f" stroke-width="1.4" stroke-linejoin="round" opacity=".75"/>
    <path d="${quad(plane(0))}" fill="url(#m)" stroke="#2b3550" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="${quad(plane(0))}" fill="none" stroke="#6f7fa8" stroke-opacity=".4" stroke-width=".16" stroke-linejoin="round" stroke-dasharray=".7 .5"/>
    <ellipse cx="49" cy="57.4" rx="23" ry="2" fill="url(#s)"/>
    <ellipse cx="78.6" cy="55.5" rx="4.2" ry="2.1" fill="url(#s)"/>
    <path d="M76.2 50.6c2.4-.5 3.9.9 4.3 2.7.5 2-.6 3.3-2.6 3.3-2.1 0-3.3-1-3.6-2.8-.3-1.7.4-2.9 1.9-3.2Z" fill="url(#b)" stroke="#0b0e18" stroke-width=".25"/>
    <path d="M76.9 50.7c.2 1 .4 1.7.6 2.4M74.4 53.9c2-.9 4-1.1 6-.8" fill="none" stroke="#0d1120" stroke-width=".22"/>
    <path d="M77 51.4l.2.9" stroke="#b6c6f2" stroke-width=".55" stroke-linecap="round"/>`);
}

const stand = () => image("34 40 32 9.4", `<defs>
  <linearGradient id="n" x1="0" x2="1"><stop stop-color="#1b2135"/><stop offset=".4" stop-color="#5a6685"/><stop offset="1" stop-color="#171c2d"/></linearGradient>
  <linearGradient id="f" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#6d7a9b"/><stop offset="1" stop-color="#252c44"/></linearGradient></defs>
  <ellipse cx="50" cy="46.75" rx="10.2" ry="1.2" fill="#0a0d17"/><ellipse cx="50" cy="46.3" rx="10" ry="1.12" fill="url(#f)"/>
  <ellipse cx="50" cy="46.1" rx="5.4" ry=".5" fill="#0c101d" opacity=".55"/>
  <path d="M46.6 40h6.8l.6 5.9c-1.3.45-6.7.45-8 0Z" fill="url(#n)"/>`);

const lamp = lit => image("0 26 22 24", `<defs>
  <radialGradient id="d" cx=".42" cy="${lit ? ".85" : ".2"}" r=".85"><stop stop-color="${lit ? "#fffbea" : "#dfe5f1"}"/><stop offset=".45" stop-color="${lit ? "#ffdc9b" : "#94a0ba"}"/><stop offset="1" stop-color="${lit ? "#f79a4b" : "#434e69"}"/></radialGradient>
  <linearGradient id="t" x1="0" x2="1"><stop stop-color="${lit ? "#d98d56" : "#4a5571"}"/><stop offset=".45" stop-color="${lit ? "#ffe6bd" : "#b9c4d9"}"/><stop offset="1" stop-color="${lit ? "#9b5836" : "#333c55"}"/></linearGradient></defs>
  <ellipse cx="11" cy="48.1" rx="7" ry="1.3" fill="#05060c" opacity=".5"/>
  <ellipse cx="10.6" cy="47.4" rx="4.7" ry="1.25" fill="${lit ? "#7a4430" : "#262e45"}"/><ellipse cx="10.6" cy="46.9" rx="4.7" ry="1.2" fill="url(#t)"/>
  <path d="M9.7 36h1.8l.4 10.7c-.7.3-1.9.3-2.6 0Z" fill="url(#t)"/>
  <ellipse cx="10.6" cy="37.2" rx="7.3" ry="1.5" fill="${lit ? "#fff6da" : "#303952"}"/>
  <path d="M3.3 37.2C3 31.4 6 28 10.6 28s7.6 3.4 7.3 9.2c-2.6 1.2-12 1.2-14.6 0Z" fill="url(#d)"/>
  <path d="M5.4 33.2c.6-1.8 1.8-3 3.4-3.6" fill="none" stroke="#fff" stroke-opacity="${lit ? .75 : .5}" stroke-width=".5" stroke-linecap="round"/>`);

/* The dusk copy is the same plant in low warm light; Bed Mode fades it in, which is cheaper to draw than a filter. */
function plant(dusk) {
  const tone = hex => dusk ? "rgb(" + [1, 3, 5].map((at, i) => Math.round(parseInt(hex.slice(at, at + 2), 16) * .54 + [44, 20, 12][i] * .8)).join() + ")" : hex;
  const leaf = (dx, dy, bend, fill) => {
    const x = 90 + dx, y = 41.5 + dy, cx = 90 + bend, cy = 41.5 + dy * .48;
    return `<path d="M89.6 42.4Q${n(cx - 1.5)} ${n(cy)} ${n(x)} ${n(y)}Q${n(cx + 1.6)} ${n(cy + .9)} 90.6 42.4Z" fill="${tone(fill)}"/>
      <path d="M90 42Q${n(cx)} ${n(cy + .4)} ${n(x)} ${n(y)}" fill="none" stroke="${tone("#c9f2d6")}" stroke-opacity=".28" stroke-width=".18"/>`;
  };
  return image("80 22 20 29", `<defs><linearGradient id="p" x1="0" x2="1"><stop stop-color="${tone("#a9b0c4")}"/><stop offset=".35" stop-color="${tone("#d5ddeb")}"/><stop offset="1" stop-color="${tone("#4a5573")}"/></linearGradient></defs>
    <ellipse cx="90.6" cy="48.6" rx="5.6" ry="1.1" fill="#05060c" opacity=".5"/>
    ${leaf(-6.6, -6.5, -4.6, "#22504c")}${leaf(7, -8, 4.6, "#22504c")}${leaf(-4.2, -13.5, -3.4, "#2f6d5f")}${leaf(4.8, -14.6, 3.4, "#2f6d5f")}
    ${leaf(-1.2, -18, -1, "#3f8a71")}${leaf(2, -11.4, 1.4, "#58a585")}${leaf(-2.6, -9, -2.2, "#58a585")}
    <path d="M85.9 41.8h8.2l-.9 6.2c-.8.9-5.6.9-6.4 0Z" fill="url(#p)"/><ellipse cx="90" cy="41.8" rx="4.1" ry=".8" fill="#2a2328"/>
    <ellipse cx="90" cy="41.8" rx="4.1" ry=".8" fill="none" stroke="${tone("#e8eef8")}" stroke-opacity=".65" stroke-width=".25"/>`);
}

const mug = () => image("4 47 18 13", `<defs>
  <linearGradient id="g" x1="0" x2="1"><stop stop-color="#7f1f2c"/><stop offset=".35" stop-color="#e5565a"/><stop offset="1" stop-color="#5d1524"/></linearGradient></defs>
  <ellipse cx="13" cy="57.2" rx="6" ry="1.4" fill="#05060c" opacity=".5"/>
  <path d="M8.9 52c-2.8-.6-3.6 3.6.6 3.5" fill="none" stroke="#a52f3b" stroke-width=".95" stroke-linecap="round"/>
  <path d="M8.6 50.3h7.8l-.5 6c-.8 1.2-6 1.2-6.8 0Z" fill="url(#g)"/><ellipse cx="12.5" cy="50.3" rx="3.9" ry="1.15" fill="#f08a86"/>
  <ellipse cx="12.5" cy="50.45" rx="3.3" ry=".85" fill="#2b1512"/><path d="M10.4 50.3c.8-.4 2-.5 3-.4" stroke="#8a5a43" stroke-width=".22" fill="none"/>`);

let still = null;
const artwork = () => still || (still = {
  desk: desk(), stand: stand(), plant: plant(false), plantDusk: plant(true), mug: mug(),
  lampOff: lamp(false), lampOn: lamp(true), keysOff: keyboard(false), keysOn: keyboard(true)
});

/* ---- The display: PC to Cloud, Tablet and GPU. One user unit is 1cqw. ---- */

const NODES = [
  {id: "cloud", label: "Cloud", y: 6.3, icon: '<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9.2 4.4 4.4 0 0 1 17.6 18Z"/>'},
  {id: "tablet", label: "Tablet", y: 14.5, icon: '<rect x="5" y="3" width="14" height="18" rx="2.4"/><path d="M10.5 18h3"/>'},
  {id: "gpu", label: "GPU", y: 22.7, icon: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2.6V6m6-3.4V6M9 18v3.4m6-3.4v3.4M2.6 9H6m-3.4 6H6m12-6h3.4M18 15h3.4"/>'}
];
const wire = y => `M19.1 14.5C27 14.5 25.6 ${y} 33.7 ${y}`;
const DIAGRAM = `<svg class="jv-net" viewBox="0 0 58.2 29" aria-hidden="true"><g class="jv-grow">
  ${NODES.map(d => `<g class="jv-line is-${d.id}"><path class="jv-wire" d="${wire(d.y)}"/><path class="jv-pulse" pathLength="1" d="${wire(d.y)}"/></g>`).join("")}
  <g class="jv-node is-pc"><rect x="6.1" y="8" width="13" height="13" rx="2.2"/>
    <svg class="jv-icon" x="9.7" y="9.4" width="5.8" height="5.8" viewBox="0 0 24 24"><rect x="2" y="3.5" width="20" height="13.5" rx="2.4"/><path d="M8 21h8m-4-4v4"/></svg>
    <text x="12.6" y="19">PC</text></g>
  <circle class="jv-port is-pc" cx="19.1" cy="14.5" r=".75"/>
  ${NODES.map(d => `<g class="jv-node is-${d.id}"><rect x="33.7" y="${n(d.y - 3.1)}" width="18.4" height="6.2" rx="1.9"/><circle class="jv-port" cx="33.7" cy="${d.y}" r=".7"/>
    <svg class="jv-icon" x="35.4" y="${n(d.y - 1.75)}" width="3.5" height="3.5" viewBox="0 0 24 24">${d.icon}</svg><text x="40.4" y="${n(d.y + 1.08)}">${d.label}</text></g>`).join("")}
</g></svg>`;

const SCENE = `
<span class="jv-wall"></span><span class="jv-halo"></span><span class="jv-lampglow"></span>
<span class="jv-plane"><img class="jv-desk" alt=""><span class="jv-warmth"></span><span class="jv-pool"></span><span class="jv-under"></span>
  <img class="jv-keys" alt=""><img class="jv-keys is-lit" alt=""></span>
<span class="jv-plant"><img alt=""><img class="is-lit" alt=""></span><span class="jv-lamp"><img alt=""><img class="is-lit" alt=""></span><img class="jv-mug" alt="">
<span class="jv-monitor"><img class="jv-stand" alt=""><span class="jv-bezel"><span class="jv-screen">
  <span class="jv-content"><span class="jv-paper"></span><span class="jv-paper is-warm"></span>${DIAGRAM}
    <span class="jv-cover"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="jv-shackle" d="M8 11V7.2a4 4 0 0 1 8 0V11"/><rect x="4.6" y="10.4" width="14.8" height="10.6" rx="2.6"/><path class="jv-hole" d="M12 14.4v2.6"/></svg><b>Locked</b></span></span>
  <span class="jv-beam"></span><span class="jv-glass"></span></span><i class="jv-led"></i></span></span>
<b class="jv-name">PCSK/Jarvis</b><span class="jv-state">Preview</span>`;

CRUISE.preview("jarvis", (art, ctx) => {
  const on = SHORTCUTS.map(() => false);
  const pics = artwork(), find = s => art.querySelector(s);
  let pick = 0, staged = ctx.mode === "stage", shown = staged, near = -1;

  art.innerHTML = SCENE;
  find(".jv-desk").src = pics.desk;
  find(".jv-stand").src = pics.stand;
  find(".jv-plant img").src = pics.plant;
  find(".jv-plant .is-lit").src = pics.plantDusk;
  find(".jv-mug").src = pics.mug;
  find(".jv-lamp img").src = pics.lampOff;
  find(".jv-lamp .is-lit").src = pics.lampOn;
  find(".jv-keys").src = pics.keysOff;
  find(".jv-keys.is-lit").src = pics.keysOn;
  const beam = find(".jv-beam"), glint = find(".jv-content");
  const lines = NODES.map(d => find(".jv-line.is-" + d.id)), nodes = NODES.map(d => find(".jv-node.is-" + d.id));

  const overlay = document.createElement("div");
  overlay.setAttribute("role", "group");
  overlay.setAttribute("aria-label", "Simulated desktop shortcuts");
  const pad = document.createElement("span");
  pad.className = "jv-pad";
  const keys = SHORTCUTS.map((shortcut, i) => {
    const key = document.createElement("button");
    key.type = "button";
    key.className = "jv-key is-" + shortcut.id;
    key.setAttribute("aria-label", shortcut.label);
    key.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${shortcut.icon}</svg><span>${shortcut.label}</span><i aria-hidden="true">${i + 1}</i>`;
    key.addEventListener("click", () => ctx.announce(toggle(i)));
    key.addEventListener("focus", () => { pick = i; paint(); });
    pad.append(key);
    return key;
  });
  overlay.append(pad);

  function paint() {
    SHORTCUTS.forEach((shortcut, i) => {
      art.classList.toggle("is-" + shortcut.id, on[i]);
      keys[i].setAttribute("aria-pressed", String(on[i]));
      keys[i].classList.toggle("is-pick", shown && i === pick);
    });
  }

  function toggle(i) {
    on[i] = !on[i];
    pick = i;
    paint();
    if (SHORTCUTS[i].id === "off") power(on[i]);
    if (on[2] || on[3]) aim(-1);
    ctx.sfx("click");
    ctx.update();
    return SHORTCUTS[i][on[i] ? "on" : "off"];
  }

  /* The picture folds to a bright line, then a point. Coming back is a short brightening. */
  function power(down) {
    if (ctx.reduced()) return;
    if (down) beam.animate([
      {opacity: .5, transform: "scale(1,1)"}, {opacity: 1, transform: "scale(1,.012)", offset: .45},
      {opacity: 1, transform: "scale(.5,.01)", offset: .72}, {opacity: 0, transform: "scale(0,.01)"}
    ], {duration: 460, easing: "ease-out"});
    else glint.animate([{opacity: 0}, {opacity: .35, offset: .25}, {opacity: .2, offset: .4}, {opacity: 1}], {duration: 420});
  }

  /* One signal per change of node: it runs down the wire once and stops. */
  function aim(i) {
    if (i === near) return;
    near = i;
    nodes.forEach((node, k) => node.classList.toggle("is-near", k === i));
    lines.forEach((line, k) => line.classList.toggle("is-near", k === i));
    if (i < 0 || ctx.reduced()) return;
    lines[i].querySelector(".jv-pulse").animate([
      {strokeDashoffset: .2, opacity: 1}, {strokeDashoffset: -.85, opacity: 1, offset: .85}, {strokeDashoffset: -1, opacity: 0}
    ], {duration: 760, easing: "cubic-bezier(.4,.1,.4,1)"});
  }

  /* In the stage, pointing at a thing on the desk picks the shortcut that controls it. */
  function pointAt(x, y) {
    const X = (x + 1) * 50, Y = (y + 1) * 39.37;
    let next = pick;
    if (X < 19.5 && Y > 26 && Y < 49) next = 0;
    else if (X > 27 && X < 73 && Y > 48.4 && Y < 59) next = 1;
    else if (X > 20 && X < 80 && Y >= 40.6 && Y <= 48.4) next = 2;
    else if (X > 20 && X < 80 && Y > 10.6 && Y < 40.6) next = 3;
    if (next !== pick) { pick = next; paint(); }
  }

  paint();

  return {
    overlay,
    hint: "Point at the lamp, screen, stand or keys and click · ← → choose a shortcut · 1–4 switch directly",
    hintTouch: "Tap the lamp, screen, stand or keys",
    pose(x, y) {
      art.classList.add("is-live");
      art.style.setProperty("--px", x.toFixed(3));
      art.style.setProperty("--py", y.toFixed(3));
      if (staged) pointAt(x, y);
      if (!on[2] && !on[3]) aim(y < -.444 ? 0 : y < -.235 ? 1 : 2);
    },
    rest() {
      art.classList.remove("is-live");
      art.style.setProperty("--px", "0");
      art.style.setProperty("--py", "0");
      aim(-1);
      if (!staged && shown) { shown = false; paint(); }
    },
    step(dir) {
      pick = (pick + dir + SHORTCUTS.length) % SHORTCUTS.length;
      shown = true;
      paint();
      return SHORTCUTS[pick].label + (on[pick] ? ", on" : ", off");
    },
    press(x, y) {
      if (x || y) pointAt(x, y);
      return toggle(pick);
    },
    key(event) {
      const i = "1234".indexOf(event.key);
      if (i < 0 || event.ctrlKey || event.altKey || event.metaKey || event.repeat) return false;
      ctx.announce(toggle(i));
      return true;
    },
    mode(m) {
      staged = shown = m === "stage";
      overlay.classList.toggle("is-stage", staged);
      paint();
    },
    get actions() {
      return [{
        id: "reset", label: "Reset", ariaLabel: "Reset PCSK/Jarvis preview", disabled: !on.some(Boolean),
        onClick() {
          const dark = on[2];
          on.fill(false);
          pick = 0;
          paint();
          if (dark) power(false);
          ctx.sfx("chime");
          ctx.update();
          return "Preview reset, all four shortcuts off";
        }
      }];
    },
    status: () => SHORTCUTS.filter((_, i) => on[i]).map(shortcut => shortcut.label).join(" · ") || "All off"
  };
});
})();
