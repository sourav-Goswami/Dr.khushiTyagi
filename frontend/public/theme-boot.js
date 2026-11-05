// Paints the last published theme before the app loads, so returning visitors never see the old colours flash.
// The app re-applies (and re-remembers) the theme once the site content arrives — see src/site/theme.ts.
(function () {
  try {
    var stored = JSON.parse(localStorage.getItem('mm.theme') || '{}');
    var root = document.documentElement;
    for (var token in stored) {
      if (/^[a-z][a-z-]{1,24}$/.test(token) && /^#[0-9a-f]{6}$/i.test(stored[token])) {
        root.style.setProperty('--color-' + token, stored[token]);
      }
    }
    if (stored.ink) document.querySelector('meta[name="theme-color"]').setAttribute('content', stored.ink);
  } catch (e) {
    // No stored theme, or storage is blocked: the built-in colours apply.
  }
})();
