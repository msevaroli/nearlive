// Runs in YouTube's own JS world, the only place where the player's methods exist. It answers player.js: what the
// player says about itself, and "jump to live" / "play". It changes nothing else, and knows nothing about the
// extension's settings. Questions and answers are JSON strings in DOM events, which are delivered at once.
(() => {
  'use strict';
  const ask = (f, def) => { try { return f(); } catch { return def; } };

  function read(p, { stats, stream }) {
    const out = { id: ask(() => p.getVideoData().video_id) };
    if (!stats) return out;
    const nerds = ask(() => p.getStatsForNerds());
    out.live = !!nerds && nerds.live_latency_style === '';
    if (!out.live) return out;
    out.latency = Number.parseFloat(nerds.live_latency_secs);
    out.health = Number.parseFloat(nerds.buffer_health_seconds);
    const ps = ask(() => p.getProgressState());
    if (ps) out.progress = { current: ps.current, seekableEnd: ps.seekableEnd, isAtLiveHead: !!ps.isAtLiveHead };
    out.playing = ask(() => !!p.getPlayerStateObject().isPlaying, false);
    if (stream) {
      out.segment = Number.parseFloat(ask(() => p.getVideoStats().segduration));
      out.latencyClass = ask(() => p.getPlayerResponse().videoDetails.latencyClass, '') || '';
    }
    return out;
  }

  document.addEventListener('live-catch-up:ask', (e) => {
    const q = JSON.parse(e.detail);
    const p = document.getElementById('movie_player');
    if (!p || typeof p.getStatsForNerds !== 'function') return; // no player (yet)
    let out = {};
    if (q.do === 'read') out = read(p, q);
    else if (q.do === 'live') { ask(() => p.seekToLiveHead()); ask(() => p.playVideo()); }
    out.rate = ask(() => p.getPlaybackRate(), 1);
    document.dispatchEvent(new CustomEvent('live-catch-up:answer', { detail: JSON.stringify(out) }));
  });
})();
