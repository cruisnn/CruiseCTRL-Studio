"use strict";
/* cruiseCTRL v03 shell: tiles, stage, brief, commands.
   The projects are read from the markup in index.html. Anything registered later is appended after them.
   location.hash decides which project is on the stage; everything else follows from it. */
(() => {
  const C = window.CRUISE;
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const grid = document.querySelector(".grid");
  const stage = $("stage"), brief = $("brief"), palette = $("palette");
  const part = name => stage.querySelector(".stage-" + name);
  const pad = n => String(n).padStart(2, "0");

  /* Small helpers */
  const saved = {
    read(key) {try {return JSON.parse(localStorage.getItem("cruisectrl.v03." + key));} catch {return null;}},
    write(key, value) {
      try {
        if (value == null) localStorage.removeItem("cruisectrl.v03." + key);
        else localStorage.setItem("cruisectrl.v03." + key, JSON.stringify(value));
      } catch {}
    }
  };
  function el(tag, props = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value == null) continue;
      if (key in node) node[key] = value; else node.setAttribute(key, value);
    }
    node.append(...kids);
    return node;
  }
  function icon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    svg.setAttribute("class", "i");
    svg.setAttribute("aria-hidden", "true");
    use.setAttribute("href", "#i-" + name);
    svg.append(use);
    return svg;
  }
  const lockedBadge = () => el("span", {className: "badge-locked"}, icon("lock"), el("span", {}, "Locked"));
  function show(dialog) {
    if (dialog.open) return;
    if (!document.querySelector("dialog[open]")) root.style.setProperty("--bar", innerWidth - root.clientWidth + "px");
    dialog.showModal();
  }
  /* Close on a click outside, but not when a text selection merely ends there. */
  for (const dialog of [brief, palette]) {
    let from = null;
    dialog.addEventListener("pointerdown", event => {from = event.target;});
    dialog.addEventListener("click", event => {if (event.target === dialog && from === dialog) dialog.close();});
    dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  }

  /* Tiles */
  const tiles = new Map();
  const ids = () => [...tiles.keys()];
  const numberOf = id => pad(ids().indexOf(id) + 1);

  function addTile(def, article) {
    const frame = article.querySelector(".frame");
    article.querySelector(".kind").id = "kind-" + def.id;
    const tile = {def, article, frame, hole: null, handle: null};
    tiles.set(def.id, tile);
    const arrive = () => frame.removeAttribute("data-wait");
    tile.handle = C.attach(frame, def.id, {onready: arrive, onerror: arrive, onupdate: () => refresh(tile)});
    const surface = tile.handle.surface;
    surface.addEventListener("click", event => {
      if (tile.handle.mode === "stage") {
        tile.handle.press(event);
        refresh(tile);
        return;
      }
      if (event.detail) tile.handle.rest();
      go(def.id);
    });
    nameSurface(tile);
    surface.addEventListener("pointerenter", event => {if (event.pointerType === "mouse") read(tile);});
    surface.addEventListener("pointerleave", () => read(null));
    surface.addEventListener("focus", () => {if (surface.matches(":focus-visible")) read(tile);});
    surface.addEventListener("blur", () => read(null));
  }
  function buildTile(def) {
    const article = el("article", {"data-project": def.id},
      el("div", {className: "frame", "data-id": def.id, "data-wait": ""}),
      el("div", {className: "cap"},
        el("span", {className: "n", "aria-hidden": "true"}),
        el("h3", {}, def.title),
        ...(def.locked ? [lockedBadge()] : def.href ? [liveLink(def, "View now")] : []),
        el("p", {className: "kind"}, def.kind || "")));
    grid.append(article);
    addTile(def, article);
  }
  function liveLink(def, label) {
    return el("a", {className: "live", href: def.href, target: "_blank", rel: "noopener noreferrer", "aria-label": label + " — " + def.title},
      el("span", {}, label), icon("arrow"));
  }
  function nameSurface({def, handle}) {
    const staged = handle.mode === "stage";
    handle.surface.setAttribute("aria-label", staged ? def.title + " preview" : "Open " + def.title);
    handle.surface.setAttribute("aria-describedby", staged ? "stage-hint" : "kind-" + def.id);
    if (staged) handle.surface.removeAttribute("aria-haspopup");
    else handle.surface.setAttribute("aria-haspopup", "dialog");
  }

  /* A controller's actions as buttons. Buttons are reused by id so focus survives an update. */
  function paintAction(button, tile, action) {
    button.dataset.action = action.id;
    if (button.textContent !== action.label) button.textContent = action.label;
    for (const [name, value] of [["aria-label", action.ariaLabel], ["aria-pressed", action.pressed == null ? null : String(!!action.pressed)]]) {
      if (value == null) button.removeAttribute(name); else button.setAttribute(name, value);
    }
    const lost = action.disabled && document.activeElement === button;
    button.disabled = !!action.disabled;
    if (lost) tile.handle.surface.focus({preventScroll: true});
    button.onclick = event => {
      const said = action.onClick?.(event);
      if (typeof said === "string") C.announce(said);
      refresh(tile);
    };
    return button;
  }
  function paintActions(box, tile, actions) {
    const old = new Map([...box.children].map(button => [button.dataset.action, button]));
    const next = actions.map(action => paintAction(old.get(action.id) || el("button", {type: "button", className: "act"}), tile, action));
    if (next.length === box.children.length && next.every((button, i) => button === box.children[i])) return;
    const focused = document.activeElement;
    const had = box.contains(focused);
    box.replaceChildren(...next);
    if (had) (box.contains(focused) ? focused : tile.handle.surface).focus({preventScroll: true});
  }
  const statusOf = tile => {
    try {return String(tile.handle.ctrl?.status?.() ?? "");} catch {return "";}
  };
  /* Re-read everything a preview may have changed. */
  function refresh(tile) {
    if (!tile.handle?.ctrl) return;
    const {def, handle, article} = tile;
    const actions = handle.ctrl.actions || [];
    if (!def.href && !def.locked && actions[0]) {
      let button = article.querySelector(".cap .act");
      if (!button) {
        button = el("button", {type: "button", className: "act"});
        article.querySelector("h3").after(button);
      }
      paintAction(button, tile, actions[0]);
    }
    if (reading === tile) read(tile);
    if (shown !== def.id) return;
    paintActions(part("actions"), tile, actions);
    const status = statusOf(tile);
    if (part("status").textContent !== status) part("status").textContent = status;
    paintHint(touchOnly.matches && handle.ctrl.hintTouch || handle.ctrl.hint || "");
  }
  /* A phone has no pointer to move and no keys: a preview may say the same thing in touch words. */
  const touchOnly = matchMedia("(hover: none) and (pointer: coarse)");
  /* Same words as controller.hint, with the keys drawn as keycaps. */
  function paintHint(text) {
    const box = part("hint");
    if (box.textContent === text) return;
    box.replaceChildren();
    text.split(" · ").forEach((phrase, i) => {
      if (i) box.append(el("span", {className: "sep"}, " · "));
      box.append(el("span", {className: "part"}, ...phrase.split(/([←→↑↓]|\b\d–\d\b|\bEnter\b|\bSpace\b)/).filter(Boolean)
        .map(bit => /^([←→↑↓]|\d–\d|Enter|Space)$/.test(bit) ? el("kbd", {}, bit) : bit)));
    });
  }

  /* The read-out in the heading follows the preview under the pointer or the keyboard. */
  const readout = document.querySelector(".readout");
  const idle = [...readout.childNodes];
  let reading = null;
  function read(tile) {
    reading = tile;
    if (!tile || tile.handle.mode === "stage") {readout.replaceChildren(...idle); return;}
    const status = statusOf(tile);
    readout.replaceChildren(el("b", {}, numberOf(tile.def.id)), " " + tile.def.title + (status ? " · " + status : ""));
  }

  /* Stage. `target` is where the address says we should be, `shown` is what the page shows. */
  let target = null, shown = null, leaving = false, queued = null, morphing = null;
  const wanted = () => {
    let id = location.hash.slice(1);
    try {id = decodeURIComponent(id);} catch {}
    return tiles.has(id) ? id : null;
  };
  function sync(animate = true) {
    if (!leaving) render(wanted(), animate);
  }
  function render(id, animate) {
    if (id === target) return;
    target = id;
    if (animate && document.startViewTransition && !C.reduced() && !document.hidden) morph(); else apply();
  }
  function go(id) {
    if (leaving) {queued = id; return;}
    if (wanted() !== id) {
      if (target == null) history.pushState({stage: true}, "", "#" + id);
      else history.replaceState(history.state, "", "#" + id);
    }
    sync();
  }
  /* Close at once, then tidy the address: step back over our own entry, or drop the hash of a direct link. */
  function leave(animate = true) {
    if (target == null) return;
    if (history.state?.stage) {
      leaving = true;
      history.back();
    } else history.replaceState(null, "", location.href.split("#")[0]);
    render(null, animate);
  }
  addEventListener("popstate", () => {
    leaving = false;
    const next = queued;
    queued = null;
    if (next) go(next); else sync();
  });
  addEventListener("hashchange", () => sync());

  function morph() {
    const mark = frame => {
      for (const tile of tiles.values()) tile.frame.style.viewTransitionName = tile.frame === frame ? "stage-frame" : "";
    };
    mark(tiles.get(shown ?? target)?.frame);
    const move = morphing = document.startViewTransition(() => {
      const last = shown;
      apply();
      mark(tiles.get(shown ?? last)?.frame);
    });
    move.ready.catch(() => {});
    move.finished.catch(() => {}).then(() => {
      if (morphing === move) {morphing = null; mark(null);}
    });
  }
  function apply() {
    if (target === shown) return;
    const from = tiles.get(shown), to = tiles.get(target);
    shown = target;
    if (palette.open) palette.close();
    if (brief.open) brief.close();
    if (from) {
      from.hole.replaceWith(from.frame);
      from.hole = null;
      from.handle.setMode("tile");
      from.handle.rest();
      nameSurface(from);
    }
    if (to) {
      read(null);
      to.hole = el("div", {className: "hole"});
      to.frame.replaceWith(to.hole);
      part("slot").append(to.frame);
      to.handle.setMode("stage");
      nameSurface(to);
      fillStage(to);
      show(stage);
      stage.scrollTop = 0;
      C.live = $("stage-live");
      C.live.textContent = "";
      /* Prev and next keep the focus they were pressed with; otherwise the preview takes it, ready for the arrow keys. */
      if (from && stage.contains(document.activeElement) && document.activeElement !== stage) C.announce(to.def.title + ", " + (ids().indexOf(shown) + 1) + " of " + tiles.size);
      else to.handle.surface.focus({preventScroll: true});
      return;
    }
    C.live = null;
    if (stage.open) stage.close();
    from.handle.surface.focus({preventScroll: true});
    from.article.scrollIntoView({block: "nearest"});
  }
  function fillStage({def, handle}) {
    const all = ids(), at = all.indexOf(def.id);
    part("count").replaceChildren(el("b", {}, pad(at + 1)), " / " + pad(all.length));
    $("stage-title").textContent = def.title;
    part("kind").textContent = def.kind || "";
    fillAbout(def);
    part("actions").replaceChildren();
    part("status").textContent = "";
    paintHint("");
    part("links").replaceChildren(
      ...(def.href ? [liveLink(def, "Visit live site")] : []),
      def.locked ? lockedBadge() : el("button", {type: "button", className: "outline", "data-brief": def.id, "aria-haspopup": "dialog", "aria-label": "Start a brief with " + def.title + " as the reference"}, "Start a brief"));
    for (const [name, step, word] of [["prev", -1, "Previous"], ["next", 1, "Next"]]) {
      const other = tiles.get(all[(at + step + all.length) % all.length]).def;
      const button = stage.querySelector("button." + name);
      button.querySelector("span").textContent = other.title;
      button.setAttribute("aria-label", word + ": " + other.title);
    }
    refresh(tiles.get(def.id));
  }
  /* The long description. A tile in the markup carries it in a <template class="about">; a project registered
     from script may pass def.about as a list: a string is a paragraph, [heading, text] is a headed paragraph. */
  const about = $("stage-about");
  function fillAbout(def) {
    const words = tiles.get(def.id).article.querySelector("template.about");
    about.replaceChildren(...(words ? [words.content.cloneNode(true)] : (def.about || []).flatMap(item =>
      Array.isArray(item) ? [el("h3", {}, item[0]), el("p", {}, item[1])] : [el("p", {}, item)])));
    about.scrollTop = 0;
    fitAbout();
  }
  /* On a wide stage the description scrolls inside its column. Only then does it need to take the keyboard. */
  function fitAbout() {
    const scrolls = about.scrollHeight > about.clientHeight + 1;
    about.classList.toggle("scrolls", scrolls);
    if (scrolls) {
      about.tabIndex = 0;
      about.setAttribute("role", "region");
      about.setAttribute("aria-label", "About " + $("stage-title").textContent);
    } else for (const name of ["tabindex", "role", "aria-label"]) about.removeAttribute(name);
  }
  new ResizeObserver(() => {if (shown) fitAbout();}).observe(about);
  function turn(step) {
    const all = ids();
    go(all[(all.indexOf(target) + step + all.length) % all.length]);
  }
  stage.querySelector("button.prev").addEventListener("click", () => turn(-1));
  stage.querySelector("button.next").addEventListener("click", () => turn(1));
  stage.querySelector("button.close").addEventListener("click", () => leave());
  stage.addEventListener("cancel", event => {
    if (event.target !== stage) return;
    event.preventDefault();
    leave();
  });
  /* The browser may close a dialog without asking (a second Escape). Catch up. */
  stage.addEventListener("close", event => {if (event.target === stage && target != null && !stage.open) leave(false);});
  stage.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "PageUp" && event.key !== "PageDown" || event.target === about) return;
    event.preventDefault();
    turn(event.key === "PageUp" ? -1 : 1);
  });
  part("links").addEventListener("click", event => {
    const button = event.target.closest("[data-brief]");
    if (button) openBrief(tiles.get(button.dataset.brief).def.title);
  });

  /* Theme */
  const systemDark = matchMedia("(prefers-color-scheme: dark)");
  function paintTheme(theme) {
    root.dataset.theme = theme;
    const label = "Switch to " + (theme === "dark" ? "light" : "dark") + " theme";
    $("theme").setAttribute("aria-label", label);
    $("theme").title = label;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--paper").trim();
  }
  function toggleTheme() {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    saved.write("theme", theme);
    if (document.startViewTransition && !C.reduced() && !document.hidden) {
      const fade = document.startViewTransition(() => paintTheme(theme));
      fade.ready.catch(() => {});
      fade.finished.catch(() => {});
    } else paintTheme(theme);
    C.announce((theme === "dark" ? "Dark" : "Light") + " theme.");
  }
  $("theme").addEventListener("click", toggleTheme);
  systemDark.addEventListener("change", () => {if (!saved.read("theme")) paintTheme(systemDark.matches ? "dark" : "light");});
  paintTheme(root.dataset.theme || "light");

  /* Sound: off on every load, by design. */
  function toggleSound() {
    C.sound.setEnabled(!C.sound.enabled);
    const on = !!C.sound.enabled;
    $("sound").setAttribute("aria-pressed", String(on));
    $("sound").title = "Turn sound " + (on ? "off" : "on");
    if (on) try {C.sound.play("chime", {});} catch {}
    return on;
  }
  $("sound").addEventListener("click", toggleSound);

  /* Brief */
  const fields = $("fields").elements;
  const names = ["service", "reference", "goal", "budget", "timing"];
  const status = text => {$("status").textContent = text;};
  let cleared = null, restored = false;

  const briefText = () => [
    "Project brief for " + $("studio").textContent,
    "",
    "Project: " + fields.service.value,
    "Goal: " + (fields.goal.value.trim() || "To be agreed"),
    "Reference: " + fields.reference.value,
    "Budget (AUD): " + fields.budget.value,
    "Timing: " + fields.timing.value
  ].join("\n");
  const readFields = () => Object.fromEntries(names.map(name => [name, fields[name].value]));
  function writeFields(values) {
    for (const name of names) {
      const value = values?.[name];
      if (typeof value !== "string") continue;
      if (name === "goal") fields.goal.value = value.slice(0, 420);
      else if ([...fields[name].options].some(option => option.value === value)) fields[name].value = value;
    }
  }
  const untouched = () => !fields.goal.value && names.every(name => name === "goal" || fields[name].selectedIndex === 0);
  function updateBrief() {
    const lines = briefText().split("\n");
    $("output").replaceChildren(...lines.flatMap((line, i) => {
      const at = i > 1 ? line.indexOf(":") + 1 : 0;
      return [i ? "\n" : "", at ? el("span", {}, line.slice(0, at)) : "", line.slice(at)];
    }).filter(Boolean));
    const used = fields.goal.value.length;
    $("goal-count").textContent = used + " / 420";
    $("goal-count").classList.toggle("full", used >= 420);
    $("clear").textContent = cleared ? "Undo" : "Clear";
    $("clear").disabled = !cleared && untouched();
    saved.write("brief", untouched() ? null : readFields());
    status("");
  }
  function openBrief(reference) {
    if (palette.open) palette.close();
    if (reference) {
      cleared = null;
      fields.reference.value = reference;
      updateBrief();
    }
    if (restored) {status("Draft restored."); restored = false;}
    show(brief);
    brief.scrollTop = 0;
    fields.service.focus({preventScroll: true});
  }
  $("start").addEventListener("click", () => openBrief());
  $("fields").addEventListener("input", () => {cleared = null; updateBrief();});
  $("fields").addEventListener("submit", event => event.preventDefault());
  $("clear").addEventListener("click", () => {
    if (cleared) {
      writeFields(cleared);
      cleared = null;
      updateBrief();
      status("Draft restored.");
    } else {
      cleared = readFields();
      $("fields").reset();
      updateBrief();
      status("Brief cleared.");
    }
  });
  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(briefText());
      status("Brief copied.");
    } catch {
      const selection = getSelection();
      const range = document.createRange();
      range.selectNodeContents($("output"));
      selection.removeAllRanges();
      selection.addRange(range);
      let ok = false;
      try {ok = document.execCommand("copy");} catch {}
      if (ok) selection.removeAllRanges();
      status(ok ? "Brief copied." : "Brief selected. Use your device’s Copy command.");
    }
  });
  function saveBrief() {
    const link = el("a", {href: URL.createObjectURL(new Blob([briefText()], {type: "text/plain;charset=utf-8"})), download: "project-brief.txt"});
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    status("Text file ready to share.");
  }
  if (!navigator.share) $("share").textContent = "Save .txt";
  $("share").addEventListener("click", async () => {
    if (!navigator.share) {saveBrief(); return;}
    try {
      await navigator.share({title: "Project brief", text: briefText()});
      status("Brief shared.");
    } catch (error) {
      if (error.name === "AbortError") status("Sharing cancelled."); else saveBrief();
    }
  });

  /* Commands */
  const input = $("palette-input"), list = $("palette-list");
  let options = [], active = null;

  function commands() {
    const open = [], visit = [];
    for (const {def} of tiles.values()) {
      open.push({lead: numberOf(def.id), title: def.title, note: def.kind, words: "open project", run: () => go(def.id)});
      if (def.href) visit.push({lead: "arrow", title: def.title, note: def.href.replace(/^https:\/\/|\/$/g, ""), words: "visit live site", href: def.href});
    }
    const dark = root.dataset.theme === "dark";
    return [["Open", open], ["Visit", visit], ["Do", [
      {lead: "next", title: "Start a brief", words: "project start", run: () => openBrief()},
      {lead: "theme", title: "Switch to " + (dark ? "light" : "dark") + " theme", words: "dark light mode colour", run: toggleTheme},
      {lead: "sound", title: "Turn sound " + (C.sound.enabled ? "off" : "on"), words: "audio mute", run: () => C.announce("Sound " + (toggleSound() ? "on." : "off."))},
      ...(C.reduced() ? [] : [{lead: "search", title: "Play the wordmark animation", words: "painter logo", run: playPainter}])
    ]]];
  }
  function playPainter() {
    if (brief.open) brief.close();
    leave(false);
    scrollTo(0, 0);
    $("studio").focus({preventScroll: true});
    $("studio").click();
  }
  function openPalette() {
    options = [];
    list.replaceChildren(...commands().map(([group, items]) => el("div", {role: "group", "aria-label": group},
      el("div", {className: "palette-group", "aria-hidden": "true"}, group),
      ...items.map(item => {
        const kids = [/^\d/.test(item.lead) ? el("span", {}, item.lead) : icon(item.lead), el("b", {}, item.title)];
        if (item.note) kids.push(el("small", {}, item.note));
        kids.push(el("kbd", {"aria-hidden": "true"}, "Enter"));
        const node = item.href
          ? el("a", {href: item.href, target: "_blank", rel: "noopener noreferrer"}, ...kids)
          : el("div", {}, ...kids);
        node.id = "option-" + options.length;
        node.tabIndex = -1;
        node.setAttribute("role", "option");
        node.setAttribute("aria-label", (item.href ? "Visit " : group === "Open" ? "Open " : "") + item.title);
        node.addEventListener("click", () => {palette.close(); item.run?.();});
        node.addEventListener("pointermove", () => activate(node));
        options.push({node, title: item.title.toLowerCase(), text: [item.lead, item.title, item.note, item.words].join(" ").toLowerCase()});
        return node;
      }))));
    input.value = "";
    filter();
    show(palette);
    list.scrollTop = 0;
    input.focus();
  }
  function activate(node, scroll) {
    active?.setAttribute("aria-selected", "false");
    active = node;
    if (!node) {input.removeAttribute("aria-activedescendant"); return;}
    node.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", node.id);
    if (scroll) node.scrollIntoView({block: "nearest"});
  }
  const visible = () => options.filter(option => !option.node.hidden);
  function filter() {
    const query = input.value.trim().toLowerCase();
    const terms = query.split(/\s+/);
    for (const option of options) {
      option.node.hidden = !terms.every(term => option.text.includes(term));
      option.node.setAttribute("aria-selected", "false");
    }
    for (const group of list.children) group.hidden = !group.querySelector('[role="option"]:not([hidden])');
    const found = visible();
    $("palette-none").textContent = found.length ? "" : "Nothing matches “" + input.value.trim() + "”.";
    activate((found.find(option => query && option.title.startsWith(query)) || found[0])?.node || null, true);
  }
  input.addEventListener("input", filter);
  input.addEventListener("keydown", event => {
    if (event.isComposing) return;
    const found = visible();
    const at = found.findIndex(option => option.node === active);
    const jump = {ArrowDown: at + 1, ArrowUp: at - 1}[event.key];
    if (jump != null && found.length) {
      event.preventDefault();
      activate(found[(jump + found.length) % found.length].node, true);
    } else if (event.key === "Enter") {
      event.preventDefault();
      active?.click();
    }
  });
  $("palette-open").addEventListener("click", openPalette);
  document.addEventListener("keydown", event => {
    if (event.altKey || event.shiftKey || event.defaultPrevented) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (palette.open) palette.close(); else openPalette();
    } else if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.target.closest?.("input,textarea,select")) {
      event.preventDefault();
      openPalette();
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform)) {
    for (const key of document.querySelectorAll("[data-mod]")) key.textContent = "⌘";
    $("palette-open").setAttribute("aria-label", "Commands, Command K");
  }

  /* Boot: the tiles from the markup, then whatever registers later. A locked project is never offered as a brief reference. */
  for (const article of grid.querySelectorAll("article[data-project]")) {
    const read = selector => article.querySelector(selector)?.textContent.trim();
    const def = C.project({
      id: article.dataset.project, title: read("h3"), kind: read(".kind"),
      href: article.querySelector("a.live")?.getAttribute("href") || undefined,
      locked: article.hasAttribute("data-locked") || undefined
    });
    addTile(def, article);
    if (!def.locked) fields.reference.add(new Option(def.title));
  }
  document.addEventListener("cruise:project", event => {
    if (tiles.has(event.detail.id)) return;
    buildTile(event.detail);
    if (shown) fillStage(tiles.get(shown));
    sync(false);
  });
  writeFields(saved.read("brief"));
  restored = !untouched();
  updateBrief();
  if (restored) $("status").textContent = "";
  C.announce(" ");                                   /* create the live region early, so its first message is heard */
  sync(false);
})();
