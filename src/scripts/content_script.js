(function () {
  'use strict';

  let port;
  let globalStorage;
  let compiledStorage;
  let enabled = true;
  let storageReady = false;

  const subtitlesByVideoId = new Map();
  const networkBlockedVideoIds = new Set();
  const allowedCommentsVideos = new Set();

  function isDebugModeEnabled() {
    return !!(enabled && compiledStorage && compiledStorage.options && compiledStorage.options.debug_mode);
  }

  function btContentDebugLog(tag, action, details, isBlocked = false) {
    if (!isDebugModeEnabled()) return;
    const badgeStyle = isBlocked
      ? 'background:#dc2626;color:#fff;padding:2px 6px;border-radius:4px;font-weight:bold;'
      : 'background:#059669;color:#fff;padding:2px 6px;border-radius:4px;font-weight:bold;';
    const tagStyle = 'color:#6ee7b7;font-weight:bold;';
    try {
      console.log(`%c[BlockTube Debug]%c [${tag}] ${action}`, badgeStyle, tagStyle, details || '');
    } catch (e) {}
  }

  const BLOCK_ICON_SVG = '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" style="margin-right:4px;flex-shrink:0;"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z"/></svg>';

  function createDebugBadge(labelText) {
    const badge = document.createElement('span');
    badge.className = 'blocktube-debug-badge';
    badge.innerHTML = BLOCK_ICON_SVG;
    const textSpan = document.createElement('span');
    textSpan.textContent = labelText;
    badge.appendChild(textSpan);
    return badge;
  }

  const utils = {
    sendStorage() {
      if (!storageReady) return;
      window.postMessage({
        from: 'BLOCKTUBE_CONTENT',
        type: 'storageData',
        data: enabled ? (compiledStorage || globalStorage) : undefined,
      }, document.location.origin);
    },
    sendReload(msg, duration) {
      window.postMessage({
        from: 'BLOCKTUBE_CONTENT',
        type: 'reloadRequired',
        data: { msg, duration }
      }, document.location.origin);
    }
  };

  function sendTriggerHistory(payload) {
    if (!enabled || !payload) {
      console.warn('[AntiShit Diag][content] sendTriggerHistory skipped', { enabled, hasPayload: !!payload });
      return;
    }
    const opts = (compiledStorage && compiledStorage.options) || (globalStorage && globalStorage.options) || {};
    if (!opts.save_history) {
      console.warn('[AntiShit Diag][content] sendTriggerHistory skipped: save_history === false');
      return;
    }
    console.log('[AntiShit Diag][content] sendTriggerHistory ->', {
      historyType: payload.historyType,
      videoId: payload.videoId,
      title: (payload.title || '').slice(0, 40),
      hasToken: !!payload.notInterestedToken,
      hasPort: !!port
    });
    try {
      if (port) {
        port.postMessage({ type: 'logTriggerHistory', data: payload });
      } else {
        chrome.runtime.sendMessage({ type: 'logTriggerHistory', data: payload });
      }
    } catch (e) {
      console.warn('[AntiShit Diag][content] port.postMessage failed, trying runtime.sendMessage:', e);
      try {
        chrome.runtime.sendMessage({ type: 'logTriggerHistory', data: payload });
      } catch (err) {
        console.error('[AntiShit Diag][content] runtime.sendMessage FAILED:', err);
      }
    }
  }

  const events = {
    contextBlock(data) {
      if (!data || !data.info || !data.info.id) return;

      const options = {
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric"
      };
      const now = new Intl.DateTimeFormat(undefined, options).format(new Date());
      const entries = [`// Blocked by context menu (${data.info.text || data.info.id}) (${now})`];
      const id = Array.isArray(data.info.id) ? data.info.id : [data.info.id];
      entries.push(...id);
      entries.push('');
      try {
        port.postMessage({ 'type': 'contextBlock', 'data': { 'type': data.type, 'entries': entries } });
      } catch (e) {}
    }
  };

  let lastStorageHash = '';

  function connectToPort() {
    try {
      port = chrome.runtime.connect();
    } catch (e) {
      return;
    }

    port.onMessage.addListener((msg) => {
      switch (msg.type) {
        case 'filtersData': {
          if (msg.data) {
            const newHash = JSON.stringify({ c: msg.data.compiledStorage, e: msg.data.enabled });
            const isIdentical = (storageReady && newHash === lastStorageHash);
            lastStorageHash = newHash;

            globalStorage = msg.data.storage;
            compiledStorage = msg.data.compiledStorage;
            enabled = msg.data.enabled !== undefined ? !!msg.data.enabled : true;
            storageReady = true;
            utils.sendStorage();
            if (document.documentElement) {
              document.documentElement.classList.toggle('bt-hide-ai-chat', !!(enabled && compiledStorage && compiledStorage.options && compiledStorage.options.ai_chat));
            }

            if (isIdentical) break;

            if (enabled) {
              resetProcessedCardsForRescan();
              scheduleProcessCards();
              if (isWatchOrShortsPage()) {
                const v = getVideoId();
                if (isShortsPage()) {
                  checkActiveShortsFilter(v);
                } else if (isWatchPage()) {
                  checkActiveWatchFilter(v);
                }
                const cachedRaw = subtitlesByVideoId.get(v) || (latestSubtitlesVideoId === v ? latestRawSubtitles : null);
                if (cachedRaw) {
                  evaluateLocalSubtitles(v, cachedRaw);
                } else {
                  handleWatchNavigation();
                }
              }
            } else {
              restoreAllCards();
              hideBanner(true);
            }
          }
          break;
        }
        case 'reloadRequired': {
          utils.sendReload();
          break;
        }
        case 'executeNotInterestedFeedback': {
          window.postMessage({
            from: 'BLOCKTUBE_CONTENT',
            type: 'executeNotInterestedFeedback',
            data: { requestId: msg.requestId, items: msg.items || [] }
          }, document.location.origin);
          break;
        }
        default:
          break;
      }
    });

    port.onDisconnect.addListener(() => {
      setTimeout(connectToPort, 200);
    });

    setTimeout(() => {
      if (!storageReady && port) {
        try { port.postMessage({ type: 'requestFiltersData' }); } catch (e) {}
      }
    }, 150);
  }

  connectToPort();

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.from !== 'BLOCKTUBE_PAGE') return;

    switch (event.data.type) {
      case 'contextBlockData': {
        events.contextBlock(event.data.data);
        break;
      }
      case 'logTriggerHistory': {
        sendTriggerHistory(event.data.data);
        break;
      }
      case 'notInterestedResult': {
        try {
          if (port) port.postMessage({ type: 'notInterestedResult', data: event.data.data });
        } catch (e) {}
        break;
      }
      case 'notInterestedFeedbackResponse': {
        const d = event.data.data || {};
        try {
          if (port) {
            port.postMessage({
              type: 'notInterestedFeedbackResponse',
              requestId: d.requestId,
              results: d.results || [],
              error: d.error || ''
            });
          }
        } catch (e) {}
        break;
      }
      case 'ready': {
        utils.sendStorage();
        break;
      }
      case 'commentsOverrideChanged': {
        const d = event.data.data || {};
        if (d.videoId) {
          if (d.allowed) allowedCommentsVideos.add(d.videoId);
          else allowedCommentsVideos.delete(d.videoId);
        }
        enforceDisabledCommentsDom();
        if (isShortsPage()) {
          injectShortsDropdownMenuItems();
        }
        break;
      }
      case 'aiSummarySnippets': {
        if (Array.isArray(event.data.data)) {
          let added = false;
          event.data.data.forEach((snippet) => {
            if (registerAiSummarySnippet(snippet)) added = true;
          });
          if (added) scheduleProcessCards();
        }
        break;
      }
      case 'videoBlockedAtPlayer':
      case 'shortBlockedAtNetwork': {
        const blockedId = event.data.data && event.data.data.videoId;
        const blockReason = (event.data.data && event.data.data.reason) || event.data.type;
        if (blockedId) {
          networkBlockedVideoIds.add(blockedId);
        }
        if (!enabled) break;
        if (isShortsPage()) {
          if (!blockedId || blockedId === getVideoId()) {
            window.postMessage({ type: 'YTG_KILL_BLOCKED_SHORT', videoId: blockedId || getVideoId() }, '*');
            btContentDebugLog(
              'Событие сети',
              `[BLOCK] Активный Short (${blockedId || getVideoId()}) заблокирован на сетевом уровне — выполняем пропуск`,
              { videoId: blockedId || getVideoId(), reason: blockReason },
              true
            );
            skipToNextVideoOrShort(false);
          } else {
            btContentDebugLog(
              'Префетч сети',
              `[BLOCK] Будущий Short (${blockedId}) помечен как заблокированный в префетче`,
              { videoId: blockedId, reason: blockReason },
              true
            );
          }
        } else if (isWatchPage()) {
          const opts = (compiledStorage && compiledStorage.options) || {};
          if (!opts.suggestions_only && (!blockedId || blockedId === getVideoId())) {
            skipToNextVideoOrShort(false);
          }
        }
        break;
      }
      default:
        break;
    }
  }, true);

  function isShortsPage() {
    return window.location.pathname.startsWith('/shorts/');
  }

  function isWatchPage() {
    return window.location.pathname.startsWith('/watch');
  }

  function isWatchOrShortsPage() {
    return isWatchPage() || isShortsPage();
  }

  function getVideoId() {
    if (isShortsPage()) {
      const parts = window.location.pathname.split('/');
      return parts[2] ? parts[2].split('?')[0] : null;
    }
    const params = new URLSearchParams(window.location.search);
    return params.get('v');
  }

  function getActiveReelRenderer() {
    return document.querySelector('ytd-shorts ytd-reel-video-renderer[is-active]') ||
           document.querySelector('ytd-reel-video-renderer[is-active]');
  }

  function getLang() {
    return (globalStorage && globalStorage.uiLang) || (compiledStorage && compiledStorage.uiLang) || 'ru';
  }

  const CARD_SELECTORS = [
    'ytd-rich-item-renderer',
    'ytd-video-renderer',
    'ytd-compact-video-renderer',
    'ytd-grid-video-renderer',
    'ytd-reel-item-renderer',
    'ytd-reel-shelf-renderer',
    'ytd-rich-shelf-renderer',
    'grid-shelf-view-model',
    'yt-lockup-view-model',
    '.shortsLockupViewModelHost',
    'ytd-comment-renderer',
    'ytd-channel-renderer',
    'ytm-video-with-context-renderer',
    'ytm-reel-item-renderer',
    'ytm-compact-video-renderer'
  ].join(',');

  const EXPANDABLE_METADATA_SELECTORS = [
    '#expandable-metadata',
    'ytd-expandable-metadata-renderer',
    'yt-expandable-metadata-view-model',
    'video-summary-content-view-model'
  ].join(',');

  const AI_SUMMARY_SPARK_PATH_PREFIX = 'M480-80q0-83-31.5-156';
  const AI_SUMMARY_LABEL_RE = /^(конспект|краткий пересказ от ии|краткое содержание|сводка от ии|summary|ai summary|ai-generated summary)$/i;
  const CHAPTER_LABEL_RE = /(совпадение с эпизодом|ключевые моменты|эпизоды|главы|key moments|chapters)/i;

  function isAiSummaryMetadataElement(metadataEl) {
    if (!metadataEl) return false;
    const tag = metadataEl.tagName ? metadataEl.tagName.toLowerCase() : '';
    if (tag === 'video-summary-content-view-model') return true;

    const isEpisodeOrChapter = Boolean(
      metadataEl.querySelector(
        'ytd-macro-markers-list-item-renderer, ytd-horizontal-card-list-renderer, macro-markers-list-item-view-model, yt-chapter-card-view-model'
      )
    );
    if (isEpisodeOrChapter) return false;

    const labelEl = metadataEl.querySelector(
      '.ytExpandableMetadataHeaderViewModelCollapsedLabel, .ytExpandableMetadataHeaderViewModelExpandedLabel, #header-text, #label'
    );
    const labelText = labelEl ? (labelEl.textContent || '').trim() : '';
    if (labelText && CHAPTER_LABEL_RE.test(labelText)) return false;

    const fullText = metadataEl.textContent || '';
    if (!labelText && fullText.includes('Совпадение с эпизодом')) return false;

    if (
      metadataEl.hasAttribute('has-video-summary') ||
      metadataEl.querySelector('video-summary-content-view-model')
    ) {
      return true;
    }

    if (labelText && AI_SUMMARY_LABEL_RE.test(labelText)) return true;

    const iconPaths = metadataEl.querySelectorAll('.ytExpandableMetadataHeaderViewModelIcon path, svg path');
    for (let i = 0; i < iconPaths.length; i++) {
      const d = iconPaths[i].getAttribute('d') || '';
      if (d.startsWith(AI_SUMMARY_SPARK_PATH_PREFIX)) return true;
    }

    return (
      fullText.includes('Краткий пересказ от ИИ') ||
      fullText.includes('Конспект')
    );
  }

  function getAiSummaryHideTarget(metadataEl) {
    const attachmentWrapper = metadataEl.closest('.ytLockupAttachmentsViewModelExpandableMetadata');
    const lockupAttachments = metadataEl.closest('lockup-attachments-view-model');
    if (lockupAttachments) {
      const attachments = lockupAttachments.querySelectorAll(':scope > .ytLockupAttachmentsViewModelAttachment');
      if (attachments.length <= 1) return lockupAttachments;
    }
    return attachmentWrapper || metadataEl;
  }

  const aiSummaryTextSnippets = new Set();

  function normalizeAiSummarySnippet(text) {
    if (typeof text !== 'string') return '';
    return text
      .replace(/\s+/g, ' ')
      .replace(/[…\.]+$/, '')
      .trim()
      .toLowerCase();
  }

  function registerAiSummarySnippet(text) {
    const norm = normalizeAiSummarySnippet(text);
    if (norm.length < 24) return false;
    const key = norm.slice(0, 60);
    if (aiSummaryTextSnippets.has(key)) return false;
    aiSummaryTextSnippets.add(key);
    return true;
  }

  function matchesRegisteredAiSummary(text) {
    if (aiSummaryTextSnippets.size === 0) return false;
    const norm = normalizeAiSummarySnippet(text);
    if (norm.length < 24) return false;
    const key60 = norm.slice(0, 60);
    if (aiSummaryTextSnippets.has(key60)) return true;
    for (const saved of aiSummaryTextSnippets) {
      const minLen = Math.min(saved.length, norm.length);
      if (minLen >= 24 && (norm.startsWith(saved.slice(0, minLen)) || saved.startsWith(norm.slice(0, minLen)))) {
        return true;
      }
    }
    return false;
  }

  function applyAiSummaryStateToElement(target, hideAiSummary, isDebug) {
    if (!target || !target.isConnected) return;
    if (hideAiSummary) {
      if (!isDebug) {
        target.style.setProperty('display', 'none', 'important');
        target.dataset.btAiSummaryHidden = 'true';
        target.classList.remove('blocktube-debug-faded');
        delete target.dataset.btHighlighted;
      } else {
        if (target.dataset.btAiSummaryHidden) {
          target.style.display = '';
          delete target.dataset.btAiSummaryHidden;
        }
        if (!target.dataset.btHighlighted) {
          target.classList.add('blocktube-debug-faded');
          const badge = createDebugBadge('AI Summary');
          target.prepend(badge);
          target.dataset.btHighlighted = 'true';
        }
      }
    } else if (target.dataset.btAiSummaryHidden || target.dataset.btHighlighted) {
      target.style.display = '';
      delete target.dataset.btAiSummaryHidden;
      target.classList.remove('blocktube-debug-faded');
      delete target.dataset.btHighlighted;
      target.querySelectorAll(':scope > .blocktube-debug-badge').forEach(b => b.remove());
    }
  }

  function processDuplicateAiSummaryRows(rootEl) {
    if (!rootEl || aiSummaryTextSnippets.size === 0) return;
    const hideAiSummary = compiledStorage && compiledStorage.options && compiledStorage.options.ai_summary;
    const isDebug = compiledStorage && compiledStorage.options && compiledStorage.options.debug_mode;
    const rows = rootEl.querySelectorAll(
      '.ytContentMetadataViewModelMetadataRow, .metadata-snippet-container, ytd-video-renderer #description-text'
    );
    rows.forEach((row) => {
      if (row.closest(EXPANDABLE_METADATA_SELECTORS)) return;
      const text = row.textContent || '';
      if (matchesRegisteredAiSummary(text)) {
        applyAiSummaryStateToElement(row, hideAiSummary, isDebug);
      }
    });
  }

  function handleExpandableMetadataElement(metadataEl) {
    if (!metadataEl || !metadataEl.isConnected) return;
    if (!isAiSummaryMetadataElement(metadataEl)) return;

    const titleEl = metadataEl.querySelector(
      '.ytExpandableMetadataHeaderViewModelCollapsedTitle, .ytExpandableMetadataHeaderViewModelExpandedTitle, #expanded-content, video-summary-content-view-model'
    );
    if (titleEl) {
      registerAiSummarySnippet(titleEl.textContent || '');
    }

    const target = getAiSummaryHideTarget(metadataEl);
    const hideAiSummary = compiledStorage && compiledStorage.options && compiledStorage.options.ai_summary;
    const isDebug = compiledStorage && compiledStorage.options && compiledStorage.options.debug_mode;

    applyAiSummaryStateToElement(target, hideAiSummary, isDebug);

    const parentCard = metadataEl.closest(CARD_SELECTORS);
    if (parentCard) {
      processDuplicateAiSummaryRows(parentCard);
    }
  }

  const CYR_WORD_BOUNDARY = '(?:(?<=[a-zA-Zа-яёА-ЯЁ0-9_])(?![a-zA-Zа-яёА-ЯЁ0-9_])|(?<![a-zA-Zа-яёА-ЯЁ0-9_])(?=[a-zA-Zа-яёА-ЯЁ0-9_]))';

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

  function getCompiledRegexList(type) {
    if (!compiledStorage || !compiledStorage.filterData || !compiledStorage.filterData[type]) return [];
    return compiledStorage.filterData[type].map(tuple => {
      try {
        const re = new RegExp(upgradeRegexPattern(tuple[0]), tuple[1]);
        re._rawRule = tuple[2] || tuple[0];
        return re;
      } catch (e) {
        return null;
      }
    }).filter(Boolean);
  }

  function findRegexMatch(text, regexList) {
    if (!text || !regexList || !regexList.length) return null;
    for (const re of regexList) {
      if (re.test(text)) {
        const m = text.match(re);
        return {
          rule: re,
          matchedWord: (m && m[0]) ? m[0].trim() : ''
        };
      }
    }
    return null;
  }

  function highlightWordInElement(containerEl, matchedWord) {
    if (!containerEl || !matchedWord || containerEl.dataset.btHighlighted === 'true') return;
    containerEl.dataset.btHighlighted = 'true';

    const displayWord = matchedWord.length > 28 ? matchedWord.slice(0, 25) + '...' : matchedWord;
    const badge = createDebugBadge(`"${displayWord}"`);

    const text = containerEl.textContent;
    try {
      const escaped = matchedWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const boundaryRe = new RegExp(`(?<![a-zа-яё0-9])${escaped}(?![a-zа-яё0-9])`, 'i');
      if (boundaryRe.test(text)) {
        containerEl.innerHTML = text.replace(boundaryRe, '<mark class="blocktube-debug-highlight">$&</mark>');
      } else {
        const fallbackRe = new RegExp(escaped, 'i');
        containerEl.innerHTML = text.replace(fallbackRe, '<mark class="blocktube-debug-highlight">$&</mark>');
      }
      containerEl.prepend(badge);
    } catch (e) {
      containerEl.prepend(badge);
    }
  }

  function extractCardIdsFromDom(card) {
    let videoId = '';
    let channelId = '';
    let channelHandle = '';

    const videoLink = card.querySelector('a[href*="/watch?v="], a[href*="/shorts/"]');
    if (videoLink) {
      const href = videoLink.getAttribute('href') || '';
      if (href.includes('/shorts/')) {
        const m = href.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
        if (m) videoId = m[1];
      } else {
        try {
          const u = new URL(href, window.location.origin);
          videoId = u.searchParams.get('v') || '';
        } catch (e) {}
      }
    }

    const chLink = card.querySelector('a[href*="/channel/"], a[href*="/@"]');
    if (chLink) {
      const href = chLink.getAttribute('href') || '';
      const ucidMatch = href.match(/\/channel\/(UC[a-zA-Z0-9_-]+)/);
      if (ucidMatch) channelId = ucidMatch[1];
      const handleMatch = href.match(/\/(@[^/?#]+)/);
      if (handleMatch) {
        try {
          channelHandle = decodeURIComponent(handleMatch[1]);
        } catch (e) {
          channelHandle = handleMatch[1];
        }
      }
    }

    return { videoId, channelId, channelHandle };
  }

  function processDomCard(card) {
    if (!card || !card.isConnected) return;
    if (!enabled) return;

    if (card.closest('ytd-reel-video-renderer, ytd-shorts')) return;

    const isStandaloneMetadata = card.matches && card.matches(EXPANDABLE_METADATA_SELECTORS);
    if (isStandaloneMetadata) {
      handleExpandableMetadataElement(card);
      return;
    }

    const metadataEls = card.querySelectorAll(EXPANDABLE_METADATA_SELECTORS);
    if (metadataEls.length > 0) {
      metadataEls.forEach(handleExpandableMetadataElement);
    }
    if (aiSummaryTextSnippets.size > 0) {
      processDuplicateAiSummaryRows(card);
    }

    const quickIds = extractCardIdsFromDom(card);
    const quickTitleEl = card.querySelector('#video-title, #video-title-link, .title, h3 a, .yt-lockup-metadata-view-model-wiz__title, .yt-lockup-metadata-view-model__title, .shortsLockupViewModelHostMetadataTitle, #title');
    const quickTitle = quickTitleEl ? (quickTitleEl.getAttribute('title') || quickTitleEl.textContent || '').trim() : '';
    const cardIdentityKey = `${quickIds.videoId || ''}|${quickTitle}`;
    if (card.dataset.btProcessed === 'true') {
      if (!cardIdentityKey || card.dataset.btCardKey === cardIdentityKey) return;
      delete card.dataset.btProcessed;
      card.classList.remove('blocktube-debug-faded');
      card.style.display = '';
      card.querySelectorAll('.blocktube-debug-badge').forEach(b => b.remove());
      card.querySelectorAll('[data-bt-highlighted]').forEach(el => delete el.dataset.btHighlighted);
    }
    if (cardIdentityKey) {
      card.dataset.btCardKey = cardIdentityKey;
    }

    const isDebug = enabled && compiledStorage && compiledStorage.options && compiledStorage.options.debug_mode;
    const blockShorts = enabled && compiledStorage && compiledStorage.options && compiledStorage.options.shorts;

    const isShort = card.tagName.toLowerCase() === 'ytd-reel-item-renderer' ||
                    card.tagName.toLowerCase() === 'ytd-reel-shelf-renderer' ||
                    card.tagName.toLowerCase() === 'grid-shelf-view-model' ||
                    card.classList.contains('shortsLockupViewModelHost') ||
                    card.hasAttribute('is-shorts') ||
                    card.querySelector('a[href*="/shorts/"], [is-shorts]');

    if (isShort && blockShorts) {
      card.dataset.btProcessed = 'true';
      if (!isDebug) {
        card.style.setProperty('display', 'none', 'important');
        return;
      } else {
        card.classList.add('blocktube-debug-faded');
        const titleEl = card.querySelector('#video-title, #video-title-link, h3 a, .yt-lockup-metadata-view-model-wiz__title, a[href*="/shorts/"]');
        if (titleEl && !titleEl.dataset.btHighlighted) {
          const badge = createDebugBadge('Shorts');
          titleEl.prepend(badge);
          titleEl.dataset.btHighlighted = 'true';
        }
        return;
      }
    }

    const { videoId, channelId, channelHandle } = extractCardIdsFromDom(card);
    const videoIdRules = getCompiledRegexList('videoId');
    const channelIdRules = getCompiledRegexList('channelId');

    const vidRuleHit = videoId ? findRegexMatch(videoId, videoIdRules) : null;
    const chRuleHit = (channelId && findRegexMatch(channelId, channelIdRules)) ||
                      (channelHandle && findRegexMatch(channelHandle, channelIdRules)) ||
                      (channelHandle && findRegexMatch(channelHandle.replace(/^@/, ''), channelIdRules));

    if ((videoId && networkBlockedVideoIds.has(videoId)) || vidRuleHit || chRuleHit) {
      card.dataset.btProcessed = 'true';
      card.style.setProperty('display', 'none', 'important');
      if (vidRuleHit || chRuleHit) {
        const tEl = card.querySelector('#video-title, #video-title-link, .title, h3 a, .yt-lockup-metadata-view-model-wiz__title, .yt-lockup-metadata-view-model__title, .shortsLockupViewModelHostMetadataTitle, #title');
        const cEl = card.querySelector('#channel-name #text a, #channel-name #text, ytd-channel-name #text a, ytd-channel-name #text, #byline a, #byline');
        const hit = vidRuleHit || chRuleHit;
        sendTriggerHistory({
          historyType: 'video',
          videoId,
          title: tEl ? (tEl.getAttribute('title') || tEl.textContent || '').trim() : '',
          channelName: cEl ? (cEl.textContent || '').replace(/\s+/g, ' ').trim() : '',
          channelId: channelId || channelHandle,
          isShort: !!isShort,
          ruleType: vidRuleHit ? 'videoId' : 'channelId',
          rule: (hit.rule && hit.rule._rawRule) ? hit.rule._rawRule : String(hit.rule),
          matchedWord: hit.matchedWord || ''
        });
      }
      btContentDebugLog(
        'DOM Карточка',
        `[BLOCK] Скрыта карточка по ID (${videoId || channelId || channelHandle})`,
        { videoId, channelId, channelHandle },
        true
      );
      return;
    }

    let titleEl = null;
    let channelEl = null;
    let descSnippetEl = null;

    const isChannelCard = card.tagName.toLowerCase() === 'ytd-channel-renderer';

    if (isChannelCard) {
      titleEl = card.querySelector('#channel-title #text, ytd-channel-name #text, #text.ytd-channel-name');
      channelEl = null;
      descSnippetEl = card.querySelector('#description.ytd-channel-renderer, #description');
    } else {
      titleEl = card.querySelector('#video-title, #video-title-link, .title, #content-text, h3 a, .yt-lockup-metadata-view-model-wiz__title, .yt-lockup-metadata-view-model__title, .shortsLockupViewModelHostMetadataTitle, #title');
      channelEl = card.querySelector('#channel-name #text a, #channel-name #text, ytd-channel-name #text a, ytd-channel-name #text, #byline a, #byline');

      const allSnippetEls = card.querySelectorAll('.metadata-snippet-text, .metadata-snippet-container-one-line yt-formatted-string, .metadata-snippet-container yt-formatted-string, #description-text');
      for (let i = 0; i < allSnippetEls.length; i++) {
        const el = allSnippetEls[i];
        if (!el.closest('[hidden]') && !el.hasAttribute('hidden') && el.textContent.trim().length > 0) {
          descSnippetEl = el;
          break;
        }
      }
    }

    const titleText = titleEl ? (titleEl.getAttribute('title') || titleEl.textContent || '').trim() : '';
    const channelText = channelEl ? (channelEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
    const descText = descSnippetEl ? (descSnippetEl.textContent || '').trim() : '';

    if (channelText && findRegexMatch(channelText, channelIdRules)) {
      card.dataset.btProcessed = 'true';
      card.style.setProperty('display', 'none', 'important');
      return;
    }

    const titleRules = getCompiledRegexList('title');
    const channelRules = getCompiledRegexList('channelName');

    const allTextRules = [...titleRules, ...channelRules];

    const titleMatch = findRegexMatch(titleText, allTextRules);
    const channelMatch = findRegexMatch(channelText, allTextRules);
    const descMatch = findRegexMatch(descText, allTextRules);

    const match = titleMatch || channelMatch || descMatch;

    if (match) {
      card.dataset.btProcessed = 'true';
      const isCommentCard = card.tagName.toLowerCase() === 'ytd-comment-renderer';
      if (isCommentCard) {
        sendTriggerHistory({
          historyType: 'comment',
          commentText: titleText,
          authorName: channelText,
          authorChannelId: channelId || channelHandle,
          videoId: getVideoId() || '',
          isShort: isShortsPage(),
          ruleType: channelMatch && !titleMatch ? 'channelName' : 'comment',
          rule: (match.rule && match.rule._rawRule) ? match.rule._rawRule : String(match.rule),
          matchedWord: match.matchedWord || ''
        });
      } else {
        const durEl = card.querySelector('ytd-thumbnail-overlay-time-status-renderer, .badge-shape-wiz__text, ytm-thumbnail-overlay-time-status-renderer');
        const durText = durEl ? (durEl.textContent || '').trim() : '';
        const imgEl = card.querySelector('yt-image img, ytd-thumbnail img, img');
        const thumbUrl = (imgEl && imgEl.src && imgEl.src.startsWith('http')) ? imgEl.src : (videoId ? `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg` : '');
        sendTriggerHistory({
          historyType: 'video',
          videoId,
          title: titleText,
          channelName: channelText,
          channelId: channelId || channelHandle,
          isShort: !!isShort,
          thumbnail: thumbUrl,
          duration: (durText && durText !== 'SHORTS') ? durText : '',
          ruleType: channelMatch && !titleMatch ? 'channelName' : 'title',
          rule: (match.rule && match.rule._rawRule) ? match.rule._rawRule : String(match.rule),
          matchedWord: match.matchedWord || ''
        });
      }
      btContentDebugLog(
        'DOM Карточка',
        `[BLOCK] Совпадение по тексту в карточке: "${match.matchedWord}"`,
        { videoId, title: titleText, channel: channelText, rule: String(match.rule), matchedWord: match.matchedWord },
        true
      );
      if (!isDebug) {
        card.style.setProperty('display', 'none', 'important');
      } else {
        card.classList.add('blocktube-debug-faded');
        card.style.display = '';

        if (titleMatch && titleEl) {
          highlightWordInElement(titleEl, titleMatch.matchedWord);
        }
        if (descMatch && descSnippetEl) {
          highlightWordInElement(descSnippetEl, descMatch.matchedWord);
        }
        if (channelMatch && channelEl && channelEl !== titleEl) {
          highlightWordInElement(channelEl, channelMatch.matchedWord);
        }
      }
    }
  }

  let rafScheduled = false;

  function resetProcessedCardsForRescan() {
    CARD_SELECTORS.split(',').forEach(sel => {
      document.querySelectorAll(sel).forEach(card => {
        delete card.dataset.btProcessed;
      });
    });
  }

  const COMMENT_SHOW_ICON_PATH = 'M20 2H4a2 2 0 00-2 2v12a2 2 0 002 2h14l4 4V4a2 2 0 00-2-2Zm0 15.17L18.83 16H4V4h16v13.17ZM7 9h10v2H7V9Zm0-3h10v2H7V6Zm0 6h7v2H7v-2Z';
  const COMMENT_HIDE_ICON_PATH = 'M2.81 2.81 1.39 4.22 3 5.83V16a2 2 0 002 2h12.17l2.61 2.61 1.41-1.41L2.81 2.81ZM5 16V7.83L13.17 16H5ZM20 4v11.17l2 2V4a2 2 0 00-2-2H6.83l2 2H20Z';

  function isDisableCommentsActive() {
    return !!(enabled && compiledStorage && compiledStorage.options && compiledStorage.options.disable_comments);
  }

  function isCommentsAllowedForCurrentVideo() {
    const vid = getVideoId();
    return !!(vid && allowedCommentsVideos.has(vid));
  }

  function getCommentsToggleText(isAllowed) {
    const isEn = getLang() === 'en';
    if (isEn) {
      return isAllowed ? 'Hide comments' : 'Show comments';
    }
    return isAllowed ? 'Скрыть комментарии' : 'Показать комментарии';
  }

  function requestToggleCommentsForCurrentVideo(openPanel = false) {
    const vid = getVideoId();
    if (!vid) return;
    window.postMessage({
      from: 'BLOCKTUBE_CONTENT',
      type: 'toggleCommentsForVideo',
      data: { videoId: vid, openPanel: !!openPanel }
    }, document.location.origin);
  }

  function requestHydrateDisabledCommentsMsg() {
    window.postMessage({
      from: 'BLOCKTUBE_CONTENT',
      type: 'hydrateDisabledCommentsMsg'
    }, document.location.origin);
  }

  function createNativeDisabledCommentsFallbackContainer(id, className) {
    const wrap = document.createElement('div');
    if (id) wrap.id = id;
    wrap.className = className;
    const msgRenderer = document.createElement('ytd-message-renderer');
    msgRenderer.className = 'style-scope ytd-item-section-renderer';
    wrap.appendChild(msgRenderer);
    return wrap;
  }

  function getCommentEngagementPanels() {
    const result = new Set();
    document.querySelectorAll(
      'ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"], ytd-engagement-panel-section-list-renderer[panel-identifier="engagement-panel-comments-section"]'
    ).forEach(p => result.add(p));

    document.querySelectorAll('ytd-engagement-panel-section-list-renderer').forEach(p => {
      if (result.has(p)) return;
      const tid = (p.getAttribute('target-id') || p.getAttribute('panel-identifier') || '').toLowerCase();
      if (tid.includes('comment')) {
        result.add(p);
        return;
      }
      const titleEl = p.querySelector('#header #title-text');
      const titleTxt = titleEl ? (titleEl.textContent || '').trim().toLowerCase() : '';
      if (titleTxt === 'комментарии' || titleTxt === 'comments') {
        result.add(p);
      }
    });
    return Array.from(result);
  }

  function removeShortsPanelCommentsToggleButton() {
    document.querySelectorAll('.bt-comments-toggle-btn').forEach(el => el.remove());
  }

  function syncShortsPanelCommentsToggleButton(panel, isAllowed) {
    if (!panel) return;
    const header = panel.querySelector('#header');
    if (!header) return;
    const visibilityBtn = header.querySelector('#visibility-button');
    const actionButtons = header.querySelector('#action-buttons');
    if (!visibilityBtn && !actionButtons) return;

    const label = getCommentsToggleText(isAllowed);
    const svgPath = isAllowed ? COMMENT_HIDE_ICON_PATH : COMMENT_SHOW_ICON_PATH;

    let btnRenderer = header.querySelector('.bt-comments-toggle-btn');
    if (!btnRenderer) {
      btnRenderer = document.createElement('ytd-button-renderer');
      btnRenderer.className = 'style-scope ytd-engagement-panel-title-header-renderer bt-comments-toggle-btn';
      btnRenderer.setAttribute('button-renderer', '');
      btnRenderer.setAttribute('button-next', '');
      btnRenderer.innerHTML = `
        <yt-button-shape>
          <button class="ytSpecButtonShapeNextHost ytSpecButtonShapeNextText ytSpecButtonShapeNextMono ytSpecButtonShapeNextSizeM ytSpecButtonShapeNextIconOnlyDefault ytSpecButtonShapeNextEnableBackdropFilterExperiment ytSpecButtonShapeNextMainstageIconSize ytSpecButtonShapeNextMainstagePadding" title="${label}" aria-label="${label}">
            <div aria-hidden="true" class="ytSpecButtonShapeNextIcon ytSpecButtonShapeNextElevatedContent">
              <span class="ytIconWrapperHost" style="width: 24px; height: 24px;">
                <span class="yt-icon-shape ytSpecIconShapeHost">
                  <div style="width: 100%; height: 100%; display: block; fill: currentcolor;">
                    <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24" focusable="false" aria-hidden="true" style="pointer-events: none; display: inherit; width: 100%; height: 100%;"><path d="${svgPath}"></path></svg>
                  </div>
                </span>
              </span>
            </div>
            <yt-touch-feedback-shape aria-hidden="true" class="ytSpecTouchFeedbackShapeHost ytSpecTouchFeedbackShapeTouchResponse">
              <div class="ytSpecTouchFeedbackShapeStroke"></div>
              <div class="ytSpecTouchFeedbackShapeFill"></div>
            </yt-touch-feedback-shape>
          </button>
        </yt-button-shape>
        <tp-yt-paper-tooltip offset="8" disable-upgrade=""></tp-yt-paper-tooltip>
      `;
      const btn = btnRenderer.querySelector('button');
      if (btn) {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          requestToggleCommentsForCurrentVideo(false);
        });
      }
      if (visibilityBtn && visibilityBtn.parentElement) {
        visibilityBtn.parentElement.insertBefore(btnRenderer, visibilityBtn);
      } else if (actionButtons) {
        actionButtons.appendChild(btnRenderer);
      }
    } else {
      const btn = btnRenderer.querySelector('button');
      if (btn) {
        if (btn.getAttribute('aria-label') !== label) {
          btn.setAttribute('aria-label', label);
          btn.setAttribute('title', label);
        }
      }
      const pathEl = btnRenderer.querySelector('svg path');
      if (pathEl && pathEl.getAttribute('d') !== svgPath) {
        pathEl.setAttribute('d', svgPath);
      }
    }
  }

  function restoreDisabledCommentsDom() {
    document.querySelectorAll('#bt-disabled-comments-msg, .bt-disabled-comments-panel-msg').forEach(el => el.remove());
    document.querySelectorAll('[data-bt-comments-hidden="true"]').forEach(el => {
      el.style.removeProperty('display');
      delete el.dataset.btCommentsHidden;
    });
  }

  function enforceDisabledCommentsDom() {
    const disableComments = isDisableCommentsActive();
    if (!disableComments) {
      allowedCommentsVideos.clear();
      restoreDisabledCommentsDom();
      removeShortsPanelCommentsToggleButton();
      return;
    }

    const isAllowedHere = isCommentsAllowedForCurrentVideo();
    const commentPanels = getCommentEngagementPanels();
    commentPanels.forEach(panel => {
      syncShortsPanelCommentsToggleButton(panel, isAllowedHere);
    });

    if (isAllowedHere) {
      restoreDisabledCommentsDom();
      return;
    }

    const watchComments = document.querySelector('ytd-comments#comments');
    if (watchComments) {
      const innerSections = watchComments.querySelector('ytd-item-section-renderer#sections');
      if (innerSections) {
        const nativeMsg = innerSections.querySelector('ytd-message-renderer');
        const hasNativeMsg = !!(nativeMsg && (nativeMsg.textContent || '').includes('AntiShit'));
        const hasRealComments = !!innerSections.querySelector('ytd-comment-thread-renderer');
        if (hasNativeMsg && !hasRealComments) {
          if (innerSections.dataset.btCommentsHidden === 'true' || innerSections.style.display === 'none') {
            innerSections.style.removeProperty('display');
            delete innerSections.dataset.btCommentsHidden;
          }
          const customMsg = watchComments.querySelector('#bt-disabled-comments-msg');
          if (customMsg) customMsg.remove();
        } else {
          innerSections.style.setProperty('display', 'none', 'important');
          innerSections.dataset.btCommentsHidden = 'true';
          let msgEl = watchComments.querySelector('#bt-disabled-comments-msg');
          if (!msgEl) {
            msgEl = createNativeDisabledCommentsFallbackContainer('bt-disabled-comments-msg', 'style-scope ytd-item-section-renderer');
            watchComments.appendChild(msgEl);
          }
          requestHydrateDisabledCommentsMsg();
        }
      }
    }

    document.querySelectorAll('ytd-comments-entry-point-header-renderer').forEach(teaser => {
      teaser.style.setProperty('display', 'none', 'important');
      teaser.dataset.btCommentsHidden = 'true';
    });

    commentPanels.forEach(panel => {
      const ctxInfo = panel.querySelector('#contextual-info');
      if (ctxInfo) {
        ctxInfo.style.setProperty('display', 'none', 'important');
        ctxInfo.dataset.btCommentsHidden = 'true';
      }
      const subMenu = panel.querySelector('#sort-menu, #menu yt-sort-filter-sub-menu-renderer');
      if (subMenu) {
        subMenu.style.setProperty('display', 'none', 'important');
        subMenu.dataset.btCommentsHidden = 'true';
      }
      const contentBox = panel.querySelector('#content');
      if (!contentBox) return;

      let nativeChild = null;
      Array.from(contentBox.children).forEach(child => {
        if (child.classList.contains('bt-disabled-comments-panel-msg')) return;
        const hasNative = !!(child.querySelector('ytd-message-renderer') && (child.textContent || '').includes('AntiShit') && !child.querySelector('ytd-comment-thread-renderer'));
        if (hasNative) {
          nativeChild = child;
          if (child.dataset.btCommentsHidden === 'true' || child.style.display === 'none') {
            child.style.removeProperty('display');
            delete child.dataset.btCommentsHidden;
          }
          return;
        }
        child.style.setProperty('display', 'none', 'important');
        child.dataset.btCommentsHidden = 'true';
      });

      let panelMsg = contentBox.querySelector('.bt-disabled-comments-panel-msg');
      if (nativeChild) {
        if (panelMsg) panelMsg.remove();
      } else {
        if (!panelMsg) {
          panelMsg = createNativeDisabledCommentsFallbackContainer('', 'bt-disabled-comments-panel-msg style-scope ytd-item-section-renderer');
          contentBox.appendChild(panelMsg);
        }
        requestHydrateDisabledCommentsMsg();
      }
    });
  }

  function restoreAllCards() {
    restoreDisabledCommentsDom();
    CARD_SELECTORS.split(',').forEach(sel => {
      document.querySelectorAll(sel).forEach(card => {
        card.style.display = '';
        card.classList.remove('blocktube-debug-faded');
        delete card.dataset.btProcessed;
        const titleEl = card.querySelector('#video-title, #video-title-link, .title, #title');
        if (titleEl) delete titleEl.dataset.btHighlighted;
      });
    });
    document.querySelectorAll('.blocktube-debug-badge').forEach(b => b.remove());
    document.querySelectorAll(`${EXPANDABLE_METADATA_SELECTORS}, [data-bt-ai-summary-hidden], .ytLockupAttachmentsViewModelExpandableMetadata, lockup-attachments-view-model`).forEach(el => {
      el.style.display = '';
      el.classList.remove('blocktube-debug-faded');
      delete el.dataset.btHighlighted;
      delete el.dataset.btAiSummaryHidden;
    });
  }

  function scheduleProcessCards() {
    if (!enabled) {
      restoreAllCards();
      return;
    }
    if (rafScheduled) return;
    rafScheduled = true;
    requestAnimationFrame(() => {
      rafScheduled = false;
      document.querySelectorAll(CARD_SELECTORS).forEach(processDomCard);
      document.querySelectorAll(EXPANDABLE_METADATA_SELECTORS).forEach(processDomCard);
      if (aiSummaryTextSnippets.size > 0) {
        processDuplicateAiSummaryRows(document);
      }
      enforceDisabledCommentsDom();
      if (isShortsPage()) {
        ensureShortsQuickActionMounted();
        bindShortsMenuButtonClick();
        injectShortsDropdownMenuItems();
      } else {
        cleanupShortsDropdownMenuItems();
      }
    });
  }

  const skippedVideosSet = new Set();
  const skipRetryCounts = new Map();
  let lastSkippedTimestamp = 0;
  let lastLoggedShortsOkId = null;
  let lastLoggedSubtitlesKey = null;
  let pausedShortsSubVideoId = null;

  function requestVideoMetaFromBridge(videoId) {
    return new Promise((resolve) => {
      let resolved = false;
      function handler(event) {
        if (event.source !== window || !event.data) return;
        if (event.data.type === 'YTG_RESPONSE_VIDEO_META' && event.data.videoId === videoId) {
          window.removeEventListener('message', handler);
          resolved = true;
          resolve(event.data.meta || {});
        }
      }
      window.addEventListener('message', handler);
      window.postMessage({ type: 'YTG_REQUEST_VIDEO_META', videoId }, '*');
      setTimeout(() => {
        if (!resolved) {
          window.removeEventListener('message', handler);
          resolve({});
        }
      }, 650);
    });
  }

  function skipToNextVideoOrShort(forceManual = false) {
    const now = Date.now();
    const curId = getVideoId();

    if (now - lastSkippedTimestamp < 450) {
      return;
    }

    if (isShortsPage()) {
      if (!forceManual) {
        if (!curId || skippedVideosSet.has(curId)) {
          return;
        }
        skippedVideosSet.add(curId);
        if (skippedVideosSet.size > 200) {
          const first = skippedVideosSet.values().next().value;
          skippedVideosSet.delete(first);
        }
      }
      lastSkippedTimestamp = now;

      btContentDebugLog(
        'Действие: Пропуск Short',
        `[SKIP] Переход к следующему ролику (текущий id: ${curId}, ручной: ${forceManual})`,
        { videoId: curId, forceManual },
        true
      );

      window.postMessage({ type: 'YTG_KILL_BLOCKED_SHORT', videoId: curId }, '*');
      const activeReel = getActiveReelRenderer();
      const activeVid = (activeReel && activeReel.querySelector('video')) || document.querySelector('#shorts-player video');
      if (activeVid) {
        try { activeVid.pause(); } catch (e) {}
      }

      const shortsEl = document.querySelector('ytd-shorts');
      const downBtn = shortsEl && (
        shortsEl.querySelector('#navigation-button-down button') ||
        shortsEl.querySelector('#navigation-button-down yt-button-shape button') ||
        shortsEl.querySelector('#navigation-button-down ytd-button-renderer button')
      );

      window.postMessage({ type: 'YTG_SKIP_ACTIVE_SHORT', videoId: curId }, '*');

      if (!forceManual && curId) {
        setTimeout(() => {
          if (isShortsPage() && getVideoId() === curId) {
            const tries = (skipRetryCounts.get(curId) || 0) + 1;
            if (tries <= 4) {
              skipRetryCounts.set(curId, tries);
              skippedVideosSet.delete(curId);
              skipToNextVideoOrShort(false);
            }
          }
        }, 650);
      }
    } else if (isWatchPage()) {
      if (!forceManual) {
        if (!curId || skippedVideosSet.has(curId) || (now - lastSkippedTimestamp < 1200)) {
          return;
        }
        skippedVideosSet.add(curId);
      }
      lastSkippedTimestamp = now;

      const mainVid = document.querySelector('#movie_player video, video.html5-main-video');
      if (mainVid) {
        try { mainVid.pause(); } catch (e) {}
      }

      const relatedLinks = document.querySelectorAll('#related a[href*="/watch?v="], ytd-watch-next-secondary-results-renderer a[href*="/watch?v="]');
      const videoIdRules = getCompiledRegexList('videoId');
      for (let i = 0; i < relatedLinks.length; i++) {
        const a = relatedLinks[i];
        const card = a.closest('ytd-compact-video-renderer, yt-lockup-view-model, ytd-rich-item-renderer');
        if (card && card.style.display === 'none') continue;
        try {
          const u = new URL(a.getAttribute('href'), window.location.origin);
          const nextV = u.searchParams.get('v');
          if (nextV && nextV !== curId && !skippedVideosSet.has(nextV) && !networkBlockedVideoIds.has(nextV) && !findRegexMatch(nextV, videoIdRules)) {
            window.location.href = `/watch?v=${nextV}`;
            return;
          }
        } catch (e) {}
      }

      const nextBtn = document.querySelector('#movie_player .ytp-next-button');
      if (nextBtn && nextBtn.getAttribute('href')) {
        nextBtn.click();
      } else {
        window.location.href = '/';
      }
    }
  }

  function isElementActuallyVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('[hidden], [aria-hidden="true"]')) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function hasAiGeneratedBadgeInActiveShort() {
    const activeReel = getActiveReelRenderer();
    if (!activeReel) return false;

    const aiButtons = activeReel.querySelectorAll(
      'yt-reel-metapanel-view-model button[aria-label*="контент создан с помощью ИИ"], ' +
      'yt-reel-metapanel-view-model button[aria-label*="synthetic content"], ' +
      'yt-reel-metapanel-view-model button[aria-label*="Altered or synthetic"]'
    );
    for (let i = 0; i < aiButtons.length; i++) {
      if (isElementActuallyVisible(aiButtons[i])) return true;
    }

    const carouselBtns = activeReel.querySelectorAll('yt-reel-carousel-view-model .ytSpecButtonShapeNextButtonTextContent');
    for (let i = 0; i < carouselBtns.length; i++) {
      if (!isElementActuallyVisible(carouselBtns[i])) continue;
      const txt = (carouselBtns[i].textContent || '').trim();
      if (txt === 'ИИ' || txt === 'AI') return true;
    }
    return false;
  }

  async function checkActiveWatchFilter(videoId) {
    if (!enabled || !isWatchPage() || !videoId) return false;
    const opts = (compiledStorage && compiledStorage.options) || {};
    if (opts.suggestions_only) return false;

    if (networkBlockedVideoIds.has(videoId)) {
      skipToNextVideoOrShort(false);
      return true;
    }

    const videoIdRules = getCompiledRegexList('videoId');
    if (findRegexMatch(videoId, videoIdRules)) {
      skipToNextVideoOrShort(false);
      return true;
    }

    const meta = await requestVideoMetaFromBridge(videoId);
    if (!isWatchPage() || getVideoId() !== videoId) return false;

    const channelIdRules = getCompiledRegexList('channelId');
    if (meta.channelId && findRegexMatch(meta.channelId, channelIdRules)) {
      skipToNextVideoOrShort(false);
      return true;
    }

    const titleRules = getCompiledRegexList('title');
    const channelRules = getCompiledRegexList('channelName');
    const allTextRules = [...titleRules, ...channelRules];

    const domTitleEl = document.querySelector('ytd-watch-metadata h1 yt-formatted-string, #above-the-fold #title h1');
    const domChannelEl = document.querySelector('ytd-watch-metadata ytd-channel-name a, #upload-info ytd-channel-name a');

    const title = meta.title || (domTitleEl ? domTitleEl.textContent.trim() : '');
    const channelName = meta.channelName || (domChannelEl ? domChannelEl.textContent.trim() : '');

    const tHit = findRegexMatch(title, allTextRules);
    const cHit = findRegexMatch(channelName, allTextRules);

    btContentDebugLog(
      'Проверка Watch',
      (tHit || cHit) ? `[BLOCK] Ролик (${videoId}) совпал с фильтром` : `[OK] Ролик (${videoId}) чист`,
      { videoId, title, channelName, channelId: meta.channelId, matched: (tHit || cHit)?.matchedWord || null },
      !!(tHit || cHit)
    );

    if (tHit || cHit) {
      const hit = tHit || cHit;
      sendTriggerHistory({
        historyType: 'video',
        videoId,
        title,
        channelName,
        channelId: meta.channelId || '',
        isShort: false,
        duration: meta.lengthSeconds ? formatSecondsToTime(parseInt(meta.lengthSeconds, 10)) : '',
        viewCount: meta.viewCount || '',
        publishedTime: meta.publishDate || '',
        ruleType: tHit ? 'title' : 'channelName',
        rule: (hit.rule && hit.rule._rawRule) ? hit.rule._rawRule : String(hit.rule),
        matchedWord: hit.matchedWord || ''
      });
      if (!opts.debug_mode) {
        skipToNextVideoOrShort(false);
        return true;
      }
    }
    return false;
  }

  async function checkActiveShortsFilter(videoId) {
    if (!enabled || !isShortsPage() || !videoId) return false;

    if (networkBlockedVideoIds.has(videoId)) {
      window.postMessage({ type: 'YTG_KILL_BLOCKED_SHORT', videoId }, '*');
      btContentDebugLog(
        'Проверка Shorts',
        `[BLOCK] Short (${videoId}) находится в networkBlockedVideoIds — останавливаем плеер и пропускаем`,
        { videoId },
        true
      );
      skipToNextVideoOrShort(false);
      return true;
    }

    if (skippedVideosSet.has(videoId)) return true;

    const opts = (compiledStorage && compiledStorage.options) || {};

    const videoIdRules = getCompiledRegexList('videoId');
    const vidMatch = findRegexMatch(videoId, videoIdRules);
    if (vidMatch) {
      networkBlockedVideoIds.add(videoId);
      btContentDebugLog('Проверка Shorts', `[BLOCK] Заблокирован по Video ID (${videoId})`, { rule: String(vidMatch.rule) }, true);
      skipToNextVideoOrShort(false);
      return true;
    }

    const activeReel = getActiveReelRenderer();
    if (activeReel) {
      if (opts.block_ai_labeled && hasAiGeneratedBadgeInActiveShort()) {
        networkBlockedVideoIds.add(videoId);
        const domChEl = activeReel.querySelector('.ytReelChannelBarViewModelChannelName a, #channel-name a');
        const domTEl = activeReel.querySelector('.ytShortsVideoTitleViewModelShortsVideoTitle, h2.title');
        sendTriggerHistory({
          historyType: 'video',
          videoId,
          title: domTEl ? (domTEl.textContent || '').trim() : '',
          channelName: domChEl ? (domChEl.textContent || '').trim() : '',
          isShort: true,
          ruleType: 'aiLabeled',
          rule: 'ИИ',
          matchedWord: ''
        });
        btContentDebugLog('Проверка Shorts', `[BLOCK] Заблокирован по DOM-плашке ИИ (${videoId})`, { videoId }, true);
        skipToNextVideoOrShort(false);
        return true;
      }

      const domChannelEl = activeReel.querySelector('.ytReelChannelBarViewModelChannelName a, #channel-name a');
      const domTitleEl = activeReel.querySelector('.ytShortsVideoTitleViewModelShortsVideoTitle, h2.title');

      const domHandle = domChannelEl ? (domChannelEl.textContent || '').trim() : '';
      const domHandleClean = domHandle.replace(/^@/, '');
      const domTitle = domTitleEl ? (domTitleEl.textContent || '').trim() : '';

      const channelIdRules = getCompiledRegexList('channelId');
      const chDomHit = (domHandle && findRegexMatch(domHandle, channelIdRules)) ||
                       (domHandleClean && findRegexMatch(domHandleClean, channelIdRules));
      if (chDomHit) {
        networkBlockedVideoIds.add(videoId);
        btContentDebugLog('Проверка Shorts', `[BLOCK] Заблокирован по Channel ID/Handle (${domHandle})`, { rule: String(chDomHit.rule) }, true);
        skipToNextVideoOrShort(false);
        return true;
      }

      const titleRules = getCompiledRegexList('title');
      const channelRules = getCompiledRegexList('channelName');
      const allTextRules = [...titleRules, ...channelRules];

      const domTitleHit = domTitle && findRegexMatch(domTitle, allTextRules);
      if (domTitleHit) {
        networkBlockedVideoIds.add(videoId);
        sendTriggerHistory({
          historyType: 'video',
          videoId,
          title: domTitle,
          channelName: domHandle,
          channelId: domHandle,
          isShort: true,
          ruleType: 'title',
          rule: (domTitleHit.rule && domTitleHit.rule._rawRule) ? domTitleHit.rule._rawRule : String(domTitleHit.rule),
          matchedWord: domTitleHit.matchedWord || ''
        });
        btContentDebugLog('Проверка Shorts', `[BLOCK] Заблокирован по названию в DOM ("${domTitleHit.matchedWord}")`, { videoId, domTitle, rule: String(domTitleHit.rule) }, true);
        skipToNextVideoOrShort(false);
        return true;
      }
      const domChHit = domHandleClean && (findRegexMatch(domHandleClean, allTextRules) || findRegexMatch(domHandle, allTextRules));
      if (domChHit) {
        networkBlockedVideoIds.add(videoId);
        sendTriggerHistory({
          historyType: 'video',
          videoId,
          title: domTitle,
          channelName: domHandle,
          channelId: domHandle,
          isShort: true,
          ruleType: 'channelName',
          rule: (domChHit.rule && domChHit.rule._rawRule) ? domChHit.rule._rawRule : String(domChHit.rule),
          matchedWord: domChHit.matchedWord || ''
        });
        btContentDebugLog('Проверка Shorts', `[BLOCK] Заблокирован по имени канала в DOM ("${domChHit.matchedWord}")`, { videoId, domHandle, rule: String(domChHit.rule) }, true);
        skipToNextVideoOrShort(false);
        return true;
      }
    }

    const meta = await requestVideoMetaFromBridge(videoId);
    if (!isShortsPage() || getVideoId() !== videoId) return false;

    if (networkBlockedVideoIds.has(videoId)) {
      window.postMessage({ type: 'YTG_KILL_BLOCKED_SHORT', videoId }, '*');
      skipToNextVideoOrShort(false);
      return true;
    }

    const metaMatchesVideo = !meta.videoId || meta.videoId === videoId;
    if (metaMatchesVideo && opts.block_ai_labeled && meta.isAi) {
      networkBlockedVideoIds.add(videoId);
      btContentDebugLog('Проверка Shorts (Bridge)', `[BLOCK] Заблокирован по метаданным ИИ (${videoId})`, meta, true);
      skipToNextVideoOrShort(false);
      return true;
    }

    const channelIdRules = getCompiledRegexList('channelId');
    const titleRules = getCompiledRegexList('title');
    const channelRules = getCompiledRegexList('channelName');
    const allTextRules = [...titleRules, ...channelRules];

    const channelId = metaMatchesVideo ? (meta.channelId || '') : '';
    const channelName = (metaMatchesVideo && meta.channelName) ? meta.channelName : '';
    const title = (metaMatchesVideo && meta.title) ? meta.title : '';

    const chIdHit = channelId && findRegexMatch(channelId, channelIdRules);
    if (chIdHit) {
      networkBlockedVideoIds.add(videoId);
      btContentDebugLog('Проверка Shorts (Bridge)', `[BLOCK] Заблокирован по Channel ID (${channelId})`, meta, true);
      skipToNextVideoOrShort(false);
      return true;
    }

    const tMetaHit = findRegexMatch(title, allTextRules);
    const cMetaHit = findRegexMatch(channelName, allTextRules);
    if (tMetaHit || cMetaHit) {
      networkBlockedVideoIds.add(videoId);
      const hit = tMetaHit || cMetaHit;
      sendTriggerHistory({
        historyType: 'video',
        videoId,
        title,
        channelName,
        channelId,
        isShort: true,
        duration: meta.lengthSeconds ? formatSecondsToTime(parseInt(meta.lengthSeconds, 10)) : '',
        viewCount: meta.viewCount || '',
        publishedTime: meta.publishDate || '',
        ruleType: tMetaHit ? 'title' : 'channelName',
        rule: (hit.rule && hit.rule._rawRule) ? hit.rule._rawRule : String(hit.rule),
        matchedWord: hit.matchedWord || ''
      });
      btContentDebugLog('Проверка Shorts (Bridge)', `[BLOCK] Заблокирован по метаданным ("${hit.matchedWord}")`, { ...meta, rule: String(hit.rule) }, true);
      skipToNextVideoOrShort(false);
      return true;
    }

    if (opts.block_ai_labeled && hasAiGeneratedBadgeInActiveShort()) {
      networkBlockedVideoIds.add(videoId);
      btContentDebugLog('Проверка Shorts', `[BLOCK] Заблокирован по DOM-плашке ИИ (${videoId})`, meta, true);
      skipToNextVideoOrShort(false);
      return true;
    }

    if (lastLoggedShortsOkId !== videoId) {
      lastLoggedShortsOkId = videoId;
      btContentDebugLog(
        'Проверка Shorts',
        `[OK] Активный Short (${videoId}) прошёл все проверки`,
        { videoId, title: title || '(из DOM)', channelName, channelId, isAi: !!meta.isAi },
        false
      );
    }

    return false;
  }

  async function blockCurrentShortChannel() {
    const v = getVideoId();
    if (v) networkBlockedVideoIds.add(v);
    const activeReel = getActiveReelRenderer();
    const domChannelEl = activeReel ? activeReel.querySelector('.ytReelChannelBarViewModelChannelName a, #channel-name a') : null;
    const domHandle = domChannelEl ? (domChannelEl.textContent || '').trim() : '';

    hideBanner(true);
    skipToNextVideoOrShort(true);

    const meta = await requestVideoMetaFromBridge(v);
    const channelId = meta.channelId || domHandle.replace(/^@/, '') || domHandle;
    const channelText = meta.channelName || domHandle || channelId;

    if (channelId) {
      const idsToBlock = [channelId];
      if (domHandle && !idsToBlock.includes(domHandle)) idsToBlock.push(domHandle);
      if (domHandle && !idsToBlock.includes(domHandle.replace(/^@/, ''))) idsToBlock.push(domHandle.replace(/^@/, ''));
      events.contextBlock({
        type: 'channelId',
        info: { id: idsToBlock, text: channelText }
      });
    }
    if (channelText) {
      events.contextBlock({
        type: 'channelName',
        info: { id: [channelText.replace(/^@/, '')], text: channelText }
      });
    }
  }

  async function blockCurrentShortVideo() {
    const v = getVideoId();
    if (!v) return;
    networkBlockedVideoIds.add(v);
    const activeReel = getActiveReelRenderer();
    const domTitleEl = activeReel ? activeReel.querySelector('.ytShortsVideoTitleViewModelShortsVideoTitle, h2.title') : null;
    const domTitle = domTitleEl ? domTitleEl.textContent.trim() : v;

    hideBanner(true);
    skipToNextVideoOrShort(true);

    const meta = await requestVideoMetaFromBridge(v);
    const titleText = meta.title || domTitle;

    events.contextBlock({
      type: 'videoId',
      info: { id: [v], text: titleText }
    });
  }

  function ensureShortsQuickActionMounted() {
    if (!enabled || !isShortsPage()) return;
    const activeReel = getActiveReelRenderer();
    if (!activeReel) return;
    const actionBar = activeReel.querySelector('reel-action-bar-view-model, #actions');
    if (!actionBar) return;
    if (actionBar.querySelector('.bt-shorts-action-wrap')) return;

    const isEn = getLang() === 'en';
    const wrap = document.createElement('div');
    wrap.className = 'bt-shorts-action-wrap';
    wrap.innerHTML = `
      <button type="button" class="bt-shorts-action-btn" title="AntiShit">
        <svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
      </button>
      <span class="bt-shorts-action-label">${isEn ? 'Block' : 'Блок'}</span>
      <div class="bt-shorts-quick-menu">
        <button type="button" class="bt-shorts-menu-item" data-action="skip">
          <svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
          <span>${isEn ? 'Skip Short' : 'Пропустить ролик'}</span>
        </button>
        <button type="button" class="bt-shorts-menu-item" data-action="block-channel">
          <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z"/></svg>
          <span>${isEn ? 'Block Channel' : 'Заблокировать канал'}</span>
        </button>
        <button type="button" class="bt-shorts-menu-item" data-action="block-video">
          <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          <span>${isEn ? 'Block Video' : 'Заблокировать видео'}</span>
        </button>
      </div>
    `;

    const mainBtn = wrap.querySelector('.bt-shorts-action-btn');
    const menu = wrap.querySelector('.bt-shorts-quick-menu');

    mainBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.toggle('open');
    });

    wrap.querySelector('[data-action="skip"]').addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.remove('open');
      skipToNextVideoOrShort(true);
    });

    wrap.querySelector('[data-action="block-channel"]').addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.remove('open');
      blockCurrentShortChannel();
    });

    wrap.querySelector('[data-action="block-video"]').addEventListener('click', (e) => {
      e.stopPropagation();
      menu.classList.remove('open');
      blockCurrentShortVideo();
    });

    document.addEventListener('click', () => {
      menu.classList.remove('open');
    });

    const pivotBtn = actionBar.querySelector('pivot-button-view-model');
    if (pivotBtn) {
      actionBar.insertBefore(wrap, pivotBtn);
    } else {
      actionBar.appendChild(wrap);
    }
  }

  let shortsGlobalClickBound = false;

  function bindShortsMenuButtonClick() {
    if (!enabled || !isShortsPage()) return;
    if (!shortsGlobalClickBound) {
      shortsGlobalClickBound = true;
      document.addEventListener('click', () => {
        if (!enabled || !isShortsPage()) return;
        setTimeout(() => {
          injectShortsDropdownMenuItems();
          enforceDisabledCommentsDom();
        }, 40);
        setTimeout(() => {
          injectShortsDropdownMenuItems();
          enforceDisabledCommentsDom();
        }, 180);
      }, true);
    }
    const menuBtns = document.querySelectorAll('ytd-shorts #menu-button, .ytdShortsPlayerControlsMenuButton');
    menuBtns.forEach(btn => {
      if (btn.closest('yt-sort-filter-sub-menu-renderer')) return;
      if (btn.dataset.btMenuHooked === 'true') return;
      btn.dataset.btMenuHooked = 'true';
      btn.addEventListener('click', () => {
        injectShortsDropdownMenuItems();
        setTimeout(injectShortsDropdownMenuItems, 50);
        setTimeout(injectShortsDropdownMenuItems, 160);
      });
    });
  }

  function cleanupShortsDropdownMenuItems() {
    document.querySelectorAll('.bt-shorts-sheet-item').forEach(el => el.remove());
  }

  function injectShortsDropdownMenuItems() {
    if (!enabled || !isShortsPage()) return;
    const disableComments = isDisableCommentsActive();
    const isAllowed = isCommentsAllowedForCurrentVideo();
    const commentsLabel = getCommentsToggleText(isAllowed);
    const commentsIconPath = isAllowed ? COMMENT_HIDE_ICON_PATH : COMMENT_SHOW_ICON_PATH;

    const dropdownLists = document.querySelectorAll('tp-yt-iron-dropdown yt-sheet-view-model yt-list-view-model');
    dropdownLists.forEach((listEl) => {
      const createSheetItem = (label, svgPath, onClick, extraClass = '') => {
        const item = document.createElement('yt-list-item-view-model');
        item.className = `ytListItemViewModelHost bt-shorts-sheet-item${extraClass ? ' ' + extraClass : ''}`;
        item.setAttribute('role', 'presentation');
        item.innerHTML = `
          <div class="ytListItemViewModelLayoutWrapper ytListItemViewModelContainer ytListItemViewModelCompact ytListItemViewModelTappable ytListItemViewModelInPopup ytListItemViewModelNoTrailingText">
            <div class="ytListItemViewModelMainContainer">
              <div aria-hidden="true" class="ytListItemViewModelImageContainer ytListItemViewModelLeading">
                <span class="ytIconWrapperHost ytListItemViewModelAccessory ytListItemViewModelImage" role="img" aria-hidden="true">
                  <span class="yt-icon-shape ytSpecIconShapeHost">
                    <div style="width: 100%; height: 100%; display: block; fill: currentcolor;">
                      <svg xmlns="http://www.w3.org/2000/svg" height="24" viewBox="0 0 24 24" width="24"><path d="${svgPath}"></path></svg>
                    </div>
                  </span>
                </span>
              </div>
              <button type="button" class="ytButtonOrAnchorHost ytButtonOrAnchorButton ytListItemViewModelButtonOrAnchor ytListItemViewModelTextWrapper" role="menuitem">
                <div>
                  <div class="ytListItemViewModelTitleWrapper">
                    <span class="ytAttributedStringHost ytListItemViewModelTitle ytAttributedStringWhiteSpacePreWrap" role="text">${label}</span>
                  </div>
                </div>
              </button>
            </div>
          </div>
        `;
        item.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const dropdown = listEl.closest('tp-yt-iron-dropdown');
          if (dropdown) dropdown.style.display = 'none';
          onClick();
        }, true);
        return item;
      };

      if (!listEl.querySelector('.bt-shorts-block-channel-item')) {
        const isEn = getLang() === 'en';
        const blockChItem = createSheetItem(
          isEn ? 'Block Channel' : 'Заблокировать канал',
          'M12 1C5.925 1 1 5.925 1 12s4.925 11 11 11 11-4.925 11-11S18.075 1 12 1Zm0 2a9 9 0 018.246 12.605L4.755 6.661A8.99 8.99 0 0112 3ZM3.754 8.393l15.491 8.944A9 9 0 013.754 8.393Z',
          blockCurrentShortChannel,
          'bt-shorts-block-channel-item'
        );
        const blockVidItem = createSheetItem(
          isEn ? 'Block Video' : 'Заблокировать видео',
          'M12 1C5.925 1 1 5.925 1 12s4.925 11 11 11 11-4.925 11-11S18.075 1 12 1Zm0 2a9 9 0 110 18.001A9 9 0 0112 3Zm2.793 4.793L12 10.586 9.207 7.793a1 1 0 10-1.414 1.414L10.586 12l-2.793 2.793a1 1 0 101.414 1.414L12 13.414l2.793 2.793a1 1 0 101.414-1.414L13.414 12l2.793-2.793a1 1 0 10-1.414-1.414Z',
          blockCurrentShortVideo,
          'bt-shorts-block-video-item'
        );
        listEl.appendChild(blockChItem);
        listEl.appendChild(blockVidItem);
      }

      const existingCommentsItem = listEl.querySelector('.bt-shorts-comments-toggle-item');
      if (disableComments) {
        if (!existingCommentsItem) {
          const commentsItem = createSheetItem(
            commentsLabel,
            commentsIconPath,
            () => {
              requestToggleCommentsForCurrentVideo(!isCommentsAllowedForCurrentVideo());
            },
            'bt-shorts-comments-toggle-item'
          );
          listEl.appendChild(commentsItem);
        } else {
          const titleSpan = existingCommentsItem.querySelector('.ytListItemViewModelTitle');
          if (titleSpan && titleSpan.textContent !== commentsLabel) {
            titleSpan.textContent = commentsLabel;
          }
          const pathEl = existingCommentsItem.querySelector('svg path');
          if (pathEl && pathEl.getAttribute('d') !== commentsIconPath) {
            pathEl.setAttribute('d', commentsIconPath);
          }
        }
      } else if (existingCommentsItem) {
        existingCommentsItem.remove();
      }
    });
  }

  let currentBannerData = null;
  let currentBannerVideoId = null;
  let userDismissedBanner = false;
  let isBannerCollapsed = false;
  let latestRawSubtitles = null;
  let latestSubtitlesVideoId = null;

  function parseTimeToSeconds(timeStr) {
    if (typeof timeStr === 'number') return timeStr;
    if (!timeStr) return 0;
    const parts = timeStr.toString().trim().split(':').map(Number);
    if (parts.some(isNaN)) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function formatSecondsToTime(sec) {
    const total = Math.max(0, Math.floor(sec));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = ('0' + (total % 60)).slice(-2);
    if (h > 0) {
      return `${h}:${('0' + m).slice(-2)}:${s}`;
    }
    return `${m}:${s}`;
  }

  function seekVideoTo(seconds) {
    const activeReel = getActiveReelRenderer();
    const video = (isShortsPage()
      ? (activeReel && activeReel.querySelector('video')) || document.querySelector('#shorts-player video')
      : document.querySelector('video.html5-main-video')) || document.querySelector('video');
    if (video) {
      video.currentTime = seconds;
      video.play().catch(() => {});
      if (!isShortsPage()) {
        const playerEl = document.querySelector('#movie_player') || video;
        playerEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  function alignShortsBannerToPlayer(bannerEl) {
    if (!bannerEl || !isShortsPage()) return;
    const activeReel = getActiveReelRenderer();
    const playerEl = document.getElementById('shorts-player') ||
                     (activeReel && activeReel.querySelector('#player-container, video')) ||
                     activeReel;

    if (playerEl) {
      const rect = playerEl.getBoundingClientRect();
      if (rect.width > 80 && rect.height > 80) {
        const gap = 16;
        const topPos = Math.max(70, Math.round(rect.top + 4));

        let leftSidebarRight = 12;
        const guideDrawer = document.querySelector('tp-yt-app-drawer#guide[opened], ytd-mini-guide-renderer');
        if (guideDrawer) {
          const gRect = guideDrawer.getBoundingClientRect();
          if (gRect.width > 0 && gRect.right > 0 && gRect.right < rect.left) {
            leftSidebarRight = Math.round(gRect.right + 12);
          }
        }

        const availLeftWidth = Math.round(rect.left - leftSidebarRight - gap);
        if (availLeftWidth >= 230) {
          const bannerWidth = Math.min(320, availLeftWidth);
          const leftPos = Math.round(rect.left - bannerWidth - gap);
          bannerEl.style.top = `${topPos}px`;
          bannerEl.style.left = `${leftPos}px`;
          bannerEl.style.width = `${bannerWidth}px`;
          bannerEl.style.transform = 'none';
          return;
        }

        const availRightWidth = Math.round(window.innerWidth - rect.right - 96);
        if (availRightWidth >= 240) {
          const bannerWidth = Math.min(310, availRightWidth);
          const leftPos = Math.round(rect.right + 80);
          bannerEl.style.top = `${topPos}px`;
          bannerEl.style.left = `${leftPos}px`;
          bannerEl.style.width = `${bannerWidth}px`;
          bannerEl.style.transform = 'none';
          return;
        }
      }
    }

    bannerEl.style.top = '72px';
    bannerEl.style.left = '16px';
    bannerEl.style.width = '290px';
    bannerEl.style.transform = 'none';
  }

  function injectBannerIntoDom(bannerEl) {
    try {
      if (isShortsPage()) {
        bannerEl.classList.add('ytg-shorts-banner');
        if (document.body) {
          document.body.appendChild(bannerEl);
          alignShortsBannerToPlayer(bannerEl);
          return true;
        }
        return false;
      }

      bannerEl.classList.remove('ytg-shorts-banner');
      const titleEl = document.querySelector('ytd-watch-metadata #title') ||
                      document.querySelector('#above-the-fold #title') ||
                      document.querySelector('#title.ytd-watch-metadata') ||
                      document.querySelector('h1.ytd-watch-metadata');

      if (titleEl) {
        titleEl.insertAdjacentElement('beforebegin', bannerEl);
        return true;
      }

      const aboveTheFold = document.querySelector('#above-the-fold');
      if (aboveTheFold) {
        aboveTheFold.insertAdjacentElement('afterbegin', bannerEl);
        return true;
      }

      const watchMetadata = document.querySelector('ytd-watch-metadata');
      if (watchMetadata) {
        watchMetadata.insertAdjacentElement('afterbegin', bannerEl);
        return true;
      }

      const belowEl = document.querySelector('#below');
      if (belowEl) {
        belowEl.insertAdjacentElement('afterbegin', bannerEl);
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.toString()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function highlightQuoteHtml(quoteText, matchedWord) {
    const safeQuote = escapeHtml(quoteText);
    if (!matchedWord) return safeQuote;
    try {
      const safeWord = escapeHtml(matchedWord);
      const escaped = safeWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const boundaryRe = new RegExp(`(?<![a-zA-Zа-яёА-ЯЁ0-9])(${escaped})(?![a-zA-Zа-яёА-ЯЁ0-9])`, 'gi');
      if (boundaryRe.test(safeQuote)) {
        return safeQuote.replace(new RegExp(`(?<![a-zA-Zа-яёА-ЯЁ0-9])(${escaped})(?![a-zA-Zа-яёА-ЯЁ0-9])`, 'gi'), '<mark>$1</mark>');
      }
      const re = new RegExp(`(${escaped})`, 'gi');
      return safeQuote.replace(re, '<mark>$1</mark>');
    } catch (e) {
      return safeQuote;
    }
  }

  function createBannerElement(data) {
    const isEn = getLang() === 'en';
    const onShorts = isShortsPage();
    const banner = document.createElement('div');
    banner.id = 'yt-topic-guard-banner';
    if (onShorts) banner.classList.add('ytg-shorts-banner');
    if (isBannerCollapsed) banner.classList.add('collapsed');

    const count = (data.timecodes && data.timecodes.length) ? data.timecodes.length : 0;
    const countLabel = count > 0
      ? (isEn ? `• ${count} ${count === 1 ? 'match' : 'matches'}` : `• ${count} совп.`)
      : '';

    let timecodesHtml = '';
    if (count > 0) {
      const itemsHtml = data.timecodes.map((tc, idx) => {
        const sec = tc.seconds !== undefined ? tc.seconds : parseTimeToSeconds(tc.time);
        const timeDisplay = tc.time || formatSecondsToTime(sec);
        const quoteHtml = tc.quote
          ? `<div class="ytg-timecode-quote">${highlightQuoteHtml(tc.quote, tc.matchedWord)}</div>`
          : '';
        const labelHtml = tc.title
          ? `<div class="ytg-timecode-label">${escapeHtml(tc.title)}</div>`
          : '';
        return `
          <div class="ytg-timecode-item" data-seconds="${sec}" data-index="${idx}">
            <span class="ytg-timestamp-chip">${escapeHtml(timeDisplay)}</span>
            <div class="ytg-timecode-text-group">
              ${labelHtml}
              ${quoteHtml}
            </div>
          </div>
        `;
      }).join('');

      timecodesHtml = `
        <div class="ytg-timecodes-list">
          ${itemsHtml}
        </div>
      `;
    }

    const summaryHtml = data.summary
      ? `<p class="ytg-description">${escapeHtml(data.summary)}</p>`
      : '';

    const defaultHeaderTitle = isEn
      ? 'Matches in subtitles'
      : 'Совпадения в субтитрах';

    let headerTitleText = data.topic || defaultHeaderTitle;
    if (onShorts) {
      headerTitleText = headerTitleText
        .replace(/^Совпадения в субтитрах:\s*/i, 'Субтитры: ')
        .replace(/^Matches in subtitles:\s*/i, 'Subtitles: ');
    }

    const skipBtnLabel = isEn ? 'Skip Short' : 'Пропустить';
    const blockChLabel = isEn ? 'Block channel' : 'В ЧС канал';

    const shortsActionsRowHtml = onShorts ? `
      <div class="ytg-shorts-actions-row">
        <button type="button" class="ytg-pill-btn" id="ytg-btn-skip" title="${isEn ? 'Skip Short' : 'Пропустить ролик'}">
          <svg viewBox="0 0 24 24"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
          <span>${skipBtnLabel}</span>
        </button>
        <button type="button" class="ytg-pill-btn" id="ytg-btn-block-ch" title="${isEn ? 'Block channel' : 'Заблокировать канал'}">
          <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z"/></svg>
          <span>${blockChLabel}</span>
        </button>
      </div>
    ` : '';

    banner.innerHTML = `
      <div class="ytg-header" id="ytg-header-bar">
        <div class="ytg-header-left">
          <div class="ytg-icon-wrap">
            <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
          </div>
          <div class="ytg-header-titles">
            <h3 class="ytg-title">${escapeHtml(headerTitleText)}</h3>
            <span class="ytg-subtitle-count">${escapeHtml(countLabel)}</span>
          </div>
        </div>
        <div class="ytg-header-actions">
          <button type="button" class="ytg-btn-icon" id="ytg-btn-collapse" title="${isBannerCollapsed ? (isEn ? 'Expand' : 'Развернуть') : (isEn ? 'Collapse' : 'Свернуть')}">
            <svg viewBox="0 0 24 24"><path id="ytg-collapse-path" d="${isBannerCollapsed ? 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z' : 'M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z'}"/></svg>
          </button>
          <button type="button" class="ytg-btn-icon" id="ytg-btn-close" title="${isEn ? 'Close' : 'Закрыть'}">
            <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          </button>
        </div>
      </div>
      ${shortsActionsRowHtml}
      <div class="ytg-body">
        ${summaryHtml}
        ${timecodesHtml}
      </div>
    `;

    function toggleCollapseState(e) {
      if (e) e.stopPropagation();
      isBannerCollapsed = !isBannerCollapsed;
      banner.classList.toggle('collapsed', isBannerCollapsed);
      const pathEl = banner.querySelector('#ytg-collapse-path');
      if (pathEl) {
        pathEl.setAttribute('d', isBannerCollapsed
          ? 'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z'
          : 'M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z');
      }
    }

    banner.querySelector('#ytg-header-bar').addEventListener('click', toggleCollapseState);
    banner.querySelector('#ytg-btn-collapse').addEventListener('click', toggleCollapseState);

    const btnSkip = banner.querySelector('#ytg-btn-skip');
    if (btnSkip) {
      btnSkip.addEventListener('click', (e) => {
        e.stopPropagation();
        skipToNextVideoOrShort(true);
      });
    }

    const btnBlockCh = banner.querySelector('#ytg-btn-block-ch');
    if (btnBlockCh) {
      btnBlockCh.addEventListener('click', (e) => {
        e.stopPropagation();
        blockCurrentShortChannel();
      });
    }

    banner.querySelector('#ytg-btn-close').addEventListener('click', (e) => {
      e.stopPropagation();
      userDismissedBanner = true;
      hideBanner(false);
    });

    banner.querySelectorAll('.ytg-timecode-item').forEach(item => {
      item.addEventListener('click', () => {
        const sec = parseFloat(item.getAttribute('data-seconds'));
        seekVideoTo(sec);
        item.classList.add('clicked');
        setTimeout(() => item.classList.remove('clicked'), 600);
      });
    });

    return banner;
  }

  function showBanner(data) {
    currentBannerData = data;
    currentBannerVideoId = getVideoId();
    userDismissedBanner = false;
    hideBanner(false);

    const bannerEl = createBannerElement(data);
    const injected = injectBannerIntoDom(bannerEl);

    if (!injected) {
      let attempts = 0;
      const timer = setInterval(() => {
        attempts++;
        if (document.getElementById('yt-topic-guard-banner') || !currentBannerData || userDismissedBanner || attempts > 12) {
          clearInterval(timer);
          return;
        }
        const retryEl = createBannerElement(currentBannerData);
        if (injectBannerIntoDom(retryEl)) {
          clearInterval(timer);
        }
      }, 400);
      return false;
    }
    return true;
  }

  function hideBanner(clearState = true) {
    if (clearState) {
      currentBannerData = null;
      currentBannerVideoId = null;
    }
    const existing = document.getElementById('yt-topic-guard-banner');
    if (existing) existing.remove();
  }

  function ensureBannerStaysMounted() {
    if (!enabled || userDismissedBanner || !currentBannerData) return;
    if (!isWatchOrShortsPage()) return;
    if (currentBannerVideoId && currentBannerVideoId !== getVideoId()) return;
    const existing = document.getElementById('yt-topic-guard-banner');
    if (!existing || !existing.isConnected) {
      const bannerEl = createBannerElement(currentBannerData);
      injectBannerIntoDom(bannerEl);
    } else if (isShortsPage()) {
      alignShortsBannerToPlayer(existing);
    }
  }

  window.addEventListener('resize', () => {
    if (isShortsPage()) {
      const existing = document.getElementById('yt-topic-guard-banner');
      if (existing) alignShortsBannerToPlayer(existing);
    }
  });

  const domObserver = new MutationObserver((mutations) => {
    let hasRelevantNodes = false;
    for (let i = 0; i < mutations.length; i++) {
      const added = mutations[i].addedNodes;
      for (let j = 0; j < added.length; j++) {
        if (added[j].nodeType === 1) {
          hasRelevantNodes = true;
          break;
        }
      }
      if (hasRelevantNodes) break;
    }
    if (hasRelevantNodes) {
      scheduleProcessCards();
      if (currentBannerData && !userDismissedBanner) {
        ensureBannerStaysMounted();
      }
    }
  });

  domObserver.observe(document.documentElement, { childList: true, subtree: true });

  function toggleBanner(data) {
    const isEn = getLang() === 'en';
    const existing = document.getElementById('yt-topic-guard-banner');
    if (existing) {
      userDismissedBanner = true;
      hideBanner(false);
      return false;
    } else {
      showBanner(data || currentBannerData || {
        topic: isEn ? "Matches in subtitles: «нейро»" : "Совпадения в субтитрах: «нейро»",
        summary: "",
        timecodes: [
          { time: "01:15", seconds: 75, matchedWord: "нейро", quote: isEn ? "...in this segment they discuss нейросети and generation..." : "...в этом фрагменте обсуждаются нейросети и генерация..." }
        ]
      });
      return true;
    }
  }

  function requestSubtitlesFromBridge(videoId, force = false) {
    if (subtitlesByVideoId.has(videoId)) {
      return Promise.resolve(subtitlesByVideoId.get(videoId));
    }
    return new Promise((resolve) => {
      let resolved = false;

      function handler(event) {
        if (event.source !== window || !event.data) return;
        if (event.data.type === 'YTG_RESPONSE_SUBTITLES_DATA' && event.data.videoId === videoId) {
          window.removeEventListener('message', handler);
          resolved = true;
          if (event.data.text) {
            subtitlesByVideoId.set(videoId, event.data.text);
          }
          resolve(event.data.text);
        }
      }

      window.addEventListener('message', handler);
      window.postMessage({ type: 'YTG_REQUEST_SUBTITLES_DATA', videoId, force }, '*');

      setTimeout(() => {
        if (!resolved) {
          window.removeEventListener('message', handler);
          resolve(subtitlesByVideoId.get(videoId) || null);
        }
      }, 4500);
    });
  }

  function parseSubtitlesToSegments(rawText) {
    if (!rawText) return [];
    const text = rawText.trim();
    const segments = [];

    if (text.startsWith('{')) {
      try {
        const data = JSON.parse(text);
        if (data.events && Array.isArray(data.events)) {
          for (const ev of data.events) {
            if (!ev.segs || ev.tStartMs === undefined) continue;
            const totalSec = Math.floor(ev.tStartMs / 1000);
            const segText = ev.segs.map(seg => seg.utf8 || '').join('').replace(/\s+/g, ' ').trim();
            if (segText) {
              segments.push({
                seconds: totalSec,
                time: formatSecondsToTime(totalSec),
                text: segText
              });
            }
          }
        }
      } catch (err) {}
    }

    if (segments.length === 0 && (text.startsWith('<') || text.includes('<transcript') || text.includes('<timedtext'))) {
      try {
        const parser = new DOMParser();
        const xml = parser.parseFromString(text, 'text/xml');

        const textNodes = xml.querySelectorAll('text');
        if (textNodes.length > 0) {
          for (const node of textNodes) {
            const startSec = Math.floor(parseFloat(node.getAttribute('start') || 0));
            const content = (node.textContent || '').replace(/\s+/g, ' ').trim();
            if (content) {
              segments.push({
                seconds: startSec,
                time: formatSecondsToTime(startSec),
                text: content
              });
            }
          }
        }

        if (segments.length === 0) {
          const pNodes = xml.querySelectorAll('p');
          for (const p of pNodes) {
            const tMs = parseInt(p.getAttribute('t') || 0, 10);
            const startSec = Math.floor(tMs / 1000);
            const content = (p.textContent || '').replace(/\s+/g, ' ').trim();
            if (content) {
              segments.push({
                seconds: startSec,
                time: formatSecondsToTime(startSec),
                text: content
              });
            }
          }
        }
      } catch (err) {}
    }

    return segments;
  }

  function getSubtitleCheckRegexes() {
    const subRules = getCompiledRegexList('subtitle');
    const titleRules = getCompiledRegexList('title');
    return subRules.length > 0 ? [...subRules] : [...titleRules];
  }

  async function recordSubtitleTriggerHistory(videoId, subDetails) {
    if (!enabled || !videoId) return;
    const opts = (compiledStorage && compiledStorage.options) || (globalStorage && globalStorage.options) || {};
    if (!opts.save_history) return;

    const onShorts = isShortsPage();
    let domTitle = '';
    let domChannel = '';
    let domChannelId = '';
    let domDuration = '';
    let domChannelAvatar = '';
    const domChannels = [];

    if (onShorts) {
      const activeReel = getActiveReelRenderer();
      if (activeReel) {
        const chEl = activeReel.querySelector('.ytReelChannelBarViewModelChannelName a, #channel-name a');
        const tEl = activeReel.querySelector('.ytShortsVideoTitleViewModelShortsVideoTitle, h2.title');
        const avEl = activeReel.querySelector('.ytReelChannelBarViewModelAvatar img, ytd-reel-player-header-renderer #avatar img, yt-avatar-shape img');
        if (avEl && avEl.src) domChannelAvatar = avEl.src;
        if (chEl) {
          domChannel = (chEl.textContent || '').trim();
          const href = chEl.getAttribute('href') || '';
          const ucidMatch = href.match(/\/channel\/(UC[a-zA-Z0-9_-]+)/);
          if (ucidMatch) domChannelId = ucidMatch[1];
        }
        if (tEl) domTitle = (tEl.textContent || '').trim();
      }
    } else {
      const tEl = document.querySelector('ytd-watch-metadata h1 yt-formatted-string, #above-the-fold #title h1');
      const chEl = document.querySelector('ytd-watch-metadata ytd-channel-name a, #upload-info ytd-channel-name a');
      const durEl = document.querySelector('#movie_player .ytp-time-duration');
      const ownerEl = document.querySelector('ytd-watch-metadata ytd-video-owner-renderer, #owner');
      if (ownerEl) {
        const avImgs = Array.from(ownerEl.querySelectorAll('#avatar img, yt-avatar-stack-view-model img, yt-avatar-shape img'))
          .map(img => img.src || img.getAttribute('src') || '')
          .filter(src => src && src.startsWith('http'));
        if (avImgs[0]) domChannelAvatar = avImgs[0];
        if (avImgs.length >= 2) {
          const chLinks = Array.from(ownerEl.querySelectorAll('ytd-channel-name a, a[href^="/@"], a[href^="/channel/"]'));
          const seenNames = new Set();
          const uniqueLinks = [];
          chLinks.forEach((a) => {
            const name = (a.textContent || '').trim();
            if (!name || seenNames.has(name)) return;
            seenNames.add(name);
            const href = a.getAttribute('href') || '';
            const m = href.match(/\/channel\/(UC[a-zA-Z0-9_-]+)/);
            uniqueLinks.push({ name, channelId: m ? m[1] : '' });
          });
          const total = Math.max(uniqueLinks.length, avImgs.length);
          for (let i = 0; i < total; i++) {
            domChannels.push({
              name: (uniqueLinks[i] && uniqueLinks[i].name) || '',
              channelId: (uniqueLinks[i] && uniqueLinks[i].channelId) || '',
              avatar: avImgs[i] || ''
            });
          }
        }
      }
      if (tEl) domTitle = (tEl.textContent || '').trim();
      if (chEl) {
        domChannel = (chEl.textContent || '').trim();
        const href = chEl.getAttribute('href') || '';
        const ucidMatch = href.match(/\/channel\/(UC[a-zA-Z0-9_-]+)/);
        if (ucidMatch) domChannelId = ucidMatch[1];
      }
      if (durEl) domDuration = (durEl.textContent || '').trim();
    }

    const meta = await requestVideoMetaFromBridge(videoId);
    const title = (meta && meta.title) || domTitle || '';
    const channelName = (meta && meta.channelName) || domChannel || '';
    const channelId = (meta && meta.channelId) || domChannelId || '';
    const duration = (meta && meta.lengthSeconds) ? formatSecondsToTime(parseInt(meta.lengthSeconds, 10)) : domDuration;
    const viewCount = (meta && meta.viewCount) ? String(meta.viewCount) : '';
    const publishedTime = (meta && meta.publishDate) ? String(meta.publishDate) : '';

    sendTriggerHistory({
      historyType: 'subtitle',
      videoId,
      title,
      channelName,
      channelId,
      isShort: onShorts,
      thumbnail: `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
      channelAvatar: domChannelAvatar,
      channels: domChannels,
      duration,
      viewCount,
      publishedTime,
      ruleType: subDetails.ruleType || 'subtitle',
      rules: subDetails.rules || [],
      matchedWords: subDetails.matchedWords || [],
      matchesCount: subDetails.matchesCount || 0,
      summary: subDetails.summary || '',
      timecodes: subDetails.timecodes || []
    });
  }

  function evaluateLocalSubtitles(videoId, rawText) {
    if (!enabled || !rawText) return false;
    if (videoId && videoId !== getVideoId()) return false;
    const opts = (compiledStorage && compiledStorage.options) || {};
    if (opts.sub_check_enabled === false) {
      if (currentBannerVideoId === videoId) hideBanner(true);
      return false;
    }

    const segments = parseSubtitlesToSegments(rawText);
    if (!segments.length) return false;

    const rules = getSubtitleCheckRegexes();
    if (!rules.length) {
      if (currentBannerVideoId === videoId) hideBanner(true);
      return false;
    }

    const matchedTimecodes = [];
    const uniqueWords = new Set();
    const matchedRulesSet = new Set();
    let lastAddedSec = -15;

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const match = findRegexMatch(seg.text, rules);

      if (match && match.matchedWord) {
        if (!seg.text.toLowerCase().includes(match.matchedWord.toLowerCase())) {
          continue;
        }

        const wordLower = match.matchedWord.toLowerCase();
        uniqueWords.add(wordLower);
        const rawRuleStr = (match.rule && match.rule._rawRule) ? match.rule._rawRule : String(match.rule);
        if (rawRuleStr) matchedRulesSet.add(rawRuleStr);

        if (seg.seconds - lastAddedSec >= 4) {
          lastAddedSec = seg.seconds;
          const prevText = (i > 0 && (seg.seconds - segments[i - 1].seconds <= 5)) ? segments[i - 1].text : '';
          const nextText = (i + 1 < segments.length && (segments[i + 1].seconds - seg.seconds <= 5)) ? segments[i + 1].text : '';
          const fullContext = [prevText, seg.text, nextText].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

          matchedTimecodes.push({
            seconds: seg.seconds,
            time: seg.time,
            matchedWord: match.matchedWord,
            rule: rawRuleStr,
            quote: fullContext.length > 160 ? seg.text : fullContext
          });
        }
      }
    }

    const subKey = `${videoId}_${matchedTimecodes.length}_${Array.from(uniqueWords).join(',')}`;
    const isNewSubHit = (lastLoggedSubtitlesKey !== subKey);
    if (isNewSubHit) {
      lastLoggedSubtitlesKey = subKey;
      btContentDebugLog(
        'Субтитры',
        matchedTimecodes.length > 0
          ? `Найдено ${matchedTimecodes.length} совп. в субтитрах (${videoId})`
          : `Субтитры проверены (${videoId}) — совпадений нет`,
        {
          videoId,
          ruleSource: getCompiledRegexList('subtitle').length > 0 ? 'subtitle' : 'title (fallback)',
          segmentsCount: segments.length,
          matchesCount: matchedTimecodes.length,
          words: Array.from(uniqueWords)
        },
        matchedTimecodes.length > 0
      );
    }

    if (matchedTimecodes.length > 0) {
      const isEn = getLang() === 'en';
      const wordsPreview = Array.from(uniqueWords).slice(0, 5).map(w => `«${w}»`).join(', ');
      const bannerTitle = isEn
        ? `Matches in subtitles: ${wordsPreview}`
        : `Совпадения в субтитрах: ${wordsPreview}`;

      const resultPayload = {
        has_topic: true,
        topic: bannerTitle,
        summary: '',
        timecodes: matchedTimecodes.slice(0, 40)
      };

      showBanner(resultPayload);
      if (isShortsPage() && opts.pause_shorts_on_sub_match && pausedShortsSubVideoId !== videoId) {
        pausedShortsSubVideoId = videoId;
        const activeReel = getActiveReelRenderer();
        const vidEl = (activeReel && activeReel.querySelector('video')) || document.querySelector('ytd-shorts video, #shorts-player video');
        if (vidEl && !vidEl.paused) {
          try { vidEl.pause(); } catch (e) {}
        }
      }
      if (isNewSubHit) {
        recordSubtitleTriggerHistory(videoId, {
          ruleType: 'subtitle',
          rules: Array.from(matchedRulesSet),
          matchedWords: Array.from(uniqueWords),
          matchesCount: matchedTimecodes.length,
          summary: '',
          timecodes: matchedTimecodes.slice(0, 40)
        });
      }
      return true;
    }

    if (currentBannerVideoId === videoId) {
      hideBanner(true);
    }
    return false;
  }

  async function checkSubtitlesForCurrentVideo(force = false) {
    const videoId = getVideoId();
    if (!videoId) return;
    if (networkBlockedVideoIds.has(videoId) || skippedVideosSet.has(videoId)) return;

    const opts = (compiledStorage && compiledStorage.options) || {};
    if (opts.sub_check_enabled === false) return;

    let rawText = subtitlesByVideoId.get(videoId) ||
                  ((latestSubtitlesVideoId === videoId && latestRawSubtitles) ? latestRawSubtitles : null) ||
                  await requestSubtitlesFromBridge(videoId, force);

    if (rawText) {
      subtitlesByVideoId.set(videoId, rawText);
      latestRawSubtitles = rawText;
      latestSubtitlesVideoId = videoId;
      const foundLocal = evaluateLocalSubtitles(videoId, rawText);
      if (!foundLocal && getVideoId() === videoId) hideBanner(true);
    }
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.type === 'YTG_SUBTITLES_INTERCEPTED') {
      const v = event.data.videoId;
      const text = event.data.text;
      if (v && text) {
        subtitlesByVideoId.set(v, text);
        if (subtitlesByVideoId.size > 120) {
          const oldestKey = subtitlesByVideoId.keys().next().value;
          subtitlesByVideoId.delete(oldestKey);
        }

        if (v === getVideoId() && !networkBlockedVideoIds.has(v)) {
          latestRawSubtitles = text;
          latestSubtitlesVideoId = v;

          const opts = (compiledStorage && compiledStorage.options) || {};
          if (enabled && opts.sub_check_enabled) {
            evaluateLocalSubtitles(v, text);
          }
        }
      }
    }
  });

  let watchNavTimer = null;
  let lastObservedUrl = window.location.href;
  let lastActiveVideoId = null;
  let lastHandledNavUrl = '';
  let lastHandledNavTime = 0;

  async function handleWatchNavigation() {
    const curHref = window.location.href;
    const now = Date.now();
    if (curHref === lastHandledNavUrl && (now - lastHandledNavTime < 500)) {
      return;
    }
    lastHandledNavUrl = curHref;
    lastHandledNavTime = now;

    if (watchNavTimer) {
      clearTimeout(watchNavTimer);
      watchNavTimer = null;
    }

    if (!isWatchOrShortsPage()) {
      hideBanner(true);
      cleanupShortsDropdownMenuItems();
      lastActiveVideoId = null;
      return;
    }

    const v = getVideoId();
    if (!v || !enabled) {
      hideBanner(true);
      return;
    }

    if (lastActiveVideoId && lastActiveVideoId !== v) {
      skippedVideosSet.delete(lastActiveVideoId);
    }
    const isNewVideoTransition = (lastActiveVideoId !== v);
    lastActiveVideoId = v;

    if (v !== currentBannerVideoId) {
      hideBanner(true);
      userDismissedBanner = false;
    }

    if (isNewVideoTransition) {
      btContentDebugLog(
        'Навигация',
        `Переход на ${isShortsPage() ? 'Shorts' : 'Watch'}: ${v}`,
        { videoId: v, url: curHref, inNetworkBlocklist: networkBlockedVideoIds.has(v) },
        networkBlockedVideoIds.has(v)
      );
    }

    if (isShortsPage()) {
      ensureShortsQuickActionMounted();
      bindShortsMenuButtonClick();
      injectShortsDropdownMenuItems();
      enforceDisabledCommentsDom();

      const skippedNow = await checkActiveShortsFilter(v);
      if (skippedNow) return;

      setTimeout(async () => {
        if (isShortsPage() && getVideoId() === v) {
          ensureShortsQuickActionMounted();
          bindShortsMenuButtonClick();
          injectShortsDropdownMenuItems();
          enforceDisabledCommentsDom();
          await checkActiveShortsFilter(v);
        }
      }, 380);
    } else if (isWatchPage()) {
      cleanupShortsDropdownMenuItems();
      enforceDisabledCommentsDom();
      setTimeout(() => {
        if (isWatchPage() && getVideoId() === v) enforceDisabledCommentsDom();
      }, 250);
      setTimeout(() => {
        if (isWatchPage() && getVideoId() === v) enforceDisabledCommentsDom();
      }, 700);
      const skippedWatch = await checkActiveWatchFilter(v);
      if (skippedWatch) return;
    }

    if (networkBlockedVideoIds.has(v) || skippedVideosSet.has(v)) return;

    const prefetched = subtitlesByVideoId.get(v);
    if (prefetched) {
      latestRawSubtitles = prefetched;
      latestSubtitlesVideoId = v;
      const opts = (compiledStorage && compiledStorage.options) || {};
      if (opts.sub_check_enabled) {
        evaluateLocalSubtitles(v, prefetched);
      }
    }

    const opts = (compiledStorage && compiledStorage.options) || {};
    if (opts.sub_check_enabled) {
      const dwellMs = isShortsPage() ? 2000 : 600;
      watchNavTimer = setTimeout(() => {
        if (getVideoId() === v && !networkBlockedVideoIds.has(v) && !skippedVideosSet.has(v)) {
          checkSubtitlesForCurrentVideo(false);
        }
      }, dwellMs);
    }
  }

  setInterval(() => {
    if (window.location.href !== lastObservedUrl) {
      lastObservedUrl = window.location.href;
      handleWatchNavigation();
    }
  }, 250);

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
      case 'SHOW_BANNER':
        showBanner(message.payload);
        sendResponse({ status: 'ok', isVisible: true });
        break;
      case 'HIDE_BANNER':
        userDismissedBanner = true;
        hideBanner(false);
        sendResponse({ status: 'ok', isVisible: false });
        break;
      case 'TOGGLE_BANNER':
        sendResponse({ status: 'ok', isVisible: toggleBanner(message.payload) });
        break;
      case 'GET_STATUS': {
        const banner = document.getElementById('yt-topic-guard-banner');
        sendResponse({
          status: 'ok',
          isVisible: !!banner,
          isWatchPage: isWatchOrShortsPage(),
          videoId: getVideoId()
        });
        break;
      }
      default:
        break;
    }
    return true;
  });

  window.addEventListener('yt-navigate-finish', handleWatchNavigation);
  window.addEventListener('popstate', handleWatchNavigation);
  document.addEventListener('DOMContentLoaded', handleWatchNavigation);
  window.addEventListener('load', handleWatchNavigation);

  handleWatchNavigation();
}());
