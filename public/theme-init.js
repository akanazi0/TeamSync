try {
  const theme = localStorage.getItem('teamsync-theme');
  if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme;
} catch {
  // The account preference will be applied after sign-in if storage is blocked.
}
