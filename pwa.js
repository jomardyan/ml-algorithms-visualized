(() => {
  const installButton = document.getElementById('installButton');
  const installStatus = document.getElementById('installStatus');
  let deferredInstallPrompt = null;

  function isStandalone() {
    return window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: window-controls-overlay)').matches ||
      window.navigator.standalone === true;
  }

  function setInstallState(state, message = '') {
    if (!installButton) return;
    installButton.dataset.state = state;
    installButton.hidden = state !== 'available';
    installButton.disabled = state === 'installing';
    if (installStatus && message) installStatus.textContent = message;
  }

  if (isStandalone()) {
    document.documentElement.dataset.displayMode = 'standalone';
    setInstallState('installed');
  } else {
    setInstallState('unavailable');
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    setInstallState('available', 'Algorithms Visualized can be installed on this device.');
  });

  installButton?.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    installButton.disabled = true;
    installButton.dataset.state = 'installing';
    if (installStatus) installStatus.textContent = 'Opening the browser installation prompt.';

    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice?.outcome === 'accepted') {
        setInstallState('installed', 'Algorithms Visualized was installed.');
      } else {
        setInstallState('dismissed', 'Installation was cancelled.');
      }
    } catch {
      setInstallState('unavailable', 'The browser could not open the installation prompt.');
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    document.documentElement.dataset.displayMode = 'standalone';
    setInstallState('installed', 'Algorithms Visualized was installed successfully.');
  });

  window.matchMedia?.('(display-mode: standalone)').addEventListener?.('change', (event) => {
    if (event.matches) {
      document.documentElement.dataset.displayMode = 'standalone';
      setInstallState('installed');
    }
  });

  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    document.documentElement.dataset.serviceWorker = 'pending';
    navigator.serviceWorker.register('./service-worker.js', {scope: './'})
      .then((registration) => {
        const worker = registration.installing || registration.waiting || registration.active;
        if (!worker || worker.state === 'activated') {
          document.documentElement.dataset.serviceWorker = 'ready';
          return;
        }
        document.documentElement.dataset.serviceWorker = 'installing';
        worker.addEventListener('statechange', () => {
          if (worker.state === 'activated') document.documentElement.dataset.serviceWorker = 'ready';
          if (worker.state === 'redundant') document.documentElement.dataset.serviceWorker = 'unavailable';
        });
      })
      .catch(() => {
        document.documentElement.dataset.serviceWorker = 'unavailable';
        if (installStatus) installStatus.textContent = 'Offline support is unavailable in this browser.';
      });
  }
})();
