/* Four little shelves. All artwork is local, decorative and independent of the explorer. */
CRUISE.preview("cstack", (art, ctx) => {
  "use strict";
  const layers = [
    ["Projects", "Posters and schedules", `
      <g transform="translate(-98 -47) rotate(-6)">
        <path fill="#d0792c" d="M0 4Q0 0 4 0H26L34 7H64Q69 7 69 12L67 49H0Z"/>
        <path fill="#fff6d4" d="M3 9H67V44H3Z"/>
        <path fill="url(#cs-gold)" d="M0 50L-3 18H29L36 13H71L68 50Z"/>
        <path stroke="#fff5bc" stroke-width="2" d="M-2 18H29L36 13H70"/>
        <path fill="#fff4d4" d="M5 26H25V33H5Z"/>
      </g>
      <g class="cs-pop">
        <rect x="-31" y="-57" width="73" height="58" rx="5" fill="#18494c"/>
        <rect x="-34" y="-59" width="73" height="57" rx="4" fill="#f8ffe9"/>
        <path fill="url(#cs-sky)" d="M-29-54H34V-12H-29Z"/>
        <circle cx="17" cy="-41" r="8" fill="#ffefae"/>
        <path fill="#24667b" d="M-29-25L-11-44L18-12H-29Z"/>
        <path fill="#083c4b" d="M-29-12L-7-30L3-22L17-33L34-21V-12Z"/>
        <path stroke="#ff9969" stroke-width="3" d="M-23-48H-7"/>
      </g>
      <g class="cs-fan"><g transform="translate(48 -47) rotate(6)">
        <rect width="51" height="46" rx="5" fill="#b3dae2"/>
        <rect y="-3" width="51" height="46" rx="5" fill="#fffbe9"/>
        <path d="M0 10V1Q0-4 5-4H46Q51-4 51 1V10Z" fill="#ff7154"/>
        <path d="M12-8V1M39-8V1" stroke="#123d42" stroke-width="4" stroke-linecap="round"/>
        <path stroke="#407178" stroke-width="5" stroke-dasharray="7 6" d="M9 18H44M9 26H44M9 34H31"/>
        <circle cx="25" cy="26" r="6" fill="#ff7154"/>
      </g></g>`],
    ["Queues", "Bookings and invoices", `
      <path fill="#169184" d="M-109-7L-95-39H-13L1-7V2H-109Z"/>
      ${[0,1,2,3].map(i => `<g transform="translate(${-99+i*2} ${-21-i*6})">
        <path fill="#a6c1bd" d="M0 2H79L85 12V18H-5V12Z"/>
        <path fill="#fffbe5" d="M0 0H79L85 13H-5Z"/>
        <path fill="#ff9164" d="M8 3H28V8H8Z"/>
      </g>`).join("")}
      <path fill="url(#cs-mint)" d="M-109-18H-78L-72-11H-39L-33-18H1V0Q1 4-4 4H-104Q-109 4-109 0Z"/>
      <path stroke="#07535a" stroke-width="4" d="M-69-4H-43"/>
      <g class="cs-pop">
        <g transform="translate(-21 -52) rotate(8)">
          <path fill="#e8f4f6" d="M0 0H31L44 13V53H0Z"/>
          <path fill="#83b0c1" d="M31 0V13H44Z"/>
          <path stroke="#377686" stroke-width="3" d="M7 12H23M7 21H36M7 28H36M7 35H27"/>
          <path stroke="#ff805d" stroke-width="5" d="M22 45H37"/>
        </g>
      </g>
      <g transform="translate(44 -53) rotate(-4)">
        <rect width="52" height="58" rx="5" fill="#d28b3d"/>
        <rect x="4" y="4" width="44" height="50" rx="2" fill="#fffbe8"/>
        <path fill="#648689" d="M14 9V-1H20A6 6 0 0 1 32-1H38V9Z"/>
        <path stroke="#148571" stroke-width="3.5" fill="none" d="M8 18L12 22L19 14M8 31L12 35L19 27"/>
        <path stroke="#628284" stroke-width="3" d="M23 19H42M23 32H42M23 45H36"/>
        <path stroke="#148571" stroke-width="3.5" fill="none" class="cs-check" d="M8 44L12 48L19 40"/>
      </g>`],
    ["Tools", "Edit, build and search", `
      <g transform="translate(-106 -47)">
        <rect width="73" height="50" rx="6" fill="#89bfc1"/>
        <rect x="2" y="2" width="69" height="44" rx="4" fill="#092537"/>
        <path fill="#d2f0e9" d="M0 11V5Q0 0 6 0H67Q73 0 73 5V11Z"/>
        <path stroke="#e56e52" stroke-width="5" stroke-linecap="round" d="M8 5H8.1"/>
        <path stroke="#3b8581" stroke-width="5" stroke-linecap="round" d="M16 5H16.1M24 5H24.1"/>
        <path fill="none" stroke="#94ffde" stroke-width="4" d="M12 20L22 28L12 36M28 36H43"/>
      </g>
      <g class="cs-pop">
        <g transform="translate(7 -24) rotate(-43)">
          <path d="M-3-23V21H3V-23L0-33Z" fill="#ffc146"/>
          <rect x="-6" y="3" width="12" height="32" rx="5" fill="#ff7048"/>
          <path stroke="#ffc596" stroke-width="2" d="M-2 9V29"/>
        </g>
        <g transform="translate(7 -23) rotate(44)">
          <path fill="#397083" transform="translate(2 2)" d="M-6-12H6V28H-6Z"/>
          <path fill="url(#cs-metal)" fill-rule="evenodd" d="M-6-9Q-19-16-7-34V-21L0-17L7-21V-34Q19-16 6-9L8 28A8 8 0 0 1-8 28ZM-3 28A3 3 0 1 0 3 28A3 3 0 1 0-3 28"/>
        </g>
      </g>
      <g class="cs-glass"><g transform="translate(75 -31)">
        <path stroke="#cae2dc" stroke-width="8" d="M12 12L31 31"/>
        <path stroke="#ffb344" stroke-width="12" stroke-linecap="round" d="M21 21L34 34"/>
        <circle r="22" fill="#074052" stroke="#b6e5ed" stroke-width="6"/>
        <circle r="17" fill="#349db7"/>
        <path stroke="#dcfffc" stroke-width="4" fill="none" stroke-linecap="round" d="M-11-1A11 11 0 0 1 0-12"/>
      </g></g>`],
    ["Devices", "Laptop, desktop and phone", `
      <g class="cs-pop">
        <path fill="url(#cs-metal)" d="M-10-16H15L18-3H27V1H-22V-3H-13Z"/>
        <rect x="-45" y="-61" width="96" height="50" rx="5" fill="#9dc0c5"/>
        <rect x="-45" y="-61" width="96" height="45" rx="4" fill="#081d2d"/>
        <path fill="url(#cs-sky)" d="M-41-57H47V-20H-41Z"/>
        <path fill="#144269" d="M-41-22L-20-39L-6-27L11-45L47-21V-20H-41Z"/>
        <rect x="-12" y="-52" width="48" height="26" rx="2" fill="#fffceb"/>
        <path stroke="#527d87" stroke-width="3" d="M-7-45H29M-7-39H14M-7-33H21"/>
      </g>
      <g transform="translate(-109 -38)">
        <rect width="73" height="44" rx="4" fill="#c5dee1"/>
        <rect x="2" y="2" width="69" height="40" rx="3" fill="#10283b"/>
        <path fill="#3969ad" d="M5 5H68V39H5Z"/>
        <path fill="#78dbff" d="M5 32Q25 4 48 22T68 20V39H5Z"/>
        <path fill="#186b83" d="M5 39Q41 36 68 17V39Z"/>
        <path class="cs-pointer" fill="#fff" stroke="#043549" d="M20 11L23 29L27 24L32 31L36 28L31 21L38 20Z"/>
        <path fill="url(#cs-metal)" d="M0 44H73L84 51H-10Z"/>
        <path stroke="#89aeb5" stroke-width="3" d="M-10 52H84"/>
        <path stroke="#325564" stroke-width="2" d="M7 47H66"/>
      </g>
      <g transform="translate(71 -51) rotate(6)">
        <rect width="32" height="58" rx="6" fill="#0b222c" stroke="#d5efea" stroke-width="2"/>
        <rect x="3" y="3" width="26" height="52" rx="4" fill="url(#cs-sunset)"/>
        <path stroke="#0b222c" stroke-width="4" stroke-linecap="round" d="M12 5H20"/>
        <path stroke="#fff6e2" stroke-width="4" stroke-dasharray="5 3" d="M6 16H27M6 24H27M6 46H27"/>
      </g>`]
  ];

  art.innerHTML = `<svg viewBox="0 0 480 378" width="100%" height="100%" focusable="false">
    <defs>
      <linearGradient id="cs-gold" x2="0" y2="1"><stop stop-color="#ffdf77"/><stop offset="1" stop-color="#f89f36"/></linearGradient>
      <linearGradient id="cs-sky" x2="0" y2="1"><stop stop-color="#81d8ff"/><stop offset=".8" stop-color="#ff9d75"/></linearGradient>
      <linearGradient id="cs-sunset" x2="1" y2="1"><stop stop-color="#ff9d5a"/><stop offset="1" stop-color="#b53568"/></linearGradient>
      <linearGradient id="cs-metal"><stop stop-color="#b2cdd4"/><stop offset=".45" stop-color="#f7ffff"/><stop offset="1" stop-color="#9bbfc9"/></linearGradient>
      <linearGradient id="cs-mint" x2="0" y2="1"><stop stop-color="#93ffdd"/><stop offset="1" stop-color="#22ad95"/></linearGradient>
      <linearGradient id="cs-edge"><stop stop-color="#287164"/><stop offset=".45" stop-color="#105046"/><stop offset="1" stop-color="#082f30"/></linearGradient>
      <linearGradient id="cs-top" x2="0" y2="1"><stop stop-color="#164747"/><stop offset="1" stop-color="#2b8a75"/></linearGradient>
      <pattern id="cs-grid" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#98ffe0" opacity=".19"/></pattern>
      <g id="cs-tray" stroke-linejoin="round">
        <path fill="url(#cs-edge)" stroke="#458e80" d="M-135 0H135V10L66 28H-66L-135 10Z"/>
        <path fill="url(#cs-top)" stroke="currentColor" stroke-width="1.7" d="M-135 0L-66-18H66L135 0L66 18H-66Z"/>
        <path stroke="currentColor" stroke-width="3" d="M-59 23H-47M-44 23H-39"/>
        <path stroke="#040f1c" stroke-width="3" stroke-dasharray="3 3" d="M27 23H58"/>
        <ellipse cy="2" rx="104" ry="10" fill="#062a2d" opacity=".6"/>
      </g>
    </defs>
    <path fill="url(#cs-grid)" d="M0 0H480V378H0Z"/>
    <path stroke="#78e8cc" stroke-width="2" opacity=".4" stroke-dasharray="3 5" d="M40 75V341M278 75V341"/>
    ${layers.map(([name,,picture], i) => `
      <g class="cs-layer" transform="translate(159 ${76 + i*88})">
        <path stroke="currentColor" d="M132 0H154"/>
        <circle cx="155" r="3" fill="currentColor"/>
        <text x="166" y="7" fill="currentColor">${name}</text>
        <g class="cs-shelf">
          <use href="#cs-tray"/>
          <g class="cs-items">${picture}</g>
        </g>
      </g>`).join("")}
  </svg>`;

  const rows = [...art.querySelectorAll(".cs-layer")];
  let selected = 0, lifted = false, active = false;
  function render() {
    rows.forEach((row, i) => {
      row.classList.toggle("cs-current", i === selected && active);
      row.classList.toggle("cs-lifted", i === selected && lifted);
    });
    art.classList.toggle("cs-focus", lifted);
    ctx.update();
  }
  function status() {
    const [name, detail] = layers[selected];
    return name + " · " + detail + (lifted ? " · lifted" : "");
  }
  function select(i) {
    if (active && selected === i) return;
    if (ctx.mode === "tile") lifted = false;
    selected = i;
    active = true;
    render();
  }
  function move(dir) {
    select((selected + dir + rows.length) % rows.length);
    ctx.sfx("tick");
    return status();
  }
  function lift() {
    active = true;
    lifted = !lifted;
    render();
    ctx.sfx(lifted ? "whoosh" : "click");
    return status();
  }
  const at = y => Math.min(rows.length - 1, Math.max(0, Math.floor((y + 1) * rows.length / 2)));
  return {
    hint: "Hover or use ← → to choose a layer · Click to lift",
    hintTouch: "Tap a layer to lift it · Tap again to lower it",
    pose(x, y) {
      if (lifted) return;
      select(at(y));
      art.style.setProperty("--slide", (x * 9).toFixed(1) + "px");
    },
    rest() {
      art.style.removeProperty("--slide");
      if (ctx.mode === "tile") {
        selected = 0;
        active = lifted = false;
        render();
      }
    },
    mode(m) { if (m === "tile") this.rest(); },
    step: move,
    press(x, y) {
      // Keyboard activation comes through the shell at (0, 0).
      if (x || y) {
        if (selected !== at(y)) lifted = false;
        selected = at(y);
      }
      return lift();
    },
    key(event) {
      if (ctx.mode !== "stage" || !["ArrowUp", "ArrowDown"].includes(event.key)) return false;
      ctx.announce(move(event.key === "ArrowUp" ? -1 : 1));
      return true;
    },
    get actions() {
      const label = lifted ? "Lower" : "Lift";
      return [{id: "lift", label: label + " layer", ariaLabel: label + " the " + layers[selected][0] + " layer", onClick: lift}];
    },
    status: () => ctx.mode === "tile" ? layers[selected][0] : status()
  };
});
