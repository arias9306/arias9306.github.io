// Runs in <head>, before the first paint, so the page does not flash the wrong theme.
let themeValue = localStorage.getItem('theme') || 'dark';

function applyTheme() {
  document.documentElement.setAttribute('data-theme', themeValue);
}

applyTheme();

document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('#theme-btn')?.addEventListener('click', () => {
    themeValue = themeValue === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', themeValue);
    applyTheme();
  });
});

// Follow system changes only until the visitor picks a theme.
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ({ matches: isDark }) => {
  if (localStorage.getItem('theme')) return;
  themeValue = isDark ? 'dark' : 'light';
  applyTheme();
});
