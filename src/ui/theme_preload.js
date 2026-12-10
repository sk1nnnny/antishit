(function () {
  try {
    var mode = localStorage.getItem('bt_cached_theme_mode') || 'dark';
    var cssVars = localStorage.getItem('bt_cached_theme_css') || '';
    var root = document.documentElement;
    root.setAttribute('data-theme', mode);
    if (cssVars) {
      root.style.cssText = cssVars;
    }
    var applyToBody = function () {
      if (!document.body) return;
      document.body.classList.toggle('dark', mode === 'dark');
      document.body.classList.toggle('light', mode === 'light');
      if (cssVars) {
        document.body.style.cssText = cssVars;
      }
    };
    if (document.body) {
      applyToBody();
    } else {
      var obs = new MutationObserver(function () {
        if (document.body) {
          applyToBody();
          obs.disconnect();
        }
      });
      obs.observe(root, { childList: true });
    }
  } catch (e) {}
}());
