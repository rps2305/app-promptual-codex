export async function watchForUpdates(notify: () => void) {
  const registration = await navigator.serviceWorker.register('/sw.js');
  const observeInstall = () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) notify();
    });
  };
  registration.addEventListener('updatefound', observeInstall);
  if (registration.waiting && navigator.serviceWorker.controller) notify();
  observeInstall();

  const check = () => {
    if (!document.hidden && navigator.onLine && !registration.installing) {
      registration.update().catch(() => { /* Retry when connectivity returns. */ });
    }
  };
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
  window.setInterval(check, 60 * 60 * 1000);
}
