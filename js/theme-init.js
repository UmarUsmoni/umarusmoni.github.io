'use strict';
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  try {
    const savedTheme = window.localStorage.getItem('portfolio-theme');
    const theme =
      savedTheme === 'light' || savedTheme === 'dark'
        ? savedTheme
        : window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark';
    root.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f8ef' : '#07271d');

    const savedLang = window.localStorage.getItem('portfolio-lang');
    if (savedLang === 'en' || savedLang === 'ru' || savedLang === 'tj') {
      root.dataset.lang = savedLang;
      root.lang = savedLang === 'tj' ? 'tg' : savedLang;
    }
  } catch {
    root.dataset.theme = 'dark';
  }
})();
