const POPUP_I18N = {
  ru: {
    popup_filtering: "Фильтрация",
    popup_history: "История",
    popup_settings: "Настройки"
  },
  en: {
    popup_filtering: "Filtering",
    popup_history: "History",
    popup_settings: "Settings"
  }
};

function applyThemeAndAccent(theme, accent) {
  const validTheme = (theme === 'light' || theme === 'dark') ? theme : 'dark';
  const validAccent = (typeof accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(accent)) ? accent : '#ef4444';
  document.body.classList.toggle('dark', validTheme === 'dark');
  document.body.classList.toggle('light', validTheme === 'light');
  document.documentElement.setAttribute('data-theme', validTheme);

  const runUi = () => {
    if (typeof window.ui === 'function') {
      try { window.ui('mode', validTheme); } catch (e) {}
      try {
        const res = window.ui('theme', validAccent);
        const saveCache = () => {
          try {
            localStorage.setItem('bt_cached_theme_mode', validTheme);
            const css = (document.body && document.body.style && document.body.style.cssText) || '';
            if (css && css.includes('--primary')) {
              localStorage.setItem('bt_cached_theme_css', css);
              document.documentElement.style.cssText = css;
            }
          } catch (e) {}
        };
        if (res && typeof res.then === 'function') res.then(saveCache);
        else setTimeout(saveCache, 30);
      } catch (e) {}
    }
  };
  if (typeof window.ui === 'function') {
    runUi();
  } else {
    setTimeout(runUi, 30);
  }
}

function applyLang(lang) {
  const dict = POPUP_I18N[lang === 'en' ? 'en' : 'ru'];
  document.documentElement.setAttribute('lang', lang === 'en' ? 'en' : 'ru');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
  const btnHist = document.getElementById('btn-open-history');
  if (btnHist) btnHist.setAttribute('aria-label', dict.popup_history);
  const btnOpts = document.getElementById('btn-open-options');
  if (btnOpts) btnOpts.setAttribute('aria-label', dict.popup_settings);
  return dict;
}

document.addEventListener('DOMContentLoaded', () => {
  const checkbox = document.getElementById("toggle-extension");
  const btnOpenHistory = document.getElementById("btn-open-history");
  const btnOpenOptions = document.getElementById("btn-open-options");

  let currentLang = 'ru';
  let isEnabled = true;
  let hasPassword = false;

  function syncPasswordLock(sd) {
    hasPassword = !!(sd && typeof sd.uiPass === 'string' && sd.uiPass.length > 0);
    checkbox.disabled = hasPassword;
  }

  chrome.storage.local.get(["enabled", "storageData"], (res) => {
    isEnabled = res.enabled !== undefined ? !!res.enabled : true;
    checkbox.checked = isEnabled;

    const sd = res.storageData || {};
    currentLang = sd.uiLang === 'en' ? 'en' : 'ru';
    applyLang(currentLang);
    applyThemeAndAccent(sd.uiTheme || 'dark', sd.uiAccent || '#ef4444');
    syncPasswordLock(sd);
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (Object.hasOwn(changes, 'enabled')) {
      isEnabled = !!changes.enabled.newValue;
      checkbox.checked = isEnabled;
    }
    if (Object.hasOwn(changes, 'storageData')) {
      const sd = changes.storageData.newValue || {};
      currentLang = sd.uiLang === 'en' ? 'en' : 'ru';
      applyLang(currentLang);
      applyThemeAndAccent(sd.uiTheme || 'dark', sd.uiAccent || '#ef4444');
      syncPasswordLock(sd);
    }
  });

  checkbox.addEventListener("change", (e) => {
    if (hasPassword) {
      checkbox.checked = isEnabled;
      return;
    }
    isEnabled = !!e.target.checked;
    chrome.storage.local.set({ enabled: isEnabled });
  });

  function openOptionsView(viewName) {
    chrome.storage.local.set({ activeUiView: viewName, activeUiViewTs: Date.now() }, () => {
      if (chrome.runtime.openOptionsPage) {
        chrome.runtime.openOptionsPage();
      } else {
        const suffix = viewName === 'history' ? '#history' : '';
        window.open(chrome.runtime.getURL(`src/ui/options.html${suffix}`));
      }
      window.close();
    });
  }

  if (btnOpenHistory) {
    btnOpenHistory.addEventListener("click", () => openOptionsView('history'));
  }

  if (btnOpenOptions) {
    btnOpenOptions.addEventListener("click", () => openOptionsView('settings'));
  }
});
