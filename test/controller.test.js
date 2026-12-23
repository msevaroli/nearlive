#!/usr/bin/env node
// Checks the catch-up decisions in extension/controller.js, then simulates hours of "Lowest delay" on fast and slow
// connections, with video arriving in whole segments the way YouTube delivers it, to see how close to real
// time it gets and how often playback stalls.
//
//   node test/controller.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../extension/controller.js'), 'utf8') + ';this.Controller = Controller;', ctx);
const C = ctx.Controller;

const base = { mode: 'lowest', maxRate: 1.5, atHead: true, behind: 0, low: 5, margin: 1.5, playing: true, hold: false, sinceStall: Infinity, catching: false };
const rate = (o) => C.rate({ ...base, ...o });
let passed = 0;
const check = (name, got, want) => { assert.strictEqual(got, want, `${name}: got ${got}, want ${want}`); passed++; };

// Never touches the speed when it shouldn't
check('off', rate({ mode: 'off', low: 30 }), 1);
check('viewer rewound', rate({ hold: true, low: 30 }), 1);
check('paused', rate({ playing: false, low: 30 }), 1);
check('right after a stall', rate({ sinceStall: 2000, low: 30 }), 1);
check('no low point yet', rate({ low: NaN }), 1);

// At the live edge, Lowest delay: gentle, proportional to the spare low point
check('4 s spare', rate({ low: 5.5 }), 1.2);
check('1 s spare', rate({ low: 2.5 }), 1.05);
check('0.3 s spare, not yet catching', rate({ low: 1.8 }), 1);
check('0.3 s spare, already catching', rate({ low: 1.8, catching: true }), 1.05);
check('capped at max', rate({ low: 40 }), 1.5);
check('at the margin', rate({ low: 1.5, catching: true }), 1);
// Balanced keeps YouTube's buffer at the live edge
check('balanced at edge', rate({ mode: 'balanced', low: 30 }), 1);

// Behind the live edge: faster the further behind, if there's buffer to spend
check('10 s behind', rate({ atHead: false, behind: 10, low: 20 }), 1.25);
check('30 s behind, max 1.5x', rate({ atHead: false, behind: 30, low: 20 }), 1.5);
check('300 s behind, max 2x', rate({ atHead: false, behind: 300, low: 40, maxRate: 2 }), 2);
check('3 s behind', rate({ atHead: false, behind: 3, low: 20 }), 1.1);
check('behind, no spare buffer', rate({ atHead: false, behind: 60, low: 1 }), 1);
check('balanced behind', rate({ mode: 'balanced', atHead: false, behind: 10, low: 20 }), 1.25);

// Margin bounds (normal stream: 5 s segments; ultra-low latency: 1 s)
check('start, normal', C.startFor(5), 3);
check('start, ultra-low', C.startFor(1), 1);
check('floor, normal', C.floorFor(5), 0.5);
check('floor, ultra-low', C.floorFor(1), 0.3);
check('ceiling', C.bound(99, 5), 8);
check('after stall', C.afterStall({ b: 1.5, k: 0, n: 0 }, 5).b, 2.5);
check('stall raises caution', C.afterStall({ b: 1.5, k: 4, n: 3 }, 5).k, 5);
check('after calm, never stalled: probe', C.afterCalm({ b: 3, k: 0, n: 0, s: 0 }, 5).b, 2.5);
check('after calm, has stalled: slow', C.afterCalm({ b: 1.5, k: 0, n: 0, s: 1 }, 5).b, 1.4);
check('stall counted', C.afterStall({ b: 1.5, k: 0, n: 0, s: 0 }, 5).s, 1);
check('caution holds after a few calm steps', C.afterCalm({ b: 2, k: 2, n: 3 }, 5).k, 2);
check('caution relaxes below the last stall level', C.afterCalm({ b: 2, k: 2, n: 11 }, 5).k, 1);
check('calm wait doubles', C.calmNeeded(2), 240000);
check('tidy fills gaps', C.tidy(undefined, 2).b, 1.2);

// Auto: Lowest delay until the connection proves it can't hold a small buffer
const T = 1e12;
check('auto starts on lowest', C.autoMode(C.initial(5), T), 'lowest');
check('auto: 2 stalls stay lowest', C.autoMode(C.autoAfterStall({ b: 2, k: 2, n: 0, bal: 0 }, T, 'lowest'), T), 'lowest');
check('auto: 3rd stall -> balanced', C.autoMode(C.autoAfterStall({ b: 2, k: 3, n: 0, bal: 0 }, T, 'lowest'), T + 60000), 'balanced');
check('auto: balanced for 30 min', C.autoAfterStall({ b: 2, k: 3, n: 0, bal: 0 }, T, 'lowest').bal, T + 30 * 60000);
check('auto: 5th stall -> 90 min', C.autoAfterStall({ b: 2, k: 5, n: 0, bal: 0 }, T, 'lowest').bal, T + 90 * 60000);
check('auto: back to lowest after', C.autoMode({ b: 2, k: 3, n: 0, bal: T }, T + 1), 'lowest');
check('auto: stall in balanced -> 1 h', C.autoAfterStall({ b: 2, k: 4, n: 0, bal: T + 1000 }, T, 'balanced').bal, T + 60 * 60000);
check('stall keeps bal', C.afterStall({ b: 2, k: 0, n: 0, bal: 5 }, 5).bal, 5);

// Measured chunk lateness puts a floor under the margin
check('lateness: too few arrivals', Number.isNaN(C.lateness([5, 5], 5)), true);
check('lateness: on time', Math.round(C.lateness([5, 5.1, 4.9], 5) * 10) / 10, 0.1);
check('lateness: one 3 s late', C.lateness([5, 8, 4.5, 5], 5), 3);
check('margin floor from lateness', C.marginFor(0.5, 3, 5), 3.5);
check('learned margin wins when bigger', C.marginFor(4, 1, 5), 4);
check('not timed yet: cautious start', C.marginFor(0.5, NaN, 5), 3);

// ---------------------------------------------------------------- simulation
// Segment k (media [k*seg, (k+1)*seg)) is published when it ends and reaches the viewer `baseDelay` plus up to
// `jitter` seconds later (a slower or busier connection jitters more). The player starts 15 s behind the
// newest segment (YouTube's normal buffer), stalls when it runs out of video, and resumes once half a second
// is buffered. "Lag" is how far the playhead is behind real time.
function simulate({ seg, jitter, hours, learned, baseDelay = 0.5, seed = 7, mode = 'lowest', outageEvery = 0, outageSecs = 10 }) {
  let rnd = seed;
  const random = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648);
  const dt = 0.25;
  const arrival = [];
  // Optional outages: every `outageEvery` minutes (at a random point), nothing arrives for `outageSecs`.
  const outageAt = (k) => { if (!outageEvery) return null; const p = outageEvery * 60; const i = Math.floor(((k + 1) * seg) / p); return i > 0 ? i * p + 37 : null; };
  const arrive = (k) => {
    if (arrival[k] != null) return arrival[k];
    let at = (k + 1) * seg + baseDelay + random() * jitter;
    const o = outageAt(k);
    if (o != null && at >= o && at < o + outageSecs) at = o + outageSecs;
    return (arrival[k] = at);
  };
  const availableEnd = (t) => { let k = Math.floor(t / seg); while (k >= 0 && arrive(k) > t) k--; return (k + 1) * seg; };

  let st = C.tidy(learned, seg);
  let t = 30;
  let m = availableEnd(t) - 15;
  let r = 1;
  let stalled = false;
  let stalls = 0;
  let lastStall = -Infinity;
  let calmSince = t;
  const hist = [];
  const stallTimes = [];
  let lagSum = 0;
  let lagN = 0;
  let balancedSecs = 0;
  let prevBuf = NaN;
  let lastArrival = 0;
  const gaps = [];
  const end = t + hours * 3600;
  for (; t < end; t += dt) {
    const buf = availableEnd(t) - m;
    const eff = mode === 'auto' ? C.autoMode(st, t * 1000) : mode;
    if (eff === 'balanced') balancedSecs += dt;
    if (t > end - 1800) { lagSum += t - m; lagN++; } // average over the last half hour, stalls included
    if (stalled) {
      if (buf >= 0.5) stalled = false; else continue;
    }
    if (buf <= 0) {
      stalled = true;
      stalls++;
      stallTimes.push(Math.round((t - 30) / 60));
      lastStall = t;
      calmSince = t;
      st = C.afterStall(st, seg);
      prevBuf = NaN; lastArrival = 0;
      if (mode === 'auto') st = C.autoAfterStall(st, t * 1000, eff);
      r = 1;
      continue;
    }
    // Time chunk arrivals the way catchup.js does: the buffer jumping up between two readings.
    if (Number.isFinite(prevBuf) && buf - prevBuf > C.arrivalJump(seg)) {
      if (lastArrival) { gaps.push(t - lastArrival); if (gaps.length > C.ARRIVALS_KEPT) gaps.shift(); }
      lastArrival = t;
    }
    prevBuf = buf;
    const margin = C.marginFor(st.b, C.lateness(gaps, seg), seg);
    hist.push([t, buf]);
    while (hist.length && hist[0][0] < t - C.windowFor(seg)) hist.shift();
    const low = hist.length >= 4 ? Math.min(...hist.map((x) => x[1])) : NaN;
    r = C.rate({ ...base, mode: eff, low, margin, sinceStall: (t - lastStall) * 1000, catching: r > 1 });
    m += r * dt;
    if (eff !== 'lowest') calmSince = t;
    else if ((t - calmSince) * 1000 >= C.calmNeeded(st.k)) { st = C.afterCalm(st, seg); calmSince = t; }
  }
  return { stalls, stallTimes, learned: st, margin: Math.round(st.b * 100) / 100, lag: Math.round((lagSum / lagN) * 10) / 10, balancedMin: Math.round(balancedSecs / 60) };
}
// The same connection with YouTube's default buffer on a normal stream: the playhead stays 15 s behind the
// newest video. (On low-latency streams YouTube's own buffer is already smaller.)
const defaultLag = (seg) => Math.round((15 + 0.5 + seg / 2) * 10) / 10;

const show = (name, x, seg) => console.log(`${name}: ${x.stalls} stalls${x.stalls ? ' (minute ' + x.stallTimes.join(', ') + ')' : ''}, `
  + `margin ${x.margin} s, ${x.lag} s behind real time${seg === 5 ? ` (YouTube default about ${defaultLag(seg)} s)` : ''}`);

const fast = simulate({ seg: 5, jitter: 0.3, hours: 2 });
show('normal stream, fast connection, 2 h', fast, 5);
assert.ok(fast.stalls <= 2, `a fast connection should almost never stall (got ${fast.stalls})`);
assert.ok(fast.lag < defaultLag(5) - 8, 'should end up much closer to live than the default');
passed++;

const slow = simulate({ seg: 5, jitter: 3, hours: 3 });
show('normal stream, jittery connection (up to +3 s), 3 h', slow, 5);
assert.ok(slow.stalls <= 6, `a jittery connection should stall rarely (got ${slow.stalls} in 3 h)`);
assert.ok(slow.lag < defaultLag(5) - 4, 'should still be closer to live than the default');
passed++;

const again = simulate({ seg: 5, jitter: 3, hours: 1, learned: slow.learned, seed: 99 });
show('same connection, next visit, 1 h', again, 5);
assert.ok(again.stalls <= 1, `a return visit should rarely stall (got ${again.stalls})`);
passed++;

const low = simulate({ seg: 2, jitter: 0.3, hours: 1 });
show('low-latency stream, fast connection, 1 h', low, 2);
assert.ok(low.stalls <= 2);
passed++;

// Auto on the same connections: identical to Lowest delay on a good one; on a bad one it falls back to
// Balanced instead of stalling again and again.
const autoFast = simulate({ seg: 5, jitter: 0.3, hours: 2, mode: 'auto' });
show('Auto, normal stream, fast connection, 2 h', autoFast, 5);
assert.strictEqual(autoFast.stalls, fast.stalls);
assert.strictEqual(autoFast.balancedMin, 0);
passed++;

const bad = simulate({ seg: 5, jitter: 7, hours: 3, mode: 'auto' });
show('Auto, very unstable connection (up to +7 s), 3 h', bad, 5);
assert.ok(bad.stalls <= 2, `measuring chunk arrivals should prevent most stalls (got ${bad.stalls})`);
passed++;

// Sudden outages (Wi-Fi dropping for 10 s every 15 minutes) can't be seen coming. That's what Auto is for.
const outLowest = simulate({ seg: 5, jitter: 0.3, hours: 3, outageEvery: 15 });
const outAuto = simulate({ seg: 5, jitter: 0.3, hours: 3, outageEvery: 15, mode: 'auto' });
show('Lowest delay, 10 s outage every 15 min, 3 h', outLowest, 5);
show(`Auto, same outages (${outAuto.balancedMin} min on Balanced), 3 h`, outAuto, 5);
assert.ok(outAuto.stalls <= outLowest.stalls, `Auto should not stall more than Lowest delay (${outAuto.stalls} vs ${outLowest.stalls})`);
passed++;

const ultra = simulate({ seg: 1, jitter: 0.2, hours: 1 });
show('ultra-low latency stream, fast connection, 1 h', ultra, 1);
assert.ok(ultra.stalls <= 2);
passed++;

console.log(`\n${passed} checks passed`);
