export function startAutoRefresh({ document, refresh, setInterval }) {
  const refreshIfVisible = () => { if (!document.hidden) void refresh(); };
  const timer = setInterval(refreshIfVisible, 30000);
  document.addEventListener('visibilitychange', refreshIfVisible);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', refreshIfVisible);
  };
}
