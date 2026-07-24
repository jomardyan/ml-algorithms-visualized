(() => {
  const storageKey = 'algorithms-visualized-theme';
  const systemTheme = window.matchMedia?.('(prefers-color-scheme: dark)');
  let theme = systemTheme ? (systemTheme.matches ? 'dark' : 'light') : 'dark';
  let source = 'system';

  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'light' || saved === 'dark') {
      theme = saved;
      source = 'user';
    }
  } catch {
    // Storage can be unavailable in privacy-focused browsing modes.
  }

  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.themeSource = source;
  document.documentElement.style.colorScheme = theme;
})();
