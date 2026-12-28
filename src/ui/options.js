(function () {
  const has = Object.prototype.hasOwnProperty;

  const defaultJSFunction = `(video, objectType) => {
  // Add custom conditions below

  // Custom conditions did not match, do not block
  return false;
}`;

  const I18N = {
    ru: {
      page_title: "AntiShit",
      nav_settings: "Настройки",
      nav_filters: "Фильтры",
      nav_params: "Параметры",
      nav_history: "История",
      nav_how_to_use: "Инструкция",
      nav_changelog: "Релизы",
      login_title: "Вход",
      login_password: "Пароль",
      login_btn: "Войти",
      login_error: "Неверный пароль",
      section_filters: "Фильтры",
      tab_title: "Название видео",
      tab_channel_name: "Имя канала",
      tab_video_id: "ID видео",
      tab_channel_id: "ID канала",
      tab_comment: "Комментарии",
      tab_subtitle: "Субтитры",
      tab_advanced: "JS-фильтр",
      opt_sub_check: "Проверка субтитров",
      tip_sub_check: "Ищет совпадения в субтитрах открытого видео",
      opt_enable_js: "JS-фильтр",
      tip_enable_js: "Своя функция фильтрации на JS",
      section_appearance: "Общие",
      section_general: "Общие",
      label_theme: "Тема",
      theme_dark: "Тёмная",
      theme_light: "Светлая",
      label_lang: "Язык",
      label_accent: "Акцентный цвет",
      tip_accent: "Цвет интерфейса",
      tip_custom_color: "Свой цвет",
      label_password: "Пароль",
      tip_password: "Оставьте пустым, чтобы отключить",
      label_block_msg: "Сообщение при блокировке",
      tip_block_msg: "Текст поверх заблокированного плеера",
      label_watched_pct: "Порог просмотренного (%)",
      tip_watched_pct: "Скрывать видео, просмотренные на указанный процент",
      label_runtime: "Длительность (сек)",
      tip_runtime: "Фильтр по длительности видео в секундах",
      runtime_block: "Блокировать",
      runtime_allow: "Разрешать",
      section_behavior: "Блокировка",
      opt_save_history: "Запись истории",
      opt_debug_mode: "Режим отладки",
      tip_debug_mode: "Затемняет совпавшие видео вместо удаления",
      opt_ai_summary: "Блокировать конспект от ИИ",
      tip_ai_summary: "Скрывает ИИ-конспект в поиске",
      opt_block_ai_labeled: "Блокировать видео с пометкой ИИ",
      tip_block_ai_labeled: "Скрывает и пропускает ролики с пометкой ИИ",
      opt_pause_shorts_sub: "Пауза Shorts при совпадении в субтитрах",
      tip_pause_shorts_sub: "Ставит Short на паузу, если нашлись слова из фильтра субтитров",
      opt_shorts: "Блокировать Shorts",
      tip_shorts: "Скрывает Shorts в ленте и поиске",
      opt_mixes: "Блокировать миксы",
      opt_trending: "Блокировать «В тренде»",
      opt_movies: "Блокировать YouTube Movies",
      opt_autoplay: "Автопереход при блокировке",
      opt_suggestions_only: "Открывать по прямой ссылке",
      tip_suggestions_only: "Скрывать в ленте, но открывать по прямой ссылке",
      opt_block_feedback: "Отправлять «Не интересует»",
      tip_block_feedback: "Жмёт «Не интересует» при блокировке из меню",
      opt_you_there: "Отключить автопаузу",
      tip_you_there: "Убирает окно «Вы ещё здесь?»",
      opt_db_normalize: "Отключить нормализацию громкости",
      tip_db_normalize: "YouTube может принять это за блокировщик рекламы",
      opt_on_history: "Не блокировать в истории YouTube",
      btn_save: "Сохранить",
      btn_export: "Экспорт",
      btn_import: "Импорт",
      msg_saved: "Сохранено",
      msg_imported: "Настройки импортированы",
      msg_invalid_backup: "Неверный файл настроек",
      msg_history_cleared: "История очищена",
      placeholder_min: "От",
      placeholder_max: "До",
      section_history: "История",
      btn_clear_history: "Очистить",
      hist_tab_videos: "Ролики",
      hist_tab_subtitles: "Субтитры",
      hist_tab_comments: "Комментарии",
      hist_filter_all: "Все",
      hist_filter_regular: "Видео",
      hist_filter_shorts: "Shorts",
      hist_rule_all: "Все правила",
      hist_rule_reset: "Сбросить",
      hist_rules_count: "Правила",
      hist_rule_ai: "Метка ИИ",
      hist_rule_duration: "Длительность",
      hist_rule_watched: "Просмотрено",
      hist_rule_manual: "Контекстное меню",
      hist_sort_newest: "Сначала новые",
      hist_sort_oldest: "Сначала старые",
      hist_sort_shorts: "Сначала Shorts",
      hist_sort_videos: "Сначала видео",
      hist_search_placeholder: "Поиск",
      hist_empty_videos: "Список пуст",
      hist_empty_subtitles: "Список пуст",
      hist_empty_comments: "Список пуст",
      hist_badge_video: "Видео",
      hist_badge_shorts: "Shorts",
      hist_label_rule: "Правило:",
      hist_label_match: "Совпадение:",
      hist_label_matches_count: "Совпадений:",
      hist_label_video_id: "ID видео:",
      hist_label_channel_id: "ID канала:",
      hist_label_duration: "Длительность:",
      hist_label_views: "Просмотры:",
      hist_untitled: "Без названия",
      hist_unknown_channel: "Канал не указан",
      opt_disable_comments: "Блокировать комментарии",
      tip_disable_comments: "Скрывает блок комментариев",
      btn_export_history: "Экспорт",
      hist_select_all: "Выбрать все",
      hist_unselect_all: "Снять выбор",
      hist_rule_expand: "Развернуть",
      hist_rule_collapse: "Свернуть",
      hist_export_single_tip: "Экспорт",
      exp_modal_title: "Экспорт истории",
      exp_label_scope: "Объём",
      exp_scope_single: "Выбранный ролик",
      exp_scope_selected: "Отмеченные",
      exp_scope_filtered: "Текущий список",
      exp_scope_tab: "Вся вкладка",
      exp_scope_all: "Вся история",
      exp_label_format: "Формат",
      exp_fmt_txt_pretty: "Текст (.txt)",
      exp_fmt_md_list: "Markdown (список)",
      exp_fmt_md_table: "Markdown (таблица)",
      exp_fmt_txt_links: "Только ссылки (.txt)",
      exp_fmt_csv: "CSV",
      exp_fmt_json: "JSON",
      exp_label_url_fmt: "Ссылки",
      exp_url_standard: "youtube.com/watch",
      exp_url_short: "youtu.be",
      exp_url_shorts: "/watch и /shorts/",
      exp_label_date_fmt: "Дата",
      exp_date_locale: "ДД.ММ.ГГГГ ЧЧ:ММ",
      exp_date_only: "Только дата",
      exp_date_iso: "ISO 8601",
      exp_rule_short80: "До 80 симв.",
      exp_rule_short40: "До 40 симв.",
      exp_rule_full: "Полностью",
      exp_label_presets: "Пресеты:",
      exp_preset_share: "Без правил и ID",
      exp_preset_full: "Все поля",
      exp_preset_compact: "Ролик + канал + ссылка",
      exp_preset_links: "Только ссылки",
      exp_label_columns: "Поля:",
      exp_col_title: "Название",
      exp_col_video_url: "Ссылка на ролик",
      exp_col_channel_name: "Канал",
      exp_col_channel_url: "Ссылка на канал",
      exp_col_type: "Формат",
      exp_col_duration: "Длительность",
      exp_col_matched_word: "Совпадение",
      exp_col_rule_type: "Категория",
      exp_col_rule: "Правило",
      exp_col_timecodes: "Таймкоды",
      exp_col_summary: "Сводка",
      exp_col_timestamp: "Время",
      exp_col_video_id: "ID видео",
      exp_col_channel_id: "ID канала",
      exp_col_views: "Просмотры и дата",
      exp_col_thumb: "Обложка",
      exp_opt_header: "Заголовок",
      exp_opt_numbered: "Нумерация",
      exp_opt_pretty_json: "Отступы в JSON",
      exp_label_preview: "Предпросмотр:",
      exp_btn_copy: "Скопировать",
      exp_btn_download: "Скачать",
      exp_btn_close: "Закрыть",
      msg_exp_copied: "Скопировано",
      groups_label: "Группы:",
      groups_add: "Новая группа",
      groups_all: "Все группы",
      groups_default: "Общие"
    },
    en: {
      page_title: "AntiShit",
      nav_settings: "Settings",
      nav_filters: "Filters",
      nav_params: "Settings",
      nav_history: "History",
      nav_how_to_use: "Guide",
      nav_changelog: "Releases",
      login_title: "Login",
      login_password: "Password",
      login_btn: "Sign in",
      login_error: "Incorrect password",
      section_filters: "Filters",
      tab_title: "Video title",
      tab_channel_name: "Channel name",
      tab_video_id: "Video ID",
      tab_channel_id: "Channel ID",
      tab_comment: "Comments",
      tab_subtitle: "Subtitles",
      tab_advanced: "JS Filter",
      opt_sub_check: "Subtitle check",
      tip_sub_check: "Matches keywords in video subtitles",
      opt_enable_js: "JS filter",
      tip_enable_js: "Custom JavaScript filter function",
      section_appearance: "General",
      section_general: "General",
      label_theme: "Theme",
      theme_dark: "Dark",
      theme_light: "Light",
      label_lang: "Language",
      label_accent: "Accent color",
      tip_accent: "Theme accent",
      tip_custom_color: "Custom color",
      label_password: "Password",
      tip_password: "Leave empty to disable",
      label_block_msg: "Block message",
      tip_block_msg: "Text shown over blocked player",
      label_watched_pct: "Watched threshold (%)",
      tip_watched_pct: "Hide videos watched past this percentage",
      label_runtime: "Duration (sec)",
      tip_runtime: "Filter videos by duration in seconds",
      runtime_block: "Block",
      runtime_allow: "Allow",
      section_behavior: "Blocking",
      opt_save_history: "Record history",
      opt_debug_mode: "Debug mode",
      tip_debug_mode: "Dim matched videos instead of hiding",
      opt_ai_summary: "Block AI summary",
      tip_ai_summary: "Hides AI summaries in search",
      opt_block_ai_labeled: "Block AI-labeled videos",
      tip_block_ai_labeled: "Hides and skips videos labeled as AI",
      opt_pause_shorts_sub: "Pause Shorts on subtitle match",
      tip_pause_shorts_sub: "Pauses a Short when subtitle filter keywords match",
      opt_shorts: "Block Shorts",
      tip_shorts: "Hides Shorts in feeds and search",
      opt_mixes: "Block mixes",
      opt_trending: "Block Trending",
      opt_movies: "Block YouTube Movies",
      opt_autoplay: "Auto-skip on block",
      opt_suggestions_only: "Allow direct links",
      tip_suggestions_only: "Hide in feeds, allow via direct URL",
      opt_block_feedback: "Send Not interested",
      tip_block_feedback: "Clicks Not interested when blocking from menu",
      opt_you_there: "Disable auto-pause",
      tip_you_there: "Dismisses 'Are you still watching?' prompts",
      opt_db_normalize: "Disable loudness normalization",
      tip_db_normalize: "YouTube may detect this as an ad blocker",
      opt_on_history: "Don't block in YouTube history",
      btn_save: "Save",
      btn_export: "Export",
      btn_import: "Import",
      msg_saved: "Saved",
      msg_imported: "Settings imported",
      msg_invalid_backup: "Invalid settings file",
      msg_history_cleared: "History cleared",
      placeholder_min: "Min",
      placeholder_max: "Max",
      section_history: "History",
      btn_clear_history: "Clear",
      hist_tab_videos: "Videos",
      hist_tab_subtitles: "Subtitles",
      hist_tab_comments: "Comments",
      hist_filter_all: "All",
      hist_filter_regular: "Videos",
      hist_filter_shorts: "Shorts",
      hist_rule_all: "All rules",
      hist_rule_reset: "Reset",
      hist_rules_count: "Rules",
      hist_rule_ai: "AI label",
      hist_rule_duration: "Duration",
      hist_rule_watched: "Watched",
      hist_rule_manual: "Context menu",
      hist_sort_newest: "Newest first",
      hist_sort_oldest: "Oldest first",
      hist_sort_shorts: "Shorts first",
      hist_sort_videos: "Videos first",
      hist_search_placeholder: "Search",
      hist_empty_videos: "No entries",
      hist_empty_subtitles: "No entries",
      hist_empty_comments: "No entries",
      hist_badge_video: "Video",
      hist_badge_shorts: "Shorts",
      hist_label_rule: "Rule:",
      hist_label_match: "Match:",
      hist_label_matches_count: "Matches:",
      hist_label_video_id: "Video ID:",
      hist_label_channel_id: "Channel ID:",
      hist_label_duration: "Duration:",
      hist_label_views: "Views:",
      hist_untitled: "Untitled",
      hist_unknown_channel: "Unknown channel",
      opt_disable_comments: "Block comments",
      tip_disable_comments: "Hides comments section",
      btn_export_history: "Export",
      hist_select_all: "Select all",
      hist_unselect_all: "Clear selection",
      hist_rule_expand: "Expand",
      hist_rule_collapse: "Collapse",
      hist_export_single_tip: "Export",
      exp_modal_title: "Export history",
      exp_label_scope: "Scope",
      exp_scope_single: "Selected video",
      exp_scope_selected: "Checked items",
      exp_scope_filtered: "Current list",
      exp_scope_tab: "Current tab",
      exp_scope_all: "All history",
      exp_label_format: "Format",
      exp_fmt_txt_pretty: "Text (.txt)",
      exp_fmt_md_list: "Markdown (list)",
      exp_fmt_md_table: "Markdown (table)",
      exp_fmt_txt_links: "Links only (.txt)",
      exp_fmt_csv: "CSV",
      exp_fmt_json: "JSON",
      exp_label_url_fmt: "Links",
      exp_url_standard: "youtube.com/watch",
      exp_url_short: "youtu.be",
      exp_url_shorts: "/watch & /shorts/",
      exp_label_date_fmt: "Date",
      exp_date_locale: "DD.MM.YYYY HH:MM",
      exp_date_only: "Date only",
      exp_date_iso: "ISO 8601",
      exp_rule_short80: "Up to 80 chars",
      exp_rule_short40: "Up to 40 chars",
      exp_rule_full: "Full",
      exp_label_presets: "Presets:",
      exp_preset_share: "No rules & IDs",
      exp_preset_full: "All fields",
      exp_preset_compact: "Video + channel + link",
      exp_preset_links: "Links only",
      exp_label_columns: "Fields:",
      exp_col_title: "Title",
      exp_col_video_url: "Video link",
      exp_col_channel_name: "Channel",
      exp_col_channel_url: "Channel link",
      exp_col_type: "Format",
      exp_col_duration: "Duration",
      exp_col_matched_word: "Match",
      exp_col_rule_type: "Category",
      exp_col_rule: "Rule",
      exp_col_timecodes: "Timecodes",
      exp_col_summary: "Summary",
      exp_col_timestamp: "Time",
      exp_col_video_id: "Video ID",
      exp_col_channel_id: "Channel ID",
      exp_col_views: "Views & date",
      exp_col_thumb: "Thumbnail",
      exp_opt_header: "Header",
      exp_opt_numbered: "Numbering",
      exp_opt_pretty_json: "Pretty JSON",
      exp_label_preview: "Preview:",
      exp_btn_copy: "Copy",
      exp_btn_download: "Download",
      exp_btn_close: "Close",
      msg_exp_copied: "Copied",
      groups_label: "Groups:",
      groups_add: "New group",
      groups_all: "All groups",
      groups_default: "General"
    }
  };

  function createDefaultStorage() {
    return {
      filterData: {
        javascript: defaultJSFunction,
        videoId: ['// Add your video ID filters below', ''],
        channelId: ['// Add your channel ID filters below', ''],
        channelName: ['// Add your channel name filters below', ''],
        comment: ['// Add your comment filters below', ''],
        title: ['// Add your video title filters below', ''],
        subtitle: ['// Add your subtitle filters below', ''],
        vidLength: [null, null],
      },
      options: {
        trending: false,
        mixes: false,
        shorts: false,
        movies: false,
        suggestions_only: false,
        autoplay: false,
        enable_javascript: false,
        block_message: '',
        block_feedback: false,
        disable_db_normalize: false,
        disable_you_there: false,
        disable_on_history: false,
        debug_mode: false,
        ai_summary: false,
        block_ai_labeled: true,
        sub_check_enabled: true,
        pause_shorts_on_sub_match: true,
        save_history: true,
        vidLength_type: 'allow',
        percent_watched_hide: null,
      },
      uiPass: '',
      uiTheme: 'dark',
      uiAccent: '#ef4444',
      uiLang: 'ru',
      ruleGroups: [],
      ruleGroupMap: {},
    };
  }

  function normalizeConfig(raw) {
    const def = createDefaultStorage();
    if (!raw || typeof raw !== 'object') return def;

    const src = (raw.storageData && typeof raw.storageData === 'object') ? raw.storageData : raw;
    const rawFilter = (src.filterData && typeof src.filterData === 'object') ? src.filterData : {};
    const rawOpts = (src.options && typeof src.options === 'object') ? src.options : {};

    const normArray = (val, fallback) => {
      if (Array.isArray(val)) return val.map(v => (v === null || v === undefined) ? '' : String(v));
      if (typeof val === 'string') return val.replace(/\r\n/g, '\n').split('\n').map(x => x.trim());
      return fallback;
    };

    let vidLength = [null, null];
    if (Array.isArray(rawFilter.vidLength)) {
      const v0 = parseInt(rawFilter.vidLength[0], 10);
      const v1 = parseInt(rawFilter.vidLength[1], 10);
      vidLength = [Number.isFinite(v0) ? v0 : null, Number.isFinite(v1) ? v1 : null];
    }

    let pctHide = null;
    const rawPct = rawOpts.percent_watched_hide !== undefined ? rawOpts.percent_watched_hide : rawFilter.percentWatchedHide;
    if (rawPct !== null && rawPct !== undefined && rawPct !== '') {
      const parsedPct = parseInt(rawPct, 10);
      if (Number.isFinite(parsedPct)) pctHide = parsedPct;
    }

    return {
      filterData: {
        ...rawFilter,
        videoId: normArray(rawFilter.videoId, def.filterData.videoId),
        channelId: normArray(rawFilter.channelId, def.filterData.channelId),
        channelName: normArray(rawFilter.channelName, def.filterData.channelName),
        comment: normArray(rawFilter.comment, def.filterData.comment),
        title: normArray(rawFilter.title, def.filterData.title),
        subtitle: normArray(rawFilter.subtitle, def.filterData.subtitle),
        vidLength: vidLength,
        javascript: typeof rawFilter.javascript === 'string' ? rawFilter.javascript : def.filterData.javascript,
      },
      options: {
        ...def.options,
        ...rawOpts,
        trending: !!rawOpts.trending,
        mixes: !!rawOpts.mixes,
        shorts: !!rawOpts.shorts,
        movies: !!rawOpts.movies,
        suggestions_only: !!rawOpts.suggestions_only,
        autoplay: !!rawOpts.autoplay,
        enable_javascript: !!rawOpts.enable_javascript,
        block_message: typeof rawOpts.block_message === 'string' ? rawOpts.block_message : '',
        block_feedback: !!rawOpts.block_feedback,
        disable_db_normalize: !!rawOpts.disable_db_normalize,
        disable_you_there: !!rawOpts.disable_you_there,
        disable_on_history: !!rawOpts.disable_on_history,
        debug_mode: !!rawOpts.debug_mode,
        ai_summary: !!rawOpts.ai_summary,
        block_ai_labeled: rawOpts.block_ai_labeled !== undefined ? !!rawOpts.block_ai_labeled : true,
        sub_check_enabled: rawOpts.sub_check_enabled !== undefined ? !!rawOpts.sub_check_enabled : true,
        pause_shorts_on_sub_match: rawOpts.pause_shorts_on_sub_match !== undefined ? !!rawOpts.pause_shorts_on_sub_match : true,
        save_history: rawOpts.save_history !== undefined ? !!rawOpts.save_history : true,
        vidLength_type: rawOpts.vidLength_type === 'block' ? 'block' : 'allow',
        percent_watched_hide: pctHide,
      },
      uiPass: typeof src.uiPass === 'string' ? src.uiPass : '',
      uiTheme: (src.uiTheme === 'light' || src.uiTheme === 'dark') ? src.uiTheme : 'dark',
      uiAccent: (typeof src.uiAccent === 'string' && /^#[0-9a-fA-F]{6}$/.test(src.uiAccent)) ? src.uiAccent : '#ef4444',
      uiLang: (src.uiLang === 'en' || src.uiLang === 'ru') ? src.uiLang : 'ru',
      ruleGroups: Array.isArray(src.ruleGroups) ? src.ruleGroups : [],
      ruleGroupMap: (src.ruleGroupMap && typeof src.ruleGroupMap === 'object') ? src.ruleGroupMap : {},
    };
  }

  const jsEditors = {};
  let isLoggedIn = false;
  let storageData = createDefaultStorage();
  let currentMainView = 'settings';
  let currentHistSubTab = 'videos';
  let currentVidTypeFilter = 'all';
  let currentSubTypeFilter = 'all';
  let currentCmtTypeFilter = 'all';
  let triggerHistoryData = { videos: [], subtitles: [], comments: [] };

  const textAreas = ['title', 'channelName', 'channelId', 'videoId', 'comment', 'subtitle'];
  let activeRuleGroupId = 'default';

  function makeEmptyGroupFilterData() {
    const obj = {};
    textAreas.forEach((k) => { obj[k] = []; });
    return obj;
  }

  function ensureRuleGroups(cfg) {
    if (!Array.isArray(cfg.ruleGroups) || cfg.ruleGroups.length === 0) {
      const fd = makeEmptyGroupFilterData();
      textAreas.forEach((k) => {
        fd[k] = Array.isArray(cfg.filterData[k]) ? [...cfg.filterData[k]] : [];
      });
      cfg.ruleGroups = [{
        id: 'default',
        name: (cfg.uiLang === 'en') ? 'General' : 'Общие',
        enabled: true,
        filterData: fd
      }];
    } else {
      cfg.ruleGroups = cfg.ruleGroups.map((g, idx) => {
        const fd = makeEmptyGroupFilterData();
        textAreas.forEach((k) => {
          fd[k] = Array.isArray(g && g.filterData && g.filterData[k]) ? [...g.filterData[k]] : [];
        });
        return {
          id: (g && g.id) ? String(g.id) : ('grp_' + idx),
          name: (g && g.name) ? String(g.name) : ('Группа ' + (idx + 1)),
          enabled: g && g.enabled !== undefined ? !!g.enabled : true,
          filterData: fd
        };
      });
    }
    if (!cfg.ruleGroups.some(g => g.id === activeRuleGroupId)) {
      activeRuleGroupId = cfg.ruleGroups[0].id;
    }
    return cfg.ruleGroups;
  }

  function getActiveRuleGroup() {
    const groups = ensureRuleGroups(storageData);
    return groups.find(g => g.id === activeRuleGroupId) || groups[0];
  }

  function flushActiveGroupFromEditors() {
    const grp = getActiveRuleGroup();
    if (!grp) return;
    textAreas.forEach((v) => {
      if (jsEditors[v]) {
        grp.filterData[v] = multilineToArray(jsEditors[v].getValue());
      }
    });
  }

  function loadActiveGroupIntoEditors() {
    const grp = getActiveRuleGroup();
    if (!grp) return;
    textAreas.forEach((v) => {
      if (jsEditors[v]) {
        const arr = Array.isArray(grp.filterData[v]) ? grp.filterData[v] : [];
        jsEditors[v].setValue(arr.join('\n'));
      }
    });
    setTimeout(() => Object.values(jsEditors).forEach((ed) => ed && ed.refresh()), 10);
  }

  function compileRuleGroupsIntoFilterData() {
    const groups = ensureRuleGroups(storageData);
    const merged = makeEmptyGroupFilterData();
    const groupMap = {};

    groups.forEach((g) => {
      if (!g.enabled) return;
      textAreas.forEach((k) => {
        const lines = Array.isArray(g.filterData[k]) ? g.filterData[k] : [];
        lines.forEach((line) => {
          const clean = String(line || '').trim();
          merged[k].push(line);
          if (clean && !clean.startsWith('//')) {
            if (!groupMap[clean]) groupMap[clean] = g.name;
          }
        });
      });
    });

    textAreas.forEach((k) => {
      storageData.filterData[k] = merged[k];
    });
    storageData.ruleGroupMap = groupMap;
  }

  function refreshHistoryGroupSelect() {
    const sel = $('hist_vid_group_filter');
    if (!sel) return;
    const prev = sel.value || 'all';
    const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
    const names = new Set();
    ensureRuleGroups(storageData).forEach((g) => { if (g.name) names.add(g.name); });
    (triggerHistoryData.videos || []).forEach((it) => { if (it.groupName) names.add(it.groupName); });

    sel.innerHTML = `<option value="all">${escapeHtml(dict.groups_all || 'Все группы')}</option>`;
    Array.from(names).forEach((name) => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      sel.appendChild(opt);
    });
    if (prev === 'all' || names.has(prev)) sel.value = prev;
    if (typeof syncAllM3Selects === 'function') syncAllM3Selects();
  }

  function renderRuleGroupsBar() {
    const list = $('bt-groups-list');
    if (!list) return;
    const groups = ensureRuleGroups(storageData);
    list.innerHTML = '';

    groups.forEach((g) => {
      const chip = document.createElement('div');
      chip.className = 'bt-group-chip' + (g.id === activeRuleGroupId ? ' active' : '') + (!g.enabled ? ' disabled-group' : '');

      const nameSpan = document.createElement('span');
      nameSpan.textContent = g.name;
      chip.appendChild(nameSpan);

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'bt-group-chip-btn';
      toggleBtn.title = g.enabled ? 'Отключить группу' : 'Включить группу';
      toggleBtn.innerHTML = `<i>${g.enabled ? 'visibility' : 'visibility_off'}</i>`;
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        g.enabled = !g.enabled;
        renderRuleGroupsBar();
        $('save_btn').classList.remove('disabled-btn');
      });
      chip.appendChild(toggleBtn);

      if (g.id !== 'default') {
        const renameBtn = document.createElement('button');
        renameBtn.type = 'button';
        renameBtn.className = 'bt-group-chip-btn';
        renameBtn.title = 'Переименовать';
        renameBtn.innerHTML = '<i>edit</i>';
        renameBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const next = prompt('Название группы правил', g.name);
          if (next && next.trim()) {
            g.name = next.trim();
            renderRuleGroupsBar();
            refreshHistoryGroupSelect();
            $('save_btn').classList.remove('disabled-btn');
          }
        });
        chip.appendChild(renameBtn);

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'bt-group-chip-btn';
        delBtn.title = 'Удалить группу';
        delBtn.innerHTML = '<i>close</i>';
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!confirm(`Удалить группу «${g.name}»?`)) return;
          storageData.ruleGroups = storageData.ruleGroups.filter(x => x.id !== g.id);
          if (activeRuleGroupId === g.id) {
            activeRuleGroupId = storageData.ruleGroups[0]?.id || 'default';
            loadActiveGroupIntoEditors();
          }
          renderRuleGroupsBar();
          refreshHistoryGroupSelect();
          $('save_btn').classList.remove('disabled-btn');
        });
        chip.appendChild(delBtn);
      }

      chip.addEventListener('click', () => {
        if (activeRuleGroupId === g.id) return;
        flushActiveGroupFromEditors();
        activeRuleGroupId = g.id;
        loadActiveGroupIntoEditors();
        renderRuleGroupsBar();
      });

      list.appendChild(chip);
    });
  }

  function hexToRgba(hex, alpha) {
    const clean = (hex || '#ef4444').replace('#', '');
    if (clean.length !== 6) return `rgba(239, 68, 68, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function cacheCurrentBeerTheme(mode) {
    try {
      if (mode) localStorage.setItem('bt_cached_theme_mode', mode);
      const css = (document.body && document.body.style && document.body.style.cssText) || '';
      if (css && css.includes('--primary')) {
        localStorage.setItem('bt_cached_theme_css', css);
        document.documentElement.style.cssText = css;
      }
    } catch (e) {}
  }

  function callBeerUi(cmd, val, modeForCache) {
    const run = () => {
      if (typeof window.ui === 'function') {
        try {
          const res = window.ui(cmd, val);
          if (res && typeof res.then === 'function') {
            res.then(() => cacheCurrentBeerTheme(modeForCache));
          } else {
            setTimeout(() => cacheCurrentBeerTheme(modeForCache), 30);
          }
        } catch (e) {}
      }
    };
    if (typeof window.ui === 'function') run();
    else setTimeout(run, 40);
  }

  function flashGlobalProgress(ms = 420) {
    const bar = $('global-progress');
    if (!bar) return;
    bar.style.display = 'block';
    clearTimeout(bar._hideTimer);
    bar._hideTimer = setTimeout(() => { bar.style.display = 'none'; }, ms);
  }

  function applyAccentColor(accent, theme) {
    const validAccent = (typeof accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(accent)) ? accent.toLowerCase() : '#ef4444';
    const currentTheme = theme || storageData.uiTheme || 'dark';
    document.body.classList.toggle('dark', currentTheme === 'dark');
    document.body.classList.toggle('light', currentTheme === 'light');
    try { localStorage.setItem('bt_cached_theme_mode', currentTheme); } catch (e) {}
    callBeerUi('mode', currentTheme, currentTheme);
    callBeerUi('theme', validAccent, currentTheme);

    const customInput = $('ui_accent_custom');
    if (customInput) customInput.value = validAccent;

    document.querySelectorAll('.md3-swatch').forEach((btn) => {
      const swatchColor = (btn.getAttribute('data-color') || '').toLowerCase();
      btn.classList.toggle('active', swatchColor === validAccent);
    });
  }

  function applyLanguage(lang) {
    const validLang = lang === 'en' ? 'en' : 'ru';
    const dict = I18N[validLang];
    document.documentElement.setAttribute('lang', validLang);
    document.title = dict.page_title;

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      if (dict[key]) el.setAttribute('title', dict[key]);
    });

    if ($('vidLength_0')) $('vidLength_0').placeholder = dict.placeholder_min;
    if ($('vidLength_1')) $('vidLength_1').placeholder = dict.placeholder_max;
    if ($('hist_vid_search')) $('hist_vid_search').placeholder = dict.hist_search_placeholder;
    if ($('hist_sub_search')) $('hist_sub_search').placeholder = dict.hist_search_placeholder;
    if ($('hist_cmt_search')) $('hist_cmt_search').placeholder = dict.hist_search_placeholder;
    renderHistoryViews();
    if (typeof syncAllM3Selects === 'function') syncAllM3Selects();
  }

  function detectColorScheme() {
    let theme = "dark";

    if (storageData.uiTheme) {
      theme = storageData.uiTheme;
    } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) {
      theme = "light";
    }

    storageData.uiTheme = theme;
    document.documentElement.setAttribute("data-theme", theme);

    document.querySelectorAll(".CodeMirror").forEach((area) => {
      if (theme === "dark") {
        area.classList.add('cm-darktheme');
      } else {
        area.classList.remove('cm-darktheme');
      }
    });

    applyAccentColor(storageData.uiAccent || '#ef4444', theme);
    applyLanguage(storageData.uiLang || 'ru');
  }

  function switchMainView(viewName, updateHash = true) {
    if (viewName === 'history') {
      currentMainView = 'history';
    } else if (viewName === 'params') {
      currentMainView = 'params';
    } else {
      currentMainView = 'filters';
    }

    const navFilters = $('nav-btn-settings');
    const navParams = $('nav-btn-params');
    const navHistory = $('nav-btn-history');
    if (navFilters) navFilters.classList.toggle('active', currentMainView === 'filters');
    if (navParams) navParams.classList.toggle('active', currentMainView === 'params');
    if (navHistory) navHistory.classList.toggle('active', currentMainView === 'history');

    document.querySelectorAll('[data-view-mirror]').forEach((el) => {
      el.classList.toggle('active', el.getAttribute('data-view-mirror') === currentMainView);
    });

    const titleEl = $('current-view-title');
    if (titleEl) {
      const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
      const key = currentMainView === 'history' ? 'nav_history' : (currentMainView === 'params' ? 'nav_params' : 'nav_filters');
      titleEl.setAttribute('data-i18n', key);
      if (dict[key]) titleEl.textContent = dict[key];
    }

    if (updateHash) {
      if (currentMainView === 'history') {
        window.history.replaceState(null, '', '#history');
      } else if (currentMainView === 'params') {
        window.history.replaceState(null, '', '#params');
      } else {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }

    if (!isLoggedIn) return;

    const optionsEl = $('options');
    const filtersPanel = $('panel-filters');
    const paramsPanel = $('panel-params');
    const historyEl = $('history-view');
    const configActions = $('topbar-config-actions');

    if (currentMainView === 'history') {
      if (optionsEl) optionsEl.style.display = 'none';
      if (historyEl) historyEl.style.display = 'block';
      if (configActions) configActions.style.display = 'none';
      loadAndRenderHistory();
    } else {
      if (historyEl) historyEl.style.display = 'none';
      if (optionsEl) optionsEl.style.display = 'block';
      if (configActions) configActions.style.display = 'flex';
      if (filtersPanel) filtersPanel.style.display = currentMainView === 'filters' ? 'block' : 'none';
      if (paramsPanel) paramsPanel.style.display = currentMainView === 'params' ? 'block' : 'none';
      if (currentMainView === 'filters') {
        setTimeout(() => Object.values(jsEditors).forEach((v) => v.refresh()), 10);
      }
    }
  }

  function loadData() {
    const hashWantsHistory = window.location.hash === '#history';
    chrome.storage.local.get(['storageData', 'triggerHistory', 'activeUiView', 'activeUiViewTs'], (data) => {
      if (data && data.storageData) {
        storageData = normalizeConfig(data.storageData);
      } else {
        storageData = createDefaultStorage();
      }
      if (data && data.triggerHistory) {
        triggerHistoryData = {
          videos: Array.isArray(data.triggerHistory.videos) ? data.triggerHistory.videos : [],
          subtitles: Array.isArray(data.triggerHistory.subtitles) ? data.triggerHistory.subtitles : [],
          comments: Array.isArray(data.triggerHistory.comments) ? data.triggerHistory.comments : []
        };
      }

      const hashWantsParams = window.location.hash === '#params';
      let initialView = hashWantsHistory ? 'history' : (hashWantsParams ? 'params' : 'filters');
      if (data && data.activeUiView && data.activeUiViewTs && (Date.now() - data.activeUiViewTs < 15000)) {
        initialView = data.activeUiView === 'history' ? 'history' : 'settings';
        chrome.storage.local.remove(['activeUiView', 'activeUiViewTs']);
      }

      currentMainView = initialView;
      detectColorScheme();
      checkForLogin();
    });
  }

  function saveData(label = undefined, customMsg = undefined) {
    if (!isLoggedIn) return;
    storageData = normalizeConfig(storageData);
    chrome.storage.local.set({ storageData }, () => {
      if (label !== undefined) {
        const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
        setLabel(label, customMsg || dict.msg_saved);
      }
    });
  }

  function saveForm(customMsg = undefined) {
    flushActiveGroupFromEditors();
    compileRuleGroupsIntoFilterData();
    refreshHistoryGroupSelect();

    const vidLenMin = parseInt($('vidLength_0').value, 10);
    const vidLenMax = parseInt($('vidLength_1').value, 10);

    storageData.filterData.vidLength = [
      Number.isFinite(vidLenMin) ? vidLenMin : null,
      Number.isFinite(vidLenMax) ? vidLenMax : null
    ];
    storageData.filterData.javascript = jsEditors['javascript'].getValue();

    storageData.uiTheme = $('ui_theme').value;
    storageData.uiLang = $('ui_lang') ? $('ui_lang').value : 'ru';
    storageData.uiAccent = $('ui_accent_custom') ? $('ui_accent_custom').value : '#ef4444';
    storageData.uiPass = $('pass_save').value;

    storageData.options.save_history = $('history_live_toggle') ? $('history_live_toggle').checked : (storageData.options.save_history !== false);
    storageData.options.disable_comments = $('disable_comments') ? $('disable_comments').checked : false;
    storageData.options.debug_mode = $('debug_mode').checked;
    storageData.options.ai_summary = $('disable_ai_summary').checked;
    storageData.options.block_ai_labeled = $('block_ai_labeled') ? $('block_ai_labeled').checked : true;
    storageData.options.trending = $('disable_trending').checked;
    storageData.options.shorts = $('disable_shorts').checked;
    storageData.options.movies = $('disable_movies').checked;
    storageData.options.mixes = $('disable_mixes').checked;
    storageData.options.autoplay = $('autoplay').checked;
    storageData.options.suggestions_only = $('suggestions_only').checked;
    storageData.options.disable_db_normalize = $('disable_db_normalize').checked;
    storageData.options.disable_on_history = $('disable_on_history').checked;
    storageData.options.disable_you_there = $('disable_you_there').checked;
    storageData.options.block_feedback = $('block_feedback').checked;
    storageData.options.enable_javascript = $('enable_javascript').checked;
    storageData.options.sub_check_enabled = $('sub_check_enabled') ? $('sub_check_enabled').checked : true;
    storageData.options.pause_shorts_on_sub_match = $('pause_shorts_on_sub_match') ? $('pause_shorts_on_sub_match').checked : true;
    storageData.options.block_message = $('block_message').value;
    storageData.options.vidLength_type = $('vidLength_type').value;

    const pctVal = parseInt($('percent_watched_hide').value, 10);
    storageData.options.percent_watched_hide = Number.isFinite(pctVal) ? pctVal : null;

    saveData('status_save', customMsg);
    detectColorScheme();
    $('save_btn').classList.add('disabled-btn');
    if (typeof syncAllM3Selects === 'function') syncAllM3Selects();
  }

  function loginForm() {
    const savedPass = storageData.uiPass;
    if (savedPass && savedPass === $('pass_login').value) {
      isLoggedIn = true;
      unlockPage();
    } else {
      const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
      setLabel('status_login', dict.login_error);
    }
  }

  function unlockPage() {
    populateForms();
    $('login').setAttribute('style', 'display: none');
    switchMainView(currentMainView, true);
  }

  function checkForLogin() {
    if (has.call(storageData, 'uiPass') && storageData.uiPass !== '') {
      $('login').setAttribute('style', '');
    } else {
      isLoggedIn = true;
      unlockPage();
    }
  }

  function populateForms(obj = undefined) {
    const source = obj ? normalizeConfig(obj) : normalizeConfig(storageData);
    if (obj) {
      storageData = source;
    }

    storageData = source;
    ensureRuleGroups(storageData);
    renderRuleGroupsBar();
    loadActiveGroupIntoEditors();
    refreshHistoryGroupSelect();

    const vidLength = get('filterData.vidLength', [null, null], source);
    $('vidLength_0').value = (vidLength && Number.isFinite(vidLength[0])) ? vidLength[0] : '';
    $('vidLength_1').value = (vidLength && Number.isFinite(vidLength[1])) ? vidLength[1] : '';
    $('vidLength_type').value = get('options.vidLength_type', 'allow', source);

    $('ui_theme').value = get('uiTheme', 'dark', source);
    if ($('ui_lang')) $('ui_lang').value = get('uiLang', 'ru', source);
    if ($('ui_accent_custom')) $('ui_accent_custom').value = get('uiAccent', '#ef4444', source);

    $('pass_save').value = get('uiPass', '', source);
    const saveHistVal = !!get('options.save_history', true, source);
    if ($('history_live_toggle')) $('history_live_toggle').checked = saveHistVal;
    if ($('disable_comments')) $('disable_comments').checked = !!get('options.disable_comments', false, source);

    $('debug_mode').checked = !!get('options.debug_mode', false, source);
    $('disable_ai_summary').checked = !!get('options.ai_summary', false, source);
    if ($('block_ai_labeled')) $('block_ai_labeled').checked = !!get('options.block_ai_labeled', true, source);
    $('disable_trending').checked = !!get('options.trending', false, source);
    $('disable_shorts').checked = !!get('options.shorts', false, source);
    $('disable_movies').checked = !!get('options.movies', false, source);
    $('disable_mixes').checked = !!get('options.mixes', false, source);
    $('autoplay').checked = !!get('options.autoplay', false, source);
    $('disable_db_normalize').checked = !!get('options.disable_db_normalize', false, source);
    $('disable_on_history').checked = !!get('options.disable_on_history', false, source);
    $('disable_you_there').checked = !!get('options.disable_you_there', false, source);
    $('suggestions_only').checked = !!get('options.suggestions_only', false, source);
    $('block_feedback').checked = !!get('options.block_feedback', false, source);
    $('enable_javascript').checked = !!get('options.enable_javascript', false, source);
    if ($('sub_check_enabled')) $('sub_check_enabled').checked = !!get('options.sub_check_enabled', true, source);
    if ($('pause_shorts_on_sub_match')) $('pause_shorts_on_sub_match').checked = !!get('options.pause_shorts_on_sub_match', true, source);

    $('block_message').value = get('options.block_message', '', source);
    const pct = get('options.percent_watched_hide', null, source);
    $('percent_watched_hide').value = Number.isFinite(pct) ? pct : '';

    const jsContent = get('filterData.javascript', defaultJSFunction, source);
    jsEditors['javascript'].setValue(jsContent);

    if ($('enable_javascript').checked) {
      $('advanced_tab').style.removeProperty("display");
    } else {
      $('advanced_tab').style.display = "none";
    }

    detectColorScheme();
    setTimeout(() => Object.values(jsEditors).forEach((v) => v.refresh()), 10);
    $('save_btn').classList.add('disabled-btn');
    if (typeof syncAllM3Selects === 'function') syncAllM3Selects();
  }

  function $(id) {
    return document.getElementById(id);
  }

  function multilineToArray(text) {
    return text.replace(/\r\n/g, '\n').split('\n').map(x => x.trim());
  }

  function get(path, def = undefined, obj = undefined) {
    const paths = (path instanceof Array) ? path : path.split('.');
    let nextObj = obj || storageData;

    const exist = paths.every((v) => {
      if (nextObj instanceof Array) {
        const found = nextObj.find(o => has.call(o, v));
        if (found === undefined) return false;
        nextObj = found[v];
      } else {
        if (!nextObj || !has.call(nextObj, v)) return false;
        nextObj = nextObj[v];
      }
      return true;
    });

    return exist ? nextObj : def;
  }

  function setLabel(label, text) {
    const status = $(label);
    if (!status) return;
    status.textContent = text;
    status.classList.add('active');
    if (label === 'status_save') flashGlobalProgress(350);
    clearTimeout(status._hideTimer);
    status._hideTimer = setTimeout(() => {
      status.classList.remove('active');
      status.textContent = '';
    }, 2400);
  }

  function saveFile(data, fileName) {
    const a = document.createElement('a');
    const cleanExport = normalizeConfig(data);
    const blob = new Blob([JSON.stringify(cleanExport)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    setTimeout(() => {
      a.href = url;
      a.download = fileName;
      const event = new MouseEvent('click');
      a.dispatchEvent(event);
    }, 0);
  }

  function importOptions(evt) {
    const files = evt.target.files;
    if (!files || !files[0]) return;
    const f = files[0];
    const reader = new FileReader();

    reader.onload = function (e) {
      try {
        const rawJson = JSON.parse(e.target.result);
        const unwrapped = (rawJson && rawJson.storageData && typeof rawJson.storageData === 'object') ? rawJson.storageData : rawJson;
        if (!unwrapped || typeof unwrapped !== 'object' || (!unwrapped.filterData && !unwrapped.options)) {
          throw new Error('Invalid structure');
        }
        const normalized = normalizeConfig(unwrapped);
        if (!unwrapped.uiAccent && storageData.uiAccent) {
          normalized.uiAccent = storageData.uiAccent;
        }
        if (!unwrapped.uiLang && storageData.uiLang) {
          normalized.uiLang = storageData.uiLang;
        }
        populateForms(normalized);
        const dict = I18N[normalized.uiLang === 'en' ? 'en' : 'ru'];
        saveForm(dict.msg_imported);
      } catch (ex) {
        const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
        alert(dict.msg_invalid_backup);
      } finally {
        evt.target.value = '';
      }
    };
    reader.readAsText(f);
  }

  function cmResizer(cm, resizer) {
    const MIN_HEIGHT = 240;

    function heightOf(element) {
      return parseInt(window.getComputedStyle(element).height.replace(/px$/, ""), 10);
    }

    function onDrag(e) {
      cm.display.scroller.style.maxHeight = "100%";
      cm.setSize(null, Math.max(MIN_HEIGHT, (cm.start_h + e.y - cm.start_y)) + "px");
    }

    function onRelease() {
      document.body.removeEventListener("mousemove", onDrag);
      window.removeEventListener("mouseup", onRelease);
    }

    resizer.addEventListener("mousedown", function (e) {
      cm.start_y = e.y;
      cm.start_h = heightOf(cm.display.wrapper);

      document.body.addEventListener("mousemove", onDrag);
      window.addEventListener("mouseup", onRelease);
    });
  }

  textAreas.concat('javascript').forEach((v) => {
    jsEditors[v] = CodeMirror.fromTextArea($(v), {
      mode: v === 'javascript' ? 'javascript' : 'blocktube',
      matchBrackets: true,
      autoCloseBrackets: true,
      lineNumbers: true,
      styleActiveLine: true,
      lineWrapping: true,
      extraKeys: {
        F11: function (cm) {
          if (cm.getOption("fullScreen")) {
            cm.display.scroller.style.maxHeight = cm.start_h || "260px";
          } else {
            cm.display.scroller.style.maxHeight = "100%";
          }
          cm.setOption("fullScreen", !cm.getOption("fullScreen"));
        },
        Esc: function (cm) {
          if (cm.getOption("fullScreen")) {
            cm.display.scroller.style.maxHeight = cm.start_h || "260px";
            cm.setOption("fullScreen", false);
          }
        }
      }
    });
    cmResizer(jsEditors[v], $(v + '_resizer'));
    jsEditors[v].on("change", () => {
      $('options').dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatTimestamp(ts) {
    if (!ts) return '';
    try {
      const d = new Date(ts);
      const locale = storageData.uiLang === 'en' ? 'en-US' : 'ru-RU';
      return new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }).format(d);
    } catch (e) {
      return '';
    }
  }

  function getRuleTypeLabel(ruleType) {
    const isEn = storageData.uiLang === 'en';
    const mapRu = {
      title: 'Название видео',
      channelName: 'Имя канала',
      videoId: 'ID видео',
      channelId: 'ID канала',
      aiLabeled: 'Метка ИИ',
      vidLength: 'Длительность',
      percentWatched: 'Просмотрено',
      javascript: 'JS-фильтр',
      shorts: 'Shorts',
      movies: 'Фильмы',
      mixes: 'Авто-плейлист',
      contextMenu: 'Контекстное меню',
      subtitle: 'Субтитры',
      comment: 'Комментарий'
    };
    const mapEn = {
      title: 'Video title',
      channelName: 'Channel name',
      videoId: 'Video ID',
      channelId: 'Channel ID',
      aiLabeled: 'AI label',
      vidLength: 'Duration',
      percentWatched: 'Watched',
      javascript: 'JS Filter',
      shorts: 'Shorts',
      movies: 'Movies',
      mixes: 'Mixes',
      contextMenu: 'Context menu',
      subtitle: 'Subtitles',
      comment: 'Comment'
    };
    const dict = isEn ? mapEn : mapRu;
    return dict[ruleType] || ruleType || dict.title;
  }

  function buildVideoHref(videoId, isShort, seconds = null) {
    if (!videoId) return '';
    if (isShort && seconds === null) {
      return `https://www.youtube.com/shorts/${encodeURIComponent(videoId)}`;
    }
    const base = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    if (seconds !== null && Number.isFinite(Number(seconds)) && Number(seconds) > 0) {
      return `${base}&t=${Math.floor(Number(seconds))}s`;
    }
    return base;
  }

  function buildChannelHref(channelId, channelName) {
    const cid = String(channelId || '').trim();
    if (cid.startsWith('UC')) {
      return `https://www.youtube.com/channel/${encodeURIComponent(cid)}`;
    }
    if (cid.startsWith('@')) {
      return `https://www.youtube.com/${cid}`;
    }
    const cname = String(channelName || '').trim();
    if (cname.startsWith('@')) {
      return `https://www.youtube.com/${cname}`;
    }
    return '';
  }

  function highlightQuoteHtml(quoteText, matchedWord) {
    const safeQuote = escapeHtml(quoteText);
    if (!matchedWord) return safeQuote;
    try {
      const safeWord = escapeHtml(matchedWord);
      const escaped = safeWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(${escaped})`, 'gi');
      return safeQuote.replace(re, '<mark>$1</mark>');
    } catch (e) {
      return safeQuote;
    }
  }

  function sortHistoryItems(items, sortMode) {
    const arr = [...items];
    switch (sortMode) {
      case 'oldest':
        return arr.sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
      case 'shorts_first':
        return arr.sort((a, b) => {
          if (!!a.isShort !== !!b.isShort) return a.isShort ? -1 : 1;
          return (b.timestamp || 0) - (a.timestamp || 0);
        });
      case 'videos_first':
        return arr.sort((a, b) => {
          if (!!a.isShort !== !!b.isShort) return a.isShort ? 1 : -1;
          return (b.timestamp || 0) - (a.timestamp || 0);
        });
      case 'newest':
      default:
        return arr.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    }
  }

  const selectedHistoryIds = {
    videos: new Set(),
    subtitles: new Set(),
    comments: new Set()
  };
  let singleExportContext = null;

  const selectedRuleFilters = new Set();

  function updateRuleFilterButtonLabel() {
    const labelEl = $('hist_vid_rule_btn_label');
    const btnEl = $('hist_vid_rule_btn');
    if (!labelEl) return;
    const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
    const totalOptions = $('hist_vid_rule_options')
      ? $('hist_vid_rule_options').querySelectorAll('input[type="checkbox"]').length
      : 0;

    if (selectedRuleFilters.size === 0 || (totalOptions > 0 && selectedRuleFilters.size === totalOptions)) {
      labelEl.textContent = dict.hist_rule_all;
      if (btnEl) btnEl.classList.remove('has-filter');
    } else if (selectedRuleFilters.size === 1) {
      const only = Array.from(selectedRuleFilters)[0];
      labelEl.textContent = getRuleTypeLabel(only);
      if (btnEl) btnEl.classList.add('has-filter');
    } else {
      labelEl.textContent = `${dict.hist_rules_count || 'Правила'}: ${selectedRuleFilters.size}`;
      if (btnEl) btnEl.classList.add('has-filter');
    }
  }

  function looksLikeViewsOrTimeUi(str) {
    if (!str) return false;
    const t = String(str).trim().toLowerCase();
    return (
      /(просмотр|views?|watching|зрител|назад|\bago\b|streamed|трансляц|прямой эфир|live now)/i.test(t) ||
      /^\d[\d\s.,]*(?:тыс|млн|млрд|k|m|b)\.?$/i.test(t)
    );
  }

  function resolvePublishedDateUi(rawStr, refTs) {
    const s = String(rawStr || '').trim();
    if (!s) return '';
    if (/^~?\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[3]}.${iso[2]}.${iso[1]}`;

    const base = new Date(refTs || Date.now());
    const lower = s.toLowerCase();
    const numMatch = lower.match(/(\d+)/);
    const n = numMatch ? parseInt(numMatch[1], 10) : 1;
    let matched = false;

    if (/(секунд|сек\.?|\bsec(?:ond)?s?\b)/i.test(lower)) {
      base.setSeconds(base.getSeconds() - n); matched = true;
    } else if (/(минут|мин\.?|\bmin(?:ute)?s?\b)/i.test(lower)) {
      base.setMinutes(base.getMinutes() - n); matched = true;
    } else if (/(час|ч\.?|\bhours?\b|\bhr?s?\b)/i.test(lower)) {
      base.setHours(base.getHours() - n); matched = true;
    } else if (/(дн|ден|суток|\bdays?\b)/i.test(lower)) {
      base.setDate(base.getDate() - n); matched = true;
    } else if (/(недел|\bweeks?\b)/i.test(lower)) {
      base.setDate(base.getDate() - n * 7); matched = true;
    } else if (/(мес|\bmonths?\b)/i.test(lower)) {
      base.setMonth(base.getMonth() - n); matched = true;
    } else if (/(год|лет|\byears?\b)/i.test(lower)) {
      base.setFullYear(base.getFullYear() - n); matched = true;
    }

    if (matched && /(назад|\bago\b|streamed|трансляц)/i.test(lower)) {
      const dd = String(base.getDate()).padStart(2, '0');
      const mm = String(base.getMonth() + 1).padStart(2, '0');
      const yyyy = base.getFullYear();
      return `~${dd}.${mm}.${yyyy}`;
    }
    return s;
  }

  function renderCollapsibleRuleChip(ruleStr, dict) {
    const clean = String(ruleStr || '').trim();
    if (!clean) return '';
    const COLLAPSE_THRESHOLD = 62;
    if (clean.length <= COLLAPSE_THRESHOLD) {
      return `<span class="chip small round border"><span>${escapeHtml(dict.hist_label_rule)}</span> <code class="bt-rule-code md3-rule-short">${escapeHtml(clean)}</code></span>`;
    }
    const suffix = clean.endsWith('/i') ? '/i' : (clean.endsWith('/') ? '/' : '');
    const preview = clean.slice(0, 46) + '…' + suffix;
    return `
      <span class="chip small round border md3-rule-collapsible" data-expanded="false">
        <span>${escapeHtml(dict.hist_label_rule)}</span>
        <code class="bt-rule-code md3-rule-short">${escapeHtml(preview)}</code>
        <code class="bt-rule-code md3-rule-full" style="display:none">${escapeHtml(clean)}</code>
        <button type="button" class="transparent link small" data-action="toggle-rule">${escapeHtml(dict.hist_rule_expand)}</button>
      </span>
    `;
  }

  function getFilteredVideoHistoryItems() {
    const sortMode = $('hist_vid_sort') ? $('hist_vid_sort').value : 'newest';
    const searchQuery = ($('hist_vid_search') ? $('hist_vid_search').value : '').trim().toLowerCase();
    const rawVideos = Array.isArray(triggerHistoryData.videos) ? triggerHistoryData.videos : [];
    const totalOptions = $('hist_vid_rule_options')
      ? $('hist_vid_rule_options').querySelectorAll('input[type="checkbox"]').length
      : 0;
    const useRuleFilter = selectedRuleFilters.size > 0 && selectedRuleFilters.size < totalOptions;

    const filtered = rawVideos.filter((item) => {
      if (currentVidTypeFilter === 'shorts' && !item.isShort) return false;
      if (currentVidTypeFilter === 'video' && item.isShort) return false;
      if (useRuleFilter && !selectedRuleFilters.has(item.ruleType)) return false;
      const groupFilterVal = $('hist_vid_group_filter') ? $('hist_vid_group_filter').value : 'all';
      if (groupFilterVal && groupFilterVal !== 'all') {
        const itemGrp = item.groupName || (storageData.ruleGroupMap && item.rule && storageData.ruleGroupMap[item.rule]) || '';
        if (itemGrp !== groupFilterVal) return false;
      }
      if (searchQuery) {
        const hay = [
          item.title,
          item.channelName,
          item.videoId,
          item.channelId,
          item.rule,
          item.matchedWord,
          getRuleTypeLabel(item.ruleType)
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      return true;
    });

    return sortHistoryItems(filtered, sortMode);
  }

  function getFilteredSubtitleHistoryItems() {
    const sortMode = $('hist_sub_sort') ? $('hist_sub_sort').value : 'newest';
    const searchQuery = ($('hist_sub_search') ? $('hist_sub_search').value : '').trim().toLowerCase();
    const rawSubs = Array.isArray(triggerHistoryData.subtitles) ? triggerHistoryData.subtitles : [];

    const filtered = rawSubs.filter((item) => {
      if (currentSubTypeFilter === 'shorts' && !item.isShort) return false;
      if (currentSubTypeFilter === 'video' && item.isShort) return false;
      if (searchQuery) {
        const tcText = Array.isArray(item.timecodes)
          ? item.timecodes.map(t => `${t.matchedWord || ''} ${t.quote || ''} ${t.title || ''}`).join(' ')
          : '';
        const hay = [
          item.title,
          item.channelName,
          item.videoId,
          item.channelId,
          ...(item.rules || []),
          ...(item.matchedWords || []),
          item.summary,
          tcText
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      return true;
    });

    return sortHistoryItems(filtered, sortMode);
  }

  function getFilteredCommentHistoryItems() {
    const sortMode = $('hist_cmt_sort') ? $('hist_cmt_sort').value : 'newest';
    const searchQuery = ($('hist_cmt_search') ? $('hist_cmt_search').value : '').trim().toLowerCase();
    const rawComments = Array.isArray(triggerHistoryData.comments) ? triggerHistoryData.comments : [];

    const filtered = rawComments.filter((item) => {
      if (currentCmtTypeFilter === 'shorts' && !item.isShort) return false;
      if (currentCmtTypeFilter === 'video' && item.isShort) return false;
      if (searchQuery) {
        const hay = [
          item.commentText,
          item.authorName,
          item.authorChannelId,
          item.videoTitle,
          item.videoId,
          item.rule,
          item.matchedWord
        ].join(' ').toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      return true;
    });

    return sortHistoryItems(filtered, sortMode);
  }

  function updateSelectAllButtons() {
    const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
    const vidBtn = $('btn_select_all_videos');
    if (vidBtn) {
      const visibleVids = getFilteredVideoHistoryItems();
      const allSelected = visibleVids.length > 0 && visibleVids.every(x => selectedHistoryIds.videos.has(x.id));
      const selCount = selectedHistoryIds.videos.size;
      vidBtn.textContent = allSelected
        ? `${dict.hist_unselect_all}: ${selCount}`
        : (selCount > 0 ? `${dict.hist_select_all}: ${selCount}` : dict.hist_select_all);
    }
    const subBtn = $('btn_select_all_subtitles');
    if (subBtn) {
      const visibleSubs = getFilteredSubtitleHistoryItems();
      const allSelected = visibleSubs.length > 0 && visibleSubs.every(x => selectedHistoryIds.subtitles.has(x.id));
      const selCount = selectedHistoryIds.subtitles.size;
      subBtn.textContent = allSelected
        ? `${dict.hist_unselect_all}: ${selCount}`
        : (selCount > 0 ? `${dict.hist_select_all}: ${selCount}` : dict.hist_select_all);
    }
    const cmtBtn = $('btn_select_all_comments');
    if (cmtBtn) {
      const visibleCmts = getFilteredCommentHistoryItems();
      const allSelected = visibleCmts.length > 0 && visibleCmts.every(x => selectedHistoryIds.comments.has(x.id));
      const selCount = selectedHistoryIds.comments.size;
      cmtBtn.textContent = allSelected
        ? `${dict.hist_unselect_all}: ${selCount}`
        : (selCount > 0 ? `${dict.hist_select_all}: ${selCount}` : dict.hist_select_all);
    }
  }

  function updateNavHistoryBadge() {
    const badge = $('nav-history-badge');
    if (!badge) return;
    const vLen = Array.isArray(triggerHistoryData.videos) ? triggerHistoryData.videos.length : 0;
    const sLen = Array.isArray(triggerHistoryData.subtitles) ? triggerHistoryData.subtitles.length : 0;
    const cLen = Array.isArray(triggerHistoryData.comments) ? triggerHistoryData.comments.length : 0;
    badge.textContent = String(vLen + sLen + cLen);
  }

  function renderVideoHistoryList() {
    const container = $('hist-videos-list');
    if (!container) return;

    const isEn = storageData.uiLang === 'en';
    const dict = I18N[isEn ? 'en' : 'ru'];
    const rawVideos = Array.isArray(triggerHistoryData.videos) ? triggerHistoryData.videos : [];
    const countEl = $('hist-count-videos');
    if (countEl) countEl.textContent = String(rawVideos.length);
    updateNavHistoryBadge();

    updateRuleFilterButtonLabel();
    const filtered = getFilteredVideoHistoryItems();
    updateSelectAllButtons();

    if (filtered.length === 0) {
      container.innerHTML = `<article class="round border surface-container-low center-align padding"><p>${escapeHtml(dict.hist_empty_videos)}</p></article>`;
      return;
    }

    const lblChannel = isEn ? 'Channel:' : 'Канал:';
    const lblPublished = isEn ? 'Published:' : 'Вышло:';

    container.innerHTML = filtered.map((item) => {
      const isSelected = selectedHistoryIds.videos.has(item.id);
      const videoUrl = buildVideoHref(item.videoId, item.isShort);
      const channelUrl = buildChannelHref(item.channelId, item.channelName);
      const thumbUrl = item.thumbnail || (item.videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(item.videoId)}/mqdefault.jpg` : '');
      const titleText = item.title || item.videoId || dict.hist_untitled;

      const safeChannelName = (!looksLikeViewsOrTimeUi(item.channelName) ? item.channelName : '') || '';
      const channelText = safeChannelName || item.channelId || dict.hist_unknown_channel;
      const thumbBadge = item.duration || '';
      const resolvedPub = resolvePublishedDateUi(item.publishedTime, item.timestamp);

      const thumbInner = thumbUrl
        ? `<img src="${escapeHtml(thumbUrl)}" loading="lazy" alt="" />${thumbBadge ? `<span class="bt-hist-dur">${escapeHtml(thumbBadge)}</span>` : ''}`
        : `<i>smart_display</i>`;

      const thumbHtml = videoUrl
        ? `<a class="bt-hist-thumb" target="_blank" rel="noopener noreferrer" href="${escapeHtml(videoUrl)}">${thumbInner}</a>`
        : `<div class="bt-hist-thumb">${thumbInner}</div>`;

      const titleHtml = videoUrl
        ? `<a class="bt-hist-title" target="_blank" rel="noopener noreferrer" href="${escapeHtml(videoUrl)}" title="${escapeHtml(titleText)}">${escapeHtml(titleText)}</a>`
        : `<span class="bt-hist-title" title="${escapeHtml(titleText)}">${escapeHtml(titleText)}</span>`;

      const formatChip = item.isShort
        ? `<span class="chip small round tertiary-container"><i>bolt</i><span>${escapeHtml(dict.hist_badge_shorts)}</span></span>`
        : `<span class="chip small round fill"><i>smart_display</i><span>${escapeHtml(dict.hist_badge_video)}</span></span>`;

      const channelChip = channelUrl
        ? `<a class="chip small round border" target="_blank" rel="noopener noreferrer" href="${escapeHtml(channelUrl)}"><i>person</i><span>${escapeHtml(lblChannel)} ${escapeHtml(channelText)}</span></a>`
        : `<span class="chip small round border"><i>person</i><span>${escapeHtml(lblChannel)} ${escapeHtml(channelText)}</span></span>`;

      const chIdChip = (item.channelId && item.channelId !== safeChannelName)
        ? `<span class="chip small round border"><i>badge</i><span>${escapeHtml(dict.hist_label_channel_id)} ${escapeHtml(item.channelId)}</span></span>`
        : '';

      const viewsChip = item.viewCount
        ? `<span class="chip small round border"><i>visibility</i><span>${escapeHtml(dict.hist_label_views)} ${escapeHtml(item.viewCount)}</span></span>`
        : '';

      const pubChip = resolvedPub
        ? `<span class="chip small round border"><i>calendar_today</i><span>${escapeHtml(lblPublished)} ${escapeHtml(resolvedPub)}</span></span>`
        : '';

      const ruleTypeLabel = getRuleTypeLabel(item.ruleType);
      const ruleValHtml = renderCollapsibleRuleChip(item.rule, dict);
      const matchedWordHtml = (item.matchedWord && item.matchedWord.toLowerCase() !== String(item.rule || '').toLowerCase())
        ? `<span class="chip small round secondary-container"><i>search</i><span>${escapeHtml(dict.hist_label_match)} ${escapeHtml(item.matchedWord)}</span></span>`
        : '';

      return `
        <article class="round border surface-container-low bt-hist-card md3-history-card${isSelected ? ' selected-for-export' : ''}" data-item-id="${escapeHtml(item.id)}">
          <div class="bt-hist-card-main">
            <label class="checkbox bt-hist-check">
              <input type="checkbox" class="md3-hist-select-cb" data-select-target="videos" data-select-id="${escapeHtml(item.id)}" ${isSelected ? 'checked' : ''} />
              <span></span>
            </label>
            ${thumbHtml}
            <div class="bt-hist-body">
              <div class="bt-hist-title-row">
                ${titleHtml}
                <div class="bt-hist-right">
                  <span class="bt-hist-time">${escapeHtml(formatTimestamp(item.timestamp))}</span>
                  <button type="button" class="circle small transparent md3-history-export-single-btn" data-export-target="videos" data-export-id="${escapeHtml(item.id)}" title="${escapeHtml(dict.hist_export_single_tip)}"><i>download</i></button>
                  <button type="button" class="circle small transparent md3-history-del-btn" data-del-target="videos" data-del-id="${escapeHtml(item.id)}" title="Удалить"><i>close</i></button>
                </div>
              </div>
              <div class="bt-hist-meta">
                ${formatChip}
                ${channelChip}
                ${chIdChip}
                ${viewsChip}
                ${pubChip}
              </div>
              <div class="bt-hist-rule-row">
                ${(item.groupName || (storageData.ruleGroupMap && item.rule && storageData.ruleGroupMap[item.rule])) ? `<span class="chip small round tertiary-container"><i>folder</i><span>${escapeHtml(item.groupName || storageData.ruleGroupMap[item.rule])}</span></span>` : ''}
                <span class="chip small round primary-container"><i>rule</i><span>${escapeHtml(ruleTypeLabel)}</span></span>
                ${ruleValHtml}
                ${matchedWordHtml}
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderSubtitleHistoryList() {
    const container = $('hist-subtitles-list');
    if (!container) return;

    const isEn = storageData.uiLang === 'en';
    const dict = I18N[isEn ? 'en' : 'ru'];
    const rawSubs = Array.isArray(triggerHistoryData.subtitles) ? triggerHistoryData.subtitles : [];
    const countEl = $('hist-count-subtitles');
    if (countEl) countEl.textContent = String(rawSubs.length);
    updateNavHistoryBadge();

    const filtered = getFilteredSubtitleHistoryItems();
    updateSelectAllButtons();

    if (filtered.length === 0) {
      container.innerHTML = `<article class="round border surface-container-low center-align padding"><p>${escapeHtml(dict.hist_empty_subtitles)}</p></article>`;
      return;
    }

    const lblChannel = isEn ? 'Channel:' : 'Канал:';

    container.innerHTML = filtered.map((item) => {
      const isSelected = selectedHistoryIds.subtitles.has(item.id);
      const videoUrl = buildVideoHref(item.videoId, item.isShort);
      const channelUrl = buildChannelHref(item.channelId, item.channelName);
      const thumbUrl = item.thumbnail || (item.videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(item.videoId)}/mqdefault.jpg` : '');
      const titleText = item.title || item.videoId || dict.hist_untitled;
      const safeChannelName = (!looksLikeViewsOrTimeUi(item.channelName) ? item.channelName : '') || '';
      const channelText = safeChannelName || item.channelId || dict.hist_unknown_channel;
      const thumbBadge = item.duration || '';

      const thumbInner = thumbUrl
        ? `<img src="${escapeHtml(thumbUrl)}" loading="lazy" alt="" />${thumbBadge ? `<span class="bt-hist-dur">${escapeHtml(thumbBadge)}</span>` : ''}`
        : `<i>subtitles</i>`;

      const thumbHtml = videoUrl
        ? `<a class="bt-hist-thumb" target="_blank" rel="noopener noreferrer" href="${escapeHtml(videoUrl)}">${thumbInner}</a>`
        : `<div class="bt-hist-thumb">${thumbInner}</div>`;

      const titleHtml = videoUrl
        ? `<a class="bt-hist-title" target="_blank" rel="noopener noreferrer" href="${escapeHtml(videoUrl)}" title="${escapeHtml(titleText)}">${escapeHtml(titleText)}</a>`
        : `<span class="bt-hist-title" title="${escapeHtml(titleText)}">${escapeHtml(titleText)}</span>`;

      const formatChip = item.isShort
        ? `<span class="chip small round tertiary-container"><i>bolt</i><span>${escapeHtml(dict.hist_badge_shorts)}</span></span>`
        : `<span class="chip small round fill"><i>smart_display</i><span>${escapeHtml(dict.hist_badge_video)}</span></span>`;

      const channelChip = channelUrl
        ? `<a class="chip small round border" target="_blank" rel="noopener noreferrer" href="${escapeHtml(channelUrl)}"><i>person</i><span>${escapeHtml(lblChannel)} ${escapeHtml(channelText)}</span></a>`
        : `<span class="chip small round border"><i>person</i><span>${escapeHtml(lblChannel)} ${escapeHtml(channelText)}</span></span>`;

      const chIdChip = (item.channelId && item.channelId !== safeChannelName)
        ? `<span class="chip small round border"><i>badge</i><span>${escapeHtml(dict.hist_label_channel_id)} ${escapeHtml(item.channelId)}</span></span>`
        : '';

      const viewsChip = item.viewCount
        ? `<span class="chip small round border"><i>visibility</i><span>${escapeHtml(dict.hist_label_views)} ${escapeHtml(item.viewCount)}</span></span>`
        : '';

      const ruleTypeLabel = getRuleTypeLabel(item.ruleType || 'subtitle');
      const rulesList = Array.isArray(item.rules) ? item.rules.filter(Boolean) : [];
      const wordsList = Array.isArray(item.matchedWords) ? item.matchedWords.filter(Boolean) : [];
      const tcs = Array.isArray(item.timecodes) ? item.timecodes : [];

      const rulesChipHtml = rulesList.length > 0 ? renderCollapsibleRuleChip(rulesList.join(', '), dict) : '';
      const wordsChipHtml = wordsList.length > 0
        ? `<span class="chip small round secondary-container"><i>search</i><span>${escapeHtml(dict.hist_label_match)} ${escapeHtml(wordsList.join(', '))}</span></span>`
        : '';

      const summaryHtml = item.summary ? `<div class="bt-hist-summary">${escapeHtml(item.summary)}</div>` : '';

      const timecodesHtml = tcs.length > 0
        ? `<div class="bt-hist-timecodes">${tcs.map((tc) => {
            const tcHref = buildVideoHref(item.videoId, false, tc.seconds);
            const timeLabel = tc.time || '0:00';
            const timeChip = tcHref
              ? `<a class="chip small round primary-container" target="_blank" rel="noopener noreferrer" href="${escapeHtml(tcHref)}">${escapeHtml(timeLabel)}</a>`
              : `<span class="chip small round primary-container">${escapeHtml(timeLabel)}</span>`;
            const textBody = tc.quote
              ? highlightQuoteHtml(tc.quote, tc.matchedWord)
              : escapeHtml(tc.title || tc.matchedWord || '');
            return `<div class="bt-tc-row">${timeChip}<div>${textBody}</div></div>`;
          }).join('')}</div>`
        : '';

      return `
        <article class="round border surface-container-low bt-hist-card md3-history-card${isSelected ? ' selected-for-export' : ''}" data-item-id="${escapeHtml(item.id)}">
          <div class="bt-hist-card-main">
            <label class="checkbox bt-hist-check">
              <input type="checkbox" class="md3-hist-select-cb" data-select-target="subtitles" data-select-id="${escapeHtml(item.id)}" ${isSelected ? 'checked' : ''} />
              <span></span>
            </label>
            ${thumbHtml}
            <div class="bt-hist-body">
              <div class="bt-hist-title-row">
                ${titleHtml}
                <div class="bt-hist-right">
                  <span class="bt-hist-time">${escapeHtml(formatTimestamp(item.timestamp))}</span>
                  <button type="button" class="circle small transparent md3-history-export-single-btn" data-export-target="subtitles" data-export-id="${escapeHtml(item.id)}" title="${escapeHtml(dict.hist_export_single_tip)}"><i>download</i></button>
                  <button type="button" class="circle small transparent md3-history-del-btn" data-del-target="subtitles" data-del-id="${escapeHtml(item.id)}" title="Удалить"><i>close</i></button>
                </div>
              </div>
              <div class="bt-hist-meta">
                ${formatChip}
                ${channelChip}
                ${chIdChip}
                ${viewsChip}
              </div>
              <div class="bt-hist-rule-row">
                <span class="chip small round primary-container"><i>subtitles</i><span>${escapeHtml(ruleTypeLabel)}</span></span>
                ${rulesChipHtml}
                ${wordsChipHtml}
              </div>
            </div>
          </div>
          ${summaryHtml}
          ${timecodesHtml}
        </article>
      `;
    }).join('');
  }

  function renderCommentHistoryList() {
    const container = $('hist-comments-list');
    if (!container) return;

    const isEn = storageData.uiLang === 'en';
    const dict = I18N[isEn ? 'en' : 'ru'];
    const rawComments = Array.isArray(triggerHistoryData.comments) ? triggerHistoryData.comments : [];
    const countEl = $('hist-count-comments');
    if (countEl) countEl.textContent = String(rawComments.length);
    updateNavHistoryBadge();

    const filtered = getFilteredCommentHistoryItems();
    updateSelectAllButtons();

    if (filtered.length === 0) {
      container.innerHTML = `<article class="round border surface-container-low center-align padding"><p>${escapeHtml(dict.hist_empty_comments)}</p></article>`;
      return;
    }

    const lblAuthor = isEn ? 'Author:' : 'Автор:';
    const lblVideo = isEn ? 'Video:' : 'Видео:';

    container.innerHTML = filtered.map((item) => {
      const isSelected = selectedHistoryIds.comments.has(item.id);
      const videoUrl = buildVideoHref(item.videoId, item.isShort);
      const channelUrl = buildChannelHref(item.authorChannelId, item.authorName);
      const authorText = item.authorName || item.authorChannelId || dict.hist_unknown_channel;
      const videoLabel = item.videoTitle || item.videoId || '';
      const commentBodyHtml = item.commentText
        ? highlightQuoteHtml(item.commentText, item.matchedWord)
        : escapeHtml(dict.hist_untitled);

      const formatChip = item.isShort
        ? `<span class="chip small round tertiary-container"><i>bolt</i><span>${escapeHtml(dict.hist_badge_shorts)}</span></span>`
        : `<span class="chip small round fill"><i>smart_display</i><span>${escapeHtml(dict.hist_badge_video)}</span></span>`;

      const authorChip = channelUrl
        ? `<a class="chip small round border" target="_blank" rel="noopener noreferrer" href="${escapeHtml(channelUrl)}"><i>person</i><span>${escapeHtml(lblAuthor)} ${escapeHtml(authorText)}</span></a>`
        : `<span class="chip small round border"><i>person</i><span>${escapeHtml(lblAuthor)} ${escapeHtml(authorText)}</span></span>`;

      const chIdChip = (item.authorChannelId && item.authorChannelId !== item.authorName)
        ? `<span class="chip small round border"><i>badge</i><span>${escapeHtml(dict.hist_label_channel_id)} ${escapeHtml(item.authorChannelId)}</span></span>`
        : '';

      const videoChip = videoUrl
        ? `<a class="chip small round border" target="_blank" rel="noopener noreferrer" href="${escapeHtml(videoUrl)}"><i>play_arrow</i><span>${escapeHtml(lblVideo)} ${escapeHtml(videoLabel)}</span></a>`
        : '';

      const ruleTypeLabel = getRuleTypeLabel(item.ruleType || 'comment');
      const ruleChipHtml = item.rule ? renderCollapsibleRuleChip(item.rule, dict) : '';
      const wordChipHtml = item.matchedWord
        ? `<span class="chip small round secondary-container"><i>search</i><span>${escapeHtml(dict.hist_label_match)} ${escapeHtml(item.matchedWord)}</span></span>`
        : '';

      return `
        <article class="round border surface-container-low bt-hist-card md3-history-card${isSelected ? ' selected-for-export' : ''}" data-item-id="${escapeHtml(item.id)}">
          <div class="bt-hist-card-main">
            <label class="checkbox bt-hist-check">
              <input type="checkbox" class="md3-hist-select-cb" data-select-target="comments" data-select-id="${escapeHtml(item.id)}" ${isSelected ? 'checked' : ''} />
              <span></span>
            </label>
            <div class="bt-hist-body">
              <div class="bt-hist-title-row">
                <div class="bt-hist-title">${commentBodyHtml}</div>
                <div class="bt-hist-right">
                  <span class="bt-hist-time">${escapeHtml(formatTimestamp(item.timestamp))}</span>
                  <button type="button" class="circle small transparent md3-history-export-single-btn" data-export-target="comments" data-export-id="${escapeHtml(item.id)}" title="${escapeHtml(dict.hist_export_single_tip)}"><i>download</i></button>
                  <button type="button" class="circle small transparent md3-history-del-btn" data-del-target="comments" data-del-id="${escapeHtml(item.id)}" title="${isEn ? 'Delete' : 'Удалить'}"><i>close</i></button>
                </div>
              </div>
              <div class="bt-hist-meta">
                ${formatChip}
                ${authorChip}
                ${chIdChip}
                ${videoChip}
              </div>
              <div class="bt-hist-rule-row">
                <span class="chip small round primary-container"><i>comment</i><span>${escapeHtml(ruleTypeLabel)}</span></span>
                ${ruleChipHtml}
                ${wordChipHtml}
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderHistoryViews() {
    renderVideoHistoryList();
    renderSubtitleHistoryList();
    renderCommentHistoryList();
  }

  function loadAndRenderHistory() {
    chrome.storage.local.get(['triggerHistory'], (res) => {
      if (res && res.triggerHistory) {
        triggerHistoryData = {
          videos: Array.isArray(res.triggerHistory.videos) ? res.triggerHistory.videos : [],
          subtitles: Array.isArray(res.triggerHistory.subtitles) ? res.triggerHistory.subtitles : [],
          comments: Array.isArray(res.triggerHistory.comments) ? res.triggerHistory.comments : []
        };
      } else {
        triggerHistoryData = { videos: [], subtitles: [], comments: [] };
      }
      renderHistoryViews();
    });
  }

  function formatExportVideoUrl(videoId, isShort, urlFmt) {
    if (!videoId) return '';
    const clean = encodeURIComponent(videoId.trim());
    if (urlFmt === 'short') return `https://youtu.be/${clean}`;
    if (urlFmt === 'shorts_aware' && isShort) return `https://www.youtube.com/shorts/${clean}`;
    return `https://www.youtube.com/watch?v=${clean}`;
  }

  function formatExportTimestamp(ts, dateFmt) {
    if (!ts) return '';
    try {
      const d = new Date(ts);
      if (dateFmt === 'iso') return d.toISOString();
      const lang = storageData.uiLang === 'en' ? 'en-US' : 'ru-RU';
      if (dateFmt === 'date_only') {
        return new Intl.DateTimeFormat(lang, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
      }
      return new Intl.DateTimeFormat(lang, {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
      }).format(d);
    } catch (e) {
      return '';
    }
  }

  function formatExportRuleString(rawRule, ruleLenMode) {
    const clean = String(rawRule || '').trim();
    if (!clean) return '';
    if (ruleLenMode === 'short_40' && clean.length > 40) return clean.slice(0, 38) + '…';
    if (ruleLenMode === 'short_80' && clean.length > 80) return clean.slice(0, 78) + '…';
    return clean;
  }

  function getActiveExportCols() {
    const cols = {};
    document.querySelectorAll('#exp_fields_grid input[data-exp-col]').forEach((cb) => {
      cols[cb.getAttribute('data-exp-col')] = !!cb.checked;
    });
    return cols;
  }

  function applyExportPreset(presetName) {
    const shareCols = new Set(['title', 'videoUrl', 'channelName', 'contentType', 'duration', 'matchedWord', 'ruleType', 'timecodes', 'summary', 'timestamp']);
    const compactCols = new Set(['title', 'videoUrl', 'channelName']);
    const linksCols = new Set(['videoUrl']);

    document.querySelectorAll('#exp_fields_grid input[data-exp-col]').forEach((cb) => {
      const col = cb.getAttribute('data-exp-col');
      if (presetName === 'full') {
        cb.checked = true;
      } else if (presetName === 'share') {
        cb.checked = shareCols.has(col);
      } else if (presetName === 'compact') {
        cb.checked = compactCols.has(col);
      } else if (presetName === 'links_only') {
        cb.checked = linksCols.has(col);
      }
    });
    updateExportPreview();
  }

  function collectItemsForExport() {
    const scope = $('exp_scope') ? $('exp_scope').value : 'filtered';
    if (scope === 'single' && singleExportContext && singleExportContext.item) {
      return [singleExportContext.item];
    }
    if (scope === 'selected') {
      const activeSet = selectedHistoryIds[currentHistSubTab] || selectedHistoryIds.videos;
      const sourceArr = triggerHistoryData[currentHistSubTab] || [];
      return sourceArr.filter(x => activeSet.has(x.id));
    }
    if (scope === 'filtered') {
      if (currentHistSubTab === 'subtitles') return getFilteredSubtitleHistoryItems();
      if (currentHistSubTab === 'comments') return getFilteredCommentHistoryItems();
      return getFilteredVideoHistoryItems();
    }
    if (scope === 'current_tab') {
      return [...(triggerHistoryData[currentHistSubTab] || [])];
    }
    return [...(triggerHistoryData.videos || []), ...(triggerHistoryData.subtitles || []), ...(triggerHistoryData.comments || [])];
  }

  function normalizeItemForExport(item, cols, urlFmt, dateFmt, ruleLenMode) {
    const isEn = storageData.uiLang === 'en';
    const dict = I18N[isEn ? 'en' : 'ru'];
    const rawRule = item.rule || (Array.isArray(item.rules) ? item.rules.join(', ') : '');
    const rawMatch = item.matchedWord || (Array.isArray(item.matchedWords) ? item.matchedWords.join(', ') : '');
    const tcs = Array.isArray(item.timecodes) ? item.timecodes : [];

    const rec = {};
    if (cols.title) rec.title = item.commentText || item.title || item.videoTitle || item.videoId || dict.hist_untitled;
    if (cols.videoUrl) rec.videoUrl = formatExportVideoUrl(item.videoId, item.isShort, urlFmt);
    if (cols.videoId && item.videoId) rec.videoId = item.videoId;
    const chNameVal = item.channelName || item.authorName || item.channelId || item.authorChannelId;
    const chIdVal = item.channelId || item.authorChannelId;
    if (cols.channelName && chNameVal) rec.channelName = chNameVal;
    if (cols.channelUrl) {
      const chHref = buildChannelHref(chIdVal, chNameVal);
      if (chHref) rec.channelUrl = chHref;
    }
    if (cols.channelId && chIdVal) rec.channelId = chIdVal;
    if (cols.contentType) rec.contentType = item.isShort ? 'Shorts' : (isEn ? 'Video' : 'Видео');
    if (cols.duration && item.duration) rec.duration = item.duration;
    if (cols.viewCount && (item.viewCount || item.publishedTime)) {
      rec.viewsAndDate = [item.viewCount, item.publishedTime].filter(Boolean).join(' • ');
    }
    if (cols.thumbnail && item.thumbnail) rec.thumbnail = item.thumbnail;
    if (cols.timestamp && item.timestamp) rec.timestamp = formatExportTimestamp(item.timestamp, dateFmt);
    if (cols.ruleType && item.ruleType) rec.ruleType = getRuleTypeLabel(item.ruleType);
    if (cols.matchedWord && rawMatch) rec.matchedWord = rawMatch;
    if (cols.rule && rawRule) rec.rule = formatExportRuleString(rawRule, ruleLenMode);
    if (cols.summary && item.summary) rec.summary = item.summary;
    if (cols.timecodes && tcs.length > 0) {
      rec.timecodes = tcs.map(tc => ({
        time: tc.time || '0:00',
        matchedWord: tc.matchedWord || '',
        quote: tc.quote || tc.title || ''
      }));
    }
    return rec;
  }

  function buildHistoryExportContent() {
    const items = collectItemsForExport();
    const countBadge = $('exp_records_count_badge');
    if (countBadge) countBadge.textContent = String(items.length);

    const fmt = $('exp_format') ? $('exp_format').value : 'txt_pretty';
    const urlFmt = $('exp_url_fmt') ? $('exp_url_fmt').value : 'standard';
    const dateFmt = $('exp_date_fmt') ? $('exp_date_fmt').value : 'locale';
    const ruleLen = $('exp_rule_len') ? $('exp_rule_len').value : 'short_80';
    const incHeader = $('exp_opt_header') ? $('exp_opt_header').checked : true;
    const incNum = $('exp_opt_numbered') ? $('exp_opt_numbered').checked : true;
    const prettyJson = $('exp_opt_pretty_json') ? $('exp_opt_pretty_json').checked : true;
    const cols = getActiveExportCols();
    const isEn = storageData.uiLang === 'en';

    const records = items.map(it => normalizeItemForExport(it, cols, urlFmt, dateFmt, ruleLen));

    if (fmt === 'txt_links') {
      return items
        .map(it => formatExportVideoUrl(it.videoId, it.isShort, urlFmt))
        .filter(Boolean)
        .join('\n');
    }

    if (fmt === 'json') {
      return JSON.stringify(records, null, prettyJson ? 2 : 0);
    }

    if (fmt === 'csv') {
      const colOrder = [
        ['title', isEn ? 'Title' : 'Название'],
        ['videoUrl', isEn ? 'Video URL' : 'Ссылка на ролик'],
        ['channelName', isEn ? 'Channel' : 'Канал'],
        ['channelUrl', isEn ? 'Channel URL' : 'Ссылка на канал'],
        ['contentType', isEn ? 'Type' : 'Формат'],
        ['duration', isEn ? 'Duration' : 'Длительность'],
        ['matchedWord', isEn ? 'Matched Word' : 'Совпадение'],
        ['ruleType', isEn ? 'Filter Type' : 'Тип фильтра'],
        ['rule', isEn ? 'Rule' : 'Правило'],
        ['timestamp', isEn ? 'Timestamp' : 'Время'],
        ['videoId', 'Video ID'],
        ['channelId', 'Channel ID'],
        ['viewsAndDate', isEn ? 'Views / Date' : 'Просмотры / Дата'],
        ['thumbnail', isEn ? 'Thumbnail' : 'Обложка'],
        ['summary', isEn ? 'Summary' : 'Сводка'],
        ['timecodes', isEn ? 'Timecodes' : 'Таймкоды']
      ].filter(([k]) => cols[k === 'viewsAndDate' ? 'viewCount' : k]);

      const escCsv = (val) => {
        if (val === undefined || val === null) return '';
        const s = Array.isArray(val)
          ? val.map(t => `[${t.time}] ${t.quote}`).join(' | ')
          : String(val);
        if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
        return s;
      };

      const rows = [];
      if (incHeader) {
        rows.push(colOrder.map(([, label]) => escCsv(label)).join(','));
      }
      records.forEach((r) => {
        rows.push(colOrder.map(([k]) => escCsv(r[k])).join(','));
      });
      return rows.join('\n');
    }

    if (fmt === 'md_table') {
      const colOrder = [
        ['title', isEn ? 'Title' : 'Название'],
        ['videoUrl', isEn ? 'Link' : 'Ссылка'],
        ['channelName', isEn ? 'Channel' : 'Канал'],
        ['contentType', isEn ? 'Type' : 'Тип'],
        ['duration', isEn ? 'Duration' : 'Длит.'],
        ['matchedWord', isEn ? 'Match' : 'Триггер'],
        ['ruleType', isEn ? 'Filter' : 'Фильтр'],
        ['rule', isEn ? 'Rule' : 'Правило'],
        ['timestamp', isEn ? 'Time' : 'Время']
      ].filter(([k]) => cols[k]);

      const escMd = (v) => String(v || '—').replace(/\|/g, '\\|').replace(/\n/g, ' ');
      const lines = [];
      if (incHeader) {
        lines.push(`# ${isEn ? 'BlockTube Trigger History' : 'История срабатываний BlockTube'} — ${records.length}`);
        lines.push('');
      }
      if (colOrder.length > 0) {
        lines.push('| ' + colOrder.map(([, lbl]) => lbl).join(' | ') + ' |');
        lines.push('| ' + colOrder.map(() => '---').join(' | ') + ' |');
        records.forEach((r) => {
          lines.push('| ' + colOrder.map(([k]) => escMd(r[k])).join(' | ') + ' |');
        });
      }
      return lines.join('\n');
    }

    if (fmt === 'md_list') {
      const lines = [];
      if (incHeader) {
        lines.push(`# ${isEn ? 'BlockTube Trigger History' : 'История срабатываний BlockTube'} — ${records.length}`);
        lines.push('');
      }
      records.forEach((r, idx) => {
        const prefix = incNum ? `${idx + 1}. ` : '- ';
        const titlePart = r.title ? `**${r.title}**` : (r.videoUrl || 'Видео');
        const linkPart = (r.videoUrl && r.title) ? ` — [Открыть видео](${r.videoUrl})` : '';
        lines.push(`${prefix}${titlePart}${linkPart}`);
        const metaParts = [];
        if (r.channelName) metaParts.push(`Канал: ${r.channelUrl ? `[${r.channelName}](${r.channelUrl})` : r.channelName}`);
        if (r.contentType) metaParts.push(`Тип: ${r.contentType}`);
        if (r.duration) metaParts.push(`Длит.: ${r.duration}`);
        if (r.timestamp) metaParts.push(`Время: ${r.timestamp}`);
        if (metaParts.length) lines.push(`   - ${metaParts.join(' • ')}`);
        const trigParts = [];
        if (r.ruleType) trigParts.push(`Фильтр: \`${r.ruleType}\``);
        if (r.matchedWord) trigParts.push(`Триггер: **«${r.matchedWord}»**`);
        if (r.rule) trigParts.push(`Правило: \`${r.rule}\``);
        if (trigParts.length) lines.push(`   - ${trigParts.join(' • ')}`);
        if (r.summary) lines.push(`   - Сводка: ${r.summary}`);
        if (Array.isArray(r.timecodes) && r.timecodes.length) {
          r.timecodes.forEach(tc => {
            lines.push(`   - \`[${tc.time}]\` ${tc.quote}`);
          });
        }
        lines.push('');
      });
      return lines.join('\n').trim();
    }

    const lines = [];
    if (incHeader) {
      lines.push(`${isEn ? 'AntiShit — History' : 'AntiShit — История'} — ${records.length}`);
      lines.push('========================================');
      lines.push('');
    }
    records.forEach((r, idx) => {
      const prefix = incNum ? `${idx + 1}. ` : '• ';
      const headerPieces = [r.title, r.contentType, r.duration].filter(Boolean);
      lines.push(`${prefix}${headerPieces.join(' ') || r.videoUrl || 'Видео'}`);
      if (r.videoUrl) lines.push(`   Ссылка: ${r.videoUrl}`);
      if (r.channelName) lines.push(`   Канал: ${r.channelName}${r.channelUrl ? ` — ${r.channelUrl}` : ''}`);
      if (r.videoId) lines.push(`   Video ID: ${r.videoId}`);
      if (r.channelId) lines.push(`   Channel ID: ${r.channelId}`);
      if (r.viewsAndDate) lines.push(`   Инфо: ${r.viewsAndDate}`);
      if (r.ruleType || r.matchedWord) {
        const trig = [
          r.ruleType ? `Фильтр: ${r.ruleType}` : '',
          r.matchedWord ? `Совпадение: «${r.matchedWord}»` : ''
        ].filter(Boolean).join(' | ');
        lines.push(`   ${trig}`);
      }
      if (r.rule) lines.push(`   Правило: ${r.rule}`);
      if (r.timestamp) lines.push(`   Время: ${r.timestamp}`);
      if (r.summary) lines.push(`   Сводка: ${r.summary}`);
      if (Array.isArray(r.timecodes) && r.timecodes.length) {
        lines.push(`   Таймкоды: ${r.timecodes.length}`);
        r.timecodes.forEach(tc => {
          lines.push(`     [${tc.time}] ${tc.quote}`);
        });
      }
      lines.push('');
    });
    return lines.join('\n').trim();
  }

  function updateExportPreview() {
    const previewEl = $('exp_preview_area');
    if (!previewEl) return;
    previewEl.value = buildHistoryExportContent();
  }

  function openExportHistoryModal(singleTarget = null) {
    const modal = $('history-export-modal');
    if (!modal) return;
    singleExportContext = singleTarget;
    const singleOpt = $('exp_scope_single_opt');
    const scopeSelect = $('exp_scope');

    if (singleTarget && singleTarget.item) {
      if (singleOpt) {
        singleOpt.disabled = false;
        const t = singleTarget.item.title || singleTarget.item.videoId || '1 шт.';
        singleOpt.textContent = `Только выбранный ролик: ${t.length > 36 ? t.slice(0, 34) + '…' : t}`;
      }
      if (scopeSelect) scopeSelect.value = 'single';
    } else {
      if (singleOpt) singleOpt.disabled = true;
      const activeSet = selectedHistoryIds[currentHistSubTab] || selectedHistoryIds.videos;
      if (scopeSelect) {
        scopeSelect.value = activeSet.size > 0 ? 'selected' : 'filtered';
      }
    }

    modal.style.display = 'flex';
    updateExportPreview();
  }

  function closeExportHistoryModal() {
    const modal = $('history-export-modal');
    if (modal) modal.style.display = 'none';
  }

  document.addEventListener('DOMContentLoaded', loadData);

  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#history') {
      switchMainView('history', false);
    } else {
      switchMainView('settings', false);
    }
  });

  chrome.storage.onChanged.addListener((changes) => {
    if (has.call(changes, 'triggerHistory')) {
      const next = changes.triggerHistory.newValue || { videos: [], subtitles: [], comments: [] };
      triggerHistoryData = {
        videos: Array.isArray(next.videos) ? next.videos : [],
        subtitles: Array.isArray(next.subtitles) ? next.subtitles : [],
        comments: Array.isArray(next.comments) ? next.comments : []
      };
      renderHistoryViews();
    }
    if (has.call(changes, 'activeUiView') && changes.activeUiView.newValue) {
      const targetView = changes.activeUiView.newValue === 'history' ? 'history' : 'settings';
      chrome.storage.local.remove(['activeUiView', 'activeUiViewTs']);
      switchMainView(targetView, true);
    }
    if (has.call(changes, 'storageData') && changes.storageData.newValue) {
      const nextSd = normalizeConfig(changes.storageData.newValue);
      const saveHist = !!(nextSd.options && nextSd.options.save_history !== false);
      if ($('history_live_toggle')) $('history_live_toggle').checked = saveHist;
      if ($('disable_comments')) $('disable_comments').checked = !!(nextSd.options && nextSd.options.disable_comments);
    }
  });

  if ($('nav-btn-settings')) {
    $('nav-btn-settings').addEventListener('click', () => switchMainView('filters', true));
  }
  if ($('nav-btn-params')) {
    $('nav-btn-params').addEventListener('click', () => switchMainView('params', true));
  }
  if ($('nav-btn-history')) {
    $('nav-btn-history').addEventListener('click', () => switchMainView('history', true));
  }
  document.querySelectorAll('[data-view-mirror]').forEach((el) => {
    el.addEventListener('click', () => switchMainView(el.getAttribute('data-view-mirror') || 'filters', true));
  });

  function switchHistorySubTab(tab) {
    currentHistSubTab = tab;
    ['videos', 'subtitles', 'comments'].forEach((t) => {
      const tabEl = $(`hist-tab-${t}`);
      const panelEl = $(`hist-panel-${t}`);
      if (tabEl) tabEl.classList.toggle('active', t === tab);
      if (panelEl) panelEl.style.display = t === tab ? 'block' : 'none';
    });
  }

  if ($('hist-tab-videos')) {
    $('hist-tab-videos').addEventListener('click', () => switchHistorySubTab('videos'));
  }

  if ($('hist-tab-subtitles')) {
    $('hist-tab-subtitles').addEventListener('click', () => switchHistorySubTab('subtitles'));
  }

  if ($('hist-tab-comments')) {
    $('hist-tab-comments').addEventListener('click', () => switchHistorySubTab('comments'));
  }

  if ($('hist-cmt-type-group')) {
    $('hist-cmt-type-group').querySelectorAll('.md3-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentCmtTypeFilter = btn.getAttribute('data-cmt-type') || 'all';
        $('hist-cmt-type-group').querySelectorAll('.md3-seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderCommentHistoryList();
      });
    });
  }

  if ($('hist-vid-type-group')) {
    $('hist-vid-type-group').querySelectorAll('.md3-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentVidTypeFilter = btn.getAttribute('data-vid-type') || 'all';
        $('hist-vid-type-group').querySelectorAll('.md3-seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderVideoHistoryList();
      });
    });
  }

  if ($('hist-sub-type-group')) {
    $('hist-sub-type-group').querySelectorAll('.md3-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentSubTypeFilter = btn.getAttribute('data-sub-type') || 'all';
        $('hist-sub-type-group').querySelectorAll('.md3-seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderSubtitleHistoryList();
      });
    });
  }

  if ($('hist_vid_rule_btn') && $('hist_vid_rule_menu')) {
    const msBtn = $('hist_vid_rule_btn');
    const msMenu = $('hist_vid_rule_menu');
    const msWrap = $('hist_vid_rule_multiselect');

    msBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = msMenu.style.display === 'block';
      msMenu.style.display = open ? 'none' : 'block';
      msBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });

    document.addEventListener('click', (e) => {
      if (msWrap && !msWrap.contains(e.target)) {
        msMenu.style.display = 'none';
        msBtn.setAttribute('aria-expanded', 'false');
      }
    });

    if ($('hist_vid_rule_options')) {
      $('hist_vid_rule_options').addEventListener('change', (e) => {
        const cb = e.target;
        if (!cb || cb.type !== 'checkbox') return;
        if (cb.checked) selectedRuleFilters.add(cb.value);
        else selectedRuleFilters.delete(cb.value);
        renderVideoHistoryList();
      });
    }

    if ($('btn_rule_filter_all')) {
      $('btn_rule_filter_all').addEventListener('click', () => {
        selectedRuleFilters.clear();
        $('hist_vid_rule_options').querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          cb.checked = true;
          selectedRuleFilters.add(cb.value);
        });
        renderVideoHistoryList();
      });
    }

    if ($('btn_rule_filter_clear')) {
      $('btn_rule_filter_clear').addEventListener('click', () => {
        selectedRuleFilters.clear();
        $('hist_vid_rule_options').querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          cb.checked = false;
        });
        renderVideoHistoryList();
      });
    }
  }
  if ($('hist_vid_sort')) {
    $('hist_vid_sort').addEventListener('change', renderVideoHistoryList);
  }
  if ($('hist_vid_group_filter')) {
    $('hist_vid_group_filter').addEventListener('change', renderVideoHistoryList);
  }
  if ($('btn-add-rule-group')) {
    $('btn-add-rule-group').addEventListener('click', () => {
      const name = prompt('Название новой группы правил (например: Нейросети)');
      if (!name || !name.trim()) return;
      flushActiveGroupFromEditors();
      const newId = 'grp_' + Date.now().toString(36);
      ensureRuleGroups(storageData).push({
        id: newId,
        name: name.trim(),
        enabled: true,
        filterData: makeEmptyGroupFilterData()
      });
      activeRuleGroupId = newId;
      loadActiveGroupIntoEditors();
      renderRuleGroupsBar();
      refreshHistoryGroupSelect();
      $('save_btn').classList.remove('disabled-btn');
    });
  }
  if ($('hist_vid_search')) {
    $('hist_vid_search').addEventListener('input', renderVideoHistoryList);
  }
  if ($('hist_sub_sort')) {
    $('hist_sub_sort').addEventListener('change', renderSubtitleHistoryList);
  }
  if ($('hist_sub_search')) {
    $('hist_sub_search').addEventListener('input', renderSubtitleHistoryList);
  }
  if ($('hist_cmt_sort')) {
    $('hist_cmt_sort').addEventListener('change', renderCommentHistoryList);
  }
  if ($('hist_cmt_search')) {
    $('hist_cmt_search').addEventListener('input', renderCommentHistoryList);
  }

  if ($('btn_select_all_videos')) {
    $('btn_select_all_videos').addEventListener('click', () => {
      const visible = getFilteredVideoHistoryItems();
      const allSel = visible.length > 0 && visible.every(x => selectedHistoryIds.videos.has(x.id));
      if (allSel) {
        visible.forEach(x => selectedHistoryIds.videos.delete(x.id));
      } else {
        visible.forEach(x => selectedHistoryIds.videos.add(x.id));
      }
      renderVideoHistoryList();
    });
  }

  if ($('btn_select_all_subtitles')) {
    $('btn_select_all_subtitles').addEventListener('click', () => {
      const visible = getFilteredSubtitleHistoryItems();
      const allSel = visible.length > 0 && visible.every(x => selectedHistoryIds.subtitles.has(x.id));
      if (allSel) {
        visible.forEach(x => selectedHistoryIds.subtitles.delete(x.id));
      } else {
        visible.forEach(x => selectedHistoryIds.subtitles.add(x.id));
      }
      renderSubtitleHistoryList();
    });
  }

  if ($('btn_select_all_comments')) {
    $('btn_select_all_comments').addEventListener('click', () => {
      const visible = getFilteredCommentHistoryItems();
      const allSel = visible.length > 0 && visible.every(x => selectedHistoryIds.comments.has(x.id));
      if (allSel) {
        visible.forEach(x => selectedHistoryIds.comments.delete(x.id));
      } else {
        visible.forEach(x => selectedHistoryIds.comments.add(x.id));
      }
      renderCommentHistoryList();
    });
  }

  if ($('history_live_toggle')) {
    $('history_live_toggle').addEventListener('change', (e) => {
      const isChecked = !!e.target.checked;
      storageData.options.save_history = isChecked;
      saveData();
    });
  }

  if ($('btn_open_export_history')) {
    $('btn_open_export_history').addEventListener('click', () => {
      openExportHistoryModal(null);
    });
  }

  if ($('btn_exp_close')) {
    $('btn_exp_close').addEventListener('click', closeExportHistoryModal);
  }
  if ($('btn_exp_close_top')) {
    $('btn_exp_close_top').addEventListener('click', closeExportHistoryModal);
  }
  if ($('history-export-modal')) {
    $('history-export-modal').addEventListener('click', (e) => {
      if (e.target === $('history-export-modal')) closeExportHistoryModal();
    });
  }

  ['exp_scope', 'exp_format', 'exp_url_fmt', 'exp_date_fmt', 'exp_rule_len', 'exp_opt_header', 'exp_opt_numbered', 'exp_opt_pretty_json'].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('change', updateExportPreview);
  });

  if ($('exp_fields_grid')) {
    $('exp_fields_grid').addEventListener('change', updateExportPreview);
  }

  document.querySelectorAll('[data-exp-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyExportPreset(btn.getAttribute('data-exp-preset'));
    });
  });

  if ($('btn_exp_copy')) {
    $('btn_exp_copy').addEventListener('click', () => {
      const content = buildHistoryExportContent();
      navigator.clipboard.writeText(content).then(() => {
        const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
        setLabel('status_save', dict.msg_exp_copied);
      }).catch(() => {});
    });
  }

  if ($('btn_exp_download')) {
    $('btn_exp_download').addEventListener('click', () => {
      const content = buildHistoryExportContent();
      const fmt = $('exp_format') ? $('exp_format').value : 'txt_pretty';
      let ext = 'txt';
      let mime = 'text/plain;charset=utf-8';
      let payload = content;
      if (fmt === 'json') {
        ext = 'json';
        mime = 'application/json;charset=utf-8';
      } else if (fmt === 'csv') {
        ext = 'csv';
        mime = 'text/csv;charset=utf-8';
        payload = '\uFEFF' + content; // UTF-8 BOM for Excel Cyrillic compatibility
      } else if (fmt === 'md_list' || fmt === 'md_table') {
        ext = 'md';
        mime = 'text/markdown;charset=utf-8';
      }
      const dateTag = new Date().toISOString().slice(0, 10);
      const blob = new Blob([payload], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `antishit_history_${dateTag}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    });
  }

  if ($('btn_clear_history')) {
    $('btn_clear_history').addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'clearTriggerHistory', target: 'all' }, () => {
        triggerHistoryData = { videos: [], subtitles: [], comments: [] };
        selectedHistoryIds.videos.clear();
        selectedHistoryIds.subtitles.clear();
        selectedHistoryIds.comments.clear();
        renderHistoryViews();
        const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
        setLabel('status_save', dict.msg_history_cleared);
      });
    });
  }

  if ($('history-view')) {
    $('history-view').addEventListener('change', (e) => {
      const cb = e.target.closest('.md3-hist-select-cb');
      if (!cb) return;
      const target = cb.getAttribute('data-select-target');
      const id = cb.getAttribute('data-select-id');
      if (!target || !id || !selectedHistoryIds[target]) return;
      if (cb.checked) {
        selectedHistoryIds[target].add(id);
      } else {
        selectedHistoryIds[target].delete(id);
      }
      const card = cb.closest('.md3-history-card');
      if (card) card.classList.toggle('selected-for-export', cb.checked);
      updateSelectAllButtons();
    });

    $('history-view').addEventListener('click', (e) => {
      const ruleBtn = e.target.closest('[data-action="toggle-rule"]');
      if (ruleBtn) {
        const chip = ruleBtn.closest('.md3-rule-collapsible');
        if (chip) {
          const isExp = chip.getAttribute('data-expanded') === 'true';
          const nextExp = !isExp;
          chip.setAttribute('data-expanded', nextExp ? 'true' : 'false');
          const shortEl = chip.querySelector('.md3-rule-short');
          const fullEl = chip.querySelector('.md3-rule-full');
          if (shortEl) shortEl.style.display = nextExp ? 'none' : 'inline';
          if (fullEl) fullEl.style.display = nextExp ? 'inline' : 'none';
          const dict = I18N[storageData.uiLang === 'en' ? 'en' : 'ru'];
          const fullLen = fullEl ? fullEl.textContent.length : '';
          ruleBtn.textContent = nextExp ? dict.hist_rule_collapse : dict.hist_rule_expand;
        }
        return;
      }

      const expBtn = e.target.closest('.md3-history-export-single-btn');
      if (expBtn) {
        const target = expBtn.getAttribute('data-export-target');
        const id = expBtn.getAttribute('data-export-id');
        if (target && id && Array.isArray(triggerHistoryData[target])) {
          const found = triggerHistoryData[target].find(x => x.id === id);
          if (found) {
            openExportHistoryModal({ tab: target, item: found });
          }
        }
        return;
      }

      const delBtn = e.target.closest('.md3-history-del-btn');
      if (!delBtn) return;
      const target = delBtn.getAttribute('data-del-target');
      const id = delBtn.getAttribute('data-del-id');
      if (!target || !id) return;
      chrome.runtime.sendMessage({ type: 'deleteTriggerHistoryItem', target, id }, () => {
        if (Array.isArray(triggerHistoryData[target])) {
          triggerHistoryData[target] = triggerHistoryData[target].filter(item => item.id !== id);
          if (selectedHistoryIds[target]) selectedHistoryIds[target].delete(id);
          renderHistoryViews();
        }
      });
    });
  }

  $('options').addEventListener('submit', (evt) => {
    evt.preventDefault();
  });

  $('save_btn').addEventListener('click', () => {
    if ($('save_btn').classList.contains('disabled-btn')) return;
    saveForm();
  });

  $('login').addEventListener('submit', (evt) => {
    evt.preventDefault();
    loginForm();
  });

  $('export').addEventListener('click', () => {
    if (isLoggedIn) {
      saveForm();
      saveFile(storageData, 'antishit_backup.json');
    }
  });

  $('import').addEventListener('click', () => {
    if (isLoggedIn) {
      $('myfile').click();
    }
  });

  $('myfile').addEventListener('change', importOptions, false);

  $('enable_javascript').addEventListener('change', (v) => {
    if (v.target.checked) {
      $('advanced_tab').style.removeProperty("display");
      setTimeout(() => jsEditors['javascript'].refresh(), 10);
    } else {
      $('advanced_tab').style.display = "none";
    }
  });

  $('ui_theme').addEventListener('change', (e) => {
    storageData.uiTheme = e.target.value;
    detectColorScheme();
    $('save_btn').classList.remove('disabled-btn');
  });

  if ($('ui_lang')) {
    $('ui_lang').addEventListener('change', (e) => {
      storageData.uiLang = e.target.value;
      applyLanguage(storageData.uiLang);
      $('save_btn').classList.remove('disabled-btn');
    });
  }

  document.querySelectorAll('.md3-swatch').forEach((swatch) => {
    swatch.addEventListener('click', () => {
      const color = swatch.getAttribute('data-color');
      if (color) {
        storageData.uiAccent = color;
        applyAccentColor(color, storageData.uiTheme);
        $('save_btn').classList.remove('disabled-btn');
      }
    });
  });

  if ($('ui_accent_custom')) {
    $('ui_accent_custom').addEventListener('input', (e) => {
      const color = e.target.value;
      storageData.uiAccent = color;
      applyAccentColor(color, storageData.uiTheme);
      $('save_btn').classList.remove('disabled-btn');
    });
  }

  $('options').addEventListener('change', (evt) => {
    if (evt.target.tagName === 'INPUT' && evt.target.getAttribute('type') === 'radio') return;
    $('save_btn').classList.remove('disabled-btn');
  });

  $('options').addEventListener('input', (evt) => {
    if (evt.target.tagName === 'INPUT' && evt.target.getAttribute('type') === 'radio') return;
    $('save_btn').classList.remove('disabled-btn');
  });

  function initTabs(name) {
    const element = document.getElementById(name);
    element.querySelectorAll("input[type='radio']").forEach((box) => {
      box.addEventListener('click', (e) => {
        element.querySelectorAll('section.tab-panel').forEach((tab) => {
          tab.style.display = "none";
        });

        const tabName = e.target.getAttribute('aria-controls');
        const tab = document.getElementById(tabName);
        if (tab) {
          tab.style.display = 'block';
          tab.querySelectorAll('textarea').forEach((txtarea) => {
            const areaName = txtarea.getAttribute('id');
            if (has.call(jsEditors, areaName)) {
              jsEditors[areaName].refresh();
            }
          });
        }
      });

      if (box.checked) {
        box.click();
      }
    });
  }

  const m3SelectRegistry = [];

  function getOptionIconForSelect(selectId, value) {
    if (selectId === 'ui_theme') return value === 'light' ? 'light_mode' : 'dark_mode';
    if (selectId === 'ui_lang') return 'translate';
    if (selectId === 'vidLength_type') return value === 'allow' ? 'check_circle' : 'block';
    if (selectId === 'hist_vid_sort' || selectId === 'hist_sub_sort' || selectId === 'hist_cmt_sort') {
      if (value === 'oldest') return 'history';
      if (value === 'shorts_first') return 'bolt';
      if (value === 'videos_first') return 'smart_display';
      return 'schedule';
    }
    if (selectId === 'exp_format') {
      if (value === 'json') return 'data_object';
      if (value === 'csv') return 'table_chart';
      if (value === 'txt_links') return 'link';
      return 'description';
    }
    return '';
  }

  function closeAllM3SelectMenus(exceptMenu) {
    m3SelectRegistry.forEach((entry) => {
      if (entry.menu !== exceptMenu) {
        entry.menu.classList.remove('active');
      }
    });
  }

  function syncM3Select(entry) {
    const { select, displayInput, menu } = entry;
    const selectedOpt = select.options[select.selectedIndex] || select.options[0];
    displayInput.value = selectedOpt ? selectedOpt.textContent.trim() : '';

    menu.innerHTML = '';
    Array.from(select.options).forEach((opt) => {
      if (opt.style.display === 'none' || opt.hidden) return;
      const isSel = opt.value === select.value;
      const iconName = getOptionIconForSelect(select.id, opt.value);
      const li = document.createElement('li');
      if (isSel) li.className = 'selected';
      li.innerHTML =
        (iconName ? `<i>${iconName}</i>` : '') +
        `<span class="max">${escapeHtml(opt.textContent.trim())}</span>` +
        (isSel ? '<i class="bt-check-end">check</i>' : '');
      li.addEventListener('click', (e) => {
        e.stopPropagation();
        if (select.value !== opt.value) {
          select.value = opt.value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
        syncM3Select(entry);
        menu.classList.remove('active');
      });
      menu.appendChild(li);
    });
  }

  function syncAllM3Selects() {
    m3SelectRegistry.forEach(syncM3Select);
  }

  function initBeerM3Selects() {
    document.querySelectorAll('.field > select').forEach((select) => {
      if (select.dataset.m3Upgraded === 'true') return;
      const field = select.parentElement;
      if (!field) return;
      select.dataset.m3Upgraded = 'true';
      field.classList.add('bt-m3-select-field');

      const displayInput = document.createElement('input');
      displayInput.type = 'text';
      displayInput.readOnly = true;
      displayInput.className = 'bt-m3-select-display';
      displayInput.setAttribute('aria-haspopup', 'listbox');

      const menu = document.createElement('menu');
      menu.className = 'no-wrap bt-m3-menu';
      menu.setAttribute('role', 'listbox');

      select.style.display = 'none';
      field.insertBefore(displayInput, select);
      field.appendChild(menu);

      const entry = { select, field, displayInput, menu };
      m3SelectRegistry.push(entry);
      syncM3Select(entry);

      field.addEventListener('click', (e) => {
        if (e.target.closest('menu.bt-m3-menu')) return;
        e.stopPropagation();
        const wasOpen = menu.classList.contains('active');
        closeAllM3SelectMenus(menu);
        if (!wasOpen) {
          syncM3Select(entry);
          menu.classList.add('active');
        } else {
          menu.classList.remove('active');
        }
      });

      select.addEventListener('change', () => syncM3Select(entry));
    });

    document.addEventListener('click', () => closeAllM3SelectMenus(null));
  }

  initTabs('tabbed-filters-parent');
  initBeerM3Selects();
}());
