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
