'use strict';

const has = Object.prototype.hasOwnProperty;
const unicodeBoundry = "[ \n\r\t!@#$%^&*()_\\-=+\\[\\]\\\\\\|;:'\",\\.\\/<>\\?`~:]+";
const CYR_WORD_BOUNDARY = '(?:(?<=[a-zA-Zа-яёА-ЯЁ0-9_])(?![a-zA-Zа-яёА-ЯЁ0-9_])|(?<![a-zA-Zа-яёА-ЯЁ0-9_])(?=[a-zA-Zа-яёА-ЯЁ0-9_]))';
const ports = {};
let enabled = true;
let initStorage = false;
let compiledStorage;

const MAX_HISTORY_ITEMS = 500;
let triggerHistory = {
  videos: [],
  subtitles: []
};
let historySaveTimer = null;
let isSavingHistory = false;
const oembedPendingIds = new Set();

function upgradeRegexPattern(pattern) {
  if (!pattern || typeof pattern !== 'string' || !pattern.includes('\\b')) return pattern;
  let out = '';
  let inCharClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\') {
      const next = pattern[i + 1];
      if (next === 'b' && !inCharClass) {
        out += CYR_WORD_BOUNDARY;
        i++;
        continue;
      }
      out += ch + (next || '');
      i++;
      continue;
    }
    if (ch === '[' && !inCharClass) inCharClass = true;
    else if (ch === ']' && inCharClass) inCharClass = false;
    out += ch;
  }
  return out;
}

const DEFAULT_JS_FUNCTION = `(video, objectType) => {

  return false;
}`;

function createDefaultStorage() {
  return {
    filterData: {
      videoId: ['// Add your video ID filters below', ''],
      channelId: ['// Add your channel ID filters below', ''],
      channelName: ['// Add your channel name filters below', ''],
      comment: ['// Add your comment filters below', ''],
      title: ['// Add your video title filters below', ''],
      subtitle: ['// Add your subtitle filters below', ''],
      vidLength: [null, null],
      javascript: DEFAULT_JS_FUNCTION,
    },
    options: {
      trending: false,
      mixes: false,
      shorts: false,
      movies: false,
      suggestions_only: false,
      autoplay: true,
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
      disable_comments: false,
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

  const normalized = {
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
      autoplay: rawOpts.autoplay !== undefined ? !!rawOpts.autoplay : true,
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
      disable_comments: !!rawOpts.disable_comments,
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

  return normalized;
}

let storage = createDefaultStorage();

function normalizeTriggerHistory(raw) {
  if (!raw || typeof raw !== 'object') {
    return { videos: [], subtitles: [], comments: [] };
  }
  return {
    videos: Array.isArray(raw.videos) ? raw.videos.slice(0, MAX_HISTORY_ITEMS) : [],
    subtitles: Array.isArray(raw.subtitles) ? raw.subtitles.slice(0, MAX_HISTORY_ITEMS) : [],
    comments: Array.isArray(raw.comments) ? raw.comments.slice(0, MAX_HISTORY_ITEMS) : []
  };
}

function scheduleSaveTriggerHistory() {
  if (historySaveTimer) clearTimeout(historySaveTimer);
  historySaveTimer = setTimeout(() => {
    historySaveTimer = null;
    isSavingHistory = true;
    chrome.storage.local.set({ triggerHistory }, () => {
      isSavingHistory = false;
    });
  }, 120);
}

async function enrichFromOembed(videoId) {
  if (!videoId || typeof videoId !== 'string' || videoId.length !== 11) return;
  if (oembedPendingIds.has(videoId)) return;
  oembedPendingIds.add(videoId);

  try {
    const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    if (!data || typeof data !== 'object') return;

    let updated = false;
    const authorName = typeof data.author_name === 'string' ? data.author_name.trim() : '';
    const title = typeof data.title === 'string' ? data.title.trim() : '';
    let channelIdFromUrl = '';
    if (typeof data.author_url === 'string') {
      const ucidMatch = data.author_url.match(/\/channel\/(UC[a-zA-Z0-9_-]+)/);
      const handleMatch = data.author_url.match(/\/(@[^/?#]+)/);
      if (ucidMatch) channelIdFromUrl = ucidMatch[1];
      else if (handleMatch) {
        try { channelIdFromUrl = decodeURIComponent(handleMatch[1]); } catch (e) { channelIdFromUrl = handleMatch[1]; }
      }
    }

    const updateList = (list) => {
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.videoId === videoId) {
          if (!item.title && title) {
            item.title = title;
            updated = true;
          }
          if (authorName && (!item.channelName || item.channelName.startsWith('@') || item.channelName.includes('\n') || item.channelName === item.channelId)) {
            item.channelName = authorName;
            updated = true;
          }
          if (!item.channelId && channelIdFromUrl) {
            item.channelId = channelIdFromUrl;
            updated = true;
          }
        }
      }
    };

    updateList(triggerHistory.videos);
    updateList(triggerHistory.subtitles);
    if (Array.isArray(triggerHistory.comments)) {
      for (let i = 0; i < triggerHistory.comments.length; i++) {
        const item = triggerHistory.comments[i];
        if (item.videoId === videoId && !item.videoTitle && title) {
          item.videoTitle = title;
          updated = true;
        }
      }
    }

    if (updated) {
      scheduleSaveTriggerHistory();
    }
  } catch (e) {
    // Ignore oembed errors
  } finally {
    setTimeout(() => oembedPendingIds.delete(videoId), 30000);
  }
}

function recordTriggerHistory(payload) {
  if (!payload || typeof payload !== 'object') return;
  if (!enabled) return;
  if (storage && storage.options && storage.options.save_history === false) return;

  const now = Date.now();
  const videoId = String(payload.videoId || '').trim();
  const validVideoId = (videoId && videoId !== 'undefined' && !videoId.startsWith('FE') && !videoId.startsWith('TAB_')) ? videoId : '';
  const title = String(payload.title || '').trim();
  function looksLikeViewsOrTime(str) {
    if (!str) return false;
    const t = String(str).trim().toLowerCase();
    return (
      /(просмотр|views?|watching|зрител|назад|\bago\b|streamed|трансляц|прямой эфир|live now)/i.test(t) ||
      /^\d[\d\s.,]*(?:тыс|млн|млрд|k|m|b)\.?$/i.test(t)
    );
  }

  function resolvePublishedDate(rawStr, refTs) {
    const s = String(rawStr || '').trim();
    if (!s) return '';
    // Already formatted DD.MM.YYYY or ~DD.MM.YYYY
    if (/^~?\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
    // ISO date YYYY-MM-DD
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

  let rawChannelName = String(payload.channelName || '').replace(/\s+/g, ' ').trim();
  if (rawChannelName.length > 4 && rawChannelName.length % 2 === 1) {
    const mid = Math.floor(rawChannelName.length / 2);
    if (rawChannelName[mid] === ' ' && rawChannelName.slice(0, mid) === rawChannelName.slice(mid + 1)) {
      rawChannelName = rawChannelName.slice(0, mid);
    }
  }
  let viewCount = String(payload.viewCount || '').trim();
  if (looksLikeViewsOrTime(rawChannelName)) {
    if (!viewCount && /(просмотр|views?|^\d)/i.test(rawChannelName)) viewCount = rawChannelName;
    rawChannelName = '';
  }
  const channelName = rawChannelName;
  const channelId = String(payload.channelId || '').trim();
  const isShort = !!payload.isShort;
  const duration = String(payload.duration || '').trim();
  const publishedTime = resolvePublishedDate(payload.publishedTime, now);
  const thumbnail = payload.thumbnail || (validVideoId ? `https://i.ytimg.com/vi/${validVideoId}/mqdefault.jpg` : '');

  if (payload.historyType === 'comment') {
    const commentText = String(payload.commentText || payload.text || '').trim();
    const authorName = String(payload.authorName || payload.channelName || '').replace(/\s+/g, ' ').trim();
    const authorChannelId = String(payload.authorChannelId || payload.channelId || '').trim();
    const commentId = String(payload.commentId || '').trim();
    const videoTitle = String(payload.videoTitle || payload.title || '').trim();
    if (!commentText && !authorName && !authorChannelId) return;

    const ruleType = String(payload.ruleType || 'comment').trim();
    const rule = String(payload.rule || '').trim();
    const matchedWord = String(payload.matchedWord || '').trim();
    const groupName = String(payload.groupName || (storage && storage.ruleGroupMap && rule && storage.ruleGroupMap[rule]) || '').trim();

    if (!Array.isArray(triggerHistory.comments)) triggerHistory.comments = [];
    const existingIdx = triggerHistory.comments.findIndex(item =>
      (commentId && item.commentId === commentId) ||
      (!commentId && item.commentText === commentText && item.authorName === authorName && item.videoId === validVideoId)
    );

    if (existingIdx !== -1) {
      const existing = triggerHistory.comments[existingIdx];
      if (commentText && !existing.commentText) existing.commentText = commentText;
      if (authorName && !existing.authorName) existing.authorName = authorName;
      if (authorChannelId && !existing.authorChannelId) existing.authorChannelId = authorChannelId;
      if (videoTitle && !existing.videoTitle) existing.videoTitle = videoTitle;
      if (rule && !existing.rule) {
        existing.rule = rule;
        existing.ruleType = ruleType;
      }
      if (matchedWord && !existing.matchedWord) existing.matchedWord = matchedWord;
      if (groupName && !existing.groupName) existing.groupName = groupName;
    } else {
      const newEntry = {
        id: `cmt_${now}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        commentId,
        commentText,
        authorName,
        authorChannelId,
        videoId: validVideoId,
        videoTitle,
        isShort,
        publishedTime,
        ruleType,
        rule,
        matchedWord,
        groupName
      };
      triggerHistory.comments.unshift(newEntry);
      if (triggerHistory.comments.length > MAX_HISTORY_ITEMS) {
        triggerHistory.comments.length = MAX_HISTORY_ITEMS;
      }
    }

    scheduleSaveTriggerHistory();
    if (validVideoId && !videoTitle) {
      enrichFromOembed(validVideoId);
    }
    return;
  }

  if (payload.historyType === 'subtitle') {
    if (!validVideoId && !title) return;
    const ruleType = 'subtitle';
    const rules = Array.isArray(payload.rules)
      ? [...new Set(payload.rules.map(r => String(r || '').trim()).filter(Boolean))]
      : (payload.rule ? [String(payload.rule).trim()] : []);
    const matchedWords = Array.isArray(payload.matchedWords)
      ? [...new Set(payload.matchedWords.map(w => String(w || '').trim()).filter(Boolean))]
      : [];
    const timecodes = Array.isArray(payload.timecodes) ? payload.timecodes.slice(0, 40) : [];
    const matchesCount = Number(payload.matchesCount) || timecodes.length;
    const summary = String(payload.summary || '').trim();

    const existingIdx = triggerHistory.subtitles.findIndex(item =>
      (validVideoId && item.videoId === validVideoId && item.ruleType === ruleType) ||
      (!validVideoId && title && item.title === title && item.ruleType === ruleType)
    );

    if (existingIdx !== -1) {
      const existing = triggerHistory.subtitles[existingIdx];
      if (title && !existing.title) existing.title = title;
      if (channelName && !existing.channelName) existing.channelName = channelName;
      if (channelId && !existing.channelId) existing.channelId = channelId;
      if (duration && !existing.duration) existing.duration = duration;
      if (viewCount && !existing.viewCount) existing.viewCount = viewCount;
      if (publishedTime && !existing.publishedTime) existing.publishedTime = publishedTime;
      if (thumbnail && !existing.thumbnail) existing.thumbnail = thumbnail;
      if (isShort) existing.isShort = true;
      if (rules.length > 0) existing.rules = [...new Set([...(existing.rules || []), ...rules])];
      if (matchedWords.length > 0) existing.matchedWords = [...new Set([...(existing.matchedWords || []), ...matchedWords])];
      if (timecodes.length >= (existing.timecodes ? existing.timecodes.length : 0)) {
        existing.timecodes = timecodes;
        existing.matchesCount = matchesCount;
      }
      if (summary && !existing.summary) existing.summary = summary;

      // Keep existing subtitle entry at its original position and timestamp
    } else {
      const newEntry = {
        id: `sub_${now}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: now,
        videoId: validVideoId,
        title,
        channelName,
        channelId,
        isShort,
        thumbnail,
        duration,
        viewCount,
        publishedTime,
        ruleType,
        rules,
        matchedWords,
        matchesCount,
        summary,
        timecodes
      };
      triggerHistory.subtitles.unshift(newEntry);
      if (triggerHistory.subtitles.length > MAX_HISTORY_ITEMS) {
        triggerHistory.subtitles.length = MAX_HISTORY_ITEMS;
      }
    }

    scheduleSaveTriggerHistory();
    if (validVideoId && (!title || !channelName || channelName.startsWith('@'))) {
      enrichFromOembed(validVideoId);
    }
    return;
  }

  // Video / Short trigger
  if (!validVideoId && !title) return;

  const ruleType = String(payload.ruleType || 'title').trim();
  const rule = String(payload.rule || '').trim();
  const matchedWord = String(payload.matchedWord || '').trim();
  const groupName = String(payload.groupName || (storage && storage.ruleGroupMap && rule && storage.ruleGroupMap[rule]) || '').trim();

  const existingIdx = triggerHistory.videos.findIndex(item =>
    (validVideoId && item.videoId === validVideoId) ||
    (!validVideoId && title && item.title === title && item.channelName === channelName)
  );

  if (existingIdx !== -1) {
    const existing = triggerHistory.videos[existingIdx];
    if (title && !existing.title) existing.title = title;
    if (channelName && !existing.channelName) existing.channelName = channelName;
    if (channelId && !existing.channelId) existing.channelId = channelId;
    if (duration && !existing.duration) existing.duration = duration;
    if (viewCount && !existing.viewCount) existing.viewCount = viewCount;
    if (publishedTime && !existing.publishedTime) existing.publishedTime = publishedTime;
    if (thumbnail && !existing.thumbnail) existing.thumbnail = thumbnail;
    if (isShort) existing.isShort = true;
    if (rule && (!existing.rule || existing.ruleType === 'shorts')) {
      existing.rule = rule;
      existing.ruleType = ruleType;
    }
    if (matchedWord && !existing.matchedWord) {
      existing.matchedWord = matchedWord;
    }
    if (groupName && !existing.groupName) {
      existing.groupName = groupName;
    }
    if (channelName && !channelName.startsWith('@') && (!existing.channelName || existing.channelName.startsWith('@'))) {
      existing.channelName = channelName;
    }
    // Keep existing video entry at its original position and timestamp
  } else {
    const newEntry = {
      id: `vid_${now}_${Math.random().toString(36).slice(2, 7)}`,
      timestamp: now,
      videoId: validVideoId,
      title,
      channelName,
      channelId,
      isShort,
      thumbnail,
      duration,
      viewCount,
      publishedTime,
      ruleType,
      rule,
      matchedWord,
      groupName
    };
    triggerHistory.videos.unshift(newEntry);
    if (triggerHistory.videos.length > MAX_HISTORY_ITEMS) {
      triggerHistory.videos.length = MAX_HISTORY_ITEMS;
    }
  }

  scheduleSaveTriggerHistory();
  if (validVideoId && (!title || !channelName || channelName.startsWith('@'))) {
    enrichFromOembed(validVideoId);
  }
}

const utils = {
  compileRegex(entriesArr, type) {
    if (!(entriesArr instanceof Array)) {
      return undefined;
    }
    if (entriesArr.length === 1 && entriesArr[0] === '') return [];

    const filtered = [...new Set(entriesArr.filter(x => !(!x || x === '' || x.startsWith('//'))))];

    return filtered.map((v) => {
      v = v.trim();

      if (['channelId', 'videoId'].includes(type)) {
        return [`^${v}$`, '', v];
      }

      const parts = /^\/(.*)\/(.*)$/.exec(v);
      if (parts !== null) {
        return [upgradeRegexPattern(parts[1]), parts[2], v];
      }

      return ['(^|' + unicodeBoundry + ')(' +
        v.replace(/[\\^$*+?.()|[\]{}]/g, '\\$&') +
        ')(' + unicodeBoundry + '|$)', 'i', v];
    });
  },

  compileAll(data) {
    const norm = normalizeConfig(data);
    const sendData = {
      filterData: {},
      options: norm.options,
      uiTheme: norm.uiTheme,
      uiAccent: norm.uiAccent,
      uiLang: norm.uiLang,
    };

    ['title', 'channelName', 'channelId', 'videoId', 'comment', 'subtitle'].forEach((p) => {
      const dataArr = this.compileRegex(norm.filterData[p], p);
      if (dataArr) {
        sendData.filterData[p] = dataArr;
      }
    });

    sendData.filterData.vidLength = norm.filterData.vidLength;
    sendData.filterData.javascript = norm.filterData.javascript;

    return sendData;
  },

  sendFilters(port) {
    try {
      port.postMessage({ type: 'filtersData', data: { storage, compiledStorage, enabled } });
    } catch (e) {}
  },

  sendFiltersToAll() {
    Object.keys(ports).forEach((p) => {
      try {
        ports[p].postMessage({ type: 'filtersData', data: { storage, compiledStorage, enabled } });
      } catch (e) {
        delete ports[p];
      }
    });
  },

  sendReloadToAll() {
    Object.keys(ports).forEach((p) => {
      try {
        ports[p].postMessage({ type: 'reloadRequired' });
      } catch (e) {
        delete ports[p];
      }
    });
  }
};

// Register listeners synchronously at top-level so MV3 service worker wake-ups never drop connections
let nextPortId = 1;
chrome.runtime.onConnect.addListener((port) => {
  const key = (port.sender && (port.sender.contextId || `${port.sender.tab?.id || 0}_${port.sender.frameId || 0}`)) || `port_${nextPortId++}`;
  ports[key] = port;

  port.onDisconnect.addListener(() => {
    delete ports[key];
  });

  port.onMessage.addListener((msg) => {
    if (!msg) return;
    switch (msg.type) {
      case 'contextBlock': {
        if (!storage.filterData[msg.data.type]) {
          storage.filterData[msg.data.type] = [];
        }
        storage.filterData[msg.data.type].push(...msg.data.entries);
        compiledStorage = utils.compileAll(storage);
        chrome.storage.local.set({ storageData: storage });
        utils.sendFiltersToAll();
        break;
      }
      case 'requestFiltersData': {
        if (initStorage) {
          utils.sendFilters(port);
        }
        break;
      }
      case 'logTriggerHistory': {
        recordTriggerHistory(msg.data);
        break;
      }
    }
  });

  if (initStorage) {
    utils.sendFilters(port);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || !msg.type) return false;
  switch (msg.type) {
    case 'logTriggerHistory': {
      recordTriggerHistory(msg.data);
      sendResponse({ ok: true });
      return false;
    }
    case 'clearTriggerHistory': {
      const target = msg.target || 'all';
      if (target === 'videos') {
        triggerHistory.videos = [];
      } else if (target === 'subtitles') {
        triggerHistory.subtitles = [];
      } else if (target === 'comments') {
        triggerHistory.comments = [];
      } else {
        triggerHistory = { videos: [], subtitles: [], comments: [] };
      }
      isSavingHistory = true;
      chrome.storage.local.set({ triggerHistory }, () => {
        isSavingHistory = false;
        sendResponse({ ok: true, triggerHistory });
      });
      return true;
    }
    case 'deleteTriggerHistoryItem': {
      const target = (msg.target === 'subtitles' || msg.target === 'comments') ? msg.target : 'videos';
      const itemId = msg.id;
      if (itemId && Array.isArray(triggerHistory[target])) {
        triggerHistory[target] = triggerHistory[target].filter(item => item.id !== itemId);
        isSavingHistory = true;
        chrome.storage.local.set({ triggerHistory }, () => {
          isSavingHistory = false;
          sendResponse({ ok: true, triggerHistory });
        });
        return true;
      }
      sendResponse({ ok: false });
      return false;
    }
    default:
      return false;
  }
});

chrome.storage.onChanged.addListener((changes) => {
  if (has.call(changes, 'storageData')) {
    storage = normalizeConfig(changes.storageData.newValue);
    compiledStorage = utils.compileAll(storage);
    initStorage = true;
    utils.sendFiltersToAll();
  }
  if (has.call(changes, 'enabled')) {
    enabled = changes.enabled.newValue;
    utils.sendFiltersToAll();
  }
  if (has.call(changes, 'triggerHistory') && !isSavingHistory) {
    triggerHistory = normalizeTriggerHistory(changes.triggerHistory.newValue);
  }
});

chrome.storage.local.get(['storageData', 'enabled', 'triggerHistory'], (data) => {
  if (data !== undefined && data.storageData) {
    storage = normalizeConfig(data.storageData);
    compiledStorage = utils.compileAll(storage);
  } else {
    storage = createDefaultStorage();
    compiledStorage = utils.compileAll(storage);
  }
  if (data && Object.hasOwn(data, 'enabled')) {
    enabled = data.enabled;
  }
  if (data && data.triggerHistory) {
    triggerHistory = normalizeTriggerHistory(data.triggerHistory);
  }
  initStorage = true;
  utils.sendFiltersToAll();
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === chrome.runtime.OnInstalledReason.UPDATE) {
    utils.sendReloadToAll();
  }
});