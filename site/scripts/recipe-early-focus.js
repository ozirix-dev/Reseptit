(() => {
  const nav = window.navigation;
  if (!nav?.currentEntry) return;

  const sourceSelector = ".recipe-glycemic-load__caption a";
  const source = document.querySelector(sourceSelector);
  if (!source) return;

  function restore() {
    const current = nav.currentEntry;
    const state = current.getState();
    if (!state?.recipavoEarlyGuide) return;
    const { recipavoEarlyGuide, ...rest } = state;
    nav.updateCurrentEntry({ state: rest });

    const activation = nav.activation;
    const from = activation?.from;
    if (activation?.navigationType !== "traverse" || activation.entry.key !== current.key ||
        !from || from.index !== current.index + 1 || from.url !== recipavoEarlyGuide ||
        document.activeElement !== document.body || !source.isConnected || source.href !== recipavoEarlyGuide) return;

    source.focus({ preventScroll: true });
    const { top, bottom } = source.getBoundingClientRect();
    if (top < 4 || bottom > window.innerHeight - 4) {
      source.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    }
  }

  source.addEventListener("keydown", event => {
    if (!event.isTrusted || event.defaultPrevented || event.key !== "Enter" || event.repeat ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        document.querySelector(".recipe-steps input")) return;
    nav.updateCurrentEntry({ state: { ...nav.currentEntry.getState(), recipavoEarlyGuide: source.href } });
  });

  restore();
  window.addEventListener("pageshow", event => {
    if (event.persisted) restore();
  });
})();
