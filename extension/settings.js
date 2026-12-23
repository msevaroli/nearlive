// The settings, their defaults and limits, and the one place they are read, cleaned up and saved. Every reader
// goes through Settings.values, so a bad stored value can't reach the player.
//
// A setting is saved once it is changed, so a better default still reaches everyone who left it alone.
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

  const values = {};
  for (const k of SETTING_KEYS) values[k] = SETTING_DEFS[k].def;

  const listeners = new Set();
  const emit = (key) => { for (const cb of listeners) { try { cb(key, values); } catch (err) { console.error(`[${Platform.name}]`, err); } } };

  // `stored` is what Platform.load() found.
  function init(stored) {
    for (const k of SETTING_KEYS) if (k in stored) values[k] = clean(k, stored[k]);
    // Another YouTube tab, or the options page, changed a setting: take it over here too.
    Platform.onRemoteChange(SETTING_KEYS, (key, v) => { values[key] = clean(key, v); emit(key); });
  }

  function set(key, value) {
    const v = clean(key, value);
    values[key] = v;
    Platform.save({ [key]: v });
    emit(key);
    return v;
  }

  function reset() {
    for (const k of SETTING_KEYS) values[k] = SETTING_DEFS[k].def;
    Platform.save({ ...values });
    emit(null);
  }

  return { values, init, set, reset, clean, onChange: (cb) => listeners.add(cb) };
})();

// What "Lowest delay" learned about the viewer's connection, per kind of stream ('normal', 'low', 'ultra'
// latency): the safety margin and how cautious to be (see Controller). Remembered across pages and tabs.
const Learned = (() => {
  const KEY = 'learnedMargin';
  const tidy = (o) => (o && typeof o === 'object' ? o : {});
  let data = {};
  let timer = null;

  function init(stored) {
    data = tidy(stored[KEY]);
    Platform.onRemoteChange([KEY], (_k, v) => { data = tidy(v); });
  }

  // -> { b, k, n, s, bal } or undefined
  function get(cls) { const v = data[cls]; return v && typeof v === 'object' && Number.isFinite(v.b) ? v : undefined; }
  function set(cls, st) {
    const v = { b: Math.round(st.b * 100) / 100, k: st.k, n: st.n, s: st.s || 0, bal: st.bal || 0 };
    const old = data[cls];
    if (old && old.b === v.b && old.k === v.k && old.n === v.n && old.s === v.s && old.bal === v.bal) return;
    data = { ...data, [cls]: v };
    clearTimeout(timer);
    timer = setTimeout(() => Platform.save({ [KEY]: data }), 2000); // a burst of changes is saved once
  }
  function reset() { clearTimeout(timer); data = {}; Platform.save({ [KEY]: data }); }

  // -> { cls: seconds }
  function buffers() {
    const out = {};
    for (const [k, v] of Object.entries(data)) if (v && Number.isFinite(v.b)) out[k] = Math.round(v.b * 10) / 10;
    return out;
  }

  return { init, get, set, reset, buffers };
})();
