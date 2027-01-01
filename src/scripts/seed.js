(function () {
  'use strict';

  window.btDispatched = false;
  window.__ytg_cache = window.__ytg_cache || {};
  window.__ytg_latest_pot_params = window.__ytg_latest_pot_params || null;
  window.__ytg_rate_limited_until = window.__ytg_rate_limited_until || 0;
  window.__bt_video_meta = window.__bt_video_meta || {};
  window.__bt_blocked_videos = window.__bt_blocked_videos || new Set();
  window.__bt_channel_names = window.__bt_channel_names || {};
  window.__bt_shorts_next_queue = window.__bt_shorts_next_queue || [];

  const isMobileInterface = document.location.hostname.startsWith('m.');

  function createProxyHook(path, hookKeys) {
    path = path.split('.');

    function getHandler(nextPath, enableHook) {
      return {
        get: function(target, key) {
          if (key === nextPath[0] && typeof target[key] === 'object' && target[key] !== null && !target[key].isProxy_) {
            nextPath.shift();
            target[key] = new Proxy(target[key], getHandler(nextPath, nextPath.length == 0));
            target[key].isProxy_ = true;
          }
          return target[key];
        },
        set: function(target, key, value) {
          if (enableHook && hookKeys.includes(key)) {
            function hook_() {
              if (window.btDispatched) return value.apply(null, arguments);
              else window.addEventListener('blockTubeReady', value.bind(null, arguments));
            }
            target[key] = hook_;
          }
          else {
            target[key] = value;
          }
          return true;
        }
      };
    }

    return new Proxy({}, getHandler(path, path.length == 1));
  }

  const spf_uris = [
    '/browse_ajax',
    '/related_ajax',
    '/service_ajax',
    '/list_ajax',
    '/guide_ajax',
    '/live_chat/get_live_chat',
  ];

  const fetch_uris = [
    '/youtubei/v1/search',
    '/youtubei/v1/guide',
    '/youtubei/v1/browse',
    '/youtubei/v1/next',
    '/youtubei/v1/player',
    '/youtubei/v1/get_watch',
    '/youtubei/v1/reel/reel_item_watch',
    '/youtubei/v1/reel/reel_watch_sequence'
  ];

  const hooks = {
    menuOnTap(...args) {
      if (window.btExports && window.btExports.menuOnTap) {
        window.btExports.menuOnTap.call(this, ...args);
      }
    },
    menuOnTapMobile(...args) {
      if (window.btExports && window.btExports.menuOnTapMobile) {
        window.btExports.menuOnTapMobile.call(this, ...args);
      }
    },
    genericHook(cb) {
      return function (...args) {
        if (window.btDispatched) {
          cb.call(this, ...args);
        } else {
          window.addEventListener('blockTubeReady', () => {
            cb.call(this, ...args);
          });
        }
      };
    },
  };

  function setupPolymer(v) {
    return function (...args) {
      if (!args[0].is) {
        return v(...args);
      }
      switch (args[0].is) {
        case 'ytd-app':
          args[0].loadDesktopData_ = hooks.genericHook(args[0].loadDesktopData_);
          break;
        case 'ytd-guide-renderer':
          args[0].attached = hooks.genericHook(args[0].attached);
          break;
        default:
          break;
      }
      return v(...args);
    };
  }

  function isUrlMatch(url) {
    if (!(url instanceof URL)) url = new URL(url, document.location.origin);
    return spf_uris.some(uri => uri === url.pathname) || url.searchParams.has('pbj');
  }

  function onPart(url, next) {
    return function(resp) {
      if (window.btDispatched) {
        window.btExports.spfFilter(url, resp);
        next(resp);
      } else window.addEventListener('blockTubeReady', () => {
        window.btExports.spfFilter(url, resp);
        next(resp);
      });
    };
  }

  function spfRequest(cb) {
    return function(...args) {
      if (args.length < 2) return cb.apply(null, args);
      let url = new URL(args[0], document.location.origin);
      if (isUrlMatch(url)) {
        args[1].onDone = onPart(url, args[1].onDone);
        args[1].onPartDone = onPart(url, args[1].onPartDone);
      }
      return cb.apply(null, args);
    };
  }

  function getActiveVideoIdFromUrl() {
    const path = window.location.pathname || '';
    if (path.startsWith('/shorts/')) {
      const parts = path.split('/');
      return parts[2] ? parts[2].split('?')[0] : null;
    }
    return (new URLSearchParams(window.location.search)).get('v');
  }

  function storeSubtitles(url, text, explicitVideoId) {
    if (!text || typeof text !== 'string' || text.trim().length < 15) return;
    try {
      const u = new URL(url, window.location.origin);
      const v = explicitVideoId || u.searchParams.get('v') || getActiveVideoIdFromUrl();
      if (v) {
        window.__ytg_cache[v] = text;
        window.postMessage({ type: 'YTG_SUBTITLES_INTERCEPTED', videoId: v, text: text }, '*');
      }

      const pot = u.searchParams.get('pot');
      if (pot) {
        window.__ytg_latest_pot_params = {
          pot: pot,
          potc: u.searchParams.get('potc') || '1',
          fmt: 'json3',
          c: u.searchParams.get('c') || 'WEB',
          cver: u.searchParams.get('cver') || '2.20261029.11.00',
          cplayer: u.searchParams.get('cplayer') || 'UNIPLAYER',
          cos: u.searchParams.get('cos') || 'Windows',
          cosver: u.searchParams.get('cosver') || '10.0',
          cplatform: u.searchParams.get('cplatform') || 'DESKTOP'
        };
      }
    } catch (e) {}
  }

  function getRequestUrlString(resource) {
    if (!resource) return '';
    if (typeof resource === 'string') return resource;
    if (resource instanceof Request) return resource.url || '';
    if (resource instanceof URL) return resource.href || '';
    if (typeof resource.url === 'string') return resource.url;
    return String(resource);
  }

  async function extractVideoIdFromFetchArgs(resource, init) {
    try {
      if (init && typeof init.body === 'string') {
        const m = init.body.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/);
        if (m && m[1]) return m[1];
      }
      if (resource instanceof Request) {
        const bodyText = await resource.clone().text();
        const m = bodyText.match(/"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/);
        if (m && m[1]) return m[1];
      }
    } catch (e) {}
    return undefined;
  }

  const inFlightReelWatchPromises = new Set();

  window.__bt_yt_auth_headers = window.__bt_yt_auth_headers || {};
  const org_fetch = window.fetch;
  window.__bt_orig_fetch = org_fetch;
  window.fetch = function(resource, init = undefined) {
    const reqUrl = getRequestUrlString(resource);

    if (reqUrl && reqUrl.includes('/youtubei/v1/')) {
      captureShortsAuthTemplate(reqUrl, resource, init);
    }

    if (reqUrl && reqUrl.includes('/api/timedtext')) {
      return org_fetch.call(this, resource, init).then((res) => {
        if (res.status === 429) {
          window.__ytg_rate_limited_until = Date.now() + 180000;
          return res;
        }
        try {
          const clone = res.clone();
          clone.text().then(t => storeSubtitles(reqUrl, t)).catch(() => {});
        } catch (e) {}
        return res;
      });
    }

    if (!reqUrl || !fetch_uris.some(u => reqUrl.includes(u))) {
      return org_fetch.call(this, resource, init);
    }

    const isReelItemWatch = reqUrl.includes('/youtubei/v1/reel/reel_item_watch');
    if (isReelItemWatch) {
      captureShortsAuthTemplate(reqUrl, resource, init);
    }
    const isPlayerReq = reqUrl.includes('/youtubei/v1/player');
    const reqVideoIdPromise = (isReelItemWatch || isPlayerReq)
      ? extractVideoIdFromFetchArgs(resource, init)
      : Promise.resolve(undefined);

    let resolveReelWatchDone = null;
    let reelWatchPromise = null;
    if (isReelItemWatch) {
      reelWatchPromise = new Promise((r) => {
        resolveReelWatchDone = r;
      });
      inFlightReelWatchPromises.add(reelWatchPromise);
      setTimeout(() => {
        if (resolveReelWatchDone) {
          resolveReelWatchDone();
          inFlightReelWatchPromises.delete(reelWatchPromise);
        }
      }, 650);
    }

    return new Promise((resolve, reject) => {
      org_fetch.call(this, resource, init).then(function(resp) {
        const url = new URL(reqUrl, document.location.origin);
        const respClone = resp.clone();
        Promise.all([resp.json(), reqVideoIdPromise]).then(function([jsonResp, reqVideoId]) {
          const runFilterAndResolve = async () => {
            try {
              window.btExports.fetchFilter(url, jsonResp, reqVideoId);
              if (url.pathname === '/youtubei/v1/reel/reel_watch_sequence' && Array.isArray(jsonResp.entries) && jsonResp.entries.length > 0) {
                captureShortsAuthTemplate(reqUrl, resource, init);
                await prefilterReelWatchSequenceEntries(jsonResp, reqUrl);
              }
              if (resolveReelWatchDone) {
                resolveReelWatchDone();
                inFlightReelWatchPromises.delete(reelWatchPromise);
              }
              resolve(new Response(JSON.stringify(jsonResp), {
                status: resp.status,
                statusText: resp.statusText,
                headers: resp.headers
              }));
            } catch (err) {
              if (resolveReelWatchDone) {
                resolveReelWatchDone();
                inFlightReelWatchPromises.delete(reelWatchPromise);
              }
              resolve(respClone);
            }
          };

          const finish = () => {
            if (isPlayerReq && inFlightReelWatchPromises.size > 0) {
              Promise.race([
                Promise.all(Array.from(inFlightReelWatchPromises)),
                new Promise(r => setTimeout(r, 450))
              ]).then(runFilterAndResolve);
            } else {
              runFilterAndResolve();
            }
          };

          if (window.btDispatched && window.btExports && window.btExports.fetchFilter) {
            finish();
          } else {
            window.addEventListener('blockTubeReady', finish, { once: true });
          }
        }).catch(() => {
          if (resolveReelWatchDone) {
            resolveReelWatchDone();
            inFlightReelWatchPromises.delete(reelWatchPromise);
          }
          resolve(respClone);
        });
      }).catch((err) => {
        if (resolveReelWatchDone) {
          resolveReelWatchDone();
          inFlightReelWatchPromises.delete(reelWatchPromise);
        }
        reject(err);
      });
    });
  };

  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    this._ytg_url = url ? String(url) : '';
    return origOpen.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function(...args) {
    if (this._ytg_url && this._ytg_url.includes('/api/timedtext')) {
      this.addEventListener('load', () => {
        try {
          if (this.status === 429) {
            window.__ytg_rate_limited_until = Date.now() + 180000;
            return;
          }
          let text = '';
          if (!this.responseType || this.responseType === 'text') {
            text = this.responseText;
          } else if (this.responseType === 'json' && this.response) {
            text = JSON.stringify(this.response);
          }
          if (text) storeSubtitles(this._ytg_url, text);
        } catch (e) {}
      });
    }
    return origSend.apply(this, args);
  };

  if (window.location.pathname.startsWith('/embed/')) {
    const XMLHttpRequestResponse = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'response');
    Object.defineProperty(XMLHttpRequest.prototype, 'response', {
      get: function() {
        if (!this.responseURL || !fetch_uris.some(u => this.responseURL.includes(u))) {
          return XMLHttpRequestResponse.get.call(this);
        }
        let res = JSON.parse(XMLHttpRequestResponse.get.call(this).replace(')]}\'', ''));
        window.btExports.fetchFilter(new URL(this.responseURL), res);
        return JSON.stringify(res);
      },
      configurable: true
    });
  }

  if (!window.writeEmbed && !window.ytplayer && !window.Polymer) {
    Object.defineProperty(window, 'Polymer', {
      get() {
        return this._polymer;
      },
      set(v) {
        if (v instanceof Function) {
          this._polymer = setupPolymer(v);
        } else {
          this._polymer = v;
        }
      },
      configurable: true,
      enumerable: true,
    });

    Object.defineProperty(window, 'writeEmbed', {
      get() {
        return this.writeEmbed_;
      },
      set(v) {
        this.writeEmbed_ = () => {
          if (window.btDispatched) v.apply(this);
          else window.addEventListener('blockTubeReady', v.bind(this));
        };
      },
    });

    Object.defineProperty(window, 'loadInitialData', {
      get() {
        return this.loadInitialData_;
      },
      set(v) {
        this.loadInitialData_ = (a1) => {
          if (window.btDispatched) return v(a1);
          else window.addEventListener('blockTubeReady', v.bind(this, a1));
        };
      },
    });

    window.yt = createProxyHook('player.Application', ['create', 'createAlternate']);

    document.addEventListener('spfready', function() {
      try {
        if (!window.spf || window.spf.__btRequestHooked) return;
        const desc = Object.getOwnPropertyDescriptor(window.spf, 'request');
        if (desc && desc.configurable === false) return;
        window.spf.__btRequestHooked = true;
        const existingReq = window.spf.request;
        Object.defineProperty(window.spf, 'request', {
          configurable: true,
          get() {
            return this.request_;
          },
          set(v) {
            this.request_ = spfRequest(v);
          },
        });
        if (typeof existingReq === 'function') {
          window.spf.request = existingReq;
        }
      } catch (e) {}
    });

    if (isMobileInterface) {
      class ElementHook extends HTMLElement {
        connectedCallback() {
          this.onclick = hooks.menuOnTapMobile;
          this.ondblclick = hooks.menuOnTapMobile;
        }
      }
      class ButtonRendererHook extends ElementHook {}
      class MenuServiceItemHook extends ElementHook {}
      class MenuNavigationItemHook extends ElementHook {}
      class MenuItemHook extends ElementHook {}
      customElements.define('ytm-button-renderer', ButtonRendererHook);
      customElements.define('ytm-menu-service-item-renderer', MenuServiceItemHook);
      customElements.define('ytm-menu-navigation-item-renderer', MenuNavigationItemHook);
      customElements.define('ytm-menu-item', MenuItemHook);
    }

    if (!isMobileInterface) {
      let customElementsRegistryDefine = window.customElements.define;
      Object.defineProperty(window.customElements, 'define', {
        configurable: true,
        enumerable: false,
        value: function(name, constructor) {
          if (name === 'ytd-menu-service-item-renderer' || name === 'yt-list-item-view-model') {
            let origCallback = constructor.prototype.connectedCallback;
            constructor.prototype.connectedCallback = function() {
              this.onclick = hooks.menuOnTap;
              if (origCallback) origCallback.call(this);
            };
          }
          customElementsRegistryDefine.call(window.customElements, name, constructor);
        }
      });
    }
  }

  function pickPreferredTrack(tracks) {
    if (!Array.isArray(tracks) || tracks.length === 0) return null;
    return tracks.find(t => t.languageCode === 'ru') ||
           tracks.find(t => t.languageCode && t.languageCode.startsWith('ru')) ||
           tracks.find(t => t.languageCode === 'en') ||
           tracks.find(t => t.languageCode && t.languageCode.startsWith('en')) ||
           tracks[0];
  }

  function getActivePlayer() {
    if (window.location.pathname.startsWith('/shorts/')) {
      return document.getElementById('shorts-player') || document.getElementById('movie_player');
    }
    return document.getElementById('movie_player') || document.getElementById('shorts-player');
  }

  function getActiveReelRenderer() {
    return document.querySelector('ytd-shorts ytd-reel-video-renderer[is-active]') ||
           document.querySelector('ytd-reel-video-renderer[is-active]');
  }

  function extractPlayerResponseForVideo(videoId) {
    const players = [
      document.getElementById('shorts-player'),
      document.getElementById('movie_player')
    ].filter(Boolean);

    for (const player of players) {
      try {
        if (typeof player.getPlayerResponse === 'function') {
          const pr = player.getPlayerResponse();
          if (pr && pr.videoDetails && (!videoId || pr.videoDetails.videoId === videoId)) {
            return pr;
          }
        }
      } catch (e) {}
    }

    try {
      const activeReel = getActiveReelRenderer();
      const reelData = activeReel && (activeReel.data || activeReel.__data?.data);
      const reelPr = reelData && reelData.playerResponse;
      if (reelPr && reelPr.videoDetails && (!videoId || reelPr.videoDetails.videoId === videoId)) {
        return reelPr;
      }
    } catch (e) {}

    try {
      const pm = document.querySelector('ytd-page-manager');
      const data = pm && (pm.data || (typeof pm.getCurrentData === 'function' ? pm.getCurrentData() : null));
      const pr = data && data.playerResponse;
      if (pr && pr.videoDetails && (!videoId || pr.videoDetails.videoId === videoId)) {
        return pr;
      }
    } catch (e) {}

    try {
      const pr = window.ytInitialPlayerResponse;
      if (pr && pr.videoDetails && (!videoId || pr.videoDetails.videoId === videoId)) {
        return pr;
      }
    } catch (e) {}

    return null;
  }

  function extractVideoMetadata(videoId) {
    const targetId = videoId || getActiveVideoIdFromUrl() || '';
    const saved = (targetId && window.__bt_video_meta && window.__bt_video_meta[targetId]) ? window.__bt_video_meta[targetId] : {};

    const pr = extractPlayerResponseForVideo(targetId);
    let channelId = pr?.videoDetails?.channelId || saved.channelId || '';
    let channelName = pr?.videoDetails?.author || saved.channelName || '';
    let title = pr?.videoDetails?.title || saved.title || '';
    let actualVideoId = pr?.videoDetails?.videoId || targetId;
    let lengthSeconds = pr?.videoDetails?.lengthSeconds || saved.lengthSeconds || '';
    let viewCount = pr?.videoDetails?.viewCount || saved.viewCount || '';
    let publishDate = pr?.microformat?.playerMicroformatRenderer?.publishDate || saved.publishDate || '';

    if (window.location.pathname.startsWith('/shorts/')) {
      const activeReel = getActiveReelRenderer();
      if (activeReel) {
        const channelLink = activeReel.querySelector('.ytReelChannelBarViewModelChannelName a, #channel-name a');
        if (channelLink) {
          const text = (channelLink.textContent || '').trim();
          if (!channelName && text) channelName = text;
          const href = channelLink.getAttribute('href') || '';
          const ucidMatch = href.match(/\/channel\/(UC[a-zA-Z0-9_-]+)/);
          if (!channelId && ucidMatch) channelId = ucidMatch[1];
        }
        const titleEl = activeReel.querySelector('.ytShortsVideoTitleViewModelShortsVideoTitle, h2.title, #title');
        if (titleEl && !title) {
          title = (titleEl.textContent || '').trim();
        }
      }
    }

    if (actualVideoId && (channelId || channelName || title || lengthSeconds || viewCount)) {
      window.__bt_video_meta[actualVideoId] = {
        ...(window.__bt_video_meta[actualVideoId] || {}),
        videoId: actualVideoId,
        channelId: channelId || window.__bt_video_meta[actualVideoId]?.channelId || '',
        channelName: channelName || window.__bt_video_meta[actualVideoId]?.channelName || '',
        title: title || window.__bt_video_meta[actualVideoId]?.title || '',
        lengthSeconds: lengthSeconds || window.__bt_video_meta[actualVideoId]?.lengthSeconds || '',
        viewCount: viewCount || window.__bt_video_meta[actualVideoId]?.viewCount || '',
        publishDate: publishDate || window.__bt_video_meta[actualVideoId]?.publishDate || ''
      };
    }

    return {
      videoId: actualVideoId,
      channelId,
      channelName,
      title,
      lengthSeconds,
      viewCount,
      publishDate,
      isAi: !!(window.__bt_video_meta[actualVideoId]?.isAi || saved.isAi)
    };
  }

  function getCcButtonForCurrentPage() {
    if (window.location.pathname.startsWith('/shorts/')) {
      const shortsEl = document.querySelector('ytd-shorts') || document;
      return shortsEl.querySelector('button.ytmClosedCaptioningButtonButton, #closed-captioning-button-container button, #shorts-player .ytp-subtitles-button');
    }
    return document.querySelector('#movie_player .ytp-subtitles-button');
  }

  const inFlightCaptionPromises = {};
  let lastAutoCaptionTriggerAt = 0;

  function triggerPlayerCaptions(videoId, isManual = false) {
    if (!videoId) return Promise.resolve(null);
    if (window.__ytg_cache[videoId]) {
      return Promise.resolve(window.__ytg_cache[videoId]);
    }
    if (window.__bt_blocked_videos && window.__bt_blocked_videos.has(videoId)) {
      return Promise.resolve(null);
    }
    if (!isManual && Date.now() < (window.__ytg_rate_limited_until || 0)) {
      return Promise.resolve(null);
    }
    const isShorts = window.location.pathname.startsWith('/shorts/');
    if (!isManual && isShorts && (Date.now() - lastAutoCaptionTriggerAt < 3500)) {
      return Promise.resolve(null);
    }
    if (inFlightCaptionPromises[videoId]) {
      return inFlightCaptionPromises[videoId];
    }

    const promise = (async () => {
      try {
        if (getActiveVideoIdFromUrl() !== videoId) return null;

        let player = getActivePlayer();
        let pr = extractPlayerResponseForVideo(videoId);
        for (let w = 0; w < 6; w++) {
          if (window.__ytg_cache[videoId]) return window.__ytg_cache[videoId];
          if (getActiveVideoIdFromUrl() !== videoId) return null;
          player = getActivePlayer();
          pr = extractPlayerResponseForVideo(videoId);
          let playerVidId = null;
          try {
            if (player && typeof player.getVideoData === 'function') {
              playerVidId = player.getVideoData()?.video_id;
            }
          } catch (e) {}
          if ((pr && pr.videoDetails?.videoId === videoId) || playerVidId === videoId) {
            break;
          }
          await new Promise(r => setTimeout(r, 150));
        }

        if (window.__ytg_cache[videoId]) return window.__ytg_cache[videoId];
        if (getActiveVideoIdFromUrl() !== videoId) return null;

        const ccBtn = getCcButtonForCurrentPage();
        const userHadCcOn = !!(ccBtn && ccBtn.getAttribute('aria-pressed') === 'true');

        if (userHadCcOn) {
          for (let i = 0; i < 18; i++) {
            if (window.__ytg_cache[videoId]) return window.__ytg_cache[videoId];
            if (getActiveVideoIdFromUrl() !== videoId) return null;
            await new Promise(r => setTimeout(r, 100));
          }
          return window.__ytg_cache[videoId] || null;
        }

        const prTracks = pr?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
        if (pr && (!Array.isArray(prTracks) || prTracks.length === 0)) {
          return null;
        }

        lastAutoCaptionTriggerAt = Date.now();
        document.documentElement.classList.add('bt-silent-cc-fetch');
        if (player && player.classList) player.classList.add('bt-silent-cc-fetch');

        let weToggledCc = false;
        try {
          if (player && typeof player.loadModule === 'function') {
            try { player.loadModule('captions'); } catch (e) {}
            await new Promise(r => setTimeout(r, 200));
          }

          if (window.__ytg_cache[videoId] || getActiveVideoIdFromUrl() !== videoId) {
            return window.__ytg_cache[videoId] || null;
          }

          if (player && typeof player.getOption === 'function' && typeof player.setOption === 'function') {
            try {
              const tracklist = player.getOption('captions', 'tracklist');
              if (Array.isArray(tracklist) && tracklist.length > 0) {
                const track = pickPreferredTrack(tracklist);
                if (track) {
                  player.setOption('captions', 'track', track);
                  weToggledCc = true;
                }
              }
            } catch (e) {}
          }

          for (let i = 0; i < 8; i++) {
            if (window.__ytg_cache[videoId] || getActiveVideoIdFromUrl() !== videoId) break;
            await new Promise(r => setTimeout(r, 100));
          }

          if (!window.__ytg_cache[videoId] && !weToggledCc && getActiveVideoIdFromUrl() === videoId && Date.now() >= (window.__ytg_rate_limited_until || 0)) {
            const btn = getCcButtonForCurrentPage();
            if (btn && btn.getAttribute('aria-pressed') !== 'true') {
              btn.click();
              weToggledCc = true;
              for (let i = 0; i < 16; i++) {
                if (window.__ytg_cache[videoId] || getActiveVideoIdFromUrl() !== videoId) break;
                await new Promise(r => setTimeout(r, 100));
              }
            }
          }
        } finally {
          if (weToggledCc) {
            try {
              const btn = getCcButtonForCurrentPage();
              if (btn && btn.getAttribute('aria-pressed') === 'true') {
                btn.click();
              } else if (player && typeof player.setOption === 'function') {
                player.setOption('captions', 'track', {});
              }
            } catch (e) {}
          }
          setTimeout(() => {
            document.documentElement.classList.remove('bt-silent-cc-fetch');
            if (player && player.classList) player.classList.remove('bt-silent-cc-fetch');
          }, 80);
        }

        return window.__ytg_cache[videoId] || null;
      } finally {
        delete inFlightCaptionPromises[videoId];
      }
    })();

    inFlightCaptionPromises[videoId] = promise;
    return promise;
  }

  function stopBlockedPlayerInMainWorld(targetVidId) {
    try {
      const curUrlVid = getActiveVideoIdFromUrl();
      if (targetVidId && curUrlVid && targetVidId !== curUrlVid) return;

      const player = getActivePlayer();
      if (player) {
        if (typeof player.stopVideo === 'function') {
          try { player.stopVideo(); } catch (e) {}
        }
        if (typeof player.pauseVideo === 'function') {
          try { player.pauseVideo(); } catch (e) {}
        }
      }
      const activeReel = getActiveReelRenderer();
      const video = (activeReel && activeReel.querySelector('video')) || document.querySelector('#shorts-player video');
      if (video) {
        try {
          video.pause();
          video.currentTime = 0;
        } catch (e) {}
      }
    } catch (e) {}
  }

  const shortsAuthTemplate = { url: '', headers: null };
  const precheckedShortIds = new Set();

  function captureShortsAuthTemplate(reqUrl, resource, init) {
    try {
      if (reqUrl && reqUrl.includes('/youtubei/v1/reel/reel_item_watch')) {
        shortsAuthTemplate.url = reqUrl;
      }
      const outHeaders = {};
      const skip = new Set(['content-encoding', 'content-length']);
      const copyPairs = (pairs) => {
        for (const [k, v] of pairs) {
          const lk = String(k).toLowerCase();
          if (!skip.has(lk) && v) outHeaders[lk] = v;
        }
      };
      if (init && init.headers) {
        if (init.headers instanceof Headers) copyPairs(init.headers.entries());
        else copyPairs(Object.entries(init.headers));
      } else if (resource instanceof Request && resource.headers) {
        copyPairs(resource.headers.entries());
      }
      outHeaders['content-type'] = 'application/json';
      if (Object.keys(outHeaders).length > 1) {
        shortsAuthTemplate.headers = Object.assign({}, shortsAuthTemplate.headers || {}, outHeaders);
        window.__bt_yt_auth_headers = Object.assign({}, window.__bt_yt_auth_headers || {}, outHeaders);
      }
    } catch (e) {}
  }

  async function checkSingleSequenceEntry(entry, seqReqUrl) {
    const ep = entry && entry.command && entry.command.reelWatchEndpoint;
    const vidId = ep && ep.videoId;
    if (typeof vidId !== 'string' || vidId.length !== 11) return true;
    if (window.__bt_blocked_videos && window.__bt_blocked_videos.has(vidId)) return false;
    if (precheckedShortIds.has(vidId)) return true;

    const ytContext = window.ytcfg && typeof window.ytcfg.get === 'function' ? window.ytcfg.get('INNERTUBE_CONTEXT') : null;
    if (!ytContext) return true;

    let queryPart = '?prettyPrint=false';
    try {
      const u = new URL(shortsAuthTemplate.url || seqReqUrl, document.location.origin);
      if (u.search) queryPart = u.search;
    } catch (e) {}
    const targetUrl = '/youtubei/v1/reel/reel_item_watch' + queryPart;

    const headers = Object.assign({ 'content-type': 'application/json' }, shortsAuthTemplate.headers || {});
    if (!headers['x-youtube-client-name'] && window.ytcfg && typeof window.ytcfg.get === 'function') {
      const cn = window.ytcfg.get('INNERTUBE_CONTEXT_CLIENT_NAME');
      const cv = window.ytcfg.get('INNERTUBE_CONTEXT_CLIENT_VERSION');
      if (cn) headers['x-youtube-client-name'] = String(cn);
      if (cv) headers['x-youtube-client-version'] = String(cv);
    }

    const bodyObj = {
      context: ytContext,
      playerRequest: { videoId: vidId },
      disablePlayerResponse: true
    };
    if (ep.params) bodyObj.params = ep.params;

    try {
      const resp = await org_fetch.call(window, targetUrl, {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(bodyObj)
      });
      if (!resp.ok) return true;
      const json = await resp.json();
      precheckedShortIds.add(vidId);
      if (precheckedShortIds.size > 400) {
        const first = precheckedShortIds.values().next().value;
        precheckedShortIds.delete(first);
      }
      const parsedUrl = new URL(targetUrl, document.location.origin);
      window.btExports.fetchFilter(parsedUrl, json, vidId);
      if (window.__bt_blocked_videos && window.__bt_blocked_videos.has(vidId)) {
        return false;
      }
    } catch (e) {}
    return true;
  }

  async function prefilterReelWatchSequenceEntries(jsonResp, seqReqUrl) {
    if (!jsonResp || !Array.isArray(jsonResp.entries) || jsonResp.entries.length === 0) return;
    if (!window.btDispatched || !window.btExports || !window.btExports.fetchFilter) return;

    const entries = jsonResp.entries;
    const checks = entries.map((entry) =>
      Promise.race([
        checkSingleSequenceEntry(entry, seqReqUrl),
        new Promise((r) => setTimeout(() => r(true), 1800))
      ])
    );

    const keepFlags = await Promise.all(checks);
    const filtered = [];
    for (let i = 0; i < entries.length; i++) {
      if (keepFlags[i]) filtered.push(entries[i]);
    }
    jsonResp.entries = filtered;
  }

  function removeShortSlideFromFeed() {
    return false;
  }

  function performShortsSkipInMainWorld(blockedVidId) {
    try {
      const curId = blockedVidId || getActiveVideoIdFromUrl();
      stopBlockedPlayerInMainWorld(curId);

      const tryClickNext = () => {
        const shortsEl = document.querySelector('ytd-shorts');
        const downBtn = shortsEl && (
          shortsEl.querySelector('#navigation-button-down button:not([disabled])') ||
          shortsEl.querySelector('#navigation-button-down yt-button-shape button:not([disabled])') ||
          shortsEl.querySelector('#navigation-button-down ytd-button-renderer button:not([disabled])')
        );
        if (downBtn && downBtn.offsetParent !== null) {
          downBtn.click();
          return true;
        }
        return false;
      };

      if (tryClickNext()) return;

      let tries = 0;
      const waitTimer = setInterval(() => {
        tries++;
        if (!window.location.pathname.startsWith('/shorts/') || getActiveVideoIdFromUrl() !== curId) {
          clearInterval(waitTimer);
          return;
        }
        if (tryClickNext() || tries >= 14) {
          clearInterval(waitTimer);
        }
      }, 150);
    } catch (e) {}
  }

  window.addEventListener('message', async (event) => {
    if (event.source !== window || !event.data) return;

    if (event.data.type === 'YTG_REMOVE_SHORT_SLIDE') {
      removeShortSlideFromFeed(event.data.videoId);
      setTimeout(() => removeShortSlideFromFeed(event.data.videoId), 160);
      setTimeout(() => removeShortSlideFromFeed(event.data.videoId), 500);
      return;
    }

    if (event.data.type === 'YTG_KILL_BLOCKED_SHORT') {
      stopBlockedPlayerInMainWorld(event.data.videoId);
      return;
    }

    if (event.data.type === 'YTG_SKIP_ACTIVE_SHORT') {
      performShortsSkipInMainWorld(event.data.videoId);
      return;
    }

    if (event.data.type === 'YTG_REQUEST_VIDEO_META') {
      const reqId = event.data.videoId;
      const meta = extractVideoMetadata(reqId);
      window.postMessage({ type: 'YTG_RESPONSE_VIDEO_META', videoId: reqId, meta }, '*');
      return;
    }

    if (event.data.type === 'YTG_REQUEST_SUBTITLES_DATA') {
      const videoId = event.data.videoId;
      const isManual = !!event.data.force;
      if (window.__ytg_cache[videoId]) {
        window.postMessage({ type: 'YTG_RESPONSE_SUBTITLES_DATA', videoId, text: window.__ytg_cache[videoId] }, '*');
        return;
      }
      const text = await triggerPlayerCaptions(videoId, isManual);
      window.postMessage({ type: 'YTG_RESPONSE_SUBTITLES_DATA', videoId, text: text || null }, '*');
    }
  });
}());
