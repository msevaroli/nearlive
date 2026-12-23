// ==UserScript==
// @name         Live Catch-Up
// @namespace    live-catch-up
// @version      2.3.0
// @description  Keeps YouTube live streams as close to real time as your connection allows: learns the smallest safe buffer, speeds up gently to close the gap, and shows your delay next to the LIVE badge.
// @author       yudai-tiny-developer (original extension); userscript port
// @license      MIT OR Apache-2.0
// @match        https://www.youtube.com/*
// @match        https://www.youtube-nocookie.com/embed/*
// @exclude      https://www.youtube.com/live_chat*
// @icon         data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAABhmlDQ1BJQ0MgcHJvZmlsZQAAKJF9kT1Iw1AUhU9TpaIVB4uIdMhQnSyIijpKFYtgobQVWnUweemP0KQhSXFxFFwLDv4sVh1cnHV1cBUEwR8QVxcnRRcp8b6k0CLGC4/3cd49h/fuA4R6malmxxigapaRisfEbG5FDLzChzB6MI0BiZl6Ir2QgWd93VM31V2UZ3n3/Vm9St5kgE8knmW6YRGvE09tWjrnfeIQK0kK8TnxqEEXJH7kuuzyG+eiwwLPDBmZ1BxxiFgstrHcxqxkqMSTxBFF1ShfyLqscN7irJarrHlP/sJgXltOc51WGHEsIoEkRMioYgNlWIjSrpFiIkXnMQ//kONPkksm1wYYOeZRgQrJ8YP/we/ZmoWJcTcpGAM6X2z7YxgI7AKNmm1/H9t24wTwPwNXWstfqQMzn6TXWlrkCOjbBi6uW5q8B1zuAINPumRIjuSnJRQKwPsZfVMO6L8FulfduTXPcfoAZGhWSzfAwSEwUqTsNY93d7XP7d+e5vx+ALYwcsKGAMFzAAAABmJLR0QA/wD/AP+gvaeTAAAACXBIWXMAAAsTAAALEwEAmpwYAAAFgUlEQVRo3s2Za4gVZRjHf8+cs7tq6y3UakXBJHdRcBETq4201iGiddAozU+SWp8s64uUIAR9KLayMCsquyAWEgU1m2aMi1p4g4J2ldhqRdrWJUJtNVf3cs48fZhJjseZc2bOObtnH5gv8868vP/n8n8ur1AGcS2zWuBBYA1QAZwE9valU8er9x7UOHtJGQ4/R+BjYCFQ5b9W4DzwlsKrhu1cHZUAUpY5NgGfA01hnyhsTMH7lbYTyRLGSAIw4C7AzPFJUmBLBdTE2HPEXEcElgCVeT4dn9JrrjV6AKj3GNH8Whl1ABK2owLtPpZccikh0j/qAPjSCrTkADEEfOjCX6MSgNjOP0Oq64EvgWwt/ws0p1SbE7bjDhuNqmVOBhqBRAEYzgE/pVSvJkTuBiyB6cBJhX2q2pZoOZAetkSmlpkAtgAvFphDBoEuhXcU9gj8Lb47SUTeL9aF7gQ2+/9JAU8VcIfANgMOKzR2D6YKPnwsAK5lVgDPAdWlCAdgjgGfTq9MblLLrBp2AMAC4OESx/VUgWaFp9KeggrSRBTfnwDsAxqyltLAD8ClDIXcB0yIeY5ehXWXBge/mrT/sJbcAgrLgcUBSycUHgVW+M9m4EoBipwksGNCZeWyoaZGKSkAtczbBJ4FkllLAwqvGbZzXmxH/UBcC9xSoDvVCHySNIwH0pYZGUQyz+ENYJPPPtlyRGF/xrd1wCNFlug1CjsENqhlHo2QGDWZx3XGCzwUsNSvsC1xfeNhArNLQE91wBfA8Tx109lBy3w+mWezy8AhvE0zy+BDwMEM7U8BNsRktX6gE5gXYLVb/ZjKJZeTsNPIY6K0H5jrgSOAC5xx4QXDdq74hxdgtX+QONKpYCnsjlChBkkHcNqI4GcDYju7XdUmYLFCY8J2fs5wszF4TBSnNnIVdhm2cwZ4WuF1YCDm/58ZtnM5GbmebznQC/wY4GarAvJDPrkgXl7BsJ2LrmVuBU4DLwOTIvx/Efg6LwvlVcNys8LPznGyaFphu8Av17jcdvpTlvlBwrPCiggutU9V/yh6KqGWuQA4DIyPU1IrNBi281vAfhKRCNz/C8Bkkaw3JkKTnk3NH6Vc9/cwXvfLkxHriRviAhA4W/lNq1IiKRhAX9My8csGiWmB+/uaGpNlBzDWkDEFsA8C5jjDuKfsAARuB2rDsiRwIWTtJoWVg8uXSVkBADOAySFuchzYE0aHAqsrRGaUDYBPd0vC/F+8GudNwuc709SbbJTNAuIXXIH4FI6ql1mdsMQu8KRrmdUlBVBXVxfJL/tdRcNzSJ/CScMbTu3O0aEtFK/9LA2AuXPnSkdHRyR+rjJkosCikOU/Bbr8WDjojxKDpBJYlfaapoIlCVBfX2+0tbW5Gf6dO4/DNIGpIQHc6nrFFobtpNQyd/mdWlC9ZOLdBXQXDKC2tjbz8IsI7n+zzTYduDkkOLqTXh9xrfEHjhHsLlPFKwbfK5jOa2pqpKenR9UyZwHf5uD2SOGhsNSwnRNZrPUEsDOENI4pmIbt9BUUAz09PepaZiWwFZhTZEx1q2pXwPuvyCifs6Reob6oIBZYCTxG8Zd+v4rIuYCY6VV4N6TSHGfAOtcbHMcH4HpzybWUYOap8J1hO0M3kL7tqHqTht6QX5e6GkwKeYPYsJ0Btcy3fe0UQ2niZ+CwzHdO4RWB5gBLzzKENcAbhWTUzCFW0UbINSpXy5znTzcmBiyfSqvem2w5cDF2HvC7IZfhl07ge7xZa7bMNkQa8Jv9yDEwc+bMEbutF9sZUHgJ7zLvhhZDYKNa5thYALq6uq4z+fz584cVkMApf7IXJIvV6zMKr0bb29t1mK1wFdgeYoXJAo+7MeIxSRnEhVYDngGmBFBxZ1qj6/A/VwDaTpP7TokAAAAASUVORK5CYII=
// @run-at       document-start
// @inject-into  auto
// @sandbox      JavaScript
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// @grant        GM_setClipboard
// @grant        unsafeWindow
// ==/UserScript==

/*
 * Live Catch-Up, a userscript port of "YouTube Live Stream Latency Mitigator" (live-catch-up)
 * by yudai-tiny-developer: https://github.com/yudai-tiny-developer/live-catch-up
 *
 * Licensed under either of the MIT License or the Apache License, Version 2.0, at your option, like the
 * original. See LICENSE-MIT and LICENSE-APACHE next to this file. Changed from the original: rewritten as a
 * single userscript (GM_* storage, in-player settings panel, menu commands), see README.md for the list.
 */
// Built by build.js from src/. Edit those files, not this one.
(() => {
'use strict';
const LCU_CSS = "/* Live Catch-Up: the status chip and readouts next to the LIVE badge, the player button, the settings panel\n   and the toast. */\n\n/* Only on live streams. */\n#movie_player:not(.lcu-live) .lcu-bar,\n#movie_player:not(.lcu-live) .lcu-button { display: none !important; }\n\n/* ---------------------------------------------------------------- readouts */\n.lcu-bar {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  vertical-align: top;\n  height: 100%;\n  white-space: nowrap;\n}\n.lcu-ind {\n  display: inline-flex;\n  align-items: center;\n  padding: 0 6px;\n  color: #eee;\n  font: inherit;\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n  cursor: pointer;\n  background: none;\n  border: 0;\n  margin: 0;\n}\n.lcu-ind[hidden] { display: none !important; }\nbutton.lcu-ind { line-height: inherit; height: auto; }\n.lcu-ind:hover { color: #fff; }\n\n/* The status chip: a coloured dot and one short reading. */\n.lcu-chip {\n  gap: 6px;\n  height: 24px;\n  padding: 0 9px;\n  border-radius: 12px;\n  background: rgba(255, 255, 255, .12);\n  transition: background .2s;\n}\n.lcu-chip:hover, .lcu-chip:focus-visible { background: rgba(255, 255, 255, .22); outline: none; }\n.lcu-dot { width: 8px; height: 8px; flex: none; border-radius: 50%; background: #9e9e9e; transition: background .2s; }\n.lcu-chip[data-tone=\"good\"] .lcu-dot { background: #2ecc71; }\n.lcu-chip[data-tone=\"busy\"] .lcu-dot { background: #ffb74d; }\n.lcu-chip[data-tone=\"busy\"] { color: #ffd59a; }\n.lcu-chip[data-tone=\"hold\"] .lcu-dot { background: #64b5f6; }\n.lcu-chip[data-tone=\"bad\"] .lcu-dot { background: #ff6b6b; }\n.lcu-chip[data-tone=\"off\"] { color: #bbb; }\n.lcu-chip-act {\n  height: 24px;\n  padding: 0 10px;\n  border-radius: 12px;\n  background: #3ea6ff;\n  color: #0f0f0f !important;\n  font-weight: 500;\n}\n.lcu-chip-act:hover { background: #65b8ff; }\n.lcu-health, .lcu-estimate { color: #ccc; }\n.lcu-elapsed:hover { text-decoration: underline dotted; text-underline-offset: 3px; }\n\n/* ---------------------------------------------------------------- player button */\n.lcu-button {\n  display: inline-flex !important;\n  align-items: center;\n  justify-content: center;\n  vertical-align: top;\n}\n.lcu-button svg { width: 24px; height: 24px; fill: #fff; transition: fill .2s; }\n.lcu-button.lcu-hot svg { fill: #ffb74d; }\n\n/* ---------------------------------------------------------------- panel */\n.lcu-panel {\n  position: absolute;\n  right: 12px;\n  bottom: 64px;\n  z-index: 80;\n  box-sizing: border-box;\n  width: 340px;\n  max-width: calc(100% - 24px);\n  max-height: calc(100% - 84px);\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  padding: 6px 0 8px;\n  background: rgba(28, 28, 28, .95);\n  color: #eee;\n  border-radius: 12px;\n  box-shadow: 0 6px 24px rgba(0, 0, 0, .5);\n  font: 13px/1.4 \"YouTube Sans\", Roboto, Arial, sans-serif;\n  text-align: left;\n  text-shadow: none;\n  cursor: default;\n  scrollbar-width: thin;\n}\n.lcu-panel[hidden], .lcu-panel [hidden] { display: none !important; }\n.lcu-panel.lcu-floating {\n  position: fixed;\n  top: 64px;\n  right: 16px;\n  bottom: auto;\n  z-index: 2300;\n  max-height: calc(100vh - 80px);\n}\n.lcu-panel *, .lcu-panel *::before { box-sizing: border-box; }\n.lcu-head { display: flex; align-items: center; gap: 8px; padding: 4px 8px 6px 16px; }\n.lcu-logo { width: 20px; height: 20px; fill: #ff8983; flex: none; }\n.lcu-title { flex: 1; font-size: 15px; font-weight: 500; }\n.lcu-x {\n  width: 32px; height: 32px; padding: 6px; border: 0; border-radius: 50%;\n  background: none; cursor: pointer;\n}\n.lcu-x svg { width: 20px; height: 20px; fill: #ccc; }\n.lcu-x:hover { background: rgba(255, 255, 255, .1); }\n\n/* Status card */\n.lcu-status { margin: 0 12px 4px; padding: 10px 12px; border-radius: 10px; background: rgba(255, 255, 255, .08); }\n.lcu-big { display: flex; align-items: baseline; gap: 8px; }\n.lcu-big-num { font-size: 26px; font-weight: 500; line-height: 1.1; font-variant-numeric: tabular-nums; }\n.lcu-big-label { color: #aaa; }\n.lcu-state { margin-top: 4px; }\n.lcu-state[data-state=\"catching\"], .lcu-state[data-state=\"dvr\"] { color: #ffd59a; }\n.lcu-state[data-state=\"stalled\"] { color: #ff9e9e; }\n.lcu-state[data-state=\"live\"] { color: #8ee6b0; }\n.lcu-detail { margin-top: 4px; color: #aaa; font-size: 12px; font-variant-numeric: tabular-nums; }\n.lcu-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }\n.lcu-actions:not(:has(> :not([hidden]))) { display: none; }\n\n.lcu-section-title {\n  padding: 10px 16px 4px;\n  color: #aaa;\n  font-size: 11px;\n  font-weight: 500;\n  letter-spacing: .06em;\n  text-transform: uppercase;\n}\n.lcu-block { padding: 2px 16px 6px; }\n.lcu-mode-desc { margin-top: 6px; }\n.lcu-auto-now { margin-top: 4px; color: #ccc; }\n\n/* Segmented choice (mode, speed) */\n.lcu-seg { display: flex; gap: 4px; padding: 3px; border-radius: 10px; background: rgba(255, 255, 255, .08); }\n.lcu-seg-btn {\n  flex: 1;\n  min-width: 0;\n  padding: 6px 4px;\n  border: 0;\n  border-radius: 8px;\n  background: none;\n  color: #ccc;\n  font: inherit;\n  font-size: 12.5px;\n  font-weight: 500;\n  line-height: 1.2;\n  cursor: pointer;\n}\n.lcu-seg-btn:hover { background: rgba(255, 255, 255, .08); color: #fff; }\n.lcu-seg-btn.lcu-on { background: #f1f1f1; color: #0f0f0f; }\n\n.lcu-row { display: flex; align-items: center; gap: 12px; padding: 6px 16px; cursor: pointer; }\n.lcu-row:hover { background: rgba(255, 255, 255, .06); }\n.lcu-row.lcu-row-static { cursor: default; }\n.lcu-row.lcu-row-static:hover { background: none; }\n.lcu-row.lcu-sub { padding-left: 32px; }\n.lcu-text { flex: 1; min-width: 0; }\n.lcu-desc { display: block; margin-top: 1px; color: #aaa; font-size: 12px; }\n.lcu-learned { flex: 1; margin: 0; }\n\n.lcu-switch {\n  -webkit-appearance: none;\n  appearance: none;\n  position: relative;\n  flex: none;\n  width: 36px;\n  height: 20px;\n  margin: 0;\n  border-radius: 10px;\n  background: #717171;\n  cursor: pointer;\n  transition: background .15s;\n}\n.lcu-switch::before {\n  content: \"\";\n  position: absolute;\n  top: 2px;\n  left: 2px;\n  width: 16px;\n  height: 16px;\n  border-radius: 50%;\n  background: #fff;\n  transition: transform .15s;\n}\n.lcu-switch:checked { background: #3ea6ff; }\n.lcu-switch:checked::before { transform: translateX(16px); }\n.lcu-panel :focus-visible {\n  outline: 2px solid #3ea6ff;\n  outline-offset: 2px;\n}\n.lcu-num {\n  flex: none;\n  width: 84px;\n  padding: 4px 6px;\n  border: 1px solid #555;\n  border-radius: 6px;\n  background: #121212;\n  color: #eee;\n  font: inherit;\n  text-align: right;\n}\n\n.lcu-advanced > summary { cursor: pointer; list-style: none; }\n.lcu-advanced > summary::-webkit-details-marker { display: none; }\n.lcu-advanced > summary::before { content: \"\\25B8\"; display: inline-block; width: 1.2em; transition: transform .15s; }\n.lcu-advanced[open] > summary::before { transform: rotate(90deg); }\n\n.lcu-action {\n  padding: 6px 12px;\n  border: 1px solid #555;\n  border-radius: 16px;\n  background: none;\n  color: #eee;\n  font: inherit;\n  cursor: pointer;\n  white-space: nowrap;\n}\n.lcu-action:hover { background: rgba(255, 255, 255, .08); }\n.lcu-action.lcu-primary { border-color: #3ea6ff; background: #3ea6ff; color: #0f0f0f; font-weight: 500; }\n.lcu-action.lcu-primary:hover { background: #65b8ff; }\n.lcu-action.lcu-armed { border-color: #ff8983; color: #ff8983; }\n\n.lcu-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 16px 2px; }\n.lcu-credit { color: #888 !important; font-size: 11px; text-align: right; text-decoration: none; }\n.lcu-credit:hover { text-decoration: underline; }\n\n/* ---------------------------------------------------------------- toast */\n.lcu-toast {\n  position: absolute;\n  top: 12%;\n  left: 50%;\n  z-index: 81;\n  transform: translateX(-50%);\n  padding: 8px 14px;\n  border-radius: 18px;\n  background: rgba(0, 0, 0, .78);\n  color: #fff;\n  font: 14px Roboto, Arial, sans-serif;\n  pointer-events: none;\n  opacity: 0;\n  transition: opacity .2s;\n}\n.lcu-toast.lcu-floating-toast { position: fixed; top: 72px; z-index: 2301; }\n.lcu-toast.lcu-show { opacity: 1; }\n";

// ---------------------------------------------------------------- src/platform.js
// What Live Catch-Up needs from its surroundings: saved settings, styles, a clipboard, menu entries, and the
// page's own JS world (where YouTube's player API lives). Uses the userscript manager's GM_* functions
// (Violentmonkey, Tampermonkey) when they are there, and plain web APIs otherwise (the test harness).

/* global GM_getValue, GM_setValue, GM_addValueChangeListener, GM_registerMenuCommand, GM_addStyle, GM_setClipboard, GM_info, unsafeWindow */
const fnOrNull = (f) => (typeof f === 'function' ? f : null);
// The manager hands these in as variables of the script's scope, so each needs its own typeof check.
const GM = {
  getValue: typeof GM_getValue !== 'undefined' ? fnOrNull(GM_getValue) : null,
  setValue: typeof GM_setValue !== 'undefined' ? fnOrNull(GM_setValue) : null,
  addValueChangeListener: typeof GM_addValueChangeListener !== 'undefined' ? fnOrNull(GM_addValueChangeListener) : null,
  registerMenuCommand: typeof GM_registerMenuCommand !== 'undefined' ? fnOrNull(GM_registerMenuCommand) : null,
  addStyle: typeof GM_addStyle !== 'undefined' ? fnOrNull(GM_addStyle) : null,
  setClipboard: typeof GM_setClipboard !== 'undefined' ? fnOrNull(GM_setClipboard) : null,
};

// The page's window. Same as `window` when the manager injects into the page (the usual case). When it falls
// back to Firefox's content sandbox, unsafeWindow lets us call the methods YouTube puts on #movie_player.
const PAGE = typeof unsafeWindow !== 'undefined' && unsafeWindow ? unsafeWindow : window;

const Platform = (() => {
  const gmStore = !!(GM.getValue && GM.setValue);
  const LS = 'live-catch-up:'; // localStorage prefix when there is no manager storage

  function get(key, def) {
    try {
      if (gmStore) return GM.getValue(key, def);
      const v = localStorage.getItem(LS + key);
      return v == null ? def : JSON.parse(v);
    } catch { return def; }
  }

  function set(key, value) {
    try {
      if (gmStore) GM.setValue(key, value);
      else localStorage.setItem(LS + key, JSON.stringify(value));
    } catch (err) { console.warn('[Live Catch-Up] could not save', key, err); }
  }

  // Calls cb(key, newValue) when another tab (or an embedded player on another site) changes `key`.
  function onRemoteChange(keys, cb) {
    if (gmStore && GM.addValueChangeListener) {
      for (const k of keys) {
        try { GM.addValueChangeListener(k, (name, _old, newValue, remote) => { if (remote) cb(name, newValue); }); } catch {}
      }
      return;
    }
    if (gmStore) return; // a manager without change listeners: other tabs pick changes up on reload
    window.addEventListener('storage', (e) => {
      if (!e.key || !e.key.startsWith(LS)) return;
      const k = e.key.slice(LS.length);
      if (!keys.includes(k)) return;
      try { cb(k, e.newValue == null ? undefined : JSON.parse(e.newValue)); } catch {}
    });
  }

  // Adds a stylesheet. GM_addStyle gets past a strict page CSP.
  function addStyle(css, id) {
    let el = null;
    if (GM.addStyle) { try { el = GM.addStyle(css); } catch {} }
    if (!el || !el.nodeType) {
      el = document.createElement('style');
      el.textContent = css;
      (document.head || document.documentElement).appendChild(el);
    }
    el.id = id;
    return el;
  }

  // GM_setClipboard works without a user-activation check and on http: embeds, so it goes first.
  async function copy(text) {
    if (GM.setClipboard) {
      try { GM.setClipboard(text, 'text'); return true; } catch {}
    }
    try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
  }

  // An entry in the userscript manager's menu (its toolbar icon).
  function menu(label, run) {
    if (GM.registerMenuCommand) { try { GM.registerMenuCommand(label, run); } catch {} }
  }

  let version = '';
  try { if (typeof GM_info !== 'undefined' && GM_info && GM_info.script) version = GM_info.script.version || ''; } catch {}

  return { get, set, onRemoteChange, addStyle, copy, menu, version, manager: gmStore };
})();

// ---------------------------------------------------------------- src/i18n.js
// Interface text in English, Japanese and Brazilian Portuguese (the languages the original extension ships).
// The language follows YouTube's own interface language, then the browser's. {name} marks a value filled in
// by fmt().
const MESSAGES = {
  en: {
    name: 'Live Catch-Up',
    openSettings: 'Live Catch-Up settings',
    close: 'Close',

    modeTitle: 'Mode',
    modeLowest: 'Lowest delay',
    modeBalanced: 'Balanced',
    modeOff: 'Off',
    modeAuto: 'Auto',
    modeAutoDesc: 'Recommended. Uses Lowest delay, and if your connection keeps stalling it switches to Balanced for a while, then tries Lowest delay again. Pick a mode yourself to override it.',
    autoNow: 'Auto is using {mode} now.',
    autoNowSafe: 'Auto is using Balanced until about {time}, because your connection stalled several times.',
    modeLowestDesc: 'Trims the buffer down to what your connection can safely hold, so you stay as close to real time as possible. It learns from every stall and backs off.',
    modeBalancedDesc: 'Only speeds up when you have fallen behind the live edge, and keeps YouTube\'s normal buffer. Fewer pauses on a shaky connection.',
    modeOffDesc: 'Plays at normal speed and never jumps. The readouts still work.',

    speedTitle: 'Fastest catch-up speed',
    speedDesc: 'Near live it speeds up gently (1.05x–1.2x); the top speed is only used when you are far behind.',
    jump: 'Jump to live if you fall far behind',
    jumpDesc: 'Paused while you rewind on purpose or open a link to a specific time.',
    jumpAfter: 'Jump when behind by (s)',

    displayTitle: 'Show on the player',
    showStatus: 'Status next to LIVE',
    showStatusDesc: 'Your delay behind real time and what catch-up is doing. Click it for these settings.',
    showHealth: 'Buffer',
    showEstimation: 'Time you will reach live',
    showCurrent: 'Elapsed time',
    showCurrentDesc: 'Click it to copy a link to that moment.',

    advanced: 'Advanced',
    autoBuffer: 'Learn the safety buffer from your connection',
    autoBufferDesc: 'Starts at 1–1.5 s, grows after a stall, and shrinks slowly while playback stays smooth.',
    buffer: 'Safety buffer (s)',
    bufferDesc: 'Speeding up stops when the buffer\'s low point (just before the next chunk of video arrives) gets this small.',
    maxRate: 'Fastest speed (custom)',
    learnedSoFar: 'Learned so far: {list}',
    learnedNone: 'Nothing learned yet.',
    clsNormal: 'normal',
    clsLow: 'low latency',
    clsUltra: 'ultra-low latency',
    forget: 'Forget what it learned',
    forgotten: 'Learned buffers cleared',

    reset: 'Reset to defaults',
    resetConfirm: 'Click again to reset',
    by: 'Original extension by yudai-tiny-developer',
    copied: 'Copied!',
    copyFailed: 'Could not copy',

    goLive: 'Go live now',
    catchUp: 'Catch up',
    behindRealTime: 'behind real time',
    behindLive: 'behind live',
    buf: 'Buffer',
    safety: 'safety',
    lowPoint: 'low point',
    lateBy: 'chunks up to {n} late',
    learnedTag: 'learned',
    speed: 'Speed',
    stalls: 'Stalls',
    liveAt: 'Live at {time}',

    statusLive: 'As close to real time as your connection allows.',
    statusLiveBalanced: 'At the live edge. "Lowest delay" can get you closer.',
    statusLiveAuto: 'At the live edge. Auto is playing it safe with Balanced until about {time}.',
    statusCatching: 'Speeding up a little to trim the delay.',
    statusDvr: 'Catching up. You will be live at about {time}.',
    statusDvrWait: 'Behind live. Waiting for enough buffer to speed up safely.',
    statusHold: 'You rewound, so catch-up is waiting. Press Catch up or Go live when you are ready.',
    statusStalled: 'Your connection stalled, so a bigger safety buffer is kept from now on.',
    statusManual: 'Using the speed you picked in YouTube\'s menu. Set it back to Normal to let catch-up work.',
    statusOff: 'Catch-up is off.',
    statusNotLive: 'This is not a live stream. Settings apply to the next one you open.',
    chipTip: 'Click for Live Catch-Up settings.',

    menuSettings: 'Settings',
    menuToggle: 'Turn catch-up on/off',
    toastOn: 'Catch-up on: {mode}',
    toastOff: 'Catch-up off',
    toastAutoBalanced: 'Auto: connection unstable, switched to Balanced',
    toastAutoLowest: 'Auto: trying Lowest delay again',
  },
  ja: {
    name: 'Live Catch-Up',
    openSettings: 'Live Catch-Up の設定',
    close: '閉じる',

    modeTitle: 'モード',
    modeLowest: '最小遅延',
    modeBalanced: 'バランス',
    modeOff: 'オフ',
    modeAuto: '自動',
    modeAutoDesc: 'おすすめ。最小遅延を使い、読み込み停止が続くとしばらくバランスに切り替えてから、また最小遅延を試します。自分でモードを選ぶとそちらが優先されます。',
    autoNow: '自動：現在は{mode}です。',
    autoNowSafe: '読み込み停止が何度か起きたため、自動は {time} 頃までバランスを使います。',
    modeLowestDesc: '回線が安全に保てる量までバッファを減らし、できるだけリアルタイムに近づけます。読み込み停止が起きるたびに学習して余裕を増やします。',
    modeBalancedDesc: 'ライブの先頭より遅れたときだけ速度を上げ、YouTube 標準のバッファを保ちます。不安定な回線でも停止が少なめです。',
    modeOffDesc: '通常速度で再生し、ジャンプもしません。表示は引き続き使えます。',

    speedTitle: '追いつき時の最高速度',
    speedDesc: 'ライブ付近では穏やかに（1.05〜1.2 倍）速め、大きく遅れているときだけ最高速度を使います。',
    jump: '大きく遅れたらライブの先頭へジャンプ',
    jumpDesc: '自分で巻き戻したときや、時刻付きのリンクを開いたときは止まります。',
    jumpAfter: 'ジャンプする遅れ（秒）',

    displayTitle: 'プレーヤーに表示',
    showStatus: 'LIVE の横に状態を表示',
    showStatusDesc: 'リアルタイムからの遅れと追いつきの状態。クリックするとこの設定を開きます。',
    showHealth: 'バッファ',
    showEstimation: 'ライブへの予想到達時刻',
    showCurrent: 'ライブの経過時間',
    showCurrentDesc: 'クリックすると、その時点へのリンクをコピーします。',

    advanced: '詳細設定',
    autoBuffer: '回線に合わせて安全バッファを学習',
    autoBufferDesc: '1〜1.5 秒から始め、停止が起きると増やし、安定している間はゆっくり減らします。',
    buffer: '安全バッファ（秒）',
    bufferDesc: 'バッファの最低点（次の映像データが届く直前）がこの量まで減ると速度を戻します。',
    maxRate: '最高速度（任意）',
    learnedSoFar: '学習済み：{list}',
    learnedNone: 'まだ学習していません。',
    clsNormal: '通常',
    clsLow: '低遅延',
    clsUltra: '超低遅延',
    forget: '学習内容を消去',
    forgotten: '学習したバッファを消去しました',

    reset: '初期設定に戻す',
    resetConfirm: 'もう一度クリックでリセット',
    by: 'オリジナルの拡張機能：yudai-tiny-developer',
    copied: 'コピーしました',
    copyFailed: 'コピーできませんでした',

    goLive: 'ライブへ移動',
    catchUp: '追いつく',
    behindRealTime: 'リアルタイムから遅れ',
    behindLive: 'ライブから遅れ',
    buf: 'バッファ',
    safety: '安全',
    lowPoint: '最低点',
    lateBy: 'データ到着の遅れ 最大 {n}',
    learnedTag: '学習',
    speed: '速度',
    stalls: '停止',
    liveAt: '{time} にライブ',

    statusLive: '回線が許す限りリアルタイムに近い状態です。',
    statusLiveBalanced: 'ライブの先頭です。「最小遅延」にするともっと近づけます。',
    statusLiveAuto: 'ライブの先頭です。自動は {time} 頃まで安全なバランスを使います。',
    statusCatching: '少し速めて遅れを縮めています。',
    statusDvr: '追いつき中。{time} 頃にライブに戻ります。',
    statusDvrWait: 'ライブより遅れています。安全に速められるだけのバッファを待っています。',
    statusHold: '巻き戻したので追いつきは待機中です。準備ができたら「追いつく」か「ライブへ移動」を押してください。',
    statusStalled: '読み込みが止まったので、これからは安全バッファを多めに保ちます。',
    statusManual: 'YouTube のメニューで選んだ再生速度を使用中です。「標準」に戻すと追いつきが動作します。',
    statusOff: '追いつきはオフです。',
    statusNotLive: 'ライブ配信ではありません。設定は次に開くライブ配信に適用されます。',
    chipTip: 'クリックで Live Catch-Up の設定を開きます。',

    menuSettings: '設定',
    menuToggle: '追いつきのオン/オフ',
    toastOn: '追いつき：{mode}',
    toastOff: '追いつき：オフ',
    toastAutoBalanced: '自動：回線が不安定なのでバランスに切り替えました',
    toastAutoLowest: '自動：最小遅延をもう一度試します',
  },
  pt: {
    name: 'Live Catch-Up',
    openSettings: 'Configurações do Live Catch-Up',
    close: 'Fechar',

    modeTitle: 'Modo',
    modeLowest: 'Menor atraso',
    modeBalanced: 'Equilibrado',
    modeOff: 'Desligado',
    modeAuto: 'Automático',
    modeAutoDesc: 'Recomendado. Usa Menor atraso e, se a sua conexão continuar travando, muda para Equilibrado por um tempo e depois tenta Menor atraso de novo. Escolha um modo para substituir.',
    autoNow: 'O automático está usando {mode} agora.',
    autoNowSafe: 'O automático está usando Equilibrado até cerca de {time}, porque sua conexão travou várias vezes.',
    modeLowestDesc: 'Reduz o buffer até o que a sua conexão aguenta com segurança, para você ficar o mais perto possível do tempo real. Aprende com cada travada e recua.',
    modeBalancedDesc: 'Só acelera quando você fica atrás do ponto ao vivo e mantém o buffer normal do YouTube. Menos pausas em conexões instáveis.',
    modeOffDesc: 'Reproduz na velocidade normal e nunca pula. As informações continuam funcionando.',

    speedTitle: 'Velocidade máxima de recuperação',
    speedDesc: 'Perto do ao vivo acelera de leve (1,05x–1,2x); a velocidade máxima só é usada quando você está bem atrás.',
    jump: 'Pular para o ao vivo se ficar muito atrás',
    jumpDesc: 'Fica em pausa quando você volta de propósito ou abre um link com horário.',
    jumpAfter: 'Pular quando atrás por (s)',

    displayTitle: 'Mostrar no player',
    showStatus: 'Status ao lado do AO VIVO',
    showStatusDesc: 'Seu atraso em relação ao tempo real e o que a recuperação está fazendo. Clique para abrir estas configurações.',
    showHealth: 'Buffer',
    showEstimation: 'Hora em que você chega ao vivo',
    showCurrent: 'Tempo decorrido',
    showCurrentDesc: 'Clique para copiar um link para esse momento.',

    advanced: 'Avançado',
    autoBuffer: 'Aprender o buffer de segurança com a sua conexão',
    autoBufferDesc: 'Começa em 1–1,5 s, aumenta depois de uma travada e diminui devagar enquanto tudo roda liso.',
    buffer: 'Buffer de segurança (s)',
    bufferDesc: 'A aceleração para quando o ponto mais baixo do buffer (logo antes de chegar o próximo pedaço do vídeo) cai até aqui.',
    maxRate: 'Velocidade máxima (personalizada)',
    learnedSoFar: 'Aprendido até agora: {list}',
    learnedNone: 'Nada aprendido ainda.',
    clsNormal: 'normal',
    clsLow: 'baixa latência',
    clsUltra: 'ultrabaixa latência',
    forget: 'Esquecer o que aprendeu',
    forgotten: 'Buffers aprendidos apagados',

    reset: 'Restaurar padrões',
    resetConfirm: 'Clique de novo para restaurar',
    by: 'Extensão original de yudai-tiny-developer',
    copied: 'Copiado!',
    copyFailed: 'Não foi possível copiar',

    goLive: 'Ir para o ao vivo',
    catchUp: 'Recuperar',
    behindRealTime: 'atrás do tempo real',
    behindLive: 'atrás do ao vivo',
    buf: 'Buffer',
    safety: 'segurança',
    lowPoint: 'mínimo',
    lateBy: 'pedaços até {n} atrasados',
    learnedTag: 'aprendido',
    speed: 'Velocidade',
    stalls: 'Travadas',
    liveAt: 'Ao vivo às {time}',

    statusLive: 'O mais perto do tempo real que a sua conexão permite.',
    statusLiveBalanced: 'No ponto ao vivo. O modo "Menor atraso" chega mais perto.',
    statusLiveAuto: 'No ponto ao vivo. O automático está usando Equilibrado por segurança até cerca de {time}.',
    statusCatching: 'Acelerando um pouco para reduzir o atraso.',
    statusDvr: 'Recuperando. Você estará ao vivo por volta das {time}.',
    statusDvrWait: 'Atrás do ao vivo. Esperando buffer suficiente para acelerar com segurança.',
    statusHold: 'Você voltou o vídeo, então a recuperação está esperando. Aperte Recuperar ou Ir para o ao vivo quando quiser.',
    statusStalled: 'Sua conexão travou, então um buffer de segurança maior será mantido daqui em diante.',
    statusManual: 'Usando a velocidade escolhida no menu do YouTube. Volte para Normal para a recuperação funcionar.',
    statusOff: 'A recuperação está desligada.',
    statusNotLive: 'Isto não é uma transmissão ao vivo. As configurações valem para a próxima que você abrir.',
    chipTip: 'Clique para abrir as configurações do Live Catch-Up.',

    menuSettings: 'Configurações',
    menuToggle: 'Ligar/desligar a recuperação',
    toastOn: 'Recuperação: {mode}',
    toastOff: 'Recuperação desligada',
    toastAutoBalanced: 'Automático: conexão instável, mudou para Equilibrado',
    toastAutoLowest: 'Automático: tentando Menor atraso de novo',
  },
};

let lang = null;
function t(key) {
  if (!lang) {
    const want = ((document.documentElement && document.documentElement.lang) || navigator.language || 'en').toLowerCase();
    lang = want.startsWith('ja') ? 'ja' : want.startsWith('pt') ? 'pt' : 'en';
  }
  return MESSAGES[lang][key] ?? MESSAGES.en[key] ?? key;
}

// t() with {placeholders} filled in.
function fmt(key, vars) {
  return t(key).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? vars[k] : ''));
}

// ---------------------------------------------------------------- src/settings.js
// The settings, their defaults and limits, and the one place they are read, cleaned up and saved. Every reader
// goes through Settings.values, so a bad stored value can't reach the player.
//
// Schema 3 (version 2.1) replaced the original's switches (on/off + aggressive mode + threshold) with one
// mode and a buffer that learns from the connection; schema 4 (2.2) made the safety buffer a margin for the
// buffer's low point; schema 5 (2.3) added Auto. Installs older than schema 4 start over on the new defaults
// once, since the old values don't map onto the new behaviour.
const SETTINGS_SCHEMA = 5;
const SETTING_DEFS = {
  mode: { def: 'auto', options: ['auto', 'lowest', 'balanced', 'off'] },
  maxRate: { def: 1.5, min: 1.05, max: 4, step: 0.05 },
  jump: { def: true },
  jumpAfter: { def: 60, min: 10, max: 3600, step: 1 },
  autoBuffer: { def: true },
  buffer: { def: 1.5, min: 0.2, max: 30, step: 0.1 },
  showStatus: { def: true },
  showHealth: { def: false },
  showEstimation: { def: false },
  showCurrent: { def: false },
  advancedOpen: { def: false },
};
const SETTING_KEYS = Object.keys(SETTING_DEFS);

const Settings = (() => {
  // Clamps numbers to their range and step, and falls back to the default for anything unusable.
  function clean(key, value) {
    const d = SETTING_DEFS[key];
    if (d.options) return d.options.includes(value) ? value : d.def;
    if (typeof d.def === 'boolean') return typeof value === 'boolean' ? value : d.def;
    const n = Number.parseFloat(value);
    if (!Number.isFinite(n)) return d.def;
    const k = 1 / d.step;
    return Math.round(Math.min(Math.max(n, d.min), d.max) * k) / k;
  }

  const stored = Platform.get('schema', 0);
  if (stored === 4) {
    // 2.2's default was Lowest delay: move it to the new default, Auto. A deliberate Balanced or Off stays.
    if (Platform.get('mode', 'lowest') === 'lowest') Platform.set('mode', 'auto');
    Platform.set('schema', SETTINGS_SCHEMA);
  } else if (stored !== SETTINGS_SCHEMA) {
    for (const k of SETTING_KEYS) Platform.set(k, SETTING_DEFS[k].def);
    Platform.set('schema', SETTINGS_SCHEMA);
  }

  const values = {};
  for (const k of SETTING_KEYS) values[k] = clean(k, Platform.get(k, SETTING_DEFS[k].def));

  const listeners = new Set();
  const emit = (key) => { for (const cb of listeners) { try { cb(key, values); } catch (err) { console.error('[Live Catch-Up]', err); } } };

  function set(key, value) {
    const v = clean(key, value);
    values[key] = v;
    Platform.set(key, v);
    emit(key);
    return v;
  }

  function reset() {
    for (const k of SETTING_KEYS) { values[k] = SETTING_DEFS[k].def; Platform.set(k, values[k]); }
    emit(null);
  }

  // Another YouTube tab changed a setting: take it over here too.
  Platform.onRemoteChange(SETTING_KEYS, (key, v) => { values[key] = clean(key, v); emit(key); });

  return { values, set, reset, clean, onChange: (cb) => listeners.add(cb) };
})();

// What "Lowest delay" learned about the viewer's connection, per kind of stream ('normal', 'low', 'ultra'
// latency): the safety margin and how cautious to be (see Controller). Remembered across pages and tabs.
const Learned = (() => {
  const KEY = 'learnedMargin'; // 2.1 stored a differently-defined 'learnedBuffer'; that one is ignored
  const tidy = (o) => (o && typeof o === 'object' ? o : {});
  let data = tidy(Platform.get(KEY, {}));
  let timer = null;

  // -> { b, k, n, s, bal } or undefined
  function get(cls) { const v = data[cls]; return v && typeof v === 'object' && Number.isFinite(v.b) ? v : undefined; }
  function set(cls, st) {
    const v = { b: Math.round(st.b * 100) / 100, k: st.k, n: st.n, s: st.s || 0, bal: st.bal || 0 };
    const old = data[cls];
    if (old && old.b === v.b && old.k === v.k && old.n === v.n && old.s === v.s && old.bal === v.bal) return;
    data = { ...data, [cls]: v };
    clearTimeout(timer);
    timer = setTimeout(() => Platform.set(KEY, data), 2000); // a burst of changes is saved once
  }
  function reset() { clearTimeout(timer); data = {}; Platform.set(KEY, data); }
  Platform.onRemoteChange([KEY], (_k, v) => { data = tidy(v); });

  // -> { cls: seconds }
  function buffers() {
    const out = {};
    for (const [k, v] of Object.entries(data)) if (v && Number.isFinite(v.b)) out[k] = Math.round(v.b * 10) / 10;
    return out;
  }

  return { get, set, reset, buffers };
})();

// ---------------------------------------------------------------- src/controller.js
// The decisions: what speed to play at, and how the safety margin adapts to the connection. Pure functions,
// no DOM and no player calls, so test/controller.test.js can check them in Node.
//
// Why the buffer: at the live edge, the delay behind real time is YouTube's own pipeline (about 2 s) plus the
// buffer the player holds, which YouTube keeps at about 15 s on normal streams. Playing slightly faster than
// real time spends that buffer and brings you closer to live.
//
// Video arrives in chunks ("segments": about 1 s on ultra-low latency streams, 2 s on low latency, 5 s on
// normal ones), so near the edge the buffer climbs by a whole segment whenever one arrives and drains until the
// next. Playback stalls when it drains to zero, so what matters is the buffer's LOW POINT just before a
// segment arrives, not its average. The controller speeds up only while that low point is above a safety
// margin, and learns the margin from real stalls: it grows after a stall and shrinks slowly while playback
// stays smooth, so it settles at what this viewer's connection can hold.
//
// Measured on a normal-latency stream (5 s segments): YouTube's default sat at 16–20 s behind real time;
// with the buffer spent it held 6–7 s.
const Controller = (() => {
  const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi);
  const roundRate = (x) => Math.round(x * 20) / 20; // 0.05 steps, like YouTube's own speed menu

  // How far back to look for the buffer's low point: two segments, so a whole arrival cycle is in view.
  const windowFor = (seg) => Math.max(4, seg * 2);
  // Safety-margin bounds and steps for a stream whose segments are `seg` seconds long.
  const floorFor = (seg) => clamp(seg * 0.25, 0.3, 0.5);
  const startFor = (seg) => Math.max(1, seg * 0.6);   // 3 s on normal streams, 1.2 s on low, 1 s on ultra-low
  const ceilFor = (seg) => seg + 3;
  const bound = (v, seg) => clamp(v, floorFor(seg), ceilFor(seg));
  const upStep = (seg) => Math.max(0.5, seg * 0.2);    // after a stall: 1 s more on normal streams
  const downStep = (seg) => Math.max(0.05, seg * 0.02); // after smooth playback: 0.1 s less on normal streams
  const probeStep = (seg) => Math.max(0.1, seg * 0.1);  // the same while it has never stalled: 0.5 s less
  // Steps down that take the margin clearly below where it last stalled: the connection got better.
  const relaxAfter = (seg) => Math.ceil(upStep(seg) / downStep(seg)) + 2;

  // What is learned for one kind of stream, and remembered across visits:
  //   b  the safety margin, in seconds
  //   k  caution, 0–5: how long playback must stay smooth before trying a smaller margin (1, 2, 4 … 32 min)
  //   n  smooth steps since caution last changed
  //   s  stalls ever seen on this kind of stream (until it stalls once, it probes down quickly)
  //   bal  Auto mode only: until when (epoch ms) to play it safe with Balanced
  const initial = (seg) => ({ b: startFor(seg), k: 0, n: 0, s: 0, bal: 0 });
  const tidy = (st, seg) => ({
    b: bound(Number.isFinite(st && st.b) ? st.b : startFor(seg), seg),
    k: clamp(Math.round((st && st.k) || 0), 0, 5),
    n: Math.max(0, Math.round((st && st.n) || 0)),
    s: Math.max(0, Math.round((st && st.s) || 0)),
    bal: Number.isFinite(st && st.bal) ? st.bal : 0,
  });
  // A stall: a bigger margin, and more caution.
  const afterStall = (st, seg) => ({ ...st, b: bound(st.b + upStep(seg), seg), k: Math.min(5, st.k + 1), n: 0, s: Math.min(99, (st.s || 0) + 1) });
  // Smooth playback at the live edge for calmNeeded(k): a slightly smaller margin (a bigger step while the
  // connection has never stalled, so a good one reaches its best in minutes). Once it has gone clearly below
  // the level that stalled last time without stalling again, the caution drops a level.
  function afterCalm(st, seg) {
    const n = st.n + 1;
    const relax = n >= relaxAfter(seg) && st.k > 0;
    return { ...st, b: bound(st.b - (st.s ? downStep(seg) : probeStep(seg)), seg), k: relax ? st.k - 1 : st.k, n: relax ? 0 : n };
  }
  const CALM_MS = 60000;
  const calmNeeded = (k) => CALM_MS * 2 ** Math.min(k, 5);
  const STALL_COOLDOWN_MS = 5000; // no speeding up right after a stall

  // Auto mode: Lowest delay, unless the connection keeps stalling. A third stall without the caution easing
  // in between means the connection can't hold a small buffer right now, so Auto plays it safe with Balanced
  // for 30 minutes (60 after a fourth, 90 after a fifth), then tries Lowest delay again with the bigger margin
  // it learned. A stall even in Balanced means the connection is struggling: an hour of Balanced.
  // Measuring the connection directly. At the live edge a new chunk lands every `seg` seconds when all is
  // well; a chunk that lands late makes the buffer's low point dip by that much. `gaps` are the seconds
  // between recent chunk arrivals (the last ~10 minutes). Returns how late the latest-arriving chunk was
  // (seconds), or NaN until there are enough arrivals to tell. The margin is never set below that plus half a
  // second, and until the first chunks have been timed it stays at least at the starting margin.
  const ARRIVALS_NEEDED = 3;
  const lateness = (gaps, seg) => (gaps.length >= ARRIVALS_NEEDED ? Math.max(0, Math.max(...gaps) - seg) : NaN);
  const ARRIVALS_KEPT = 120;
  const marginFor = (learned, late, seg) => Math.max(learned, Number.isFinite(late) ? late + 0.5 : startFor(seg));
  // A buffer rise of this much between two readings is a chunk arriving.
  const arrivalJump = (seg) => Math.max(0.8, seg * 0.4);

  const AUTO_SAFE_MS = 30 * 60000;
  const autoMode = (st, now) => (now < (st.bal || 0) ? 'balanced' : 'lowest');
  // `st` is the state after afterStall(); `eff` the mode Auto was using when it stalled.
  function autoAfterStall(st, now, eff) {
    if (eff === 'balanced') return { ...st, bal: Math.max(st.bal || 0, now + AUTO_SAFE_MS * 2) };
    if (st.k >= 3) return { ...st, bal: now + AUTO_SAFE_MS * (st.k - 2) };
    return st;
  }

  // The speed to play at.
  //   mode      'lowest' | 'balanced' | 'off'
  //   atHead    the player says we're at the live edge
  //   behind    seconds behind the live edge
  //   low       the buffer's low point over the last windowFor(seg) seconds
  //   margin    the safety margin to keep that low point above
  //   catching  currently above 1x (makes stopping a little stickier than starting, so it doesn't flicker)
  function rate({ mode, maxRate, atHead, behind, low, margin, playing, hold, sinceStall, catching }) {
    if (mode === 'off' || hold || !playing) return 1;
    if (sinceStall < STALL_COOLDOWN_MS) return 1;
    if (!Number.isFinite(low)) return 1;
    const spare = low - margin;
    if (!atHead) {
      // Behind the live edge (after buffering, joining late, or a rewind you resumed from): top speed until
      // the last stretch, then easing off (10 s behind = 1.25x, 20 s = 1.5x), as long as there's buffer.
      if (spare <= 0) return 1;
      return roundRate(clamp(1 + behind / 40, 1.1, maxRate));
    }
    if (mode !== 'lowest') return 1; // Balanced keeps YouTube's buffer at the live edge
    if (spare <= (catching ? 0.05 : 0.4)) return 1;
    // Gentle: 1 s of spare = 1.05x, 4 s = 1.2x, 10 s = 1.5x. Barely noticeable close to live, and it can't
    // overshoot because the low point only gets checked against the margin more often as it nears it.
    return roundRate(clamp(1 + spare * 0.05, 1.05, maxRate));
  }

  return { rate, lateness, marginFor, arrivalJump, ARRIVALS_KEPT, windowFor, floorFor, startFor, ceilFor, bound, initial, tidy, afterStall, afterCalm, calmNeeded, autoMode, autoAfterStall, AUTO_SAFE_MS, CALM_MS, STALL_COOLDOWN_MS };
})();

// ---------------------------------------------------------------- src/ui.js
// Small DOM helpers. Everything is built with createElement and textContent: YouTube enforces Trusted Types,
// so assigning HTML strings (innerHTML) would throw there.

function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}

function svgIcon(d, cls) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.setAttribute('class', cls);
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  svg.append(path);
  return svg;
}

// Material "speed" icon (Apache-2.0), for the player button.
const ICON_SPEED = 'M20.38 8.57l-1.23 1.85a8 8 0 0 1-.22 7.58H5.07A8 8 0 0 1 15.58 6.85l1.85-1.23A10 10 0 0 0 3.35 19a2 2 0 0 0 1.72 1h13.85a2 2 0 0 0 1.74-1 10 10 0 0 0-.27-10.44zm-9.79 6.84a2 2 0 0 0 2.83 0l5.66-8.49-8.49 5.66a2 2 0 0 0 0 2.83z';
const ICON_CLOSE = 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';

// The YouTube player element, or null (home page, search results…).
const getPlayerEl = () => document.getElementById('movie_player');

// The player, if it is on screen and big enough to hold the panel (not hidden on the home page after an
// in-page navigation, not the miniplayer).
function getRoomyPlayerEl() {
  const p = getPlayerEl();
  if (!p) return null;
  const r = p.getBoundingClientRect();
  return r.width >= 360 && r.height >= 240 ? p : null;
}

// A short message over the player (or the top of the page when there is no player).
const Toast = (() => {
  let el = null;
  let timer = null;
  function show(msg) {
    if (!el) el = h('div', { class: 'lcu-toast', role: 'status' });
    const host = getRoomyPlayerEl() || document.body;
    if (!host) return;
    el.classList.toggle('lcu-floating-toast', host === document.body);
    if (el.parentNode !== host) host.append(el);
    el.textContent = msg;
    el.classList.add('lcu-show');
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove('lcu-show'), 1600);
  }
  return { show };
})();

function formatTime(seconds) {
  const hs = Math.floor(seconds / 3600);
  const ms = Math.floor((seconds % 3600) / 60);
  const ss = Math.floor(seconds % 60);
  return `${hs > 0 ? hs + ':' : ''}${String(ms).padStart(hs > 0 ? 2 : 1, '0')}:${String(ss).padStart(2, '0')}`;
}

// A short duration: 42s, 1:23, 1:02:03
function formatDur(seconds) {
  if (!Number.isFinite(seconds)) return '--';
  const s = Math.max(0, Math.round(seconds));
  return s < 60 ? s + 's' : formatTime(s);
}

// The wall-clock time `seconds` from now (5:14 PM), in the viewer's locale.
function clockIn(seconds) {
  if (!Number.isFinite(seconds)) return '--';
  return new Date(Date.now() + seconds * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

// Glyphs drawn as text, not colour emoji (U+FE0E).
const FF = '⏩︎'; // ⏩
const RW = '⏪︎'; // ⏪

// The form YouTube's t= parameter takes: 1h02m03s
function formatTimeParam(seconds) {
  const hs = Math.floor(seconds / 3600);
  const ms = Math.floor((seconds % 3600) / 60);
  const ss = Math.floor(seconds % 60);
  return `${hs > 0 ? hs + 'h' : ''}${String(ms).padStart(hs > 0 ? 2 : 1, '0')}m${String(ss).padStart(2, '0')}s`;
}

// ---------------------------------------------------------------- src/catchup.js
// The catch-up engine and the readouts on the player. Four times a second it reads the player's own numbers
// ("Stats for nerds": live latency and buffer health, plus the progress state), asks Controller for the speed
// to play at, jumps to live when far behind, learns the safety buffer from stalls, and updates the status
// chip next to the LIVE badge.
const Catchup = (() => {
  const TICK_MS = 250;
  const MARK = 'data-live-catch-up-rate'; // set on the <video> while we, not the viewer, chose its speed

  let domPlayer = null; // #movie_player as this script sees it
  let api = null;       // the same element in the page's JS world, where YouTube's player methods are
  let video = null;
  let timer = null;
  let ticks = 0;
  let live = false;

  // Per video
  let videoId;
  let stream = null;          // { seg, cls, measured }
  let bufEma = NaN;           // buffer health, smoothed over about a second (for display)
  let hist = [];              // recent buffer-health samples [{ t, v }], for the low point
  let hold = false;           // the viewer rewound on purpose (or opened a link to a time): don't push them
  let lastRateAt = 0;
  let lastStallAt = -Infinity;
  let calmSince = 0;
  let stalls = 0;
  let seekableEnds = [];
  let lastTime = NaN;
  let graceUntil = 0;         // YouTube's own seeks while a video starts don't count as the viewer's
  let ourSeekUntil = 0;
  let ignoreWaitingUntil = 0; // 'waiting' right after a seek is loading, not a stall
  let lastEff = null;         // the mode Auto used last tick, to announce a switch
  let prevHealth = NaN;       // last buffer reading, to spot chunks arriving
  let lastArrival = 0;
  let gaps = [];              // seconds between recent chunk arrivals at the live edge (see Controller); kept across seeks and stalls

  const status = { live: false, state: 'idle', rate: 1, latency: NaN, buffer: NaN, low: NaN, target: NaN, behind: NaN, atHead: true, eta: NaN, stalls: 0 };
  const statusListeners = new Set();
  const emit = () => { for (const cb of statusListeners) { try { cb(status); } catch (err) { console.error('[Live Catch-Up]', err); } } };

  // ---------------------------------------------------------------- readouts
  const chipText = h('span', { class: 'lcu-chip-text' });
  const chip = h('span', { class: 'lcu-ind lcu-chip', role: 'button', tabindex: '0', translate: 'no', hidden: true },
    h('span', { class: 'lcu-dot' }), chipText);
  const chipAct = h('button', { class: 'lcu-ind lcu-chip-act', type: 'button', hidden: true, text: `${FF} ${t('catchUp')}` });
  const ind = (cls, title) => h('span', { class: 'lcu-ind ' + cls, translate: 'no', hidden: true, title });
  const elHealth = ind('lcu-health', t('showHealth'));
  const elEstimate = ind('lcu-estimate', t('showEstimation'));
  const elElapsed = h('button', { class: 'lcu-ind lcu-elapsed', translate: 'no', hidden: true, type: 'button', title: `${t('showCurrent')}: ${t('showCurrentDesc')}` });
  const bar = h('span', { class: 'lcu-bar' }, chip, chipAct, elHealth, elEstimate, elElapsed);

  elElapsed.addEventListener('click', async (e) => {
    e.stopPropagation();
    const text = elElapsed.dataset.copy;
    if (!text) return;
    Toast.show((await Platform.copy(text)) ? t('copied') : t('copyFailed'));
  });
  chipAct.addEventListener('click', (e) => { e.stopPropagation(); resume(); });
  // The chip and the other readouts open the settings.
  bar.addEventListener('click', (e) => {
    if (e.target.closest('.lcu-elapsed, .lcu-chip-act')) return;
    e.stopPropagation();
    Panel.toggle();
  });
  chip.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    Panel.toggle();
  });

  function mountBar(player) {
    if (bar.isConnected && player.contains(bar)) return;
    const badge = player.querySelector('.ytp-time-display .ytp-live-badge');
    if (badge) { badge.after(bar); return; }
    const dot = player.querySelector('player-time-display div.ytwPlayerTimeDisplayLiveDot') // newer embed player
      || document.querySelector('player-time-display div.ytwPlayerTimeDisplayLiveDot');
    if (dot) { dot.append(bar); return; }
    const time = player.querySelector('.ytp-time-display');
    if (time) time.after(bar);
  }

  const show = (el, text) => { if (el.textContent !== text) el.textContent = text; el.hidden = false; };
  const hide = (el) => { el.hidden = true; };

  // ---------------------------------------------------------------- player access
  function findPlayer() {
    const el = getPlayerEl();
    if (el !== domPlayer) {
      domPlayer = el;
      api = el ? PAGE.document.getElementById('movie_player') : null;
      video = null;
    }
    if (!api) return null;
    try { return typeof api.getStatsForNerds === 'function' ? api : null; } catch { return null; }
  }

  function getVideo() {
    if (video && video.isConnected && domPlayer.contains(video)) return video;
    video = domPlayer && domPlayer.querySelector('video.html5-main-video');
    if (video && !video.hasAttribute('data-live-catch-up')) {
      video.setAttribute('data-live-catch-up', '');
      video.addEventListener('seeking', onSeeking);
      video.addEventListener('waiting', onWaiting);
    }
    return video;
  }

  // Segment length and latency class. The segment length comes from the player's stats once they're there.
  function readStream(p) {
    let seg = NaN;
    try { seg = Number.parseFloat(p.getVideoStats().segduration); } catch {}
    let cls = '';
    try { cls = p.getPlayerResponse().videoDetails.latencyClass || ''; } catch {}
    const key = /ULTRA_LOW$/.test(cls) ? 'ultra' : /_LOW$/.test(cls) ? 'low' : 'normal';
    const measured = seg > 0;
    if (!measured) seg = key === 'ultra' ? 1 : key === 'low' ? 2 : 5;
    return { seg, cls: key, measured };
  }

  // What has been learned for this kind of stream ({ b, k, n }, see Controller).
  function learnedState() {
    const seg = stream ? stream.seg : 5;
    return Controller.tidy(stream ? Learned.get(stream.cls) : undefined, seg);
  }

  // The mode actually in force: Auto picks Lowest delay or Balanced from what it learned (see Controller).
  function effMode(now) {
    const m = Settings.values.mode;
    return m === 'auto' ? Controller.autoMode(learnedState(), now) : m;
  }

  function currentTarget() {
    const s = Settings.values;
    return s.autoBuffer ? learnedState().b : s.buffer;
  }

  // ---------------------------------------------------------------- events
  // Chunk timing only means something at the live edge, without seeks or stalls in between. The gaps already
  // measured describe the connection, so they stay (until the next video).
  function resetArrivals() { prevHealth = NaN; lastArrival = 0; }

  function onSeeking() {
    const now = Date.now();
    ignoreWaitingUntil = now + 3000;
    resetArrivals();
    if (now < ourSeekUntil || now < graceUntil || !video) return;
    // A jump back of more than 3 s (the arrow key is 5 s) is the viewer rewinding: leave them there.
    if (Number.isFinite(lastTime) && lastTime - video.currentTime > 3) { hold = true; emit(); }
  }

  function onWaiting() {
    const now = Date.now();
    const v = video;
    if (!v || !live || v.paused || v.seeking || now < ignoreWaitingUntil || now < ourSeekUntil) return;
    lastStallAt = now;
    calmSince = now;
    stalls++;
    resetArrivals();
    if (v.hasAttribute(MARK) && v.playbackRate !== 1) { v.playbackRate = 1; lastRateAt = now; }
    const s = Settings.values;
    if (s.mode !== 'off' && stream) {
      let st = Controller.afterStall(learnedState(), stream.seg);
      if (s.mode === 'auto') st = Controller.autoAfterStall(st, now, effMode(now));
      Learned.set(stream.cls, st);
    }
  }

  function newVideo(id, now) {
    videoId = id;
    stream = null;
    bufEma = NaN;
    hist = [];
    // A link to a specific time (t= / start=) means "watch from here", not "take me to live".
    const q = new URLSearchParams(location.search);
    hold = q.has('t') || q.has('start') || /[#&]t=/.test(location.hash);
    lastStallAt = -Infinity;
    calmSince = now;
    stalls = 0;
    seekableEnds = [];
    lastTime = NaN;
    graceUntil = now + 8000;
    ignoreWaitingUntil = now + 5000;
    lastEff = null;
    resetArrivals();
    gaps = [];
    ticks = 0;
  }

  // ---------------------------------------------------------------- actions (player chip, panel, menu)
  function resume() { hold = false; calmSince = Date.now(); emit(); }

  function goLive() {
    if (!api) return;
    const now = Date.now();
    hold = false;
    ourSeekUntil = now + 3000;
    ignoreWaitingUntil = now + 3000;
    try { api.seekToLiveHead(); api.playVideo(); } catch {}
    emit();
  }

  function resetRate() {
    const v = getVideo();
    if (!v || !v.hasAttribute(MARK) || !api) return;
    v.removeAttribute(MARK);
    let r = 1;
    try { r = api.getPlaybackRate(); } catch {}
    if (v.playbackRate !== r) v.playbackRate = r;
  }

  function setLive(flag) {
    if (domPlayer) domPlayer.classList.toggle('lcu-live', flag);
    if (live === flag) return;
    live = flag;
    if (!flag) {
      Object.assign(status, { live: false, state: 'idle', latency: NaN, buffer: NaN, behind: NaN });
      emit();
    }
  }

  // ---------------------------------------------------------------- the loop
  function tick() {
    const p = findPlayer();
    if (!p) { setLive(false); return; }
    mountBar(domPlayer);
    Panel.mountButton(domPlayer);
    const now = Date.now();

    let id;
    try { id = p.getVideoData().video_id; } catch {}
    if (id !== videoId) newVideo(id, now);

    const n = ticks++;
    if (!live && n % 4 !== 0) return; // not a live stream: look again once a second

    let sfn = null;
    try { sfn = p.getStatsForNerds(); } catch {}
    const isLive = !!sfn && sfn.live_latency_style === '';
    if (!isLive) { resetRate(); setLive(false); return; }
    setLive(true);

    const s = Settings.values;
    const v = getVideo();
    let ps;
    try { ps = p.getProgressState(); } catch { return; }
    if (!stream || (!stream.measured && n % 4 === 0)) stream = readStream(p);

    const latency = Number.parseFloat(sfn.live_latency_secs);
    const health = Number.parseFloat(sfn.buffer_health_seconds);
    if (Number.isFinite(health)) {
      bufEma = Number.isFinite(bufEma) ? bufEma + 0.25 * (health - bufEma) : health;
      hist.push({ t: now, v: health });
    }
    // Chunk arrivals (the buffer jumping up), timed only at the live edge.
    if (!ps.isAtLiveHead) resetArrivals();
    else if (Number.isFinite(health)) {
      if (Number.isFinite(prevHealth) && health - prevHealth > Controller.arrivalJump(stream.seg)) {
        if (lastArrival) { gaps.push((now - lastArrival) / 1000); if (gaps.length > Controller.ARRIVALS_KEPT) gaps.shift(); }
        lastArrival = now;
      }
      prevHealth = health;
    }
    const late = Controller.lateness(gaps, stream.seg);
    const since = now - Controller.windowFor(stream.seg) * 1000;
    while (hist.length && hist[0].t < since) hist.shift();
    // The buffer's low point over the last two segments (see Controller). Too little history yet: unknown.
    const low = hist.length >= 4 ? Math.min(...hist.map((x) => x.v)) : NaN;
    const behind = Math.max(0, ps.seekableEnd - ps.current);
    const atHead = !!ps.isAtLiveHead;
    let ytRate = 1;
    try { ytRate = p.getPlaybackRate(); } catch {}
    const manual = ytRate !== 1; // the viewer picked a speed in YouTube's menu: leave it alone
    let playing = false;
    try { playing = !!p.getPlayerStateObject().isPlaying; } catch {}
    if (v) lastTime = v.currentTime;
    if (hold && atHead) hold = false;
    const target = Controller.marginFor(currentTarget(), late, stream.seg);
    const mode = effMode(now);
    if (s.mode === 'auto' && lastEff && mode !== lastEff) Toast.show(t(mode === 'balanced' ? 'toastAutoBalanced' : 'toastAutoLowest'));
    lastEff = mode;

    // Far behind: jump instead of speeding up for minutes.
    if (mode !== 'off' && s.jump && !manual && !hold && playing && behind >= s.jumpAfter && now >= ourSeekUntil) {
      ourSeekUntil = now + 3000;
      ignoreWaitingUntil = now + 3000;
      try { p.seekToLiveHead(); p.playVideo(); } catch {}
    }

    // A smooth minute at the live edge: try a slightly smaller safety buffer.
    if (!(mode === 'lowest' && s.autoBuffer && !manual && !hold && atHead && playing)) calmSince = now;
    else {
      const st = learnedState();
      if (now - calmSince >= Controller.calmNeeded(st.k)) { Learned.set(stream.cls, Controller.afterCalm(st, stream.seg)); calmSince = now; }
    }

    // Speed. Slowing down happens at once; speeding up at most once a second.
    if (v && !manual) {
      const catching = v.hasAttribute(MARK) && v.playbackRate > 1;
      const want = Controller.rate({ mode, maxRate: s.maxRate, atHead, behind, low, margin: target, playing, hold, sinceStall: now - lastStallAt, catching });
      if (want !== v.playbackRate && (v.hasAttribute(MARK) || v.playbackRate === 1) && (want < v.playbackRate || now - lastRateAt >= 1000)) {
        v.setAttribute(MARK, '');
        v.playbackRate = want;
        lastRateAt = now;
      }
    }

    const rate = v ? v.playbackRate : 1;
    const catching = !!(v && v.hasAttribute(MARK) && rate > 1);
    if (n % 4 === 0) {
      seekableEnds.push(ps.seekableEnd);
      if (seekableEnds.length > 5) seekableEnds.splice(0, seekableEnds.length - 5);
    }
    // If the live edge stopped moving, the stream has probably ended and the whole gap closes at full speed.
    const ended = seekableEnds.length === 5 && seekableEnds.every((x) => x === seekableEnds[0]);
    const eta = !atHead && rate > 1 ? behind / (ended ? rate : rate - 1) : NaN;

    let state;
    if (mode === 'off') state = 'off';
    else if (manual) state = 'manual';
    else if (hold) state = 'hold';
    else if (now - lastStallAt < 8000) state = 'stalled';
    else if (catching) state = atHead ? 'catching' : 'dvr';
    else state = atHead ? 'live' : 'dvrWait';

    Object.assign(status, { live: true, state, mode, late, auto: s.mode === 'auto', autoUntil: learnedState().bal, rate, latency, buffer: bufEma, low, target, autoBuffer: s.autoBuffer, behind, atHead, eta, stalls });
    render(s, ps, id, n % 4 === 0);
    emit();
  }

  // ---------------------------------------------------------------- what the player shows
  function stateText(st) {
    switch (st.state) {
      case 'off': return t('statusOff');
      case 'manual': return t('statusManual');
      case 'hold': return t('statusHold');
      case 'stalled': return t('statusStalled');
      case 'catching': return t('statusCatching');
      case 'dvr': return fmt('statusDvr', { time: clockIn(st.eta) });
      case 'dvrWait': return t('statusDvrWait');
      default: return st.mode === 'lowest' ? t('statusLive') : st.auto ? fmt('statusLiveAuto', { time: clockIn((st.autoUntil - Date.now()) / 1000) }) : t('statusLiveBalanced');
    }
  }

  function detailText(st) {
    const f = (x) => (Number.isFinite(x) ? x.toFixed(1) + ' s' : '--');
    const parts = [
      `${t('buf')} ${f(st.buffer)} (${t('lowPoint')} ${f(st.low)}, ${t('safety')} ${f(st.target)}${st.autoBuffer ? ', ' + t('learnedTag') : ''})`,
      `${t('speed')} ${st.rate.toFixed(2)}x`,
    ];
    if (Number.isFinite(st.late)) parts.push(fmt('lateBy', { n: st.late.toFixed(1) + ' s' }));
    if (st.stalls) parts.push(`${t('stalls')} ${st.stalls}`);
    return parts.join(' · ');
  }

  function render(s, ps, id, slow) {
    const st = status;
    if (!s.showStatus) { hide(chip); hide(chipAct); }
    else {
      const lat = Number.isFinite(st.latency) ? st.latency.toFixed(1) + 's' : '--';
      const back = `${RW} ${formatDur(st.behind)}`;
      const speed = `${FF} ${st.rate.toFixed(2)}x`;
      let text;
      let tone;
      switch (st.state) {
        case 'off': text = lat; tone = 'off'; break;
        case 'manual': text = `${st.rate.toFixed(2)}x · ${lat}`; tone = 'off'; break;
        case 'hold': text = back; tone = 'hold'; break;
        case 'stalled': text = st.atHead ? lat : back; tone = 'bad'; break;
        case 'catching': text = `${speed} · ${lat}`; tone = 'busy'; break;
        case 'dvr': text = `${speed} · ${back}`; tone = 'busy'; break;
        case 'dvrWait': text = back; tone = 'hold'; break;
        default: text = lat; tone = 'good';
      }
      show(chipText, text);
      if (chip.dataset.tone !== tone) chip.dataset.tone = tone;
      const head = st.atHead ? `${lat} ${t('behindRealTime')}` : `${formatDur(st.behind)} ${t('behindLive')}`;
      chip.title = `${head}\n${stateText(st)}\n${detailText(st)}\n${t('chipTip')}`;
      chip.setAttribute('aria-label', `${head}. ${stateText(st)}`);
      chip.hidden = false;
      chipAct.hidden = st.state !== 'hold';
    }

    if (!s.showHealth) hide(elHealth);
    else if (slow) show(elHealth, `${t('buf')} ${Number.isFinite(st.buffer) ? st.buffer.toFixed(1) + 's' : '--'}`);

    if (!s.showEstimation || !Number.isFinite(st.eta) || st.eta <= 0) hide(elEstimate);
    else if (slow) show(elEstimate, fmt('liveAt', { time: clockIn(st.eta) }));

    if (s.showCurrent) {
      const cur = Number.isFinite(ps.current) ? formatTime(ps.current) : '--:--';
      const end = Number.isFinite(ps.seekableEnd) ? formatTime(ps.seekableEnd) : '--:--';
      show(elElapsed, ps.isAtLiveHead ? cur : `${cur} / ${end}`);
      if (id && Number.isFinite(ps.current)) {
        const url = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}&t=${formatTimeParam(ps.current)}`;
        elElapsed.dataset.copy = `${url}#\n${cur}`; // same text the original copied: link, then the time on its own line
      }
    } else hide(elElapsed);
  }

  function start() {
    if (timer) return;
    timer = setInterval(() => { try { tick(); } catch (err) { console.error('[Live Catch-Up]', err); } }, TICK_MS);
    tick();
  }

  // YouTube swaps videos without reloading the page: look at the new one right away.
  function onNavigate() { videoId = undefined; }

  Settings.onChange((key) => {
    if (key === 'mode' || key === null) { if (Settings.values.mode === 'off') resetRate(); }
  });

  return { start, onNavigate, status, stateText, detailText, goLive, resume, onStatus: (cb) => statusListeners.add(cb) };
})();

// ---------------------------------------------------------------- src/panel.js
// The settings: a button in the player's controls (shown on live streams, lit while catching up) and the status
// chip both open a panel inside the player, so it also works in full screen. The everyday controls (mode,
// speed, Go live) are at the top; the rest is folded away under Advanced. The manager's menu opens the same
// panel anywhere.
const Panel = (() => {
  let panel = null;
  let bigNum = null;
  let bigLabel = null;
  let stateLine = null;
  let detailLine = null;
  let goLiveBtn = null;
  let catchUpBtn = null;
  let modeDesc = null;
  let autoNow = null;
  let learnedLine = null;
  let advanced = null;
  let resetBtn = null;
  let resetArmed = null;
  const inputs = {};   // key -> <input>
  const syncers = [];  // functions that bring a control in line with the settings
  const deps = [];     // [row, () => visible]

  // ---------------------------------------------------------------- player button
  const button = h('button', {
    class: 'ytp-button lcu-button',
    type: 'button',
    'aria-label': t('openSettings'),
    title: t('openSettings'),
    'aria-haspopup': 'dialog',
    'aria-expanded': 'false',
  }, svgIcon(ICON_SPEED));
  button.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });

  function mountButton(player) {
    if (button.isConnected && player.contains(button)) return;
    const gear = player.querySelector('.ytp-right-controls .ytp-settings-button');
    if (gear) { gear.before(button); return; }
    const right = player.querySelector('.ytp-right-controls');
    if (right) right.prepend(button);
  }

  Catchup.onStatus((s) => {
    button.classList.toggle('lcu-hot', !!(s.live && (s.state === 'catching' || s.state === 'dvr')));
    if (panel && !panel.hidden) renderStatus(s);
  });

  // ---------------------------------------------------------------- building blocks
  // A row: the text on the left (named and described for screen readers), the control on the right.
  function row(key, input, label, desc) {
    input.id = 'lcu-' + key;
    input.setAttribute('aria-labelledby', `lcu-${key}-name`);
    if (desc) input.setAttribute('aria-describedby', `lcu-${key}-desc`);
    inputs[key] = input;
    return h('label', { class: 'lcu-row', for: input.id },
      h('span', { class: 'lcu-text' },
        h('span', { id: `lcu-${key}-name`, text: label }),
        desc && h('span', { class: 'lcu-desc', id: `lcu-${key}-desc`, text: desc })),
      input);
  }

  function toggleRow(key, label, desc) {
    const input = h('input', { type: 'checkbox', class: 'lcu-switch', role: 'switch' });
    input.addEventListener('change', () => Settings.set(key, input.checked));
    return row(key, input, label, desc);
  }

  function numberRow(key, label, desc) {
    const d = SETTING_DEFS[key];
    const input = h('input', { type: 'number', class: 'lcu-num', min: d.min, max: d.max, step: d.step, inputmode: 'decimal' });
    input.addEventListener('change', () => { input.value = Settings.set(key, input.value); });
    return row(key, input, label, desc || `${d.min} – ${d.max}`);
  }

  // A row of buttons where one is selected (mode, speed).
  function choice(key, options, labelId) {
    const wrap = h('div', { class: 'lcu-seg', role: 'radiogroup', 'aria-labelledby': labelId });
    const btns = options.map(([value, label]) => {
      const b = h('button', { type: 'button', class: 'lcu-seg-btn', role: 'radio', text: label });
      b.addEventListener('click', () => Settings.set(key, value));
      return [b, value];
    });
    wrap.append(...btns.map(([b]) => b));
    syncers.push(() => {
      for (const [b, value] of btns) {
        const on = typeof value === 'number' ? Math.abs(Settings.values[key] - value) < 1e-6 : Settings.values[key] === value;
        b.classList.toggle('lcu-on', on);
        b.setAttribute('aria-checked', String(on));
      }
    });
    return wrap;
  }

  const section = (title, id) => h('div', { class: 'lcu-section-title', id, text: title });
  const dep = (el, visible, sub) => { if (sub) el.classList.add('lcu-sub'); deps.push([el, visible]); return el; };

  // ---------------------------------------------------------------- panel
  function build() {
    const v = Settings.values;

    bigNum = h('span', { class: 'lcu-big-num', translate: 'no' });
    bigLabel = h('span', { class: 'lcu-big-label' });
    stateLine = h('div', { class: 'lcu-state' });
    detailLine = h('div', { class: 'lcu-detail', translate: 'no' });
    goLiveBtn = h('button', { type: 'button', class: 'lcu-action', text: t('goLive') });
    goLiveBtn.addEventListener('click', () => Catchup.goLive());
    catchUpBtn = h('button', { type: 'button', class: 'lcu-action lcu-primary', text: `${FF} ${t('catchUp')}` });
    catchUpBtn.addEventListener('click', () => Catchup.resume());

    modeDesc = h('div', { class: 'lcu-desc lcu-mode-desc' });
    syncers.push(() => { modeDesc.textContent = t({ auto: 'modeAutoDesc', lowest: 'modeLowestDesc', balanced: 'modeBalancedDesc', off: 'modeOffDesc' }[Settings.values.mode]); });
    autoNow = h('div', { class: 'lcu-desc lcu-auto-now' });

    learnedLine = h('div', { class: 'lcu-desc lcu-learned' });
    const forget = h('button', { type: 'button', class: 'lcu-action', text: t('forget') });
    forget.addEventListener('click', () => { Learned.reset(); refresh(); Toast.show(t('forgotten')); });

    advanced = h('details', { class: 'lcu-advanced' },
      h('summary', { class: 'lcu-section-title', text: t('advanced') }),
      toggleRow('autoBuffer', t('autoBuffer'), t('autoBufferDesc')),
      dep(h('div', { class: 'lcu-row lcu-row-static' }, learnedLine, forget), () => v.autoBuffer, true),
      dep(numberRow('buffer', t('buffer'), t('bufferDesc')), () => !v.autoBuffer, true),
      numberRow('maxRate', t('maxRate')));
    advanced.addEventListener('toggle', () => { if (advanced.open !== Settings.values.advancedOpen) Settings.set('advancedOpen', advanced.open); });

    resetBtn = h('button', { type: 'button', class: 'lcu-action', text: t('reset') });
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetBtn.textContent = t('resetConfirm');
        resetBtn.classList.add('lcu-armed');
        resetArmed = setTimeout(disarmReset, 3000);
        return;
      }
      disarmReset();
      Learned.reset();
      Settings.reset();
    });

    const close = h('button', { type: 'button', class: 'lcu-x', 'aria-label': t('close'), title: t('close') }, svgIcon(ICON_CLOSE));
    close.addEventListener('click', () => toggle(false));

    panel = h('div', { class: 'lcu-panel', role: 'dialog', 'aria-label': t('openSettings'), hidden: true },
      h('div', { class: 'lcu-head' }, svgIcon(ICON_SPEED, 'lcu-logo'), h('span', { class: 'lcu-title', text: t('name') }), close),
      h('div', { class: 'lcu-status', 'aria-live': 'polite' },
        h('div', { class: 'lcu-big' }, bigNum, bigLabel),
        stateLine,
        detailLine,
        h('div', { class: 'lcu-actions' }, catchUpBtn, goLiveBtn)),

      section(t('modeTitle'), 'lcu-mode-title'),
      h('div', { class: 'lcu-block' },
        choice('mode', [['auto', t('modeAuto')], ['lowest', t('modeLowest')], ['balanced', t('modeBalanced')], ['off', t('modeOff')]], 'lcu-mode-title'),
        modeDesc,
        autoNow),

      dep(section(t('speedTitle'), 'lcu-speed-title'), () => v.mode !== 'off'),
      dep(h('div', { class: 'lcu-block' },
        choice('maxRate', [[1.25, '1.25x'], [1.5, '1.5x'], [2, '2x'], [3, '3x']], 'lcu-speed-title'),
        h('div', { class: 'lcu-desc', text: t('speedDesc') })), () => v.mode !== 'off'),
      dep(toggleRow('jump', t('jump'), t('jumpDesc')), () => v.mode !== 'off'),
      dep(numberRow('jumpAfter', t('jumpAfter')), () => v.mode !== 'off' && v.jump, true),

      section(t('displayTitle')),
      toggleRow('showStatus', t('showStatus'), t('showStatusDesc')),
      toggleRow('showHealth', t('showHealth')),
      toggleRow('showEstimation', t('showEstimation')),
      toggleRow('showCurrent', t('showCurrent'), t('showCurrentDesc')),

      advanced,

      h('div', { class: 'lcu-foot' },
        resetBtn,
        h('a', { class: 'lcu-credit', href: 'https://github.com/yudai-tiny-developer/live-catch-up', target: '_blank', rel: 'noopener noreferrer', text: t('by') + (Platform.version ? ` · v${Platform.version}` : '') })));

    // Keep keys and clicks inside the panel away from YouTube's player (shortcuts, click-to-pause, double-click
    // full screen). Esc closes.
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { toggle(false); button.focus(); }
      e.stopPropagation();
    });
    for (const type of ['keyup', 'keypress', 'click', 'dblclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel', 'contextmenu']) {
      panel.addEventListener(type, (e) => e.stopPropagation());
    }
    Settings.onChange(refresh);
  }

  function disarmReset() {
    clearTimeout(resetArmed);
    resetArmed = null;
    if (resetBtn) { resetBtn.textContent = t('reset'); resetBtn.classList.remove('lcu-armed'); }
  }

  function refresh() {
    if (!panel) return;
    const v = Settings.values;
    for (const [k, input] of Object.entries(inputs)) {
      if (input.type === 'checkbox') input.checked = !!v[k];
      else if (document.activeElement !== input) input.value = v[k];
    }
    for (const sync of syncers) sync();
    for (const [el, visible] of deps) el.hidden = !visible();
    if (advanced.open !== v.advancedOpen) advanced.open = v.advancedOpen;
    const names = { normal: t('clsNormal'), low: t('clsLow'), ultra: t('clsUltra') };
    const learned = Object.entries(Learned.buffers()).filter(([k]) => names[k]).map(([k, s]) => `${names[k]} ${s} s`);
    learnedLine.textContent = learned.length ? fmt('learnedSoFar', { list: learned.join(' · ') }) : t('learnedNone');
    renderStatus(Catchup.status);
  }

  function renderStatus(s) {
    const liveNow = !!s.live;
    stateLine.textContent = liveNow ? Catchup.stateText(s) : t('statusNotLive');
    stateLine.dataset.state = liveNow ? s.state : 'idle';
    bigNum.parentElement.hidden = !liveNow;
    detailLine.hidden = !liveNow;
    if (liveNow) {
      if (s.atHead) {
        bigNum.textContent = Number.isFinite(s.latency) ? s.latency.toFixed(1) + ' s' : '--';
        bigLabel.textContent = t('behindRealTime');
      } else {
        bigNum.textContent = formatDur(s.behind);
        bigLabel.textContent = t('behindLive');
      }
      detailLine.textContent = Catchup.detailText(s);
    }
    // Under Auto, which mode it's using right now.
    const autoLive = liveNow && Settings.values.mode === 'auto';
    autoNow.hidden = !autoLive;
    if (autoLive) {
      autoNow.textContent = s.mode === 'balanced'
        ? fmt('autoNowSafe', { time: clockIn((s.autoUntil - Date.now()) / 1000) })
        : fmt('autoNow', { mode: t('modeLowest') });
    }
    catchUpBtn.hidden = !(liveNow && s.state === 'hold');
    goLiveBtn.hidden = !(liveNow && !s.atHead);
  }

  function onOutside(e) {
    if (!panel || panel.hidden) return;
    if (panel.contains(e.target) || button.contains(e.target) || e.target.closest?.('.lcu-bar')) return;
    toggle(false);
  }

  function toggle(force) {
    if (!panel) build();
    const open = force ?? panel.hidden;
    if (!open) {
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      disarmReset();
      document.removeEventListener('pointerdown', onOutside, true);
      return;
    }
    // Inside the player when there is a roomy one (works in full screen), else floating at the top right.
    const player = getRoomyPlayerEl();
    const host = player || document.body;
    panel.classList.toggle('lcu-floating', !player);
    if (panel.parentNode !== host) host.append(panel);
    refresh();
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    document.addEventListener('pointerdown', onOutside, true);
    const first = panel.querySelector('.lcu-seg-btn.lcu-on') || panel.querySelector('button');
    if (first) first.focus({ preventScroll: true });
  }

  return { toggle, open: () => toggle(true), mountButton };
})();

// ---------------------------------------------------------------- src/main.js
// Start-up: decide whether this page needs the script, add the styles and menu entries, start the loop, and
// follow YouTube's in-page navigation (it swaps videos without reloading the page).
function boot() {
  const path = location.pathname;
  // The live chat (its own frame, or popped out) has no player.
  if (/^\/live_chat/.test(path)) return;
  // Inside frames, only the embedded player is interesting (YouTube also loads helper frames).
  let framed = false;
  try { framed = window.top !== window.self; } catch { framed = true; }
  if (framed && !/^\/embed\//.test(path)) return;
  // Once per page, even if a second copy gets injected.
  const root = document.documentElement;
  if (root.hasAttribute('data-live-catch-up')) return;
  root.setAttribute('data-live-catch-up', Platform.version || 'dev');

  Platform.addStyle(LCU_CSS, 'live-catch-up-style');

  Platform.menu(t('menuSettings'), () => Panel.open());
  // On/off remembers which mode was on.
  let lastMode = Settings.values.mode !== 'off' ? Settings.values.mode : 'auto';
  Settings.onChange(() => { if (Settings.values.mode !== 'off') lastMode = Settings.values.mode; });
  Platform.menu(t('menuToggle'), () => {
    const m = Settings.set('mode', Settings.values.mode === 'off' ? lastMode : 'off');
    Toast.show(m === 'off' ? t('toastOff') : fmt('toastOn', { mode: t({ auto: 'modeAuto', lowest: 'modeLowest', balanced: 'modeBalanced' }[m]) }));
  });

  document.addEventListener('yt-navigate-finish', () => Catchup.onNavigate());

  const go = () => Catchup.start();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
  else go();
}

boot();
})();
