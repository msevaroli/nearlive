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
