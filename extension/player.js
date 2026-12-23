// YouTube's player, seen from the extension. Its methods live in the page's own JS world, so page.js calls them
// there and answers here. The answers come from the page: everything is checked before use.
const Player = (() => {
  const num = (x) => (typeof x === 'number' ? x : NaN); // (JSON turns NaN into null)

  function ask(question) {
    let answer = null;
    const take = (e) => { try { answer = JSON.parse(e.detail); } catch {} };
    document.addEventListener('live-catch-up:answer', take);
    document.dispatchEvent(new CustomEvent('live-catch-up:ask', { detail: JSON.stringify(question) }));
    document.removeEventListener('live-catch-up:answer', take);
    return answer && typeof answer === 'object' ? answer : null;
  }

  // What the player says about itself, or null when there is none. Only the video's id, unless:
  //   stats   its live numbers too
  //   stream  and how the stream is cut up (see readStream in catchup.js)
  function read({ stats = false, stream = false } = {}) {
    const a = ask({ do: 'read', stats, stream });
    if (!a) return null;
    const ps = a.progress && typeof a.progress === 'object' ? a.progress : null;
    return {
      id: typeof a.id === 'string' ? a.id : undefined,
      live: a.live === true,
      latency: a.latency > 0 ? num(a.latency) : NaN, // (0 while the stream is still loading)
      health: num(a.health),
      progress: ps && { current: num(ps.current), seekableEnd: num(ps.seekableEnd), isAtLiveHead: ps.isAtLiveHead === true },
      playing: a.playing === true,
      rate: num(a.rate) > 0 ? a.rate : 1, // the speed picked in YouTube's own menu
      segment: num(a.segment),
      latencyClass: typeof a.latencyClass === 'string' ? a.latencyClass : '',
    };
  }

  // The speed picked in YouTube's own menu.
  function menuRate() { const r = read(); return r ? r.rate : 1; }

  function jumpToLive() { ask({ do: 'live' }); }

  return { read, menuRate, jumpToLive };
})();
