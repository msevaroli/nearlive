// Start-up: decide whether this page needs the extension, load the settings, start the loop, and follow YouTube's
// in-page navigation (it swaps videos without reloading the page).
async function boot() {
  // Inside frames, only the embedded player is interesting (YouTube also loads helper frames).
  if (window.top !== window.self && !/^\/embed\//.test(location.pathname)) return;
  // The older userscript of the same name already runs here: two would fight over the speed.
  if (document.getElementById('live-catch-up-style')) {
    console.warn(`[${Platform.name}] the Live Catch-Up userscript is running on this page. Remove it to use the extension.`);
    return;
  }
  // What a copy that was just updated or reloaded left on an open page.
  for (const el of document.querySelectorAll('.lcu-bar, .lcu-button, .lcu-panel, .lcu-toast')) el.remove();

  const stored = await Platform.load();
  Settings.init(stored);
  Learned.init(stored);
  Platform.onSettings(() => Panel.open());
  document.addEventListener('yt-navigate-finish', () => Catchup.onNavigate());
  Catchup.start();
}

boot();
