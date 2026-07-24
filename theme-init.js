(() => {
  const storageKey = 'algorithms-visualized-theme';
  let theme = 'dark';

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') {
      theme = saved;
    } else if (window.matchMedia?.('(prefers-color-scheme: light)').matches) {
      theme = 'light';
    }
  } catch {
    // Storage can be unavailable in privacy-focused browsing modes.
  }

  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();
