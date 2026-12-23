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
