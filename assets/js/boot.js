// Runs before the page is drawn, so the right colours, layout and side show at once, without a flash.
// It reads the reader's saved choices and puts them on <html>. The modules use window.BD afterwards.
(function () {
  var root = document.documentElement;
  var CHOICES = {
    side: ['both', 'left', 'right'],            // first one is the default
    theme: ['device', 'light', 'dark'],
    view: ['auto', 'laptop', 'phone'],
    size: ['1', '0.9', '1.12', '1.25', '1.4'],
    lang: ['en', 'kn']
  };
  var BD = window.BD = { choices: CHOICES, prefs: {} };

  function saved(name) {
    try { return localStorage.getItem('bd.' + name); } catch (e) { return null; }
  }
  Object.keys(CHOICES).forEach(function (name) {
    var v = saved(name);
    BD.prefs[name] = CHOICES[name].indexOf(v) >= 0 ? v : CHOICES[name][0];
  });

  // A shared link can carry a side and a language: #1-quit-india--left--kn
  BD.inLink = function (name) {
    return location.hash.split('--').slice(1).filter(function (x) { return CHOICES[name].indexOf(x) >= 0; })[0];
  };
  BD.prefs.side = BD.inLink('side') || BD.prefs.side;
  BD.prefs.lang = BD.inLink('lang') || BD.prefs.lang;

  BD.framed = (function () {
    try { return window.self !== window.top; } catch (e) { return true; }
  })();

  // Automatic layout: phones always get the phone layout, also when turned sideways.
  // Other screens get it when the window is narrower than 900px.
  BD.layoutFor = function (view) {
    if (view === 'laptop') return 'laptop';
    if (view === 'phone') return 'phone';
    var short = Math.min(screen.width || 9999, screen.height || 9999);
    return short < 600 || window.innerWidth < 900 ? 'phone' : 'laptop';
  };

  // "Device" follows the page that shows us (some previews set data-theme), then the system setting.
  BD.isDark = function () {
    if (BD.prefs.theme !== 'device') return BD.prefs.theme === 'dark';
    var outer = root.getAttribute('data-theme');
    if (outer === 'dark' || outer === 'light') return outer === 'dark';
    return !!window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  };

  root.setAttribute('lang', BD.prefs.lang);
  root.setAttribute('data-side', BD.prefs.side);
  root.setAttribute('data-mode', BD.isDark() ? 'dark' : 'light');
  root.setAttribute('data-layout', BD.layoutFor(BD.prefs.view));
  root.style.setProperty('--zoom-text', BD.prefs.size);
})();
