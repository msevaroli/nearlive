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
