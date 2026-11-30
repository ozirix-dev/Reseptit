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

  let keyboardClick = null;
  let guideNavigation = null;

  source.addEventListener("click", event => {
    keyboardClick = event.isTrusted && event.detail === 0 && !event.defaultPrevented &&
      !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
      document.activeElement === source && !document.querySelector(".recipe-steps input") ? event : null;
  });

  nav.addEventListener("navigate", event => {
    guideNavigation = keyboardClick && !keyboardClick.defaultPrevented && event.userInitiated &&
      event.sourceElement === source && !event.destination.sameDocument &&
      event.destination.url === source.href ? event : null;
    keyboardClick = null;
  });

  window.addEventListener("pagehide", () => {
    if (guideNavigation && !guideNavigation.defaultPrevented && !guideNavigation.signal.aborted) {
      nav.updateCurrentEntry({ state: {
        ...nav.currentEntry.getState(), recipavoEarlyGuide: guideNavigation.destination.url,
      } });
    }
    guideNavigation = null;
  });

  restore();
  window.addEventListener("pageshow", event => {
    if (event.persisted) restore();
  });
})();
