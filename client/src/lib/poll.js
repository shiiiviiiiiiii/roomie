// Runs fn every `ms` while the tab is visible, and once on returning to it.
// Returns a function that stops the polling.
export function poll(fn, ms) {
  const run = () => { if (!document.hidden) fn(); };
  const t = setInterval(run, ms);
  document.addEventListener('visibilitychange', run);
  return () => { clearInterval(t); document.removeEventListener('visibilitychange', run); };
}
