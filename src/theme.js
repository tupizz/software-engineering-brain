// Early inline-loaded theme + language preference bootstrapper (zero flash).
(function () {
  try {
    const saved = localStorage.getItem('seb-theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved === 'dark' || saved === 'light' ? saved : (prefersDark ? 'dark' : 'light');
    document.documentElement.dataset.theme = theme;

    const params = new URLSearchParams(location.search);
    const reqLang = params.get('lang');
    const isPtPath = location.pathname === '/pt' || location.pathname.startsWith('/pt/');
    if (reqLang === 'pt' && !isPtPath) {
      localStorage.setItem('seb-lang', 'pt');
      location.replace('/pt' + (location.pathname === '/' ? '/' : location.pathname) + location.hash);
    } else if (reqLang === 'en' && isPtPath) {
      localStorage.setItem('seb-lang', 'en');
      const stripped = location.pathname.replace(/^\/pt(?=\/|$)/, '') || '/';
      location.replace(stripped + location.hash);
    }
  } catch (_) {}
})();
