export function applyTheme(theme) {
    const value = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = value;
    try {
        localStorage.setItem('teamsync-theme', value);
    }
    catch {
    }
}
export function clearTheme() {
    delete document.documentElement.dataset.theme;
    try {
        localStorage.removeItem('teamsync-theme');
    }
    catch {
    }
}
