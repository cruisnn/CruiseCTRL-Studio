"use strict";
/* cruiseCTRL v03 preview runtime. Frozen: owned by the lead. See CONTRACT.md.
   Registers projects and their previews, builds the frame, and turns pointer, touch and
   key input into pose / rest / step / press calls. No clock runs unless a preview asks for one. */
(() => {
  const clamp = v => Math.max(-1, Math.min(1, v));
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const projects = [];
  const factories = new Map();
  const handles = new Set();
  const scripts = new Map();
  const base = new URL("../", document.currentScript.src).href;
  let live = null;

  const C = window.CRUISE = {
    version: 1,
    base,
    projects,
    /* js/sound.js fills in play() and setEnabled() with Object.assign. Off until the visitor turns it on. */
    sound: {enabled: false, play() {}, setEnabled(on) {this.enabled = !!on;}},
    live: null,
    reduced: () => motion.matches,

    /* Register project metadata. Safe before or after the shell has booted. */
    project(def) {
      if (!def || !/^[a-z][a-z0-9-]*$/.test(def.id || "") || !def.title) throw Error("CRUISE.project needs {id, title}");
      const at = projects.findIndex(p => p.id === def.id);
      if (at < 0) projects.push(def); else projects[at] = def;
      document.dispatchEvent(new CustomEvent("cruise:project", {detail: def}));
      return def;
    },

    /* Register the preview factory for a project id. */
    preview(id, mount) {
      factories.set(id, mount);
      document.dispatchEvent(new CustomEvent("cruise:preview", {detail: id}));
    },

    /* Polite status text for assistive tech. The shell may point C.live at a region inside an open dialog. */
    announce(text) {
      if (!text) return;
      let region = C.live;
      if (!region) {
        if (!live) {
          live = document.createElement("span");
          live.className = "sr";
          live.id = "cruise-live";
          live.setAttribute("role", "status");
          document.body.append(live);
        }
        region = live;
      }
      region.textContent = "";
      region.textContent = String(text);
    },

    /* Load a classic script once, relative to the site root. */
    script(path) {
      const url = new URL(path, base).href;
      if (!scripts.has(url)) scripts.set(url, new Promise((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = url;
        tag.onload = () => resolve();
        tag.onerror = () => {scripts.delete(url); reject(Error("Could not load " + path));};
        document.head.append(tag);
      }));
      return scripts.get(url);
    },

    /* Stop every running preview clock. Called on hide and when motion settings change. */
    refresh() {
      for (const h of handles) {
        if (document.hidden || C.reduced()) h.stop();
        if (C.reduced()) h.rest();
      }
    },

    attach
  };

  function attach(frame, id, hooks = {}) {
    frame.classList.add("frame");
    frame.dataset.id = id;
    const surface = document.createElement("button");
    surface.type = "button";
    surface.className = "surface";
    const art = document.createElement("span");
    art.className = "art art-" + id;
    art.setAttribute("aria-hidden", "true");
    art.dataset.mode = "tile";
    surface.append(art);
    frame.prepend(surface);

    const loops = new Set();
    let ctrl = null, mode = "tile", visible = true, dead = false;
    let raf = 0, px = 0, py = 0, touch = null, dragged = false;

    const ctx = {
      id, art, frame, surface,
      get mode() {return mode;},
      reduced: C.reduced,
      announce: C.announce,
      script: C.script,
      asset: path => new URL("assets/" + path, base).href,
      sfx(name, opts) {
        if (!C.sound.enabled) return;
        try {C.sound.play(name, opts || {});} catch {}
      },
      /* Managed animation loop. fn(time, dt) runs each frame until it returns false.
         Returns a stop function, or null when motion is reduced or the frame is not visible. */
      loop(fn) {
        if (dead || C.reduced() || document.hidden || !visible) return null;
        let frameId = 0, last = 0;
        const entry = {stop() {cancelAnimationFrame(frameId); loops.delete(entry);}};
        const tick = now => {
          const dt = last ? Math.min(50, now - last) : 16;
          last = now;
          if (fn(now, dt) === false) {loops.delete(entry); return;}
          frameId = requestAnimationFrame(tick);
        };
        loops.add(entry);
        frameId = requestAnimationFrame(tick);
        return entry.stop;
      },
      /* Tell the shell that controller.actions (or labels) changed. */
      update() {hooks.onupdate?.(handle);}
    };

    const point = event => {
      const r = surface.getBoundingClientRect();
      return [clamp(2 * (event.clientX - r.left) / r.width - 1), clamp(2 * (event.clientY - r.top) / r.height - 1)];
    };
    function pose(x, y) {
      px = clamp(x); py = clamp(y);
      if (raf || !ctrl) return;
      raf = requestAnimationFrame(() => {raf = 0; ctrl?.pose?.(px, py);});
    }
    function rest() {
      cancelAnimationFrame(raf); raf = 0; px = py = 0;
      if (!ctrl) return;
      if (ctrl.rest) ctrl.rest(); else ctrl.pose?.(0, 0);
    }
    function stop() {
      for (const entry of [...loops]) entry.stop();
      ctrl?.stop?.();
    }
    function step(dir) {
      const said = ctrl?.step?.(dir);
      if (typeof said === "string") C.announce(said);
      return said;
    }
    function press(event) {
      const [x, y] = event && event.detail !== 0 && "clientX" in event ? point(event) : [0, 0];
      const said = ctrl?.press?.(x, y);
      if (typeof said === "string") C.announce(said);
      return said;
    }

    const on = (type, fn, opts) => surface.addEventListener(type, fn, opts);
    const hover = event => {
      if (event.pointerType === "touch" || C.reduced()) return;
      pose(...point(event));
    };
    on("pointerenter", hover);
    on("pointermove", hover);
    on("pointerleave", event => {if (event.pointerType !== "touch") rest();});
    /* Touch: a horizontal drag scrubs the preview and never counts as a tap. */
    on("pointerdown", event => {
      dragged = false;
      touch = event.pointerType === "touch" ? [event.clientX, event.clientY] : null;
    });
    on("pointermove", event => {
      if (!touch || event.pointerType !== "touch" || C.reduced()) return;
      const dx = event.clientX - touch[0], dy = event.clientY - touch[1];
      if (!dragged && (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy))) return;
      dragged = true;
      pose(...point(event));
    });
    for (const type of ["pointerup", "pointercancel"]) on(type, () => {
      if (touch && dragged) rest();
      touch = null;
    });
    on("click", event => {
      if (dragged && event.detail) {dragged = false; event.stopImmediatePropagation(); event.preventDefault();}
    }, true);
    on("keydown", event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      if (ctrl?.key?.(event) === true) {event.preventDefault(); return;}
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        if (!ctrl?.step) return;
        event.preventDefault();
        step(event.key === "ArrowLeft" ? -1 : 1);
      }
    });

    const seen = new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      if (!visible) stop();
    });
    seen.observe(frame);

    const handle = {
      id, frame, surface, art,
      get ctrl() {return ctrl;},
      get mode() {return mode;},
      pose, rest, step, press, stop,
      setMode(next) {
        mode = next === "stage" ? "stage" : "tile";
        art.dataset.mode = mode;
        frame.dataset.mode = mode;
        ctrl?.mode?.(mode);
      },
      destroy() {
        dead = true; stop(); seen.disconnect(); handles.delete(handle);
        ctrl?.destroy?.(); ctrl?.overlay?.remove(); surface.remove();
      },
      ready: null
    };
    handles.add(handle);

    function fail(error) {
      console.error("Preview " + id + " failed", error);
      art.classList.add("art-failed");
      hooks.onerror?.(error, handle);
    }
    function mount() {
      let made;
      try {made = factories.get(id)(art, ctx);} catch (error) {fail(error); return Promise.resolve(null);}
      return Promise.resolve(made).then(result => {
        if (dead) return null;
        ctrl = result || {};
        if (ctrl.overlay) {
          ctrl.overlay.classList.add("overlay", "overlay-" + id);
          surface.after(ctrl.overlay);
        }
        ctrl.mode?.(mode);
        hooks.onready?.(handle);
        hooks.onupdate?.(handle);
        return handle;
      }, error => {fail(error); return null;});
    }
    /* The next preview waits for this one's controller and, if it names one, its `loaded` promise. */
    const start = () => queue(() => {
      const made = dead ? Promise.resolve(null) : mount();
      return {made, done: made.then(() => ctrl?.loaded).catch(() => {})};
    });
    handle.ready = factories.has(id) ? start() : new Promise(resolve => {
      const late = event => {
        if (event.detail !== id) return;
        document.removeEventListener("cruise:preview", late);
        resolve(start());
      };
      document.addEventListener("cruise:preview", late);
    });
    return handle;
  }

  /* Previews mount one at a time, in the order they were attached, and each waits for the page to paint.
     On a first visit the browser builds graphics shaders for every preview; started together they
     block the page for seconds, and the text cannot paint until they are all done. */
  const waiting = [];
  let draining = false;
  /* Two frames, so a preview that is still being drawn for the first time holds the next one back.
     A hidden tab gets no animation frames, hence the timer. */
  const painted = () => new Promise(resolve => {
    const timer = setTimeout(resolve, 400);
    requestAnimationFrame(() => requestAnimationFrame(() => {clearTimeout(timer); setTimeout(resolve, 0);}));
  });
  /* A preview that never settles gives up its turn after four seconds; it may still arrive later. */
  const turn = job => new Promise(resolve => {
    const timer = setTimeout(resolve, 4000);
    job().then(() => {clearTimeout(timer); resolve();});
  });
  async function drain() {
    draining = true;
    while (waiting.length) {
      await painted();
      await turn(waiting.shift());
    }
    draining = false;
  }
  /* job() returns {made, done}: `made` is what the caller gets, `done` is what the queue waits for. */
  function queue(job) {
    return new Promise(resolve => {
      waiting.push(() => {
        const {made, done} = job();
        resolve(made);
        return done;
      });
      if (!draining) drain();
    });
  }

  document.addEventListener("visibilitychange", C.refresh);
  motion.addEventListener("change", C.refresh);
})();
