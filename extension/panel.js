// The settings: a button in the player's controls (shown on live streams, lit while catching up) and the status
// chip both open a panel inside the player, so it also works in full screen. The everyday controls (mode,
// speed, Go live) are at the top; the rest is folded away under Advanced. The toolbar button opens the same panel,
// and so does the options page.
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
  let pinned = false;  // on the options page it stays open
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
      h('div', { class: 'lcu-head' }, svgIcon(ICON_SPEED, 'lcu-logo'), h('span', { class: 'lcu-title', text: Platform.name }), close),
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
    if (pinned) force = true;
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

  function open(opts) {
    if (opts && opts.pinned) pinned = true;
    toggle(true);
  }

  return { toggle, open, mountButton };
})();
