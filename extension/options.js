// The options page: the same panel as on the player. YouTube tabs pick up every change at once.
Platform.load().then((stored) => {
  Settings.init(stored);
  Learned.init(stored);
  document.title = t('openSettings');
  document.documentElement.lang = lang;
  Panel.open({ pinned: true });
});
