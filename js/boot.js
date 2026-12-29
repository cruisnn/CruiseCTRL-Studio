"use strict";
/* Runs in <head>, before first paint, so the page never flashes the wrong theme.
   data-theme also tells shell.css that scripts are running: without it the script-only controls stay hidden. */
(() => {
  let saved = null;
  try {saved = JSON.parse(localStorage.getItem("cruisectrl.v03.theme"));} catch {}
  const dark = saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
})();
