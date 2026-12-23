// The toolbar button: the settings on the YouTube tab you're looking at, else the options page.
'use strict';
const api = globalThis.browser || globalThis.chrome;

api.action.onClicked.addListener(async (tab) => {
  let shown = false;
  // (Frame 0: the page itself, not a player embedded in it.)
  try { shown = await api.tabs.sendMessage(tab.id, { type: 'settings' }, { frameId: 0 }); } catch {} // not a YouTube tab
  if (shown !== true) api.runtime.openOptionsPage();
});
