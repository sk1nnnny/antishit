(function blockTube() {
  'use strict';
  const has = Object.prototype.hasOwnProperty;

  window.__bt_video_meta = window.__bt_video_meta || {};
  window.__bt_blocked_videos = window.__bt_blocked_videos || new Set();
  window.__bt_channel_names = window.__bt_channel_names || {};
  window.__bt_shorts_next_queue = window.__bt_shorts_next_queue || [];

  function rememberCanonicalChannelName(channelId, name) {
    if (!channelId || typeof channelId !== 'string' || !channelId.startsWith('UC')) return;
    if (!name || typeof name !== 'string') return;
    const clean = name.replace(/\s+/g, ' ').trim();
    if (!clean || clean.startsWith('@')) return;
    window.__bt_channel_names[channelId] = clean;
  }

  function resolveCanonicalChannelName(channelId, fallbackName) {
    const cleanFallback = typeof fallbackName === 'string' ? fallbackName.replace(/\s+/g, ' ').trim() : '';
    if (channelId && typeof channelId === 'string' && channelId.startsWith('UC')) {
      if (cleanFallback && !cleanFallback.startsWith('@')) {
        window.__bt_channel_names[channelId] = cleanFallback;
        return cleanFallback;
      }
      if (window.__bt_channel_names[channelId]) {
        return window.__bt_channel_names[channelId];
      }
    }
    return cleanFallback;
  }

  function isDebugEnabled() {
    return !!(storageData && storageData.options && storageData.options.debug_mode);
  }

  function btDebugLog(tag, action, details, isBlocked = false) {
    if (!isDebugEnabled()) return;
    const badgeStyle = isBlocked
      ? 'background:#dc2626;color:#fff;padding:2px 6px;border-radius:4px;font-weight:bold;'
      : 'background:#2563eb;color:#fff;padding:2px 6px;border-radius:4px;font-weight:bold;';
    const tagStyle = 'color:#93c5fd;font-weight:bold;';
    try {
      console.log(`%c[BlockTube Debug]%c [${tag}] ${action}`, badgeStyle, tagStyle, details || '');
    } catch (e) {}
  }

  const defineProperty = function(chain, cValue, middleware = undefined) {
    let aborted = false;
    const mustAbort = function(v) {
      if ( aborted ) { return true; }
      aborted =
            (v !== undefined && v !== null) &&
            (cValue !== undefined && cValue !== null) &&
            (typeof v !== typeof cValue);
      return aborted;
    };
    const trapProp = function(owner, prop, configurable, handler) {
      if ( handler.init(owner[prop]) === false ) { return; }
      const odesc = Object.getOwnPropertyDescriptor(owner, prop);
      let prevGetter, prevSetter;
      if ( odesc instanceof Object ) {
        if ( odesc.configurable === false ) { return; }
        if ( odesc.get instanceof Function ) {
          prevGetter = odesc.get;
        }
        if ( odesc.set instanceof Function ) {
          prevSetter = odesc.set;
        }
      }
      Object.defineProperty(owner, prop, {
        configurable,
        get() {
          if ( prevGetter !== undefined ) {
            prevGetter();
          }
          return handler.getter(); // cValue
        },
        set(a) {
          if ( prevSetter !== undefined ) {
            prevSetter(a);
          }
          handler.setter(a);
        }
      });
    };
    const trapChain = function(owner, chain) {
      const pos = chain.indexOf('.');
      if ( pos === -1 ) {
        trapProp(owner, chain, true, {
          v: undefined,
          init: function(v) {
            if ( mustAbort(v) ) { return false; }
            this.v = v;
            return true;
          },
          getter: function() {
            return cValue;
          },
          setter: function(a) {
            if (middleware instanceof Function) {
              cValue = a;
              middleware(a);
            } else {
              if ( mustAbort(a) === false ) { return; }
              cValue = a;
            }
          }
        });
        return;
      }
      const prop = chain.slice(0, pos);
      const v = owner[prop];
      chain = chain.slice(pos + 1);
      if ( v instanceof Object || typeof v === 'object' && v !== null ) {
        trapChain(v, chain);
        return;
      }
      trapProp(owner, prop, true, {
        v: undefined,
        init: function(v) {
          this.v = v;
          return true;
        },
        getter: function() {
          return this.v;
        },
        setter: function(a) {
          this.v = a;
          if ( a instanceof Object ) {
            trapChain(a, chain);
          }
        }
      });
    };
    trapChain(window, chain);
  };

  window.btReloadRequired = false;

  let storageData;
  let lastStorageJson = null;
  let hookStarted = false;

  let jsFilter;
  let jsFilterEnabled = false;

  let currentBlock = false;

  const contextMenuObjects = [
    'backstagePostRenderer',
    'postRenderer',
    'movieRenderer',
    'compactMovieRenderer',
    'videoRenderer',
    'gridVideoRenderer',
    'compactVideoRenderer',
    'videoPrimaryInfoRenderer',
    'commentRenderer',
    'playlistPanelVideoRenderer',
    'playlistVideoRenderer',
    'lockupViewModel',
    'videoCardRenderer',
    'reelItemRenderer',
    'slimVideoMetadataSectionRenderer',
    'videoWithContextRenderer'
  ];

  const deleteAllowed = [
    'richItemRenderer',
    'content',
    'horizontalListRenderer',
    'verticalListRenderer',
    'shelfRenderer',
    'richShelfRenderer',
    'gridRenderer',
    'expandedShelfContentsRenderer',
    'comment',
    'commentThreadRenderer',
    'reelShelfRenderer',
    'richSectionRenderer',
    'command',
    'entry',
    'replacementEndpoint'
  ];

  const regexProps = [
    'videoId',
    'channelId',
    'channelName',
    'title',
    'comment',
  ];

  const baseRules = {
    videoId: 'videoId',
    channelId: 'shortBylineText.runs.navigationEndpoint.browseEndpoint.browseId',
    channelBadges: 'ownerBadges',
    channelName: [
      'shortBylineText',
      'longBylineText',
    ],
    title: ['title'],
    vidLength: ['thumbnailOverlays.thumbnailOverlayTimeStatusRenderer.text'],
    viewCount: [
      'viewCountText'
    ],
    badges: 'badges',
    publishTimeText: ['publishedTimeText'],
    percentWatched: 'thumbnailOverlays.thumbnailOverlayResumePlaybackRenderer.percentDurationWatched'
  };

  const filterRules = {
    main: {
      compactMovieRenderer: {
        videoId: 'videoId',
        title: ['title'],
        vidLength: 'thumbnailOverlays.thumbnailOverlayTimeStatusRenderer.text',
        badges: 'badges',
        percentWatched: 'thumbnailOverlays.thumbnailOverlayResumePlaybackRenderer.percentDurationWatched'
      },
      movieRenderer: {
        videoId: 'videoId',
        title: ['title'],
        vidLength: 'thumbnailOverlays.thumbnailOverlayTimeStatusRenderer.text',
        badges: 'badges',
        percentWatched: 'thumbnailOverlays.thumbnailOverlayResumePlaybackRenderer.percentDurationWatched'
      },
      gridVideoRenderer: baseRules,
      videoRenderer: baseRules,
      radioRenderer: baseRules,
      playlistRenderer: baseRules,
      gridRadioRenderer: baseRules,
      compactVideoRenderer: baseRules,
      compactRadioRenderer: baseRules,
      playlistVideoRenderer: baseRules,
      endScreenVideoRenderer: baseRules,
      endScreenPlaylistRenderer: baseRules,
      gridPlaylistRenderer: baseRules,
      postRenderer: {
        channelId: 'authorEndpoint.browseEndpoint.browseId',
        channelName: ['authorText']
      },
      backstagePostRenderer: {
        channelId: 'authorEndpoint.browseEndpoint.browseId',
        channelName: ['authorText']
      },

      watchCardCompactVideoRenderer: {
        title: 'title',
        channelId: 'subtitles.runs.navigationEndpoint.browseEndpoint.browseId',
        channelName: 'subtitles',
        videoId: 'navigationEndpoint.watchEndpoint.videoId',
      },

      shelfRenderer: {
        channelId: 'endpoint.browseEndpoint.browseId',
      },

      channelVideoPlayerRenderer: {
        title: 'title',
      },

      channelRenderer: {
        properties: {
          ...baseRules,
          channelName: ['title', 'title.simpleText', 'shortBylineText', 'longBylineText'],
          title: ['title', 'title.simpleText', 'descriptionSnippet.runs.0.text']
        },
        related: 'shelfRenderer'
      },

      playlistPanelVideoRenderer: {
        properties: baseRules,
        customFunc: blockPlaylistVid,
      },

      currentVideoEndpoint: {
        properties: {
          videoId: 'watchEndpoint.videoId',
        },
        customFunc: redirectToNext,
      },

      videoPrimaryInfoRenderer: {
        properties: {
          title: 'title',
        },
        customFunc: redirectToNext,
      },

      videoSecondaryInfoRenderer: {
        properties: {
          channelId: 'owner.videoOwnerRenderer.navigationEndpoint.browseEndpoint.browseId',
          channelName: 'owner.videoOwnerRenderer.title',
        },
        customFunc: redirectToNext,
      },

      channelMetadataRenderer: {
        properties: {
          channelId: 'externalId',
          channelName: 'title',
        },
        customFunc: redirectToIndex,
      },

      gridChannelRenderer: {
        channelId: 'channelId',
        channelName: 'title',
      },

      miniChannelRenderer: {
        channelId: 'channelId',
        channelName: 'title',
      },

      guideEntryRenderer: {
        channelId: 'navigationEndpoint.browseEndpoint.browseId',
        channelName: ['title', 'formattedTitle'],
      },

      universalWatchCardRenderer: {
        properties: {
          channelId: 'header.watchCardRichHeaderRenderer.titleNavigationEndpoint.browseEndpoint.browseId',
          channelName: 'header.watchCardRichHeaderRenderer.title',
        },
      },

      playlist: {
        properties: {
          channelId: 'shortBylineText.runs.navigationEndpoint.browseEndpoint.browseId',
          channelName: ['shortBylineText'],
          title: 'title',
        },
        customFunc: redirectToIndex,
      },

      compactChannelRecommendationCardRenderer: {
        properties: {
          channelId: 'channelEndpoint.browseEndpoint.browseId',
          channelName: ['channelTitle'],
        },
      },

      playerOverlayAutoplayRenderer: {
        properties: {
          videoId: 'videoId',
          channelId: 'byline.runs.navigationEndpoint.browseEndpoint.browseId',
          channelName: 'byline',
          title: ['videoTitle'],
          publishTimeText: 'publishedTimeText',
          vidLength: 'thumbnailOverlays.thumbnailOverlayTimeStatusRenderer.text',
        },
        customFunc: markAutoplay,
      },

      reelItemRenderer: {
        properties: {
          videoId: 'videoId',
          channelId: 'navigationEndpoint.reelWatchEndpoint.overlay.reelPlayerOverlayRenderer.reelPlayerHeaderSupportedRenderers.reelPlayerHeaderRenderer.channelNavigationEndpoint.browseEndpoint.browseId',
          channelName: 'navigationEndpoint.reelWatchEndpoint.overlay.reelPlayerOverlayRenderer.reelPlayerHeaderSupportedRenderers.reelPlayerHeaderRenderer.channelTitleText',
          title: ['headline'],
          publishTimeText: 'navigationEndpoint.reelWatchEndpoint.overlay.reelPlayerOverlayRenderer.reelPlayerHeaderSupportedRenderers.reelPlayerHeaderRenderer.timestampText'
        }
      },

      reelWatchEndpoint: {
        properties: {
          videoId: 'videoId',
          channelId: [
            'overlay.reelPlayerOverlayRenderer.reelPlayerHeaderSupportedRenderers.reelPlayerHeaderRenderer.channelNavigationEndpoint.browseEndpoint.browseId',
            'overlay.reelPlayerOverlayRenderer.metapanel.reelMetapanelViewModel.metadataItems.reelChannelBarViewModel.channelName.commandRuns.onTap.innertubeCommand.browseEndpoint.browseId',
            'overlay.reelPlayerOverlayRenderer.metapanel.reelMetapanelViewModel.metadataItems.reelChannelBarViewModel.avatar.decoratedAvatarViewModel.rendererContext.commandContext.onTap.innertubeCommand.browseEndpoint.browseId'
          ],
          channelName: [
            'overlay.reelPlayerOverlayRenderer.reelPlayerHeaderSupportedRenderers.reelPlayerHeaderRenderer.channelTitleText',
            'overlay.reelPlayerOverlayRenderer.metapanel.reelMetapanelViewModel.metadataItems.reelChannelBarViewModel.channelName.content',
            'overlay.reelPlayerOverlayRenderer.metapanel.reelMetapanelViewModel.metadataItems.ytReelChannelBarViewModel.channelName.content'
          ],
          title: [
            'overlay.reelPlayerOverlayRenderer.reelPlayerHeaderSupportedRenderers.reelPlayerHeaderRenderer.reelTitleText',
            'overlay.reelPlayerOverlayRenderer.metapanel.reelMetapanelViewModel.metadataItems.shortsVideoTitleViewModel.text.content',
            'overlay.reelPlayerOverlayRenderer.metapanel.reelMetapanelViewModel.metadataItems.ytShortsVideoTitleViewModel.text.content'
          ]
        }
      },

      shortsLockupViewModel: {
        properties: {
          videoId: [
            'onTap.innertubeCommand.reelWatchEndpoint.videoId',
            'inlinePlayerData.onVisible.innertubeCommand.watchEndpoint.videoId'
          ],
          title: [
            'overlayMetadata.primaryText.content',
            'accessibilityText'
          ],
          viewCount: 'overlayMetadata.secondaryText.content'
        }
      },

      richShelfRenderer: {
        channelId: 'endpoint.browseEndpoint.browseId'
      },

      channelFeaturedVideoRenderer: {
        ...baseRules,
        vidLength: 'lengthText'
      },

      videoWithContextRenderer: {
        ...baseRules,
        title: 'headline',
        vidLength: ['thumbnailOverlays.thumbnailOverlayTimeStatusRenderer.text'],
        viewCount: 'shortViewCountText',
      },

      compactChannelRenderer: {
        channelId: 'channelId',
        channelName: 'displayName',
        channelBadges: 'ownerBadges',
      },

      lockupViewModel: {
        videoId: 'contentId',
        title: 'metadata.lockupMetadataViewModel.title.content',
        channelName: 'metadata.lockupMetadataViewModel.metadata.contentMetadataViewModel.metadataRows.metadataParts.text.content',
        vidLength: 'contentImage.thumbnailViewModel.overlays.thumbnailOverlayBadgeViewModel.thumbnailBadges.thumbnailBadgeViewModel.text',
        viewCount: 'metadata.lockupMetadataViewModel.metadata.contentMetadataViewModel.metadataRows[1].metadataParts.text.content',
        channelId: [
          'metadata.lockupMetadataViewModel.image.decoratedAvatarViewModel.rendererContext.commandContext.onTap.innertubeCommand.browseEndpoint.browseId',
          'metadata.lockupMetadataViewModel.metadata.contentMetadataViewModel.metadataRows.metadataParts.text.commandRuns.onTap.innertubeCommand.browseEndpoint.browseId'
        ],
        percentWatched: 'contentImage.thumbnailViewModel.overlays.thumbnailBottomOverlayViewModel.progressBar.thumbnailOverlayProgressBarViewModel.startPercent',
        publishTimeText: 'metadata.lockupMetadataViewModel.metadata.contentMetadataViewModel.metadataRows[1].metadataParts[1].text.content'
      },

      videoCardRenderer: {
        videoId: 'videoId',
        title: 'title',
        channelName: 'bylineText',
        vidLength: 'lengthText.simpleText',
        viewCount: 'metadataText.simpleText',
        channelId: ['bylineText.runs.navigationEndpoint.browseEndpoint.browseId'],
        percentWatched: 'contentImage.thumbnailViewModel.overlays.thumbnailBottomOverlayViewModel.progressBar.thumbnailOverlayProgressBarViewModel.startPercent'
      },

      chipCloudChipRenderer: {
        channelId: 'icon.iconType'
      },

      slimVideoMetadataSectionRenderer: {
        properties: {
          videoId: 'videoId',
          title: 'contents.slimVideoInformationRenderer.title',
          channelId: 'contents.slimOwnerRenderer.navigationEndpoint.browseEndpoint.browseId',
          channelName: 'contents.slimOwnerRenderer.title'
        },
        customFunc: redirectToNextMobile,
      },

      tabRenderer: {
        channelId: 'endpoint.commandMetadata.webCommandMetadata.url'
      },

      gridShelfViewModel: {
      },

      richSectionRenderer: {
      },

      expandableMetadataRenderer: {
        properties: {},
        customFunc: stripAiSummaryNode,
      },
      expandableMetadataViewModel: {
        properties: {},
        customFunc: stripAiSummaryNode,
      },
      videoSummaryContentViewRenderer: {
        properties: {},
        customFunc: stripAiSummaryNode,
      },
      videoSummaryContentViewModel: {
        properties: {},
        customFunc: stripAiSummaryNode,
      },
      lockupAttachmentsViewModel: {
        properties: {},
        customFunc: stripAiSummaryNode,
      }
    },
    ytPlayer: {
      args: {
        properties: {
          videoId: ['video_id', 'raw_player_response.videoDetails.videoId'],
          channelId: ['ucid', 'raw_player_response.videoDetails.channelId'],
          channelName: ['author', 'raw_player_response.videoDetails.author'],
          title: ['title', 'raw_player_response.videoDetails.title'],
          vidLength: ['length_seconds', 'raw_player_response.videoDetails.lengthSeconds']
        },
        customFunc: disableEmbedPlayer,
      },
      videoDetails: {
        properties: {
          videoId: 'videoId',
          channelId: 'channelId',
          channelName: 'author',
          title: 'title',
          vidLength: 'lengthSeconds',
        },
        customFunc: disablePlayer,
      },
      PLAYER_VARS: {
        properties: {
          videoId: ['video_id'],
          channelId: ['raw_player_response.embedPreview.thumbnailPreviewRenderer.videoDetails.embeddedPlayerOverlayVideoDetailsRenderer.expandedRenderer.embeddedPlayerOverlayVideoDetailsExpandedRenderer.subscribeButton.subscribeButtonRenderer.channelId'],
          channelName: ['raw_player_response.embedPreview.thumbnailPreviewRenderer.videoDetails.embeddedPlayerOverlayVideoDetailsRenderer.expandedRenderer.embeddedPlayerOverlayVideoDetailsExpandedRenderer.title'],
          title: ['raw_player_response.embedPreview.thumbnailPreviewRenderer.title'],
          vidLength: ['raw_player_response.embedPreview.thumbnailPreviewRenderer.videoDurationSeconds']
        },
        customFunc: disableEmbedPlayer
      }
    },
    guide: {
      guideEntryRenderer: {
        properties: {
          channelId: ['navigationEndpoint.browseEndpoint.browseId', 'icon.iconType'],
          channelName: ['title', 'formattedTitle'],
        },
      },
      pivotBarItemRenderer: {
        channelId: 'icon.iconType'
      },
    },
    comments: {
      commentEntityPayload: {
        channelId: ['author.channelId'],
        channelName: ['author.displayName'],
        comment: ['properties.content.content']
      },
      commentThreadRenderer: {},
      commentViewModel: {},
      commentRenderer: {
        channelId: 'authorEndpoint.browseEndpoint.browseId',
        channelName: ['authorText'],
        comment: ['contentText'],
      },
      liveChatTextMessageRenderer: {
        channelId: 'authorExternalChannelId',
        channelName: ['authorName'],
        comment: 'message',
      },
    }
  };

  const mergedFilterRules = Object.assign({}, filterRules.main, filterRules.comments);

  function extractDeepReelValues(reelObj, fallbackVideoId) {
    const titles = [];
    const channelNames = [];
    const channelIds = [];
    const videoIds = [];
    const howThisWasMadeNotes = [];
    let isAiLabeled = false;
    let isAutoDubbed = false;
    let aiReason = '';

    if (!reelObj || typeof reelObj !== 'object') {
      if (typeof fallbackVideoId === 'string' && fallbackVideoId) videoIds.push(fallbackVideoId);
      return { titles, channelNames, channelIds, videoIds, isAiLabeled, isAutoDubbed, aiReason, howThisWasMadeNotes };
    }

    if (typeof reelObj.videoId === 'string' && reelObj.videoId) {
      videoIds.push(reelObj.videoId);
    }

    const skipKeys = new Set([
      'trackingParams',
      'clickTrackingParams',
      'loggingDirectives',
      'storyboards',
      'streamingData',
      'richGridRenderer',
      'sectionListRenderer',
      'pivotButton',
      'adSignalsInfo',
      'reelMultiFormatLinkViewModel',
      'expandableVideoDescriptionBodyRenderer',
      'videoDescriptionInfocardsSectionRenderer',
      'softRefreshContinuation'
    ]);

    function addUnique(arr, val) {
      if (typeof val === 'string' && val && !arr.includes(val)) {
        arr.push(val);
      }
    }

    function addChannelFromBrowseEndpoint(be) {
      if (!be || typeof be !== 'object') return;
      const bid = be.browseId;
      if (typeof bid === 'string' && bid.startsWith('UC')) {
        addUnique(channelIds, bid);
      }
      const cbu = be.canonicalBaseUrl;
      if (typeof cbu === 'string' && cbu.startsWith('/@')) {
        let handle = cbu.split('/')[1];
        if (handle) {
          try { handle = decodeURIComponent(handle); } catch (e) {}
          addUnique(channelNames, handle);
          addUnique(channelIds, handle);
          addUnique(channelIds, handle.replace(/^@/, ''));
        }
      }
    }

    function walkOwnerChannelNode(node, depth) {
      if (!node || typeof node !== 'object' || depth > 10) return;
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) walkOwnerChannelNode(node[i], depth + 1);
        return;
      }
      if (node.browseEndpoint) {
        addChannelFromBrowseEndpoint(node.browseEndpoint);
      }
      if (node.subscribeEndpoint && Array.isArray(node.subscribeEndpoint.channelIds)) {
        node.subscribeEndpoint.channelIds.forEach(id => addUnique(channelIds, id));
      }
      const keys = Object.keys(node);
      for (let i = 0; i < keys.length; i++) {
        walkOwnerChannelNode(node[keys[i]], depth + 1);
      }
    }

    function walk(node, depth) {
      if (!node || typeof node !== 'object' || depth > 24) return;
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) walk(node[i], depth + 1);
        return;
      }

      if (node.videoDetails && typeof node.videoDetails === 'object') {
        const vd = node.videoDetails;
        if (typeof vd.videoId === 'string' && vd.videoId) {
          if (!videoIds.includes(vd.videoId)) videoIds.unshift(vd.videoId);
        }
        addUnique(titles, vd.title);
        addUnique(channelNames, vd.author);
        addUnique(channelIds, vd.channelId);
      }

      if (node.playerMicroformatRenderer && typeof node.playerMicroformatRenderer === 'object') {
        const pm = node.playerMicroformatRenderer;
        addUnique(titles, pm.title?.simpleText);
        addUnique(channelNames, pm.ownerChannelName);
        addUnique(channelIds, pm.externalChannelId);
      }

      if (node.shortsVideoTitleViewModel || node.ytShortsVideoTitleViewModel) {
        const vm = node.shortsVideoTitleViewModel || node.ytShortsVideoTitleViewModel;
        if (typeof vm?.text?.content === 'string' && vm.text.content) {
          if (!titles.includes(vm.text.content)) titles.unshift(vm.text.content);
        }
      }

      if (node.videoTitleHeaderViewModel && typeof node.videoTitleHeaderViewModel === 'object') {
        const vt = node.videoTitleHeaderViewModel.videoTitle?.content;
        if (typeof vt === 'string' && vt && !titles.includes(vt)) {
          titles.unshift(vt);
        }
      }

      if (node.videoDescriptionHeaderRenderer && typeof node.videoDescriptionHeaderRenderer === 'object') {
        const vdh = node.videoDescriptionHeaderRenderer;
        addUnique(channelNames, vdh.channel?.simpleText);
        if (vdh.channelNavigationEndpoint?.browseEndpoint) {
          addChannelFromBrowseEndpoint(vdh.channelNavigationEndpoint.browseEndpoint);
        }
      }

      if (node.reelPlayerHeaderRenderer && typeof node.reelPlayerHeaderRenderer === 'object') {
        const rph = node.reelPlayerHeaderRenderer;
        addUnique(titles, rph.accessibility?.accessibilityData?.label);
        if (rph.reelTitleText) {
          addUnique(titles, flattenRuns(rph.reelTitleText));
        }
        if (rph.channelTitleText) {
          addUnique(channelNames, flattenRuns(rph.channelTitleText));
        }
        if (rph.channelNavigationEndpoint?.browseEndpoint) {
          addChannelFromBrowseEndpoint(rph.channelNavigationEndpoint.browseEndpoint);
        }
      }

      if (node.reelChannelBarViewModel || node.ytReelChannelBarViewModel) {
        const vm = node.reelChannelBarViewModel || node.ytReelChannelBarViewModel;
        const chName = vm?.channelName?.content;
        if (typeof chName === 'string' && chName) {
          addUnique(channelNames, chName);
          addUnique(channelIds, chName);
          addUnique(channelIds, chName.replace(/^@/, ''));
        }
        walkOwnerChannelNode(vm, 0);
      }

      if (node.userFeedbackEndpointProductSpecificValueData && typeof node.userFeedbackEndpointProductSpecificValueData === 'object') {
        const uf = node.userFeedbackEndpointProductSpecificValueData;
        if (uf.key === 'video_id' && typeof uf.value === 'string') {
          addUnique(videoIds, uf.value);
        }
      }

      if (node.howThisWasMadeSectionViewModel && typeof node.howThisWasMadeSectionViewModel === 'object') {
        const hwm = node.howThisWasMadeSectionViewModel;
        const headerText = (hwm.bodyHeader?.content || hwm.sectionTitle?.content || '').trim();
        const bodyText = (hwm.bodyText?.content || '').trim();
        const combined = `${headerText} — ${bodyText}`;
        addUnique(howThisWasMadeNotes, combined);

        const autoDubMatch = /автодубляж|auto-dub|звуковые дорожки на некоторых языках|audio tracks for some languages/i.test(combined);
        if (autoDubMatch) {
          isAutoDubbed = true;
        } else {
          let hasAiSupportUrl = false;
          try {
            hasAiSupportUrl = JSON.stringify(hwm).includes('15447836');
          } catch (e) {}
          const aiTextMatch = /создано с помощью ии|измененный или синтетический|аудио- или видеоряд был изменен|полностью сгенерирован|altered or synthetic|digitally generated|created with ai/i.test(combined);
          if (aiTextMatch || hasAiSupportUrl) {
            isAiLabeled = true;
            aiReason = `howThisWasMadeSectionViewModel ("${headerText || bodyText}")`;
          }
        }
      }

      if (node.reelCarouselButtonViewModel && typeof node.reelCarouselButtonViewModel === 'object') {
        const bvm = node.reelCarouselButtonViewModel.buttonViewModel?.buttonViewModel || node.reelCarouselButtonViewModel.buttonViewModel || {};
        const bTitle = (bvm.title || '').trim();
        const bA11y = (bvm.accessibilityText || '').toLowerCase();
        if (/автодубляж|auto-dub/i.test(bTitle) || /автодубляж|auto-dub/i.test(bA11y)) {
          isAutoDubbed = true;
        } else if (bTitle === 'ИИ' || bTitle === 'AI' || bA11y.includes('создан с помощью ии') || bA11y.includes('synthetic content')) {
          isAiLabeled = true;
          if (!aiReason) aiReason = `reelCarouselButtonViewModel ("${bTitle || bvm.accessibilityText}")`;
        }
      }

      const keys = Object.keys(node);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (skipKeys.has(k)) continue;
        if (k === 'shortsVideoTitleViewModel' || k === 'ytShortsVideoTitleViewModel' || k === 'videoTitleHeaderViewModel') continue;
        walk(node[k], depth + 1);
      }
    }

    walk(reelObj, 0);

    if (videoIds.length === 0 && typeof fallbackVideoId === 'string' && fallbackVideoId) {
      videoIds.push(fallbackVideoId);
    }

    if (videoIds.length > 1) {
      videoIds.length = 1;
    }

    const primaryVidId = videoIds[0];
    if (primaryVidId && (titles[0] || channelNames[0] || channelIds[0] || isAiLabeled)) {
      const prev = window.__bt_video_meta[primaryVidId] || {};
      window.__bt_video_meta[primaryVidId] = {
        ...prev,
        videoId: primaryVidId,
        title: titles[0] || prev.title || '',
        channelName: resolveCanonicalChannelName(
          channelIds.find(id => id && id.startsWith('UC')) || prev.channelId || '',
          channelNames.find(n => n && !n.startsWith('@')) || prev.channelName || channelNames[0] || ''
        ),
        channelId: channelIds.find(id => id && id.startsWith('UC')) || channelIds[0] || prev.channelId || '',
        isShort: true,
        isAi: !!(isAiLabeled || prev.isAi)
      };
    }

    return { titles, channelNames, channelIds, videoIds, isAiLabeled, isAutoDubbed, aiReason, howThisWasMadeNotes };
  }

  function findFirstMatchingRegex(valuesArr, regexArr) {
    if (!Array.isArray(valuesArr) || !valuesArr.length || !Array.isArray(regexArr) || !regexArr.length) return null;
    for (let i = 0; i < valuesArr.length; i++) {
      const val = valuesArr[i];
      if (typeof val !== 'string' || !val) continue;
      for (let j = 0; j < regexArr.length; j++) {
        const re = regexArr[j];
        if (re && re.test(val)) {
          const m = val.match(re);
          return {
            value: val,
            regex: String(re),
            rawRule: re._rawRule || String(re),
            matchedWord: (m && m[0]) ? m[0].trim() : ''
          };
        }
      }
    }
    return null;
  }

  function matchesAnyRegex(valuesArr, regexArr) {
    return !!findFirstMatchingRegex(valuesArr, regexArr);
  }

  function getReelBlockMatch(deep) {
    if (!storageData || !deep) return null;
    if (storageData.options.shorts) {
      return { ruleType: 'shorts', rule: '', matchedWord: '', reasonText: 'Опция Блокировать YouTube Shorts включена' };
    }
    if (storageData.options.block_ai_labeled && deep.isAiLabeled) {
      return { ruleType: 'aiLabeled', rule: 'ИИ', matchedWord: '', reasonText: `Метка ИИ-контента: ${deep.aiReason || 'ИИ'}` };
    }
    const vidMatch = findFirstMatchingRegex(deep.videoIds, storageData.filterData.videoId);
    if (vidMatch) {
      return { ruleType: 'videoId', rule: vidMatch.rawRule, matchedWord: vidMatch.value, reasonText: `Video ID ${vidMatch.value} совпал с правилом ${vidMatch.rawRule}` };
    }
    const chIdMatch = findFirstMatchingRegex(deep.channelIds, storageData.filterData.channelId);
    if (chIdMatch) {
      return { ruleType: 'channelId', rule: chIdMatch.rawRule, matchedWord: chIdMatch.value, reasonText: `Channel ID ${chIdMatch.value} совпал с правилом ${chIdMatch.rawRule}` };
    }
    const chNameMatch = findFirstMatchingRegex(deep.channelNames, storageData.filterData.channelName);
    if (chNameMatch) {
      return { ruleType: 'channelName', rule: chNameMatch.rawRule, matchedWord: chNameMatch.matchedWord, reasonText: `Имя канала ${chNameMatch.value} совпало с правилом ${chNameMatch.rawRule}` };
    }
    const titleMatch = findFirstMatchingRegex(deep.titles, storageData.filterData.title);
    if (titleMatch) {
      return { ruleType: 'title', rule: titleMatch.rawRule, matchedWord: titleMatch.matchedWord, reasonText: `Название ${titleMatch.value} совпало с правилом ${titleMatch.rawRule}` };
    }
    const titleCrossMatch = findFirstMatchingRegex(deep.titles, storageData.filterData.channelName);
    if (titleCrossMatch) {
      return { ruleType: 'channelName', rule: titleCrossMatch.rawRule, matchedWord: titleCrossMatch.matchedWord, reasonText: `Название ${titleCrossMatch.value} совпало с правилом ${titleCrossMatch.rawRule}` };
    }
    const chCrossMatch = findFirstMatchingRegex(deep.channelNames, storageData.filterData.title);
    if (chCrossMatch) {
      return { ruleType: 'title', rule: chCrossMatch.rawRule, matchedWord: chCrossMatch.matchedWord, reasonText: `Имя канала ${chCrossMatch.value} совпало с правилом ${chCrossMatch.rawRule}` };
    }
    if (deep.videoIds.some(id => window.__bt_blocked_videos.has(id))) {
      return { ruleType: 'alreadyBlocked', rule: '', matchedWord: '', reasonText: `Видео уже в списке заблокированных: ${deep.videoIds[0]}` };
    }
    return null;
  }

  function getReelBlockReason(deep) {
    const m = getReelBlockMatch(deep);
    return m ? m.reasonText : null;
  }

  function formatDurationSeconds(sec) {
    const num = parseInt(sec, 10);
    if (!Number.isFinite(num) || num <= 0) return '';
    const h = Math.floor(num / 3600);
    const m = Math.floor((num % 3600) / 60);
    const s = ('0' + (num % 60)).slice(-2);
    if (h > 0) return `${h}:${('0' + m).slice(-2)}:${s}`;
    return `${m}:${s}`;
  }

  const VIDEO_HISTORY_RENDERER_TYPES = new Set([
    'videoRenderer',
    'gridVideoRenderer',
    'compactVideoRenderer',
    'playlistVideoRenderer',
    'playlistPanelVideoRenderer',
    'endScreenVideoRenderer',
    'watchCardCompactVideoRenderer',
    'channelVideoPlayerRenderer',
    'channelFeaturedVideoRenderer',
    'videoWithContextRenderer',
    'lockupViewModel',
    'videoCardRenderer',
    'playerOverlayAutoplayRenderer',
    'movieRenderer',
    'compactMovieRenderer',
    'reelItemRenderer',
    'reelWatchEndpoint',
    'shortsLockupViewModel',
    'videoDetails',
    'args',
    'PLAYER_VARS',
    'videoPrimaryInfoRenderer',
    'videoSecondaryInfoRenderer',
    'slimVideoMetadataSectionRenderer'
  ]);

  function extractRichVideoMetaFromRenderer(obj, filters, objectType) {
    if (!obj || typeof obj !== 'object') return {};
    const f = filters || {};

    let videoId = getFlattenByPath(obj, f.videoId) ||
                  obj.videoId ||
                  obj.contentId ||
                  getFlattenByPath(obj, 'navigationEndpoint.watchEndpoint.videoId') ||
                  getFlattenByPath(obj, 'navigationEndpoint.reelWatchEndpoint.videoId') ||
                  getFlattenByPath(obj, 'onTap.innertubeCommand.reelWatchEndpoint.videoId') ||
                  getFlattenByPath(obj, 'inlinePlayerData.onVisible.innertubeCommand.watchEndpoint.videoId') ||
                  getFlattenByPath(obj, 'watchEndpoint.videoId') ||
                  '';

    if (!videoId && (objectType === 'videoPrimaryInfoRenderer' || objectType === 'videoSecondaryInfoRenderer')) {
      videoId = (new URLSearchParams(window.location.search)).get('v') || '';
    }
    if (typeof videoId !== 'string' || videoId === 'undefined' || videoId.startsWith('FE') || videoId.startsWith('TAB_')) {
      videoId = '';
    }

    const saved = (videoId && window.__bt_video_meta && window.__bt_video_meta[videoId]) ? window.__bt_video_meta[videoId] : {};

    let title = getFlattenByPath(obj, f.title) ||
                flattenRuns(obj.title) ||
                flattenRuns(obj.headline) ||
                flattenRuns(obj.videoTitle) ||
                getFlattenByPath(obj, 'metadata.lockupMetadataViewModel.title.content') ||
                getFlattenByPath(obj, 'overlayMetadata.primaryText.content') ||
                saved.title ||
                '';
    if (typeof title !== 'string') title = '';

    function looksLikeViewsOrTimeStr(s) {
      if (typeof s !== 'string') return false;
      const t = s.trim().toLowerCase();
      if (!t) return false;
      return (
        /(просмотр|views?|watching|зрител|назад|\bago\b|streamed|трансляц|прямой эфир|live now|премьера|premiered)/i.test(t) ||
        /^\d[\d\s.,]*(?:тыс|млн|млрд|k|m|b)\.?$/i.test(t)
      );
    }

    function extractLockupChannelAndStats(lockupObj) {
      let ch = '';
      let views = '';
      let pub = '';
      const rows = getObjectByPath(lockupObj, 'metadata.lockupMetadataViewModel.metadata.contentMetadataViewModel.metadataRows');
      if (Array.isArray(rows)) {
        for (let r = 0; r < rows.length; r++) {
          const parts = rows[r] && rows[r].metadataParts;
          if (!Array.isArray(parts)) continue;
          for (let p = 0; p < parts.length; p++) {
            const part = parts[p];
            const txtObj = part && part.text;
            const txt = txtObj && (txtObj.content || txtObj.simpleText);
            if (typeof txt !== 'string' || !txt.trim()) continue;
            const clean = txt.trim();
            const hasBrowse = !!(txtObj && Array.isArray(txtObj.commandRuns) && txtObj.commandRuns.some(
              cr => cr && cr.onTap && cr.onTap.innertubeCommand && cr.onTap.innertubeCommand.browseEndpoint
            ));
            if (hasBrowse && !looksLikeViewsOrTimeStr(clean)) {
              if (!ch) ch = clean;
            } else if (/(просмотр|views?|watching|зрител)/i.test(clean) || /^\d[\d\s.,]*(?:тыс|млн|млрд|k|m|b)\.?$/i.test(clean)) {
              if (!views) views = clean;
            } else if (/(назад|\bago\b|streamed|трансляц|премьера|premiered)/i.test(clean)) {
              if (!pub) pub = clean;
            } else if (!ch && r === 0 && clean.length <= 80 && !looksLikeViewsOrTimeStr(clean)) {
              ch = clean;
            }
          }
        }
      }
      if (!ch) {
        const avatarLabel = getObjectByPath(lockupObj, 'metadata.lockupMetadataViewModel.image.decoratedAvatarViewModel.rendererContext.accessibilityContext.label');
        if (typeof avatarLabel === 'string' && avatarLabel.trim()) {
          const m = avatarLabel.match(/(?:Перейти на канал|Go to channel)\s+(.+)$/i);
          if (m && m[1]) ch = m[1].trim();
        }
      }
      return { ch, views, pub };
    }

    const lockupMeta = extractLockupChannelAndStats(obj);
    const rawRuleChannel = getFlattenByPath(obj, f.channelName);
    let channelName = (!looksLikeViewsOrTimeStr(rawRuleChannel) ? rawRuleChannel : '') ||
                      obj.author ||
                      flattenRuns(obj.shortBylineText) ||
                      flattenRuns(obj.longBylineText) ||
                      flattenRuns(obj.bylineText) ||
                      flattenRuns(obj.byline) ||
                      getFlattenByPath(obj, 'owner.videoOwnerRenderer.title') ||
                      lockupMeta.ch ||
                      saved.channelName ||
                      '';
    if (typeof channelName !== 'string' || looksLikeViewsOrTimeStr(channelName)) channelName = '';

    let channelId = getFlattenByPath(obj, f.channelId) ||
                    obj.channelId ||
                    getFlattenByPath(obj, 'shortBylineText.runs.navigationEndpoint.browseEndpoint.browseId') ||
                    getFlattenByPath(obj, 'longBylineText.runs.navigationEndpoint.browseEndpoint.browseId') ||
                    getFlattenByPath(obj, 'owner.videoOwnerRenderer.navigationEndpoint.browseEndpoint.browseId') ||
                    saved.channelId ||
                    '';
    if (typeof channelId !== 'string') channelId = '';

    let rawLen = getFlattenByPath(obj, f.vidLength) ||
                 getFlattenByPath(obj, 'lengthText') ||
                 getFlattenByPath(obj, 'thumbnailOverlays.thumbnailOverlayTimeStatusRenderer.text') ||
                 obj.lengthSeconds ||
                 saved.lengthSeconds ||
                 '';
    let duration = '';
    let isShortByLen = false;
    if (rawLen !== undefined && rawLen !== null && rawLen !== '') {
      const rawLenStr = String(rawLen).trim();
      if (rawLenStr === 'SHORTS') {
        isShortByLen = true;
      } else if (/^\d+$/.test(rawLenStr)) {
        duration = formatDurationSeconds(rawLenStr);
      } else if (/^\d+:\d+/.test(rawLenStr)) {
        duration = rawLenStr;
      }
    }

    let viewCount = lockupMeta.views ||
                    getFlattenByPath(obj, f.viewCount) ||
                    flattenRuns(obj.viewCountText) ||
                    flattenRuns(obj.shortViewCountText) ||
                    getFlattenByPath(obj, 'overlayMetadata.secondaryText.content') ||
                    obj.viewCount ||
                    saved.viewCount ||
                    '';
    if (typeof viewCount !== 'string') viewCount = String(viewCount || '');

    let publishedTime = saved.publishDate ||
                        lockupMeta.pub ||
                        getFlattenByPath(obj, f.publishTimeText) ||
                        flattenRuns(obj.publishedTimeText) ||
                        '';
    if (typeof publishedTime !== 'string') publishedTime = '';

    let isShort = isShortByLen ||
                  ['reelItemRenderer', 'reelWatchEndpoint', 'shortsLockupViewModel', 'gridShelfViewModel'].includes(objectType) ||
                  !!getObjectByPath(obj, 'navigationEndpoint.reelWatchEndpoint') ||
                  !!getObjectByPath(obj, 'onTap.innertubeCommand.reelWatchEndpoint') ||
                  obj.contentType === 'LOCKUP_CONTENT_TYPE_SHORT' ||
                  !!saved.isShort ||
                  (objectType === 'videoDetails' && (window.location.pathname.startsWith('/shorts/') || !!obj.isShortEligible));

    let thumbnail = '';
    const thumbs = getObjectByPath(obj, 'thumbnail.thumbnails') ||
                   getObjectByPath(obj, 'contentImage.thumbnailViewModel.image.sources');
    if (Array.isArray(thumbs) && thumbs.length > 0) {
      const chosen = thumbs[Math.min(1, thumbs.length - 1)] || thumbs[0];
      if (chosen && typeof chosen.url === 'string') {
        thumbnail = chosen.url.startsWith('//') ? `https:${chosen.url}` : chosen.url;
      }
    }
    if (!thumbnail && videoId) {
      thumbnail = `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
    }

    let channelAvatar = '';
    const channels = [];
    const normAvUrl = (u) => (typeof u === 'string' && u) ? (u.startsWith('//') ? `https:${u}` : u) : '';

    const stackAvatars = getObjectByPath(obj, 'metadata.lockupMetadataViewModel.image.avatarStackViewModel.avatars') ||
                         getObjectByPath(obj, 'avatar.avatarStackViewModel.avatars');
    if (Array.isArray(stackAvatars) && stackAvatars.length > 0) {
      const avUrls = stackAvatars.map((item) => {
        const srcs = item?.avatarViewModel?.image?.sources || item?.image?.sources;
        return Array.isArray(srcs) && srcs[0] ? normAvUrl(srcs[0].url) : '';
      }).filter(Boolean);
      if (avUrls[0]) channelAvatar = avUrls[0];

      const chNameParts = [];
      const rows = getObjectByPath(obj, 'metadata.lockupMetadataViewModel.metadata.contentMetadataViewModel.metadataRows');
      if (Array.isArray(rows) && rows[0] && Array.isArray(rows[0].metadataParts)) {
        const firstText = rows[0].metadataParts[0]?.text;
        const fullTxt = firstText && typeof firstText.content === 'string' ? firstText.content.trim() : '';
        const runs = firstText && Array.isArray(firstText.commandRuns) ? firstText.commandRuns : [];
        for (let i = 0; i < runs.length; i++) {
          const r = runs[i];
          const be = r?.onTap?.innertubeCommand?.browseEndpoint;
          const seg = (fullTxt && Number.isFinite(r.startIndex) && Number.isFinite(r.length))
            ? fullTxt.slice(r.startIndex, r.startIndex + r.length).trim()
            : '';
          if (seg && be?.browseId) {
            chNameParts.push({ name: seg, channelId: be.browseId });
          }
        }
        if (chNameParts.length < 2 && fullTxt) {
          const splitNames = fullTxt.split(/\s+(?:и|and)\s+|,\s*/i).map(s => s.trim()).filter(Boolean);
          if (splitNames.length >= 2) {
            splitNames.forEach((n, idx) => {
              chNameParts[idx] = chNameParts[idx] || { name: n, channelId: idx === 0 ? channelId.trim() : '' };
            });
          }
        }
      }
      if (chNameParts.length >= 2 || avUrls.length >= 2) {
        const total = Math.max(chNameParts.length, avUrls.length);
        for (let i = 0; i < total; i++) {
          const p = chNameParts[i] || {};
          if (p.name || avUrls[i]) {
            channels.push({
              name: p.name || '',
              channelId: p.channelId || '',
              avatar: avUrls[i] || ''
            });
          }
        }
      }
    }

    if (!channelAvatar) {
      const avatarSources = getObjectByPath(obj, 'channelThumbnailSupportedRenderers.channelThumbnailWithLinkRenderer.thumbnail.thumbnails') ||
                            getObjectByPath(obj, 'channelThumbnail.thumbnails') ||
                            getObjectByPath(obj, 'metadata.lockupMetadataViewModel.image.decoratedAvatarViewModel.avatar.avatarViewModel.image.sources') ||
                            getObjectByPath(obj, 'avatar.decoratedAvatarViewModel.avatar.avatarViewModel.image.sources') ||
                            getObjectByPath(obj, 'authorThumbnail.thumbnails');
      if (Array.isArray(avatarSources) && avatarSources.length > 0) {
        channelAvatar = normAvUrl(avatarSources[0]?.url);
      }
    }
    if (!channelAvatar && saved.channelAvatar) {
      channelAvatar = saved.channelAvatar;
    }

    const notInterestedToken = extractNotInterestedToken(obj, objectType);
    if (videoId && notInterestedToken) {
      window.__bt_video_meta[videoId] = Object.assign({}, window.__bt_video_meta[videoId] || {}, { notInterestedToken });
    }

    return {
      videoId,
      title: title.trim(),
      channelName: resolveCanonicalChannelName(channelId, channelName.trim()),
      channelId: channelId.trim(),
      duration: duration.trim(),
      viewCount: viewCount.trim(),
      publishedTime: publishedTime.trim(),
      isShort,
      thumbnail,
      channelAvatar,
      channels,
      notInterestedToken
    };
  }

  const SKIP_FEEDBACK_WALK_KEYS = new Set([
    'loggingDirectives', 'accessibility', 'accessibilityData', 'clientVeSpec',
    'visualElement', 'trackingParams', 'clickTrackingParams', 'veMetadata', 'blockTube'
  ]);

  function extractFeedbackTokenFromNode(node, depth = 0, visited = new Set(), budget = { left: 200 }) {
    if (!node || typeof node !== 'object' || depth > 14 || budget.left <= 0) return '';
    if (visited.has(node)) return '';
    visited.add(node);
    budget.left--;

    if (node.feedbackEndpoint && typeof node.feedbackEndpoint.feedbackToken === 'string' && node.feedbackEndpoint.feedbackToken.length > 10) {
      return node.feedbackEndpoint.feedbackToken;
    }
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        const found = extractFeedbackTokenFromNode(node[i], depth + 1, visited, budget);
        if (found) return found;
      }
      return '';
    }
    const keys = Object.keys(node);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (SKIP_FEEDBACK_WALK_KEYS.has(k)) continue;
      const val = node[k];
      if (val && typeof val === 'object') {
        const found = extractFeedbackTokenFromNode(val, depth + 1, visited, budget);
        if (found) return found;
      }
    }
    return '';
  }

  function findListItemsInRenderer(obj) {
    if (!obj || typeof obj !== 'object') return null;
    const directLockup = getObjectByPath(obj, 'metadata.lockupMetadataViewModel.menuButton.buttonViewModel.onTap.innertubeCommand.showSheetCommand.panelLoadingStrategy.inlineContent.sheetViewModel.content.listViewModel.listItems');
    if (Array.isArray(directLockup) && directLockup.length > 0) return directLockup;

    const directShorts = getObjectByPath(obj, 'menuOnTap.innertubeCommand.showSheetCommand.panelLoadingStrategy.inlineContent.sheetViewModel.content.listViewModel.listItems');
    if (Array.isArray(directShorts) && directShorts.length > 0) return directShorts;

    const walk = (node, depth) => {
      if (!node || typeof node !== 'object' || depth > 20) return null;
      if (Array.isArray(node.listItems) && node.listItems.length > 0 && node.listItems[0]?.listItemViewModel) {
        return node.listItems;
      }
      if (node.listViewModel && Array.isArray(node.listViewModel.listItems) && node.listViewModel.listItems.length > 0) {
        return node.listViewModel.listItems;
      }
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const res = walk(node[i], depth + 1);
          if (res) return res;
        }
        return null;
      }
      const walkKeys = ['metadata', 'lockupMetadataViewModel', 'menuButton', 'buttonViewModel', 'menuOnTap', 'onTap', 'innertubeCommand', 'showSheetCommand', 'panelLoadingStrategy', 'inlineContent', 'sheetViewModel', 'content', 'listViewModel', 'serialCommand', 'commands', 'commandExecutorCommand'];
      for (let i = 0; i < walkKeys.length; i++) {
        const k = walkKeys[i];
        if (node[k]) {
          const res = walk(node[k], depth + 1);
          if (res) return res;
        }
      }
      return null;
    };
    return walk(obj, 0);
  }

  function extractNotInterestedToken(obj, objectType = '') {
    if (!obj || typeof obj !== 'object') return '';
    try {
      const menuItems = getObjectByPath(obj, 'menu.menuRenderer.items');
      if (Array.isArray(menuItems)) {
        for (let i = 0; i < menuItems.length; i++) {
          const msir = menuItems[i]?.menuServiceItemRenderer;
          if (!msir) continue;
          const iconType = msir?.icon?.iconType;
          const labelTxt = String(msir?.text?.runs?.[0]?.text || msir?.text?.simpleText || '').trim().toLowerCase();
          if (iconType === 'NOT_INTERESTED' || labelTxt === 'не интересует' || labelTxt === 'not interested') {
            const tok = extractFeedbackTokenFromNode(msir.serviceEndpoint);
            if (tok) {
              console.log('[AntiShit Diag][Token] FOUND via menuRenderer', { objectType, iconType, labelTxt, tokLen: tok.length });
              return tok;
            }
          }
        }
      }

      const listItems = findListItemsInRenderer(obj);
      if (Array.isArray(listItems)) {
        const debugItems = [];
        for (let i = 0; i < listItems.length; i++) {
          const livm = listItems[i]?.listItemViewModel;
          if (!livm) continue;
          const imgName = livm?.leadingImage?.sources?.[0]?.clientResource?.imageName;
          const titleText = String(livm?.title?.content || '').trim().toLowerCase();
          debugItems.push({ imgName, titleText });
          if (imgName === 'NOT_INTERESTED' || titleText === 'не интересует' || titleText === 'not interested') {
            const tok = extractFeedbackTokenFromNode(livm.rendererContext);
            if (tok) {
              console.log('[AntiShit Diag][Token] FOUND via listViewModel', { objectType, imgName, titleText, tokLen: tok.length });
              return tok;
            }
            console.warn('[AntiShit Diag][Token] Matched item but NO token in rendererContext', { objectType, imgName, titleText, rendererContext: livm.rendererContext });
          }
        }
        console.log('[AntiShit Diag][Token] listItems found but no NOT_INTERESTED match', { objectType, debugItems });
      } else {
        console.log('[AntiShit Diag][Token] NO menuItems/listItems found', { objectType, keys: Object.keys(obj) });
      }
    } catch (e) {
      console.error('[AntiShit Diag][Token] Exception:', e);
    }
    return '';
  }

  function readCookieValue(name) {
    try {
      const pairs = (document.cookie || '').split(';');
      for (let i = 0; i < pairs.length; i++) {
        const part = pairs[i].trim();
        if (part.startsWith(name + '=')) {
          return part.slice(name.length + 1);
        }
      }
    } catch (e) {}
    return '';
  }

  async function sha1Hex(str) {
    const data = new TextEncoder().encode(str);
    const buf = await crypto.subtle.digest('SHA-1', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function buildYouTubeAuthHeader() {
    try {
      const origin = window.location.origin || 'https://www.youtube.com';
      const ts = Math.floor(Date.now() / 1000);
      const sapisid = readCookieValue('SAPISID');
      const sapisid1p = readCookieValue('__Secure-1PAPISID');
      const sapisid3p = readCookieValue('__Secure-3PAPISID');
      const parts = [];
      if (sapisid) {
        const h = await sha1Hex(`${ts} ${sapisid} ${origin}`);
        parts.push(`SAPISIDHASH ${ts}_${h}`);
      }
      if (sapisid1p) {
        const h1 = await sha1Hex(`${ts} ${sapisid1p} ${origin}`);
        parts.push(`SAPISID1PHASH ${ts}_${h1}`);
      }
      if (sapisid3p) {
        const h3 = await sha1Hex(`${ts} ${sapisid3p} ${origin}`);
        parts.push(`SAPISID3PHASH ${ts}_${h3}`);
      }
      if (parts.length > 0) return parts.join(' ');
    } catch (e) {}
    return (window.__bt_yt_auth_headers && window.__bt_yt_auth_headers.authorization) || '';
  }

  async function sendNotInterestedFeedbackBatch(items) {
    if (!Array.isArray(items) || items.length === 0) return { results: [], error: '' };
    const ytContext = window.ytcfg && typeof window.ytcfg.get === 'function' ? window.ytcfg.get('INNERTUBE_CONTEXT') : null;
    if (!ytContext) {
      return { results: items.map(it => ({ id: it.id, videoId: it.videoId, ok: false })), error: 'NO_YT_CONTEXT' };
    }

    const cached = window.__bt_yt_auth_headers || {};
    const authHeader = await buildYouTubeAuthHeader();
    const headers = {
      'content-type': 'application/json',
      'x-origin': window.location.origin || 'https://www.youtube.com',
      'x-youtube-client-name': String((window.ytcfg.get && window.ytcfg.get('INNERTUBE_CONTEXT_CLIENT_NAME')) || cached['x-youtube-client-name'] || '1'),
      'x-youtube-client-version': String((window.ytcfg.get && window.ytcfg.get('INNERTUBE_CLIENT_VERSION')) || cached['x-youtube-client-version'] || '')
    };
    const authUser = (window.ytcfg.get && window.ytcfg.get('SESSION_INDEX') !== undefined) ? String(window.ytcfg.get('SESSION_INDEX')) : (cached['x-goog-authuser'] || '');
    if (authUser !== '') headers['x-goog-authuser'] = authUser;
    const visitorId = (window.ytcfg.get && window.ytcfg.get('VISITOR_DATA')) || cached['x-goog-visitor-id'] || '';
    if (visitorId) headers['x-goog-visitor-id'] = String(visitorId);
    const loggedIn = (window.ytcfg.get && window.ytcfg.get('LOGGED_IN') !== undefined) ? String(!!window.ytcfg.get('LOGGED_IN')) : (cached['x-youtube-bootstrap-logged-in'] || '');
    if (loggedIn) headers['x-youtube-bootstrap-logged-in'] = loggedIn;
    if (authHeader) headers['authorization'] = authHeader;

    const rawFetch = window.__bt_orig_fetch || window.fetch;
    const allResults = [];
    const chunkSize = 5;

    for (let offset = 0; offset < items.length; offset += chunkSize) {
      const chunk = items.slice(offset, offset + chunkSize);
      const bodyObj = {
        context: ytContext,
        feedbackTokens: chunk.map(x => x.feedbackToken),
        isFeedbackTokenUnencrypted: false,
        shouldMerge: false
      };
      try {
        const resp = await rawFetch('/youtubei/v1/feedback?prettyPrint=false', {
          method: 'POST',
          credentials: 'include',
          headers,
          body: JSON.stringify(bodyObj)
        });
        let json = null;
        if (resp && resp.ok) {
          try { json = await resp.json(); } catch (e) {}
        }
        const responses = Array.isArray(json?.feedbackResponses) ? json.feedbackResponses : [];
        chunk.forEach((it, idx) => {
          const processed = !!(resp && resp.ok && responses[idx] && responses[idx].isProcessed);
          allResults.push({ id: it.id, videoId: it.videoId, ok: processed });
        });
        btDebugLog(
          'Not Interested Feedback',
          `Отправлено ${chunk.length} токен(ов), статус ${resp ? resp.status : 'err'}`,
          { videoIds: chunk.map(x => x.videoId), processed: responses.map(r => !!(r && r.isProcessed)) }
        );
      } catch (e) {
        chunk.forEach((it) => {
          allResults.push({ id: it.id, videoId: it.videoId, ok: false });
        });
      }
      if (offset + chunkSize < items.length) {
        await new Promise(r => setTimeout(r, 450));
      }
    }

    return { results: allResults, error: '' };
  }

  const autoNotInterestedSentVideos = new Set();
  const autoNotInterestedQueue = [];
  let autoNotInterestedTimer = null;

  function flushAutoNotInterestedQueue() {
    autoNotInterestedTimer = null;
    if (autoNotInterestedQueue.length === 0) return;
    const batch = autoNotInterestedQueue.splice(0, 5);
    sendNotInterestedFeedbackBatch(batch).then(({ results }) => {
      if (Array.isArray(results) && results.some(r => r && r.ok)) {
        postMessage('notInterestedResult', { results });
      }
      if (autoNotInterestedQueue.length > 0) {
        autoNotInterestedTimer = setTimeout(flushAutoNotInterestedQueue, 900);
      }
    }).catch(() => {});
  }

  function enqueueAutoNotInterested(videoId, feedbackToken) {
    if (!feedbackToken || !videoId) return;
    if (autoNotInterestedSentVideos.has(videoId)) return;
    autoNotInterestedSentVideos.add(videoId);
    autoNotInterestedQueue.push({ videoId, feedbackToken });
    if (!autoNotInterestedTimer) {
      autoNotInterestedTimer = setTimeout(flushAutoNotInterestedQueue, 700);
    }
  }

  const pendingHistoryPosts = [];
  let freshStorageReceived = false;

  function postHistoryEvent(payload) {
    if (!payload) return;
    if (!freshStorageReceived) {
      if (pendingHistoryPosts.length < 200) {
        pendingHistoryPosts.push(payload);
      }
      return;
    }
    postMessage('logTriggerHistory', payload);
  }

  function flushPendingHistoryPosts() {
    if (pendingHistoryPosts.length > 0) {
      console.log('[AntiShit Diag][inject] Flushing pendingHistoryPosts:', pendingHistoryPosts.length);
    }
    while (pendingHistoryPosts.length > 0) {
      postMessage('logTriggerHistory', pendingHistoryPosts.shift());
    }
  }

  function emitCommentTriggerHistory(meta) {
    if (!storageData || !storageData.options || !storageData.options.save_history) return;
    if (!meta) return;
    const commentText = String(meta.commentText || '').trim();
    const authorName = String(meta.authorName || '').trim();
    const authorChannelId = String(meta.authorChannelId || '').trim();
    if (!commentText && !authorName && !authorChannelId) return;

    const vid = String(meta.videoId || getCurrentVideoId() || '').trim();
    const saved = (vid && window.__bt_video_meta && window.__bt_video_meta[vid]) ? window.__bt_video_meta[vid] : {};
    const videoTitle = String(meta.videoTitle || saved.title || '').trim();

    postHistoryEvent({
      historyType: 'comment',
      commentId: String(meta.commentId || '').trim(),
      commentText,
      authorName,
      authorChannelId,
      authorAvatar: String(meta.authorAvatar || '').trim(),
      videoId: vid,
      videoTitle,
      isShort: !!(meta.isShort !== undefined ? meta.isShort : window.location.pathname.startsWith('/shorts/')),
      publishedTime: String(meta.publishedTime || '').trim(),
      ruleType: meta.ruleType || 'comment',
      rule: meta.rule || '',
      matchedWord: meta.matchedWord || '',
      groupName: (storageData && storageData.ruleGroupMap && meta.rule && storageData.ruleGroupMap[meta.rule]) || ''
    });
  }

  function emitVideoTriggerHistory(meta) {
    if (!storageData) {
      console.warn('[AntiShit Diag][inject] emitVideoTriggerHistory skipped: no storageData');
      return;
    }
    if (!storageData.options || !storageData.options.save_history) {
      console.warn('[AntiShit Diag][inject] emitVideoTriggerHistory skipped: save_history === false');
      return;
    }
    if (!meta || meta.ruleType === 'alreadyBlocked') {
      console.log('[AntiShit Diag][inject] emitVideoTriggerHistory skipped:', meta && meta.ruleType);
      return;
    }
    const vid = (meta.videoId && meta.videoId !== 'undefined' && !meta.videoId.startsWith('FE') && !meta.videoId.startsWith('TAB_')) ? String(meta.videoId).trim() : '';
    const saved = (vid && window.__bt_video_meta && window.__bt_video_meta[vid]) ? window.__bt_video_meta[vid] : {};
    const title = String(meta.title || saved.title || '').trim();
    if (!vid && !title) {
      console.warn('[AntiShit Diag][inject] emitVideoTriggerHistory skipped: empty vid and title', meta);
      return;
    }

    const channelName = String(meta.channelName || saved.channelName || '').trim();
    const channelId = String(meta.channelId || saved.channelId || '').trim();
    const duration = String(meta.duration || (saved.lengthSeconds ? formatDurationSeconds(saved.lengthSeconds) : '') || '').trim();
    const viewCount = String(meta.viewCount || saved.viewCount || '').trim();
    const publishedTime = String(meta.publishedTime || saved.publishDate || '').trim();
    const isShort = !!(meta.isShort || saved.isShort);
    const thumbnail = meta.thumbnail || (vid ? `https://i.ytimg.com/vi/${vid}/mqdefault.jpg` : '');
    const channelAvatar = String(meta.channelAvatar || saved.channelAvatar || '').trim();
    const channels = Array.isArray(meta.channels) && meta.channels.length > 0 ? meta.channels : (Array.isArray(saved.channels) ? saved.channels : []);

    const notInterestedToken = String(meta.notInterestedToken || saved.notInterestedToken || '').trim();

    console.log('[AntiShit Diag][inject] emitVideoTriggerHistory ->', {
      vid,
      title: title.slice(0, 50),
      ruleType: meta.ruleType,
      rule: meta.rule,
      hasToken: !!notInterestedToken,
      freshStorageReceived,
      pendingQueue: pendingHistoryPosts.length
    });

    postHistoryEvent({
      historyType: 'video',
      videoId: vid,
      title,
      channelName,
      channelId,
      isShort,
      thumbnail,
      channelAvatar,
      channels,
      duration,
      viewCount,
      publishedTime,
      ruleType: meta.ruleType || 'title',
      rule: meta.rule || '',
      matchedWord: meta.matchedWord || '',
      groupName: (storageData && storageData.ruleGroupMap && meta.rule && storageData.ruleGroupMap[meta.rule]) || '',
      notInterestedToken
    });
  }

  function checkAndWipeShortsItemResponse(resp, explicitVideoId, sourceLabel = 'reel_item_watch') {
    if (!storageData || !resp || typeof resp !== 'object') return false;
    const hasShortsStructure = !!(resp.overlay?.reelPlayerOverlayRenderer || resp.engagementPanels || explicitVideoId);
    if (!hasShortsStructure) return false;

    const urlShortsVid = (sourceLabel === 'ytInitialData (Shorts)' && window.location.pathname.startsWith('/shorts/'))
      ? window.location.pathname.split('/')[2]?.split('?')[0]
      : undefined;

    const fallbackVidId = explicitVideoId ||
                          resp?.playerResponse?.videoDetails?.videoId ||
                          resp?.replacementEndpoint?.reelWatchEndpoint?.videoId ||
                          urlShortsVid;

    const deep = extractDeepReelValues(resp, fallbackVidId);
    const vidId = deep.videoIds[0] || fallbackVidId;
    const blockMatch = getReelBlockMatch(deep);
    const blockReason = blockMatch ? blockMatch.reasonText : null;

    btDebugLog(
      sourceLabel,
      blockReason ? `[BLOCK] ЗАБЛОКИРОВАН Short (${vidId || 'unknown'})` : `[OK] РАЗРЕШЁН Short (${vidId || 'unknown'})`,
      {
        videoId: vidId,
        title: deep.titles[0] || '(нет в этом пакете)',
        channelNames: deep.channelNames,
        channelIds: deep.channelIds,
        isAiLabeled: deep.isAiLabeled,
        isAutoDubbed: deep.isAutoDubbed,
        howThisWasMade: deep.howThisWasMadeNotes,
        verdict: blockReason || 'Чисто (пропущен к показу)'
      },
      !!blockReason
    );

    if (blockReason) {
      if (vidId) {
        window.__bt_blocked_videos.add(vidId);
        if (Array.isArray(window.__bt_shorts_next_queue)) {
          window.__bt_shorts_next_queue = window.__bt_shorts_next_queue.filter(id => id !== vidId);
        }
      }

      const activeUrlVid = window.location.pathname.startsWith('/shorts/')
        ? (window.location.pathname.split('/')[2] || '').split('?')[0]
        : '';
      const isInitialOrActive = (sourceLabel === 'ytInitialData (Shorts)') || !!(vidId && activeUrlVid && vidId === activeUrlVid);

      if (resp.playerResponse) {
        disablePlayer(resp.playerResponse);
      }

      if (sourceLabel === 'ytInitialData (Shorts)' && window.ytInitialPlayerResponse && typeof window.ytInitialPlayerResponse === 'object') {
        const initVid = window.ytInitialPlayerResponse?.videoDetails?.videoId;
        if (!initVid || !vidId || initVid === vidId) {
          disablePlayer(window.ytInitialPlayerResponse);
        }
      }

      if (blockMatch && blockMatch.ruleType !== 'alreadyBlocked') {
        const prVd = resp?.playerResponse?.videoDetails || {};
        const cid = deep.channelIds.find(id => id && id.startsWith('UC')) || prVd.channelId || deep.channelIds[0] || '';
        const cname = resolveCanonicalChannelName(
          cid,
          deep.channelNames.find(n => n && !n.startsWith('@')) || prVd.author || deep.channelNames[0] || ''
        );
        emitVideoTriggerHistory({
          videoId: vidId,
          title: deep.titles[0] || prVd.title || '',
          channelName: cname,
          channelId: cid,
          isShort: true,
          duration: prVd.lengthSeconds ? formatDurationSeconds(prVd.lengthSeconds) : '',
          viewCount: prVd.viewCount || '',
          ruleType: blockMatch.ruleType,
          rule: blockMatch.rule,
          matchedWord: blockMatch.matchedWord
        });
      }

      if (vidId) {
        if (isInitialOrActive) {
          window.postMessage({ type: 'YTG_KILL_BLOCKED_SHORT', videoId: vidId }, '*');
          window.postMessage({ type: 'YTG_SKIP_ACTIVE_SHORT', videoId: vidId }, '*');
          postMessage('shortBlockedAtNetwork', { videoId: vidId, reason: blockReason });
        } else {
          window.postMessage({ type: 'YTG_REMOVE_SHORT_SLIDE', videoId: vidId }, '*');
        }
      }
      return true;
    }
    return false;
  }

  function ObjectFilter(object, filterRules, postActions = [], contextMenus = false, skipReelEndpointLogs = false) {
    if (!(this instanceof ObjectFilter))
      return new ObjectFilter(object, filterRules, postActions, contextMenus, skipReelEndpointLogs);

    this.object = object;
    this.filterRules = filterRules;
    this.contextMenus = contextMenus;
    this.skipReelEndpointLogs = skipReelEndpointLogs;
    this.loggedReelIds = new Set();
    this.blockedComments = [];

    if (!storageData) return this;

    this.filter();
    try {
      postActions.forEach(x => x.call(this));
    } catch (e) {
      console.error("postActions Exception", e);
    }
    return this;
  }

  ObjectFilter.prototype.isDataEmpty = function () {
    if (storageData.options.shorts || storageData.options.movies || storageData.options.mixes || storageData.options.block_ai_labeled) return false;
    if (!isNaN(storageData.options.percent_watched_hide)) return false;

    if (!isNaN(storageData.filterData.vidLength[0]) ||
        !isNaN(storageData.filterData.vidLength[1])) return false;

    for (let idx = 0; idx < regexProps.length; idx += 1) {
      if (storageData.filterData[regexProps[idx]].length > 0) return false;
    }

    return !jsFilterEnabled;
  };

  ObjectFilter.prototype.matchFilterData = function (filters, obj, objectType) {
    const friendlyVideoObj = {};

    if (document.location.pathname === '/feed/history' && storageData.options.disable_on_history) return false;

    if (objectType === 'videoDetails' && obj && obj.videoId) {
      const prev = window.__bt_video_meta[obj.videoId] || {};
      window.__bt_video_meta[obj.videoId] = {
        ...prev,
        videoId: obj.videoId,
        title: obj.title || prev.title || '',
        channelId: obj.channelId || prev.channelId || '',
        channelName: obj.author || prev.channelName || '',
        lengthSeconds: obj.lengthSeconds || prev.lengthSeconds || '',
        viewCount: obj.viewCount || prev.viewCount || '',
        isAi: !!prev.isAi
      };
    }

    let matchedByExactId = false;
    let matchedRuleInfo = null;
    let matchedRuleType = '';
    let matchedRuleRaw = '';
    let matchedWordStr = '';

    let doBlock = Object.keys(filters).some((h) => {
      const filterPath = filters[h];
      if (filterPath === undefined) return false;

      const properties = storageData.filterData[h];
      if (regexProps.includes(h) && (properties === undefined || properties.length === 0 && !jsFilterEnabled)) return false;

      let value = getFlattenByPath(obj, filterPath);
      if (value === undefined) return false;

      if (h === 'percentWatched' && storageData.options.percent_watched_hide && objectType != 'playlistPanelVideoRenderer'
           && !['/feed/history', '/feed/library', '/playlist'].includes(document.location.pathname)
           && parseInt(value) >= storageData.options.percent_watched_hide) {
        matchedRuleInfo = `percentWatched (${value}% >= ${storageData.options.percent_watched_hide}%)`;
        matchedRuleType = 'percentWatched';
        matchedRuleRaw = `${storageData.options.percent_watched_hide}%`;
        matchedWordStr = `${parseInt(value, 10)}%`;
        return true;
      }

      if (regexProps.includes(h)) {
        const matchedRegex = properties.find(prop => prop && prop.test(value));
        if (matchedRegex) {
          if (h === 'videoId' || h === 'channelId') {
            matchedByExactId = true;
          }
          const m = String(value).match(matchedRegex);
          matchedRuleType = h;
          matchedRuleRaw = matchedRegex._rawRule || String(matchedRegex);
          matchedWordStr = m ? m[0].trim() : '';
          matchedRuleInfo = `${h}="${value}" ~ ${matchedRuleRaw}`;
          return true;
        }
      }

      if (h === 'vidLength') {
        const vidLen = parseTime(value);
        if (vidLen === -2 && storageData.options.shorts) {
          matchedRuleInfo = 'vidLength=SHORTS';
          matchedRuleType = 'shorts';
          matchedRuleRaw = '';
          return true;
        }
        if (vidLen > 0 && properties.length === 2) {
          if (storageData.options.vidLength_type === 'block') {
            if ((properties[0] !== null && vidLen >= properties[0]) && (properties[1] !== null && vidLen <= properties[1])) {
              matchedRuleInfo = `vidLength (${vidLen}s)`;
              matchedRuleType = 'vidLength';
              matchedRuleRaw = `${properties[0] ?? 0}–${properties[1] ?? '∞'} с`;
              matchedWordStr = formatDurationSeconds(vidLen);
              return true;
            }
          } else {
            if ((properties[0] !== null && vidLen < properties[0]) || (properties[1] !== null && vidLen > properties[1])) {
              matchedRuleInfo = `vidLength (${vidLen}s)`;
              matchedRuleType = 'vidLength';
              matchedRuleRaw = `${properties[0] ?? 0}–${properties[1] ?? '∞'} с`;
              matchedWordStr = formatDurationSeconds(vidLen);
              return true;
            }
          }
        }
        value = vidLen;
      }

      if (jsFilterEnabled) {
        if (h === 'viewCount') {
          value = parseViewCount(value);
        } else if (h === 'channelBadges' || h === 'badges') {
          const badges = [];
          value.forEach(br => {
            if (br.metadataBadgeRenderer.style === "BADGE_STYLE_TYPE_VERIFIED") {
              badges.push("verified");
            } else if (br.metadataBadgeRenderer.style === "BADGE_STYLE_TYPE_VERIFIED_ARTIST") {
              badges.push("artist");
            } else if (br.metadataBadgeRenderer.style === "BADGE_STYLE_TYPE_LIVE_NOW") {
              badges.push("live");
            } else if (br.metadataBadgeRenderer.style === "BADGE_STYLE_TYPE_MEMBERS_ONLY") {
              badges.push("members");
            }
          });
          value = badges;
        }
        friendlyVideoObj[h] = value;
      }

      return false;
    });

    if (!doBlock && objectType === 'videoDetails' && obj) {
      const tCross = obj.title && findFirstMatchingRegex([obj.title], storageData.filterData.channelName);
      const cCross = obj.author && findFirstMatchingRegex([obj.author], storageData.filterData.title);
      if (tCross || cCross) {
        doBlock = true;
        const hit = tCross || cCross;
        matchedRuleType = tCross ? 'channelName' : 'title';
        matchedRuleRaw = hit.rawRule;
        matchedWordStr = hit.matchedWord;
        matchedRuleInfo = `Cross-filter "${hit.value}" ~ ${hit.rawRule}`;
      }
    }

    if (!doBlock && jsFilterEnabled) {
      try {
        doBlock = !!jsFilter(friendlyVideoObj, objectType);
        if (doBlock) {
          matchedRuleInfo = 'Custom JS Filter';
          matchedRuleType = 'javascript';
          matchedRuleRaw = 'JS';
        }
      } catch (e) {
        console.error("Custom function exception", e, "friendlyVideoObj: ", friendlyVideoObj, "objectType: ", objectType);
      }
    }

    if (doBlock) {
      console.log('[AntiShit Diag][inject] MATCHED', {
        objectType,
        inVideoHistorySet: VIDEO_HISTORY_RENDERER_TYPES.has(objectType),
        matchedRuleType,
        matchedRuleRaw,
        matchedWordStr
      });
    }

    if (doBlock && VIDEO_HISTORY_RENDERER_TYPES.has(objectType) && objectType !== 'reelWatchEndpoint') {
      const richMeta = extractRichVideoMetaFromRenderer(obj, filters, objectType);
      emitVideoTriggerHistory({
        ...richMeta,
        ruleType: matchedRuleType || 'title',
        rule: matchedRuleRaw || '',
        matchedWord: matchedWordStr || ''
      });
      if (storageData?.options?.auto_not_interested && richMeta.notInterestedToken && richMeta.videoId && matchedRuleType !== 'alreadyBlocked') {
        enqueueAutoNotInterested(richMeta.videoId, richMeta.notInterestedToken);
      }
    }

    if (objectType === 'videoDetails' && obj) {
      btDebugLog(
        'Player (videoDetails)',
        doBlock ? `[BLOCK] ЗАБЛОКИРОВАН плеер (${obj.videoId})` : `[OK] РАЗРЕШЁН плеер (${obj.videoId})`,
        {
          videoId: obj.videoId,
          title: obj.title,
          author: obj.author,
          channelId: obj.channelId,
          verdict: doBlock ? matchedRuleInfo : 'Чисто'
        },
        doBlock
      );
    } else if (doBlock && isDebugEnabled() && objectType !== 'reelWatchEndpoint') {
      const vId = getFlattenByPath(obj, filters.videoId);
      const tStr = getFlattenByPath(obj, filters.title);
      const cStr = getFlattenByPath(obj, filters.channelName);
      btDebugLog(
        `Feed (${objectType})`,
        `[BLOCK] Совпадение в карточке (${vId || 'no-id'})`,
        {
          videoId: vId,
          title: tStr,
          channel: cStr,
          reason: matchedRuleInfo
        },
        true
      );
    }

    if (doBlock && ['commentEntityPayload', 'commentRenderer', 'liveChatTextMessageRenderer'].includes(objectType)) {
      const commentText = getFlattenByPath(obj, filters.comment) || '';
      const authorName = getFlattenByPath(obj, filters.channelName) || '';
      const authorChannelId = getFlattenByPath(obj, filters.channelId) || '';
      const commentId = obj?.properties?.commentId || obj?.commentId || '';
      const publishedTime = obj?.properties?.publishedTime || getFlattenByPath(obj, ['publishedTimeText']) || '';
      let authorAvatar = obj?.author?.avatarThumbnailUrl || '';
      if (!authorAvatar) {
        const avArr = obj?.authorThumbnail?.thumbnails || obj?.authorPhoto?.thumbnails;
        if (Array.isArray(avArr) && avArr[0] && typeof avArr[0].url === 'string') {
          authorAvatar = avArr[0].url;
        }
      }
      if (authorAvatar.startsWith('//')) authorAvatar = `https:${authorAvatar}`;
      emitCommentTriggerHistory({
        commentId,
        commentText: Array.isArray(commentText) ? commentText.join(' ') : String(commentText),
        authorName: Array.isArray(authorName) ? authorName[0] : String(authorName),
        authorChannelId: Array.isArray(authorChannelId) ? authorChannelId[0] : String(authorChannelId),
        authorAvatar,
        publishedTime: Array.isArray(publishedTime) ? publishedTime[0] : String(publishedTime),
        ruleType: matchedRuleType || 'comment',
        rule: matchedRuleRaw || '',
        matchedWord: matchedWordStr || ''
      });
    }

    if (doBlock && objectType === 'commentEntityPayload') {
      this.blockedComments.push(obj.properties.commentId);
    }
    if (doBlock && matchedByExactId && obj && typeof obj === 'object') {
      obj._btForceDelete = true;
    }
    return doBlock;
  };

  ObjectFilter.prototype.isExtendedMatched = function(filteredObject, h) {
    if (storageData.options.movies) {
      if (h === 'movieRenderer' || h === 'compactMovieRenderer') return true;
      if (h === 'videoRenderer' && !getObjectByPath(filteredObject, "shortBylineText.runs.navigationEndpoint.browseEndpoint") && filteredObject.longBylineText && filteredObject.badges) return true;
    }
    if (storageData.options.shorts && (h === 'shortsLockupViewModel' || h === 'reelItemRenderer' || h === 'gridShelfViewModel' || h === 'reelWatchEndpoint')) return true;
    if (storageData.options.ai_summary) {
      if (
        h === 'expandableMetadataRenderer' ||
        h === 'expandableMetadataViewModel' ||
        h === 'videoSummaryContentViewRenderer' ||
        h === 'videoSummaryContentViewModel'
      ) {
        return isAiSummaryJsonObject(filteredObject, h);
      }
      if (h === 'lockupAttachmentsViewModel' && Array.isArray(filteredObject.attachments)) {
        return filteredObject.attachments.some((att) => isAiSummaryJsonObject(att, 'attachment'));
      }
    }
    if (storageData.options.mixes && (h === 'radioRenderer' || h === 'compactRadioRenderer')) return true;
    if (storageData.options.mixes && h === 'lockupViewModel') {
      let imgName = getObjectByPath(filteredObject, 'contentImage.collectionThumbnailViewModel.primaryThumbnail.thumbnailViewModel.overlays.thumbnailOverlayBadgeViewModel.thumbnailBadges.thumbnailBadgeViewModel.icon.sources.clientResource.imageName');
      if (imgName === 'MIX') {
        return true;
      }
    }

    if (h === 'videoDetails' && filteredObject && filteredObject.videoId) {
      if (window.__bt_blocked_videos.has(filteredObject.videoId)) {
        filteredObject._btForceDelete = true;
        btDebugLog(
          'Player (videoDetails)',
          `[BLOCK] ЗАБЛОКИРОВАН плеер (${filteredObject.videoId}) — уже в чёрном списке сети (__bt_blocked_videos)`,
          {
            videoId: filteredObject.videoId,
            title: filteredObject.title,
            author: filteredObject.author,
            channelId: filteredObject.channelId
          },
          true
        );
        return true;
      }
    }

    if (h === 'reelWatchEndpoint') {
      const deep = extractDeepReelValues(filteredObject);
      const blockMatch = getReelBlockMatch(deep);
      const blockReason = blockMatch ? blockMatch.reasonText : null;
      const vidId = deep.videoIds[0] || filteredObject.videoId || 'unknown';

      if (!this.skipReelEndpointLogs && !this.loggedReelIds.has(vidId)) {
        this.loggedReelIds.add(vidId);
        btDebugLog(
          'reel_watch_sequence',
          blockReason ? `[BLOCK] УДАЛЁН из очереди Short (${vidId})` : `[OK] ОСТАВЛЕН в очереди Short (${vidId})`,
          {
            videoId: vidId,
            title: deep.titles[0] || '(нет префетча — проверится в reel_item_watch)',
            channelNames: deep.channelNames,
            channelIds: deep.channelIds,
            isAiLabeled: deep.isAiLabeled,
            isAutoDubbed: deep.isAutoDubbed,
            howThisWasMade: deep.howThisWasMadeNotes,
            verdict: blockReason || 'Пропущен в очередь'
          },
          !!blockReason
        );
      }

      if (blockReason) {
        filteredObject._btForceDelete = true;
        if (deep.videoIds[0]) {
          window.__bt_blocked_videos.add(deep.videoIds[0]);
        }
        if (blockMatch && blockMatch.ruleType !== 'alreadyBlocked') {
          emitVideoTriggerHistory({
            videoId: deep.videoIds[0] || '',
            title: deep.titles[0] || '',
            channelName: deep.channelNames.find(n => !n.startsWith('@')) || deep.channelNames[0] || '',
            channelId: deep.channelIds.find(id => id && id.startsWith('UC')) || deep.channelIds[0] || '',
            isShort: true,
            ruleType: blockMatch.ruleType,
            rule: blockMatch.rule,
            matchedWord: blockMatch.matchedWord
          });
        }
        return true;
      }
    }

    if (h === 'commentThreadRenderer') {
      if (this.blockedComments.includes(getObjectByPath(filteredObject, 'commentViewModel.commentViewModel.commentId'))) {
        return true;
      }
    }

    if (h === 'commentViewModel') {
      if (this.blockedComments.includes(getObjectByPath(filteredObject, 'commentId'))) {
        return true;
      }
    }

    return false;
  };

  ObjectFilter.prototype.matchFilterRule = function (obj) {
    if (this.isDataEmpty()) return [];

    return Object.keys(this.filterRules).reduce((res, h) => {
      let properties;
      let customFunc;
      let related;
      const filteredObject = obj[h];

      if (filteredObject) {
        const filterRule = this.filterRules[h];
        if (has.call(filterRule, 'properties')) {
          properties = filterRule.properties;
          customFunc = filterRule.customFunc;
          related = filterRule.related;
        } else {
          properties = filterRule;
          customFunc = undefined;
          related = undefined;
        }

        const isMatch = this.isExtendedMatched(filteredObject, h) || this.matchFilterData(properties, filteredObject, h);
        if (isMatch) {
          res.push({
            name: h,
            customFunc,
            related,
            forceDelete: !!(filteredObject._btForceDelete || h === 'reelWatchEndpoint')
          });
        }
      }
      return res;
    }, []);
  };

  ObjectFilter.prototype.filter = function (obj = this.object) {
    let deletePrev = false;

    if (typeof obj !== 'object' || obj === null) {
      return deletePrev;
    }

    const isDebug = !!(storageData.options && storageData.options.debug_mode);

    if (storageData && storageData.options && storageData.options.ai_summary && !isDebug) {
      if (obj.lockupAttachmentsViewModel && isAiSummaryJsonObject(obj.lockupAttachmentsViewModel, 'lockupAttachmentsViewModel')) {
        registerAiSummarySnippetsFromJson(obj.lockupAttachmentsViewModel);
      }
      if (obj.attachments && typeof obj.attachments === 'object') {
        const attVm = obj.attachments.lockupAttachmentsViewModel;
        if (attVm && Array.isArray(attVm.attachments)) {
          attVm.attachments.forEach((att) => {
            if (isAiSummaryJsonObject(att, 'attachment')) {
              registerAiSummarySnippetsFromJson(att);
            }
          });
        }
      }
      if (obj.expandableMetadata && typeof obj.expandableMetadata === 'object') {
        const em = obj.expandableMetadata.expandableMetadataRenderer || obj.expandableMetadata.expandableMetadataViewModel;
        if (em && isAiSummaryJsonObject(em, 'expandableMetadata')) {
          registerAiSummarySnippetsFromJson(em);
        }
      }
      if (btAiSummarySnippets.size > 0) {
        stripDuplicateAiSummaryRowsFromContainer(obj);
      }
    }

    const matchedRules = this.matchFilterRule(obj);
    matchedRules.forEach((r) => {
      let customRet = true;
      if (r.customFunc !== undefined) {
        customRet = r.customFunc.call(this, obj, r.name);
      }
      if (customRet) {
        if (isDebug && !r.forceDelete) {
        } else {
          delete obj[r.name];
          deletePrev = r.related || true;
          if (r.forceDelete) {
            obj._btChildForceDelete = true;
          }
        }
      }
    });

    let len = 0;
    let keys;

    if (obj instanceof Array) {
      len = obj.length;
    } else {
      keys = Object.keys(obj);
      len = keys.length;
    }

    for (let i = len - 1; i >= 0; i -= 1) {
      const idx = keys ? keys[i] : i;
      if (obj[idx] === undefined) continue;
      if (!storageData.options.shorts && (idx === "guideEntryRenderer" || idx === "miniGuideEntryRenderer" || idx === "pivotBarItemRenderer")) continue;
      if (idx === "reelWatchEndpoint" || idx === "unserializedPrefetchData") continue;

      const childObj = obj[idx];
      const childDel = this.filter(childObj);
      const forceDel = !!(childObj && typeof childObj === 'object' && (childObj._btForceDelete || childObj._btChildForceDelete));

      if (childDel && keys === undefined) {
        if (isDebug && !forceDel) {
        } else {
          deletePrev = true;
          if (forceDel && typeof obj === 'object') obj._btChildForceDelete = true;
          obj.splice(idx, 1);
          if (typeof childDel === "string" && obj.length > 0 && obj[idx] && obj[idx][childDel]) {
            obj.splice(idx, 1);
          }
        }
      }

      if (!isDebug || forceDel) {
        if (obj[idx] instanceof Array && obj[idx].length === 0 && childDel) {
          deletePrev = true;
          if (forceDel) obj._btChildForceDelete = true;
        } else if (childDel && deleteAllowed.includes(idx)) {
          delete obj[idx];
          deletePrev = true;
          if (forceDel) obj._btChildForceDelete = true;
        }
      }
    }

    if (this.contextMenus) !isMobileInterface ? addContextMenus(obj) : addContextMenusMobile(obj);
    return (isDebug && !obj._btChildForceDelete) ? false : deletePrev;
  };

  const AI_SUMMARY_JSON_LABEL_RE = /^(конспект|краткий пересказ от ии|краткое содержание|сводка от ии|summary|ai summary|ai-generated summary)$/i;
  const AI_SUMMARY_JSON_CHAPTER_RE = /(совпадение с эпизодом|ключевые моменты|эпизоды|главы|key moments|chapters)/i;

  function isAiSummaryJsonObject(node, keyName) {
    if (!node || typeof node !== 'object') return false;
    if (keyName === 'videoSummaryContentViewRenderer' || keyName === 'videoSummaryContentViewModel') return true;

    let hasChapter = false;
    let hasSummary = false;

    function scan(cur, depth) {
      if (!cur || typeof cur !== 'object' || depth > 12 || hasChapter) return;
      if (Array.isArray(cur)) {
        for (let i = 0; i < cur.length; i++) scan(cur[i], depth + 1);
        return;
      }

      if (
        cur.macroMarkersListItemRenderer ||
        cur.horizontalCardListRenderer ||
        cur.macroMarkersListItemViewModel ||
        cur.chapterCardViewModel
      ) {
        hasChapter = true;
        return;
      }

      if (
        cur.videoSummaryContentViewModel ||
        cur.videoSummaryContentViewRenderer ||
        cur.hasVideoSummary === true ||
        cur.isVideoSummary === true
      ) {
        hasSummary = true;
      }

      const iconName = cur.imageName || cur.iconType;
      if (typeof iconName === 'string') {
        const up = iconName.toUpperCase();
        if (up.includes('SPARK') || up.includes('AI_SUMMARY') || up.includes('GEMINI')) {
          hasSummary = true;
        }
      }

      const labelCandidate =
        (cur.collapsedLabel && (cur.collapsedLabel.content || cur.collapsedLabel.simpleText)) ||
        (cur.headerTitle && (cur.headerTitle.content || cur.headerTitle.simpleText)) ||
        (cur.collapsedLabelText && (cur.collapsedLabelText.content || cur.collapsedLabelText.simpleText));
      if (typeof labelCandidate === 'string') {
        const trimmed = labelCandidate.trim();
        if (AI_SUMMARY_JSON_CHAPTER_RE.test(trimmed)) {
          hasChapter = true;
          return;
        }
        if (AI_SUMMARY_JSON_LABEL_RE.test(trimmed)) {
          hasSummary = true;
        }
      }

      const keys = Object.keys(cur);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === 'trackingParams' || k === 'clickTrackingParams' || k === 'loggingDirectives') continue;
        scan(cur[k], depth + 1);
        if (hasChapter) return;
      }
    }

    scan(node, 0);
    return !hasChapter && hasSummary;
  }

  const btAiSummarySnippets = new Set();

  function normalizeAiSummaryJsonSnippet(text) {
    if (typeof text !== 'string') return '';
    return text
      .replace(/\s+/g, ' ')
      .replace(/[…\.]+$/, '')
      .trim()
      .toLowerCase();
  }

  function extractAiSummaryTextsFromJson(node) {
    const found = [];
    function walk(cur, depth) {
      if (!cur || typeof cur !== 'object' || depth > 12) return;
      if (Array.isArray(cur)) {
        for (let i = 0; i < cur.length; i++) walk(cur[i], depth + 1);
        return;
      }
      const candidates = [
        cur.collapsedTitle && (cur.collapsedTitle.content || cur.collapsedTitle.simpleText),
        cur.expandedTitle && (cur.expandedTitle.content || cur.expandedTitle.simpleText),
        cur.summaryText && (cur.summaryText.content || cur.summaryText.simpleText),
        cur.content && typeof cur.content === 'string' ? cur.content : null
      ];
      for (let i = 0; i < candidates.length; i++) {
        const c = candidates[i];
        if (typeof c === 'string') {
          const norm = normalizeAiSummaryJsonSnippet(c);
          if (norm.length >= 24 && !AI_SUMMARY_JSON_LABEL_RE.test(norm)) {
            found.push(norm.slice(0, 60));
          }
        }
      }
      const keys = Object.keys(cur);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === 'trackingParams' || k === 'clickTrackingParams' || k === 'loggingDirectives') continue;
        walk(cur[k], depth + 1);
      }
    }
    walk(node, 0);
    return found;
  }

  function registerAiSummarySnippetsFromJson(node) {
    const texts = extractAiSummaryTextsFromJson(node);
    const newlyAdded = [];
    for (let i = 0; i < texts.length; i++) {
      if (!btAiSummarySnippets.has(texts[i])) {
        btAiSummarySnippets.add(texts[i]);
        newlyAdded.push(texts[i]);
      }
    }
    if (newlyAdded.length > 0 && typeof window !== 'undefined' && window.postMessage) {
      try {
        window.postMessage({ from: 'BLOCKTUBE_PAGE', type: 'aiSummarySnippets', data: newlyAdded }, '*');
      } catch (e) {}
    }
  }

  function textMatchesAiSummarySnippets(text) {
    if (btAiSummarySnippets.size === 0) return false;
    const norm = normalizeAiSummaryJsonSnippet(text);
    if (norm.length < 24) return false;
    const key60 = norm.slice(0, 60);
    if (btAiSummarySnippets.has(key60)) return true;
    for (const saved of btAiSummarySnippets) {
      const minLen = Math.min(saved.length, norm.length);
      if (minLen >= 24 && (norm.startsWith(saved.slice(0, minLen)) || saved.startsWith(norm.slice(0, minLen)))) {
        return true;
      }
    }
    return false;
  }

  function getMetadataRowText(row) {
    if (!row || typeof row !== 'object') return '';
    const parts = row.metadataParts;
    if (!Array.isArray(parts)) return '';
    const chunks = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const txt = p && p.text && (p.text.content || p.text.simpleText);
      if (typeof txt === 'string' && txt.trim()) chunks.push(txt.trim());
    }
    return chunks.join(' ');
  }

  function stripDuplicateAiSummaryRowsFromContainer(container) {
    if (!container || typeof container !== 'object' || btAiSummarySnippets.size === 0) return;

    const cmvm =
      container.metadata &&
      container.metadata.lockupMetadataViewModel &&
      container.metadata.lockupMetadataViewModel.metadata &&
      container.metadata.lockupMetadataViewModel.metadata.contentMetadataViewModel;
    if (cmvm && Array.isArray(cmvm.metadataRows)) {
      cmvm.metadataRows = cmvm.metadataRows.filter((row) => !textMatchesAiSummarySnippets(getMetadataRowText(row)));
    }

    if (Array.isArray(container.metadataRows)) {
      container.metadataRows = container.metadataRows.filter((row) => !textMatchesAiSummarySnippets(getMetadataRowText(row)));
    }

    if (Array.isArray(container.detailedMetadataSnippets)) {
      container.detailedMetadataSnippets = container.detailedMetadataSnippets.filter((sn) => {
        const txt = flattenRuns(sn && sn.snippetText);
        return !textMatchesAiSummarySnippets(txt);
      });
    }
    if (container.descriptionSnippet) {
      const txt = flattenRuns(container.descriptionSnippet);
      if (textMatchesAiSummarySnippets(txt)) {
        delete container.descriptionSnippet;
      }
    }
  }

  function stripAiSummaryNode(parentObj, propName) {
    if (!storageData || !storageData.options || !storageData.options.ai_summary) return false;
    if (storageData.options.debug_mode) return false;
    if (!parentObj || !parentObj[propName]) return false;

    if (propName === 'lockupAttachmentsViewModel') {
      const vm = parentObj[propName];
      if (Array.isArray(vm.attachments)) {
        vm.attachments = vm.attachments.filter((att) => {
          if (isAiSummaryJsonObject(att, 'attachment')) {
            registerAiSummarySnippetsFromJson(att);
            return false;
          }
          return true;
        });
        if (vm.attachments.length === 0) {
          delete parentObj[propName];
        }
      }
      return false;
    }

    registerAiSummarySnippetsFromJson(parentObj[propName]);
    delete parentObj[propName];
    return false;
  }

  function disableEmbedPlayer(ytData) {
    if (storageData.options.suggestions_only) {
      return false;
    }

    censorTitle();
    return true;
  }

  function disablePlayer(ytData) {
    if (!ytData || typeof ytData !== 'object') return;
    const vidId = ytData?.videoDetails?.videoId;
    if (vidId && ytData?.videoDetails) {
      const prev = window.__bt_video_meta[vidId] || {};
      window.__bt_video_meta[vidId] = {
        videoId: vidId,
        title: ytData.videoDetails.title || prev.title || '',
        channelId: ytData.videoDetails.channelId || prev.channelId || '',
        channelName: ytData.videoDetails.author || prev.channelName || '',
        isAi: !!prev.isAi
      };
      window.__bt_blocked_videos.add(vidId);
    }

    if (storageData && storageData.options && storageData.options.suggestions_only) {
      return false;
    }

    const message = (storageData && storageData.options && storageData.options.block_message) || '';
    for (const prop of Object.getOwnPropertyNames(ytData)) {
      try {
        delete ytData[prop];
      } catch (e) { }
    }
    ytData.playabilityStatus = {
      status: 'ERROR',
      reason: message,
      errorScreen: {
        playerErrorMessageRenderer: {
          reason: {
            simpleText: message,
          },
          thumbnail: {
            thumbnails: [{
              url: '//s.ytimg.com/yts/img/meh7-vflGevej7.png',
              width: 140,
              height: 100,
            }]
          },
          icon: {
            iconType: 'ERROR_OUTLINE',
          }
        }
      }
    };

    currentBlock = true;

    if (vidId) {
      window.postMessage({ type: 'YTG_KILL_BLOCKED_SHORT', videoId: vidId }, '*');
      postMessage('videoBlockedAtPlayer', { videoId: vidId });
    }
  }

  function blockPlaylistVid(pl) {
    const vid = pl.playlistPanelVideoRenderer;
    const message = (storageData.options.block_message) || '';

    vid.videoId = 'undefined';

    vid.unplayableText = {
      simpleText: `${message}`,
    };

    vid.thumbnail = {
      thumbnails: [{
        url: 'https://s.ytimg.com/yts/img/meh_mini-vfl0Ugnu3.png',
      }],
    };

    delete vid.title;
    delete vid.longBylineText;
    delete vid.shortBylineText;
    delete vid.thumbnailOverlays;
  }

  function markAutoplay(obj) {
    if (isMobileInterface) {
      obj.playerOverlayAutoplayRenderer._deleted = true;
      return false;
    } else {
      return true;
    }
  }

  function redirectToIndex() {
    if (storageData && storageData.options.suggestions_only) {
      return false;
    }

    if (this && this.object) this.object = undefined;
    const index = document.location.search.indexOf('&list=');
    if (index !== -1) {
      const value = document.location.search.substring(0, index);
      document.location = document.location.pathname + value;
    } else {
      document.location = '/';
    }
  }

  function censorTitle() {
    const listener = function () {
      document.title = 'YouTube';
      window.removeEventListener('yt-update-title', listener);
    };
    window.addEventListener('yt-update-title', listener);

    window.addEventListener('load', () => {
      document.title = 'YouTube';
    });
  }

  function fixAutoPlayMobile() {
    const playerOverlay = getObjectByPath(this.object, "playerOverlays.playerOverlayRenderer.autoplay.playerOverlayAutoplayRenderer");
    if (!playerOverlay || !playerOverlay._deleted) return;

    const nextResults = getObjectByPath(this.object, 'contents.singleColumnWatchNextResults.results.results.contents');
    if (!nextResults) return;

    let nextSection;
    for (const [, v] of nextResults.entries()) {
      if (has.call(v, 'itemSectionRenderer') && v.itemSectionRenderer.targetId === 'watch-next-feed') {
        nextSection = v.itemSectionRenderer;
      }
    }

    let nextVideoRenderer = getObjectByPath(nextSection, 'contents.videoWithContextRenderer');
    if (!nextVideoRenderer) return;

    playerOverlay.videoTitle = nextVideoRenderer.headline;
    playerOverlay.byline = nextVideoRenderer.shortBylineText;
    playerOverlay.background = nextVideoRenderer.thumbnail;
    playerOverlay.nextButton.buttonRenderer.navigationEndpoint = nextVideoRenderer.navigationEndpoint;
    playerOverlay.thumbnailOverlays = nextVideoRenderer.thumbnailOverlays;
    playerOverlay.videoId = nextVideoRenderer.videoId;
    playerOverlay.shortViewCountText = nextVideoRenderer.shortViewCountText;

    const autoplaySet = getObjectByPath(this.object, 'contents.singleColumnWatchNextResults.autoplay.autoplay.sets.autoplayVideo');
    if (!autoplaySet) return;

    autoplaySet.commandMetadata = nextVideoRenderer.navigationEndpoint.commandMetadata;
    autoplaySet.watchEndpoint = nextVideoRenderer.navigationEndpoint.watchEndpoint;
  }

  function redirectToNextMobile() {
    currentBlock = false;

    if (storageData.options.suggestions_only) {
      return false;
    }

    const isPlaylist = new URL(document.location).searchParams.has('list');
    if (isPlaylist) return;

    const nextResults = getObjectByPath(this.object, 'contents.singleColumnWatchNextResults.results.results.contents');
    if (!nextResults) return;

    let nextSection;
    for (const [, v] of nextResults.entries()) {
      if (has.call(v, 'itemSectionRenderer') && v.itemSectionRenderer.targetId === 'watch-next-feed') {
        nextSection = v.itemSectionRenderer;
      }
    }

    if (!nextSection) nextSection = nextResults;

    let nextAutoPlayObj = getObjectByPath(nextSection, 'contents.videoWithContextRenderer');
    if (!nextAutoPlayObj) return;

    document.location = `watch?v=${nextAutoPlayObj.videoId}`;
    delete this.object.contents;
  }

  function redirectToNext() {
    if (isMobileInterface) return redirectToNextMobile.call(this);

    currentBlock = false;

    if (storageData.options.suggestions_only) {
      return false;
    }

    censorTitle();

    const twoColumn = getObjectByPath(this.object, 'contents.twoColumnWatchNextResults');
    if (twoColumn === undefined) return;

    const primary = getObjectByPath(twoColumn, 'results.results');
    if (primary !== undefined) {
      primary.contents = [];
    }

    if (has.call(twoColumn, 'conversationBar')) delete twoColumn.conversationBar;

    const secondary = getObjectByPath(twoColumn, 'secondaryResults');
    const vidId = findNextVideo(this.object);
    if (vidId !== false) {
      document.location = `watch?v=${vidId}`;
    } else {
      postMessage('videoBlockedAtPlayer', { videoId: (new URLSearchParams(window.location.search)).get('v') });
    }
    if (secondary) {
      secondary.secondaryResults = undefined;
    }
  }

  function flattenRuns(arr) {
    if (arr === undefined || arr === null) return undefined;
    if (arr.simpleText !== undefined) return arr.simpleText;
    if (!(arr.runs instanceof Array)) return arr;
    return arr.runs.reduce((res, v) => {
      if (has.call(v, 'text')) {
        res.push(v.text);
      }
      return res;
    }, []).join(' ');
  }

  function getFlattenByPath(obj, filterPath) {
    if (filterPath === undefined) return;
    const filterPathArr = filterPath instanceof Array ? filterPath : [filterPath];
    let value;
    for (let idx = 0; idx < filterPathArr.length; idx += 1) {
      value = getObjectByPath(obj, filterPathArr[idx]);
      if (value !== undefined) return flattenRuns(value);
    }
  }

  function postMessage(type, data) {
    window.postMessage({ from: 'BLOCKTUBE_PAGE', type, data }, document.location.origin);
  }

  function getObjectByPath(obj, path, def = undefined) {
    const paths = (path instanceof Array) ? path : path.split('.');
    let nextObj = obj;

    const exist = paths.every((v) => {
      if (/\[.*\]/.test(v)) {
        const parts = [];
        const baseMatch = v.match(/^([^\[]+)/);
        if (baseMatch && baseMatch[1]) parts.push(baseMatch[1]);
        const idxMatches = [...v.matchAll(/\[(\d+)\]/g)].map(m => parseInt(m[1], 10));

        for (let p = 0; p < parts.length; p += 1) {
          const key = parts[p];
          if (!nextObj || !has.call(nextObj, key)) return false;
          nextObj = nextObj[key];
        }

        for (let k = 0; k < idxMatches.length; k += 1) {
          const idx = idxMatches[k];
          if (!Array.isArray(nextObj) || idx < 0 || idx >= nextObj.length) return false;
          nextObj = nextObj[idx];
        }

        return true;
      }

      if (nextObj instanceof Array) {
        const found = nextObj.find(o => o && typeof o === 'object' && has.call(o, v));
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

  function parseTime(timeStr) {
    if (timeStr === 'SHORTS') {
      return -2;
    }
    const parts = String(timeStr).split(':').map(x => parseInt(x, 10));
    switch (parts.length) {
      case 3: {
        return (parts[0] * 60 * 60) + (parts[1] * 60) + parts[2];
      }
      case 2: {
        return (parts[0] * 60) + parts[1];
      }
      case 1: {
        return parts[0];
      }
      default: {
        return -1;
      }
    }
  }

  function parseViewCount(viewCount) {
    if (typeof viewCount !== 'string') return undefined;
    const parts = viewCount.split(" ");
    if (parts[1] !== "views" && parts[1] !== "view") return undefined;
    let views = parts[0];

    const multipliers = {
      'K': 1000,
      'M': 1000000,
      'B': 1000000000
    };

    const lastChar = views.slice(-1).toUpperCase();
    let multiplier = 1;
    let numericPart = views.replace(',', '');

    if (multipliers[lastChar]) {
      multiplier = multipliers[lastChar];
      numericPart = views.slice(0, -1);
    }

    return (numericPart * multiplier);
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

  function transformToRegExp(data) {
    if (!has.call(data, 'filterData')) return;
    regexProps.forEach((p) => {
      if (has.call(data.filterData, p)) {
        data.filterData[p] = data.filterData[p].map((v) => {
          if (v instanceof RegExp) return v;
          try {
            const re = RegExp(upgradeRegexPattern(v[0]), v[1].replace('g', ''));
            re._rawRule = v[2] || v[0];
            return re;
          } catch (e) {
            console.error(`RegExp parsing error: /${v[0]}/${v[1]}`);
            return undefined;
          }
        });
      }
    });
  }

  function playerMiscFilters() {
    let start_obj = getObjectByPath(this.object, 'args.raw_player_response');
    start_obj = (start_obj) ? start_obj : this.object;

    if (storageData.options.disable_you_there === true) {
      const playerMessages = getObjectByPath(start_obj, 'messages', []);
      for (let i = playerMessages.length - 1; i >= 0; i -= 1) {
        if (has.call(playerMessages[i], 'youThereRenderer')) {
          playerMessages.splice(i, 1);
        }
      }
    }

    if (storageData.options.disable_db_normalize === true) {
      const audioConfig = getObjectByPath(start_obj, 'playerConfig.audioConfig');
      if (audioConfig !== undefined) {
        audioConfig.loudnessDb = null;
        audioConfig.perceptualLoudnessDb = null;
        audioConfig.enablePerFormatLoudness = false;
      }
      const streamConfig = getObjectByPath(start_obj, 'streamingData.adaptiveFormats', []);
      streamConfig.forEach((conf) => {
        if (conf.loudnessDb !== undefined) {
          conf.loudnessDb = 0.0;
        }
      });
    }
  }

  const allowedCommentsVideos = window.__bt_allowed_comments_videos || new Set();
  window.__bt_allowed_comments_videos = allowedCommentsVideos;

  const savedCommentsData = window.__bt_saved_comments_data || new Map();
  window.__bt_saved_comments_data = savedCommentsData;

  function getCurrentVideoId() {
    const path = window.location.pathname || '';
    if (path.startsWith('/shorts/')) {
      const parts = path.split('/');
      return parts[2] ? parts[2].split('?')[0] : '';
    }
    return (new URLSearchParams(window.location.search)).get('v') || '';
  }

  function extractResponseVideoId(resp) {
    if (!resp || typeof resp !== 'object') return getCurrentVideoId();
    const watchVid = getObjectByPath(resp, 'currentVideoEndpoint.watchEndpoint.videoId');
    if (typeof watchVid === 'string' && watchVid.length === 11) return watchVid;
    const reelVid = getObjectByPath(resp, 'currentVideoEndpoint.reelWatchEndpoint.videoId');
    if (typeof reelVid === 'string' && reelVid.length === 11) return reelVid;
    const playerVid = getObjectByPath(resp, 'playerResponse.videoDetails.videoId');
    if (typeof playerVid === 'string' && playerVid.length === 11) return playerVid;
    return getCurrentVideoId();
  }

  function isOurDisabledCommentsMessage(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return false;
    return arr.every(item => {
      const runs = item?.messageRenderer?.text?.runs;
      return Array.isArray(runs) && runs.some(r => typeof r?.text === 'string' && (r.text.includes('AntiShit') || r.text.includes('Blocktube')));
    });
  }

  function extractCommentsContinuationEndpoint(sectionObj) {
    if (!sectionObj || typeof sectionObj !== 'object') return null;
    const stack = [sectionObj];
    while (stack.length > 0) {
      const cur = stack.pop();
      if (!cur || typeof cur !== 'object') continue;
      if (cur.continuationItemRenderer?.continuationEndpoint) {
        return cur.continuationItemRenderer.continuationEndpoint;
      }
      if (Array.isArray(cur)) {
        for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]);
      } else {
        if (cur.contents) stack.push(cur.contents);
        if (cur.itemSectionRenderer) stack.push(cur.itemSectionRenderer);
      }
    }
    return null;
  }

  function dispatchContinuationRequest(targetEl, endpoint) {
    if (!endpoint) return;
    const ytdApp = document.getElementsByTagName('ytd-app')[0];
    if (!ytdApp) return;
    try {
      const ytEvent = new CustomEvent('yt-action', {
        bubbles: true,
        cancelable: false,
        composed: true,
        detail: {
          actionName: 'yt-service-request',
          args: [targetEl || ytdApp, endpoint],
          returnValue: [],
          disableBroadcast: false,
          optionalAction: false
        }
      });
      ytdApp.dispatchEvent(ytEvent);
    } catch (e) {}
  }

  function getCommentsToggleLabel(videoId) {
    const isEn = storageData && storageData.uiLang === 'en';
    const isAllowed = !!(videoId && allowedCommentsVideos.has(videoId));
    if (isEn) {
      return isAllowed ? 'Hide comments' : 'Show comments';
    }
    return isAllowed ? 'Скрыть комментарии' : 'Показать комментарии';
  }

  function updateMenuServiceItemLabel(el, label) {
    if (!el) return;
    const textObj = { runs: [{ text: label }] };
    try {
      if (el.data && typeof el.data === 'object') {
        el.data = Object.assign({}, el.data, { text: textObj, _btCommentsToggle: true });
      }
    } catch (e) {}
    const fs = el.querySelector('yt-formatted-string.title, yt-formatted-string');
    if (fs) {
      try {
        fs.text = textObj;
        fs.removeAttribute('is-empty');
      } catch (e) {}
    }
  }

  function isCommentsToggleMenuItemElement(el) {
    if (!el) return false;
    if (el.data && (el.data._btCommentsToggle || el.data?.icon?.iconType === 'COMMENT')) {
      return true;
    }
    const fs = el.querySelector('yt-formatted-string.title, yt-formatted-string');
    const txt = fs ? (fs.textContent || '').trim() : '';
    return ['Показать комментарии', 'Скрыть комментарии', 'Show comments', 'Hide comments'].includes(txt);
  }

  function syncWatchMenuCommentsItem(videoId) {
    if (!window.location.pathname.startsWith('/watch')) return;
    const vid = videoId || getCurrentVideoId();
    const disableComments = !!(storageData && storageData.options && storageData.options.disable_comments);
    const label = getCommentsToggleLabel(vid);

    const updateItemsArray = (items) => {
      if (!Array.isArray(items)) return false;
      const idx = items.findIndex(item => {
        const msir = item && item.menuServiceItemRenderer;
        if (!msir) return false;
        if (msir._btCommentsToggle || msir?.icon?.iconType === 'COMMENT') return true;
        const txt = (msir.text?.runs?.[0]?.text || '').trim();
        return ['Показать комментарии', 'Скрыть комментарии', 'Show comments', 'Hide comments'].includes(txt);
      });

      if (disableComments) {
        if (idx >= 0) {
          items[idx].menuServiceItemRenderer = Object.assign({}, items[idx].menuServiceItemRenderer, {
            text: { runs: [{ text: label }] },
            icon: { iconType: 'COMMENT' },
            _btCommentsToggle: true
          });
          return true;
        }
        items.push({
          menuServiceItemRenderer: {
            text: { runs: [{ text: label }] },
            icon: { iconType: 'COMMENT' },
            _btCommentsToggle: true
          }
        });
        return true;
      } else if (idx >= 0) {
        items.splice(idx, 1);
        return true;
      }
      return false;
    };

    const watchMeta = document.querySelector('ytd-watch-metadata');
    const primaryInfo = document.querySelector('ytd-video-primary-info-renderer');
    const menuItemsSources = [
      watchMeta?.data?.actions?.menuRenderer?.items,
      watchMeta?.__data?.data?.actions?.menuRenderer?.items,
      primaryInfo?.data?.videoActions?.menuRenderer?.items,
      primaryInfo?.__data?.data?.videoActions?.menuRenderer?.items
    ];
    menuItemsSources.forEach(arr => {
      if (Array.isArray(arr)) updateItemsArray(arr);
    });

    document.querySelectorAll('ytd-menu-popup-renderer tp-yt-paper-listbox#items ytd-menu-service-item-renderer').forEach(el => {
      if (isCommentsToggleMenuItemElement(el)) {
        if (!disableComments) {
          el.style.display = 'none';
        } else {
          el.style.display = '';
          updateMenuServiceItemLabel(el, label);
        }
      }
    });
  }

  function restoreCommentsForVideo(videoId, openPanelIfShorts) {
    const saved = videoId ? savedCommentsData.get(videoId) : null;

    if (window.location.pathname.startsWith('/shorts/')) {
      if (openPanelIfShorts) {
        const panel = document.querySelector('ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]');
        const isExpanded = panel && panel.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED';
        if (!isExpanded) {
          const activeReel = document.querySelector('ytd-shorts ytd-reel-video-renderer[is-active]') || document.querySelector('ytd-reel-video-renderer[is-active]');
          const commentsBtn = activeReel && activeReel.querySelector('#comments-button button, ytd-button-renderer#comments-button button');
          if (commentsBtn) {
            commentsBtn.click();
          }
        }
      }

      const applyShortsRestore = () => {
        const panel = document.querySelector('ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"], ytd-engagement-panel-section-list-renderer[panel-identifier="engagement-panel-comments-section"]');
        if (!panel) return;

        panel.querySelectorAll('.bt-disabled-comments-panel-msg').forEach(el => el.remove());
        panel.querySelectorAll('[data-bt-comments-hidden="true"]').forEach(el => {
          el.style.removeProperty('display');
          delete el.dataset.btCommentsHidden;
        });

        if (saved && saved.panelContextualInfo && panel.data?.header?.engagementPanelTitleHeaderRenderer) {
          panel.data.header.engagementPanelTitleHeaderRenderer.contextualInfo = deepClone(saved.panelContextualInfo);
          const headerEl = panel.querySelector('ytd-engagement-panel-title-header-renderer');
          if (headerEl && headerEl.data) {
            headerEl.data = deepClone(panel.data.header.engagementPanelTitleHeaderRenderer);
          }
        }

        const sectionListEl = panel.querySelector('ytd-section-list-renderer');
        const hasRealThreads = !!panel.querySelector('ytd-comment-thread-renderer');
        if (sectionListEl && saved && saved.panelSectionList && !hasRealThreads) {
          const restoredList = deepClone(saved.panelSectionList);
          const endpoint = extractCommentsContinuationEndpoint(restoredList);
          try {
            sectionListEl.data = { contents: [] };
          } catch (e) {}
          requestAnimationFrame(() => {
            try {
              sectionListEl.data = restoredList;
            } catch (e) {}
            if (endpoint) {
              setTimeout(() => {
                if (allowedCommentsVideos.has(videoId) && !panel.querySelector('ytd-comment-thread-renderer')) {
                  dispatchContinuationRequest(sectionListEl, endpoint);
                }
              }, 180);
            }
          });
        }
      };

      applyShortsRestore();
      if (openPanelIfShorts) {
        setTimeout(applyShortsRestore, 220);
      }
      return;
    }

    const watchComments = document.querySelector('ytd-comments#comments');
    if (watchComments) {
      watchComments.querySelectorAll('#bt-disabled-comments-msg').forEach(el => el.remove());
      watchComments.querySelectorAll('[data-bt-comments-hidden="true"]').forEach(el => {
        el.style.removeProperty('display');
        delete el.dataset.btCommentsHidden;
      });
      document.querySelectorAll('ytd-comments-entry-point-header-renderer[data-bt-comments-hidden="true"]').forEach(el => {
        el.style.removeProperty('display');
        delete el.dataset.btCommentsHidden;
      });

      const sectionsEl = watchComments.querySelector('ytd-item-section-renderer#sections');
      const hasRealThreads = !!watchComments.querySelector('ytd-comment-thread-renderer, ytd-comments-header-renderer');
      if (sectionsEl && saved && saved.watchItemSection && !hasRealThreads) {
        const restoredSection = deepClone(saved.watchItemSection);
        const endpoint = extractCommentsContinuationEndpoint(restoredSection);
        try {
          sectionsEl.data = { contents: [] };
        } catch (e) {}
        requestAnimationFrame(() => {
          try {
            sectionsEl.data = restoredSection;
            if (watchComments.data) {
              watchComments.data = restoredSection;
            }
          } catch (e) {}
          if (endpoint) {
            setTimeout(() => {
              if (allowedCommentsVideos.has(videoId) && !watchComments.querySelector('ytd-comment-thread-renderer, ytd-comments-header-renderer')) {
                dispatchContinuationRequest(sectionsEl, endpoint);
              }
            }, 180);
          }
        });
      }
    }
  }

  function hideCommentsToDisabledMessage() {
    const disabledItemSection = {
      sectionIdentifier: 'comment-item-section',
      contents: [createDisabledCommentsMessageRenderer()]
    };

    if (window.location.pathname.startsWith('/shorts/')) {
      const panels = document.querySelectorAll('ytd-engagement-panel-section-list-renderer');
      panels.forEach(panel => {
        const tid = (panel.getAttribute('target-id') || panel.getAttribute('panel-identifier') || '').toLowerCase();
        const titleEl = panel.querySelector('#header #title-text');
        const titleTxt = titleEl ? (titleEl.textContent || '').trim().toLowerCase() : '';
        if (!tid.includes('comment') && titleTxt !== 'комментарии' && titleTxt !== 'comments') return;

        const sectionListEl = panel.querySelector('ytd-section-list-renderer');
        if (sectionListEl) {
          try {
            sectionListEl.style.removeProperty('display');
            delete sectionListEl.dataset.btCommentsHidden;
            sectionListEl.data = { contents: [{ itemSectionRenderer: deepClone(disabledItemSection) }] };
          } catch (e) {}
        }
      });
      return;
    }

    const watchComments = document.querySelector('ytd-comments#comments');
    if (watchComments) {
      const sectionsEl = watchComments.querySelector('ytd-item-section-renderer#sections');
      if (sectionsEl) {
        try {
          sectionsEl.style.removeProperty('display');
          delete sectionsEl.dataset.btCommentsHidden;
          sectionsEl.data = deepClone(disabledItemSection);
        } catch (e) {}
      }
    }
  }

  function setVideoCommentsAllowed(videoId, allow, openPanelIfShorts = false) {
    const vid = videoId || getCurrentVideoId();
    if (!vid) return;

    if (allow) {
      allowedCommentsVideos.add(vid);
      postMessage('commentsOverrideChanged', { videoId: vid, allowed: true });
      restoreCommentsForVideo(vid, openPanelIfShorts);
    } else {
      allowedCommentsVideos.delete(vid);
      hideCommentsToDisabledMessage();
      postMessage('commentsOverrideChanged', { videoId: vid, allowed: false });
    }
    syncWatchMenuCommentsItem(vid);
  }

  function hydrateDisabledCommentsMessages() {
    if (!storageData || !storageData.options || !storageData.options.disable_comments) return;
    const msgData = createDisabledCommentsMessageRenderer().messageRenderer;
    document.querySelectorAll('#bt-disabled-comments-msg ytd-message-renderer, .bt-disabled-comments-panel-msg ytd-message-renderer').forEach(el => {
      try {
        if (!el.data || !el.textContent || !el.textContent.includes('AntiShit')) {
          el.data = deepClone(msgData);
        }
        const fs = el.querySelector('yt-formatted-string#message, yt-formatted-string');
        if (fs && !(fs.textContent || '').includes('AntiShit')) {
          fs.text = deepClone(msgData.text);
          fs.removeAttribute('is-empty');
        }
      } catch (e) {}
    });
  }

  function createDisabledCommentsMessageRenderer() {
    const isEn = storageData && storageData.uiLang === 'en';
    const msgText = isEn ? 'Comments are turned off by AntiShit. ' : 'Комментарии отключены AntiShit. ';
    const learnMoreText = isEn ? 'Learn more' : 'Подробнее…';
    const supportUrl = isEn
      ? 'https://support.google.com/youtube/answer/9706180?hl=en'
      : 'https://support.google.com/youtube/answer/9706180?hl=ru';
    return {
      messageRenderer: {
        text: {
          runs: [
            { text: msgText },
            {
              text: learnMoreText,
              navigationEndpoint: {
                commandMetadata: {
                  webCommandMetadata: {
                    url: supportUrl,
                    webPageType: 'WEB_PAGE_TYPE_UNKNOWN',
                    rootVe: 83769
                  }
                },
                urlEndpoint: {
                  url: supportUrl,
                  target: 'TARGET_NEW_WINDOW'
                }
              }
            }
          ]
        },
        subtext: {
          messageSubtextRenderer: {
            text: {
              runs: []
            }
          }
        }
      }
    };
  }

  function applyCommentsDisable(resp, reqVideoId) {
    if (!storageData || !storageData.options || !storageData.options.disable_comments || !resp || typeof resp !== 'object') {
      return;
    }

    const vid = reqVideoId || extractResponseVideoId(resp);
    if (vid && allowedCommentsVideos.has(vid)) {
      return;
    }

    const ensureSavedBucket = () => {
      if (!vid) return null;
      if (!savedCommentsData.has(vid)) {
        if (savedCommentsData.size > 40) {
          const oldestKey = savedCommentsData.keys().next().value;
          savedCommentsData.delete(oldestKey);
        }
        savedCommentsData.set(vid, {});
      }
      return savedCommentsData.get(vid);
    };

    const replaceInContentsArray = (arr) => {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const item = arr[i];
        if (!item || typeof item !== 'object') continue;
        const isr = item.itemSectionRenderer;
        if (!isr) continue;
        const isCommentSection = (
          isr.sectionIdentifier === 'comment-item-section' ||
          isr.targetId === 'watch-discussion' ||
          isr.targetId === 'comments-section' ||
          isr.sectionIdentifier === 'comments-entry-point' ||
          (Array.isArray(isr.contents) && isr.contents.some(c => {
            const ct = c?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.targetId;
            return (typeof ct === 'string' && (ct.includes('comment') || ct === 'watch-discussion')) ||
                   !!c?.commentsEntryPointHeaderRenderer ||
                   !!c?.commentThreadRenderer;
          }))
        );
        if (isCommentSection) {
          if (!isOurDisabledCommentsMessage(isr.contents)) {
            const bucket = ensureSavedBucket();
            if (bucket) bucket.watchItemSection = deepClone(isr);
          }
          isr.contents = [createDisabledCommentsMessageRenderer()];
          delete isr.header;
          delete isr.continuations;
        }
      }
    };

    const twoColContents = getObjectByPath(resp, 'contents.twoColumnWatchNextResults.results.results.contents');
    if (twoColContents) replaceInContentsArray(twoColContents);

    const singleColContents = getObjectByPath(resp, 'contents.singleColumnWatchNextResults.results.results.contents');
    if (singleColContents) replaceInContentsArray(singleColContents);

    if (Array.isArray(resp.engagementPanels)) {
      for (let i = 0; i < resp.engagementPanels.length; i++) {
        const ep = resp.engagementPanels[i]?.engagementPanelSectionListRenderer;
        if (!ep) continue;
        const pid = String(ep.panelIdentifier || ep.targetId || '');
        if (pid.includes('comment') || pid === 'engagement-panel-comments-section') {
          const bucket = ensureSavedBucket();
          if (ep.header?.engagementPanelTitleHeaderRenderer?.contextualInfo) {
            if (bucket) bucket.panelContextualInfo = deepClone(ep.header.engagementPanelTitleHeaderRenderer.contextualInfo);
            delete ep.header.engagementPanelTitleHeaderRenderer.contextualInfo;
          }
          if (ep.content?.sectionListRenderer) {
            const existingIsr = ep.content.sectionListRenderer.contents?.[0]?.itemSectionRenderer;
            if (!isOurDisabledCommentsMessage(existingIsr?.contents)) {
              if (bucket) bucket.panelSectionList = deepClone(ep.content.sectionListRenderer);
            }
            ep.content.sectionListRenderer.contents = [
              {
                itemSectionRenderer: {
                  sectionIdentifier: 'comment-item-section',
                  contents: [createDisabledCommentsMessageRenderer()]
                }
              }
            ];
            delete ep.content.sectionListRenderer.continuations;
          }
        }
      }
    }

    if (Array.isArray(resp.onResponseReceivedEndpoints)) {
      let touchedComments = false;
      for (let i = 0; i < resp.onResponseReceivedEndpoints.length; i++) {
        const ep = resp.onResponseReceivedEndpoints[i];
        if (!ep || typeof ep !== 'object') continue;
        const cmd = ep.reloadContinuationItemsCommand || ep.appendContinuationItemsAction;
        if (!cmd || typeof cmd !== 'object') continue;
        const targetId = String(cmd.targetId || '');
        const items = Array.isArray(cmd.continuationItems) ? cmd.continuationItems : [];
        const hasCommentItems = items.some(x => x && (x.commentThreadRenderer || x.commentsHeaderRenderer || x.commentRenderer || x.commentViewModel));
        if (targetId.includes('comment') || targetId === 'watch-discussion' || hasCommentItems) {
          touchedComments = true;
          if (cmd.slot === 'RELOAD_CONTINUATION_SLOT_HEADER') {
            cmd.continuationItems = [];
          } else {
            cmd.continuationItems = [createDisabledCommentsMessageRenderer()];
          }
        }
      }
      if (touchedComments && resp.frameworkUpdates) {
        delete resp.frameworkUpdates;
      }
    }
  }

  function fetchFilter(url, resp, reqVideoId = undefined) {
    if (storageData === undefined || !resp) return;
    applyCommentsDisable(resp, reqVideoId);

    if (['/youtubei/v1/search', '/youtubei/v1/browse', '/youtubei/v1/reel/reel_watch_sequence'].includes(url.pathname)) {
      const beforeEntriesCount = Array.isArray(resp.entries) ? resp.entries.length : null;
      ObjectFilter(resp, filterRules.main, [], true, false);
      if (url.pathname === '/youtubei/v1/reel/reel_watch_sequence') {
        if (Array.isArray(resp.entries)) {
          resp.entries.forEach((entry) => {
            const vid = entry && entry.command && entry.command.reelWatchEndpoint && entry.command.reelWatchEndpoint.videoId;
            if (typeof vid === 'string' && vid.length === 11 && !window.__bt_blocked_videos.has(vid)) {
              if (!window.__bt_shorts_next_queue.includes(vid)) {
                window.__bt_shorts_next_queue.push(vid);
              }
            }
          });
          if (window.__bt_shorts_next_queue.length > 80) {
            window.__bt_shorts_next_queue = window.__bt_shorts_next_queue.slice(-80);
          }
        }
        const afterEntriesCount = Array.isArray(resp.entries) ? resp.entries.length : null;
        btDebugLog(
          'reel_watch_sequence',
          `Обработан пакет очереди Shorts: было ${beforeEntriesCount}, осталось ${afterEntriesCount}`,
          { removedCount: (beforeEntriesCount || 0) - (afterEntriesCount || 0) }
        );
        if (window.location.pathname.startsWith('/shorts/')) {
          const activeVid = window.location.pathname.split('/')[2]?.split('?')[0];
          if (activeVid && window.__bt_blocked_videos.has(activeVid)) {
            setTimeout(() => {
              postMessage('shortBlockedAtNetwork', { videoId: activeVid });
            }, 120);
          }
        }
      }
    }
    else if (url.pathname === '/youtubei/v1/reel/reel_item_watch') {
      checkAndWipeShortsItemResponse(resp, reqVideoId, 'reel_item_watch');
      if (resp.playerResponse) {
        ObjectFilter(resp.playerResponse, filterRules.ytPlayer, [playerMiscFilters]);
      }
      ObjectFilter(resp, filterRules.main, [], false, true);
    }
    else if (url.pathname === '/youtubei/v1/get_watch') {
      if (!(resp instanceof Array)) return;
      resp.forEach((o => {
        if (o.responseType === 'STREAMING_WATCH_RESPONSE_TYPE_PLAYER_RESPONSE') {
          ObjectFilter(o.playerResponse, filterRules.ytPlayer, [playerMiscFilters]);
        } else if (o.responseType === 'STREAMING_WATCH_RESPONSE_TYPE_WATCH_NEXT_RESPONSE') {
          applyCommentsDisable(o.watchNextResponse, reqVideoId);
          const postActions = [fixAutoplay];
          if (currentBlock) postActions.push(redirectToNext);
          ObjectFilter(o.watchNextResponse, mergedFilterRules, postActions, true);
        }
      }));
    }
    else if (['/youtubei/v1/next'].includes(url.pathname)) {
      const postActions = [fixAutoplay];
      if (currentBlock) postActions.push(redirectToNext);
      ObjectFilter(resp, mergedFilterRules, postActions, true);
    }
    else if (url.pathname === '/youtubei/v1/guide') {
      ObjectFilter(resp, filterRules.guide, [], true);
    }
    else if (url.pathname === '/youtubei/v1/player') {
      const vidId = reqVideoId || resp?.videoDetails?.videoId;
      if (vidId && window.__bt_blocked_videos.has(vidId)) {
        btDebugLog(
          'Player (/youtubei/v1/player)',
          `[BLOCK] ЗАБЛОКИРОВАН видеопоток плеера (${vidId}) — найден в __bt_blocked_videos`,
          { videoId: vidId, title: resp?.videoDetails?.title, author: resp?.videoDetails?.author },
          true
        );
        disablePlayer(resp);
        return;
      }
      ObjectFilter(resp, filterRules.ytPlayer, [playerMiscFilters]);
    }
  }

  function spfFilter(url, resp) {
    if (storageData === undefined) return;

    let ytDataArr = resp.part || resp.response.parts || resp.response;
    ytDataArr = (ytDataArr instanceof Array) ? ytDataArr : [ytDataArr];

    ytDataArr.forEach((obj) => {
      if (has.call(obj, 'player')) {
        try {
          const player_resp = getObjectByPath(obj.player, 'args.player_response');
          obj.player.args.raw_player_response = JSON.parse(player_resp);
        } catch (e) { }
        ObjectFilter(obj.player, filterRules.ytPlayer, [playerMiscFilters]);
      }

      if (has.call(obj, 'playerResponse')) {
        ObjectFilter(obj.playerResponse, filterRules.ytPlayer);
      }

      if (has.call(obj, 'response') || has.call(obj, 'data')) {
        let rules;
        let postActions = [];
        switch (url.pathname) {
          case '/guide_ajax':
            rules = filterRules.guide;
            break;
          case '/comment_service_ajax':
          case '/live_chat/get_live_chat':
            rules = filterRules.comments;
            break;
          case '/watch':
            postActions = [fixAutoplay];
            if (currentBlock) postActions.push(redirectToNext);
            rules = filterRules.main;
            break;
          default:
            rules = filterRules.main;
        }
        ObjectFilter(obj.response || obj.data, rules, postActions, true);
      }
    });
  }

  function blockMixes(data) {
    data.filterData.channelName.push(/^YouTube$/);
  }

  function blockTrending(data) {
    if (document.location.pathname === '/feed/trending' || document.location.pathname === '/feed/explore') {
      redirectToIndex();
    }

    data.filterData.channelId.push(/^FEtrending$/);
    data.filterData.channelId.push(/^FEexplore$/);
    data.filterData.channelId.push(/^EXPLORE_DESTINATION$/);
  }

  function blockShorts(data) {
    if (document.location.pathname.startsWith('/shorts/')) {
      redirectToIndex();
    }

    data.filterData.channelId.push(/^TAB_SHORTS$/);
    data.filterData.channelId.push(/^TAB_SHORTS_CAIRO$/);
    data.filterData.channelId.push(/^.+\/shorts$/);
  }

  function fixAutoplay() {
    if (!this?.object?.playerOverlays) return;
    if (isMobileInterface) return fixAutoPlayMobile.call(this);

    if (getObjectByPath(this.object, 'playerOverlays.playerOverlayRenderer.autoplay') === undefined) {
      return;
    }

    let autoplayOverlay = getObjectByPath(
      this.object,
      'playerOverlays.playerOverlayRenderer.autoplay.playerOverlayAutoplayRenderer',
    );
    if (autoplayOverlay !== undefined) return;

    let autoPlay = getObjectByPath(this.object, 'contents.twoColumnWatchNextResults.autoplay.autoplay.sets');
    if (autoPlay === undefined || !autoPlay[0]) return;
    autoPlay = autoPlay[0].autoplayVideo;
    if (autoPlay === undefined) return;
    try {
      const videoId = findNextVideo(this.object);
      if (videoId !== false) {
        autoPlay.videoId = videoId;
        autoPlay.watchEndpoint.videoId = videoId;
      } else {
        delete this.object.contents.twoColumnWatchNextResults.autoplay;
      }
      if (this.object.responseContext?.webResponseContextExtensionData?.webPrefetchData) {
        this.object.responseContext.webResponseContextExtensionData.webPrefetchData.navigationEndpoints = [];
      }
    } catch (e) {
      delete this.object.contents.twoColumnWatchNextResults.autoplay;
    }
  }

  function findNextVideo(object) {
    let secondaryResults = getObjectByPath(
      object,
      'contents.twoColumnWatchNextResults.secondaryResults.secondaryResults.results',
    );
    if (!Array.isArray(secondaryResults)) return false;

    const chipSection = secondaryResults.findIndex(x => x && has.call(x, 'itemSectionRenderer'));
    if (chipSection !== -1) {
      secondaryResults = getObjectByPath(secondaryResults[chipSection], 'itemSectionRenderer.contents');
      if (!Array.isArray(secondaryResults)) return false;
    }

    for (let i = 0; i < secondaryResults.length; i++) {
      const item = secondaryResults[i];
      if (!item || typeof item !== 'object') continue;
      if (item.compactVideoRenderer && item.compactVideoRenderer.videoId) {
        return item.compactVideoRenderer.videoId;
      }
      if (item.lockupViewModel && item.lockupViewModel.contentId) {
        return item.lockupViewModel.contentId;
      }
      if (item.richItemRenderer?.content?.lockupViewModel?.contentId) {
        return item.richItemRenderer.content.lockupViewModel.contentId;
      }
    }
    return false;
  }

  function addContextMenusMobile(obj) {
    const attr = contextMenuObjects.find(e => has.call(obj, e));
    if (attr === undefined) return;

    const parentData = obj[attr];
    const attrKey = attr;
    const searchIn = mergedFilterRules[attrKey].properties ? mergedFilterRules[attrKey].properties : mergedFilterRules[attrKey];

    const channelData = {
      id: getFlattenByPath(parentData, searchIn.channelId),
      text: getFlattenByPath(parentData, searchIn.channelName),
    };

    const videoData = {
      id: getFlattenByPath(parentData, searchIn.videoId),
      text: getFlattenByPath(parentData, searchIn.title),
    };

    if (['videoWithContextRenderer', 'compactVideoRenderer', 'movieRenderer', 'compactMovieRenderer', 'playlistVideoRenderer', 'reelItemRenderer', 'commentRenderer'].includes(attr)) {
      let items;
      if (has.call(obj[attr], 'menu')) {
        items = getObjectByPath(obj[attr], 'menu.menuRenderer.items');
      }
      if (has.call(obj[attr], 'actionMenu')) {
        items = obj[attr].actionMenu.menuRenderer.items;
      } else if (attr === 'commentRenderer') {
        obj[attr].actionMenu = { menuRenderer: { items: [] } };
        items = obj[attr].actionMenu.menuRenderer.items;
      }

      if (!items) return;
      const blockCh = {
        menuServiceItemRenderer: {
          _btOriginalAttr: attr,
          _btMenuAction: "block_channel",
          _btOriginalData: channelData,
          "text": { "runs": [{ "text": "Block Channel" }] },
          "icon": { "iconType": "NOT_INTERESTED" },
          "trackingParams": "Cg==",
          "serviceEndpoint": {
            "commandMetadata": {
              "webCommandMetadata": {
                "sendPost": true,
                "apiUrl": "data:text/plain;base64,Cg=="
              }
            },
            "feedbackEndpoint": {
              "uiActions": { "hideEnclosingContainer": true },
              "actions": [{
                "replaceEnclosingAction": {
                  "item": {
                    "notificationMultiActionRenderer": {
                      "responseText": {
                        "runs": [{ "text": "Channel blocked" }],
                        "accessibility": { "accessibilityData": { "label": "Channel blocked" } }
                      }
                    }
                  }
                }
              }]
            }
          }
        }
      };
      const blockVid = {
        menuServiceItemRenderer: {
          _btOriginalAttr: attr,
          _btMenuAction: "block_video",
          _btOriginalData: videoData,
          "text": { "runs": [{ "text": "Block Video" }] },
          "icon": { "iconType": "NOT_INTERESTED" },
          "trackingParams": "Cg==",
          "serviceEndpoint": {
            "commandMetadata": {
              "webCommandMetadata": {
                "sendPost": true,
                "apiUrl": "data:text/plain;base64,Cg=="
              }
            },
            "feedbackEndpoint": {
              "uiActions": { "hideEnclosingContainer": true },
              "actions": [{
                "replaceEnclosingAction": {
                  "item": {
                    "notificationMultiActionRenderer": {
                      "responseText": {
                        "runs": [{ "text": "Video blocked" }],
                        "accessibility": { "accessibilityData": { "label": "Video blocked" } }
                      }
                    }
                  }
                }
              }]
            }
          }
        }
      };
      if (channelData.id) items.push(blockCh);
      if (videoData.id) items.push(blockVid);
    } else if (attr === 'slimVideoMetadataSectionRenderer') {
      let items = obj[attr].contents;
      if (!items) return;
      let mobileVideoMenu = {
        "slimVideoActionBarRenderer": {
          "buttons": [
            {
              "slimMetadataButtonRenderer": {
                "button": {
                  "buttonRenderer": {
                    "_btOriginalData": videoData,
                    "_btOriginalAttr": "slimVideoMetadataSectionRenderer",
                    "_btMenuAction": "block_video",
                    "style": "STYLE_DEFAULT",
                    "size": "SIZE_DEFAULT",
                    "isDisabled": false,
                    "text": { "runs": [{ "text": "Block Video" }] },
                    "accessibility": { "label": "Block Video" },
                    "accessibilityData": { "accessibilityData": { "label": "Block Video" } },
                    "navigationEndpoint": {}
                  }
                }
              }
            },
            {
              "slimMetadataButtonRenderer": {
                "button": {
                  "buttonRenderer": {
                    "_btOriginalData": channelData,
                    "_btOriginalAttr": "slimVideoMetadataSectionRenderer",
                    "_btMenuAction": "block_channel",
                    "style": "STYLE_DEFAULT",
                    "size": "SIZE_DEFAULT",
                    "isDisabled": false,
                    "text": { "runs": [{ "text": "Block Channel" }] },
                    "accessibility": { "label": "Block Channel" },
                    "accessibilityData": { "accessibilityData": { "label": "Block Channel" } },
                    "navigationEndpoint": { "commandMetadata": { "webCommandMetadata": { "ignoreNavigation": true } }, "urlEndpoint": {} }
                  }
                }
              }
            }
          ],
          "overflowMenuText": { "runs": [{ "text": "More" }] },
          "overflowAccessibilityData": { "label": "More" }
        }
      };
      items.splice(2, 0, mobileVideoMenu);
    }
  }

  function extractMenuItems(obj, attr) {
    let items = null;
    let hasChannel = false;
    let hasVideo = false;
    let isLockupViewModel = false;
    let isWatchPrimaryMenu = false;

    if (has.call(obj[attr], 'videoActions')) {
      items = obj[attr].videoActions.menuRenderer.items;
      hasChannel = true;
      hasVideo = true;
      isWatchPrimaryMenu = true;
    } else if (has.call(obj[attr], 'actionMenu')) {
      items = obj[attr].actionMenu.menuRenderer.items;
      hasChannel = true;
    } else if (attr === 'commentRenderer') {
      obj[attr].actionMenu = { menuRenderer: { items: [] } };
      items = obj[attr].actionMenu.menuRenderer.items;
      hasChannel = true;
    } else if (attr === 'lockupViewModel') {
      items = extractFromLockupViewModel(obj[attr]);
      if (!items) return null;
      let imgName = getObjectByPath(obj[attr], 'contentImage.collectionThumbnailViewModel.primaryThumbnail.thumbnailViewModel.overlays.thumbnailOverlayBadgeViewModel.thumbnailBadges.thumbnailBadgeViewModel.icon.sources.clientResource.imageName');
      if (imgName !== 'MIX') {
        hasChannel = true;
        hasVideo = true;
      }

      isLockupViewModel = true;
    } else {
      items = extractFromGenericRenderer(obj[attr]);
      hasVideo = true;

      if (attr === 'movieRenderer' || attr === 'compactMovieRenderer' || attr === 'reelItemRenderer') {
        hasChannel = false;
      } else if (
        has.call(obj[attr], 'shortBylineText') &&
        getObjectByPath(obj[attr], 'shortBylineText.runs.navigationEndpoint.browseEndpoint')
      ) {
        hasChannel = true;
      } else if (
        has.call(obj[attr], 'bylineText') &&
        getObjectByPath(obj[attr], 'bylineText.runs.navigationEndpoint.browseEndpoint')
      ) {
        hasChannel = true;
      }
    }

    return { items, hasChannel, hasVideo, isLockupViewModel, isWatchPrimaryMenu };
  }

  function extractFromLockupViewModel(renderer) {
    const path = 'metadata.lockupMetadataViewModel.menuButton.buttonViewModel.onTap.innertubeCommand.showSheetCommand.panelLoadingStrategy.inlineContent.sheetViewModel';
    const sheetmodel = getObjectByPath(renderer, path);
    if (!sheetmodel) return null;

    const items = sheetmodel.content?.listViewModel?.listItems;
    if (!items) return null;

    const searchIn = mergedFilterRules['lockupViewModel'];
    const channelId = getFlattenByPath(renderer, searchIn.channelId);
    const channelName = getFlattenByPath(renderer, searchIn.channelName);
    const videoId = getFlattenByPath(renderer, searchIn.videoId);
    const videoName = getFlattenByPath(renderer, searchIn.title);

    const metadataBlock = {
      metadata: {
        channelId,
        channelName,
        videoId,
        videoName,
        removeObject: true
      }
    };

    Object.defineProperty(sheetmodel, 'blockTube', {
      value: metadataBlock,
      writable: true,
      enumerable: true,
      configurable: true
    });

    return items;
  }

  function extractFromGenericRenderer(renderer) {
    let items = getObjectByPath(renderer, 'menu.menuRenderer.items');
    const topLevel = getObjectByPath(renderer, 'menu.menuRenderer.topLevelButtons');

    if (!items) {
      if (!topLevel) {
        renderer.menu = { menuRenderer: { items: [] } };
      } else {
        renderer.menu.menuRenderer.items = [];
      }
      items = renderer.menu.menuRenderer.items;
    }

    return items;
  }

  function findAndExtractMenuItems(obj) {
    const attr = contextMenuObjects.find(e => Object.prototype.hasOwnProperty.call(obj, e));
    if (!attr) return null;

    const result = extractMenuItems(obj, attr);
    if (!result || !Array.isArray(result.items)) return null;

    return { ...result, attr };
  }

  function injectBlockMenuItems(items, hasChannel, hasVideo, isLockupViewModel, currentObj, storageData, isWatchPrimaryMenu) {
    if (isLockupViewModel) {
      return injectLockupViewModelButtons(items, hasChannel, hasVideo, currentObj, storageData);
    } else {
      return injectStandardMenuButtons(items, hasChannel, hasVideo, storageData, isWatchPrimaryMenu);
    }
  }

  function injectLockupViewModelButtons(items, hasChannel, hasVideo, currentObj, storageData) {
    if (!items.length) return;

    const cleanChannelContext = createCleanContext(items, storageData, true, currentObj);
    const cleanVideoContext = createCleanContext(items, storageData, false, currentObj);

    const isRu = !storageData || storageData.uiLang !== 'en';
    const blockChannelItem = createLockupButtonItem(isRu ? 'Заблокировать канал' : 'Block Channel', cleanChannelContext);
    const blockVideoItem = createLockupButtonItem(isRu ? 'Заблокировать видео' : 'Block Video', cleanVideoContext);

    if (hasChannel) items.push(blockChannelItem);
    if (hasVideo) items.push(blockVideoItem);

    return true;
  }

  function createCleanContext(items, storageData, isChannel, currentObj) {
    let item;
    if (items.length === 8)
      item = isChannel ? items[6] : items[5];
    else
      item = isChannel ? items[5] : items[4];
    if (storageData.options.block_feedback && item) {
      return item?.listItemViewModel?.rendererContext;
    }

    const baseContext = items[0]?.listItemViewModel?.rendererContext;
    if (!baseContext) return null;

    const msg = isChannel ? 'Channel Blocked' : 'Video Blocked';
    const cleanContext = deepClone(baseContext);

    if (cleanContext.commandContext?.onTap) {
      let onTap = cleanContext.commandContext?.onTap;
      onTap.innertubeCommand = {
        "clickTrackingParams": "",
        "commandMetadata": {
          "webCommandMetadata": {
            "sendPost": false,
            "apiUrl": ""
          }
        },
        "feedbackEndpoint": {
          "feedbackToken": "",
          "uiActions": {
            "hideEnclosingContainer": true
          },
          "actions": [
            {
              "clickTrackingParams": "",
              "replaceEnclosingAction": {
                "item": {
                  "notificationMultiActionRenderer": {
                    "responseText": {
                      "accessibility": {
                        "accessibilityData": {
                          "label": msg
                        }
                      },
                      "simpleText": msg
                    },
                    "buttons": [],
                    "trackingParams": "",
                    "dismissalViewStyle": "DISMISSAL_VIEW_STYLE_COMPACT_TALL"
                  }
                }
              }
            }
          ],
          "contentId": currentObj.contentId
        }
      };
    }

    return cleanContext;
  }

  function createLockupButtonItem(title, rendererContext) {
    return {
      listItemViewModel: {
        title: { content: title },
        leadingImage: {
          sources: [{ clientResource: { imageName: "NOT_INTERESTED" } }]
        },
        rendererContext
      }
    };
  }

  function injectStandardMenuButtons(items, hasChannel, hasVideo, storageData, isWatchPrimaryMenu) {
    const isRu = !storageData || storageData.uiLang !== 'en';
    const blockChannelItem = createStandardBlockItem(isRu ? 'Заблокировать канал' : 'Block Channel');
    const blockVideoItem = createStandardBlockItem(isRu ? 'Заблокировать видео' : 'Block Video');

    if (storageData.options.block_feedback) {
      for (const item of items) {
        const endpoint = item?.menuServiceItemRenderer?.serviceEndpoint;
        if (!endpoint) continue;

        const iconType = getObjectByPath(item, 'menuServiceItemRenderer.icon.iconType');
        if (iconType === 'NOT_INTERESTED' && hasVideo) {
          blockVideoItem.menuServiceItemRenderer.serviceEndpoint = deepClone(endpoint);
        } else if (iconType === 'REMOVE' && hasChannel) {
          blockChannelItem.menuServiceItemRenderer.serviceEndpoint = deepClone(endpoint);
        }
      }
    }

    if (hasChannel) items.push(blockChannelItem);
    if (hasVideo) items.push(blockVideoItem);

    if (isWatchPrimaryMenu && storageData?.options?.disable_comments) {
      const label = getCommentsToggleLabel(getCurrentVideoId());
      items.push({
        menuServiceItemRenderer: {
          text: { runs: [{ text: label }] },
          icon: { iconType: 'COMMENT' },
          _btCommentsToggle: true
        }
      });
    }

    return false;
  }

  function createStandardBlockItem(text) {
    return {
      menuServiceItemRenderer: {
        text: { runs: [{ text }] },
        icon: { iconType: "NOT_INTERESTED" }
      }
    };
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function addContextMenus(obj) {
    const extracted = findAndExtractMenuItems(obj);
    if (!extracted) return;

    const { items, hasChannel, hasVideo, isLockupViewModel, isWatchPrimaryMenu, attr } = extracted;

    injectBlockMenuItems(items, hasChannel, hasVideo, isLockupViewModel, obj[attr], storageData, isWatchPrimaryMenu);

    if (hasChannel || hasVideo) {
      obj[attr]._btOriginalAttr = attr;
    }
  }

  function filterInitialDataObject(v) {
    if (!v || typeof v !== 'object' || !storageData) return;
    applyCommentsDisable(v);
    const isShortsInit = window.location.pathname.startsWith('/shorts/');
    if (isShortsInit) {
      checkAndWipeShortsItemResponse(v, undefined, 'ytInitialData (Shorts)');
    }
    const postActions = [fixAutoplay];
    ObjectFilter(v, mergedFilterRules, (v.contents && currentBlock) ? postActions.concat(redirectToNext) : postActions, true, isShortsInit);
  }

  function startHook() {
    if (window.location.pathname.startsWith('/embed/')) {
      const ytConfigPlayerConfig = getObjectByPath(window, 'yt.config_.PLAYER_VARS');
      if (typeof ytConfigPlayerConfig === 'object' && ytConfigPlayerConfig !== null) {
        try {
          ytConfigPlayerConfig.raw_player_response = JSON.parse(ytConfigPlayerConfig.embedded_player_response);
        } catch (e) { }
        ObjectFilter(window.yt.config_, filterRules.ytPlayer, [playerMiscFilters]);
      } else {
        defineProperty('yt.config_', undefined, (v) => {
          try {
            if (has.call(v, 'PLAYER_VARS')) {
              v.PLAYER_VARS.raw_player_response = JSON.parse(v.PLAYER_VARS.embedded_player_response);
            }
          } catch (e) { }
          ObjectFilter(window.yt.config_, filterRules.ytPlayer, [playerMiscFilters]);
        });
      }
    }

    const ytPlayerconfig = getObjectByPath(window, 'ytplayer.config');
    if (typeof ytPlayerconfig === 'object' && ytPlayerconfig !== null) {
      ObjectFilter(window.ytplayer.config, filterRules.ytPlayer, [playerMiscFilters]);
    } else {
      defineProperty('ytplayer.config', undefined, (v) => {
        const playerResp = getObjectByPath(v, 'args.player_response');
        if (playerResp) {
          try {
            v.args.raw_player_response = JSON.parse(playerResp);
          } catch (e) { }
        }
        ObjectFilter(window.ytplayer.config, filterRules.ytPlayer, [playerMiscFilters]);
      });
    }

    if (typeof window.ytInitialGuideData === 'object' && window.ytInitialGuideData !== null) {
      ObjectFilter(window.ytInitialGuideData, filterRules.guide);
    } else {
      defineProperty('ytInitialGuideData', undefined, (v) => ObjectFilter(v, filterRules.guide));
    }

    if (typeof window.ytInitialPlayerResponse === 'object' && window.ytInitialPlayerResponse !== null) {
      ObjectFilter(window.ytInitialPlayerResponse, filterRules.ytPlayer);
    } else {
      defineProperty('ytInitialPlayerResponse', undefined, (v) => ObjectFilter(v, filterRules.ytPlayer));
    }

    if (typeof window.ytInitialData === 'object' && window.ytInitialData !== null) {
      filterInitialDataObject(window.ytInitialData);
    } else {
      defineProperty('ytInitialData', undefined, (v) => {
        filterInitialDataObject(v);
      });
    }

    window.btDispatched = true;
    window.dispatchEvent(new Event('blockTubeReady'));
  }

  function storageReceived(data, fromCache = false) {
    if (data === undefined) {
      if (!fromCache) {
        try { localStorage.removeItem('__bt_cached_storage_v1'); } catch (e) {}
      }
      storageData = undefined;
      lastStorageJson = null;
      window.btDispatched = true;
      window.dispatchEvent(new Event('blockTubeReady'));
      return;
    }

    let serialized = '';
    try {
      serialized = JSON.stringify(data);
    } catch (e) {}

    if (!fromCache && serialized) {
      try {
        localStorage.setItem('__bt_cached_storage_v1', serialized);
      } catch (e) {}
    }

    if (serialized && serialized === lastStorageJson) {
      return;
    }
    lastStorageJson = serialized;

    const cloned = deepClone(data);
    transformToRegExp(cloned);
    if (cloned.options.trending) blockTrending(cloned);
    if (cloned.options.mixes) blockMixes(cloned);
    if (cloned.options.shorts) blockShorts(cloned);

    storageData = cloned;
    console.log('[AntiShit Diag][inject] storageReceived', {
      fromCache,
      titleRules: (storageData.filterData?.title || []).length,
      channelNameRules: (storageData.filterData?.channelName || []).length,
      videoIdRules: (storageData.filterData?.videoId || []).length,
      channelIdRules: (storageData.filterData?.channelId || []).length,
      save_history: storageData.options?.save_history,
      auto_not_interested: storageData.options?.auto_not_interested
    });

    btDebugLog(
      'Init',
      fromCache ? 'Загружены фильтры из синхронного кэша (0 мс)' : 'Применены актуальные фильтры BlockTube',
      {
        titleRulesCount: (storageData.filterData?.title || []).length,
        channelNameRulesCount: (storageData.filterData?.channelName || []).length,
        channelIdRulesCount: (storageData.filterData?.channelId || []).length,
        videoIdRulesCount: (storageData.filterData?.videoId || []).length,
        blockAiLabeled: !!storageData.options?.block_ai_labeled,
        debugMode: !!storageData.options?.debug_mode
      }
    );

    if (storageData.options.enable_javascript && storageData.filterData.javascript) {
      try {
        try {
          if (window.trustedTypes && window.trustedTypes.createPolicy) {
            window.trustedTypes.createPolicy('default', {
              createHTML: string => string,
              createScriptURL: string => string,
              createScript: string => string,
            });
          }
        } catch (e) {}
        jsFilter = window.eval(storageData.filterData.javascript);
        if (!(jsFilter instanceof Function)) {
          throw Error("Function not found");
        }
        jsFilterEnabled = storageData.options.enable_javascript;
      } catch (e) {
        console.error("Custom function syntax error", e);
        jsFilterEnabled = false;
      }
    } else {
      jsFilterEnabled = false;
    }

    if (!hookStarted) {
      hookStarted = true;
      startHook();
    } else if (!fromCache) {
      if (window.ytInitialPlayerResponse && typeof window.ytInitialPlayerResponse === 'object') {
        ObjectFilter(window.ytInitialPlayerResponse, filterRules.ytPlayer);
      }
      if (window.ytInitialData && typeof window.ytInitialData === 'object') {
        filterInitialDataObject(window.ytInitialData);
      }
    }
  }

  function openToast(msg, duration) {
    const ytdApp = document.getElementsByTagName('ytd-app')[0];
    if (ytdApp === undefined) return;
    const ytEvent = new CustomEvent('yt-action', {
      bubbles: true,
      cancelable: false,
      composed: true,
      detail: {
        actionName: 'yt-open-popup-action',
        args: [
          {
            openPopupAction: {
              durationHintMs: duration,
              popup: {
                notificationActionRenderer: {
                  responseText: {
                    runs: [{
                      text: msg
                    }]
                  }
                }
              },
              popupType: 'TOAST'
            }
          },
          ytdApp,
          undefined],
        returnValue: [],
        disableBroadcast: false,
        optionalAction: true
      }
    });
    ytdApp.dispatchEvent(ytEvent);
  }

  function menuOnTapMobile() {
    if (storageData === undefined) return;

    if (window.btReloadRequired) {
      window.btExports.openToast("AntiShit was updated, this tab needs to be reloaded to use this function", 5000);
      return;
    }

    let data = getObjectByPath(this, '__instance.props.data') || this.data;
    if (!data || !data._btOriginalData) {
      return;
    }

    let type;
    switch (data._btMenuAction) {
      case 'block_channel': {
        type = 'channelId';
        break;
      }
      case 'block_video': {
        type = 'videoId';
        break;
      }
      default:
        return;
    }

    postMessage('contextBlockData', { type, info: data._btOriginalData });
    if (data._btOriginalAttr === 'slimVideoMetadataSectionRenderer') {
      document.getElementById('movie_player').stopVideo();
      alert((type === 'videoId' ? 'Video' : 'Channel') + ' Blocked');
    }
    if (data._btOriginalAttr === 'commentRenderer') {
      let comments = document.querySelector('ytm-section-list-renderer');
      storageData.filterData.channelId.push(RegExp('^' + data._btOriginalData.id + '$'));
      ObjectFilter(comments.data, filterRules.comments, [], false);
    }
  }

  function getActionMenuData(context) {
    let menuAction = "";
    let isDataFromRightHandSide = false;

    const string = context.getElementsByTagName('yt-formatted-string');

    if (string && string.length == 1) {
      menuAction = string[0]?.getRawText ? (string[0].getRawText() || "") : (string[0].textContent || "");
    } else {
      isDataFromRightHandSide = true;
      menuAction = context.innerText || context.textContent || "";
    }

    return { isDataFromRightHandSide, menuAction };
  }

  function extractWatchPageActiveData() {
    try {
      const pageManager = document.getElementsByTagName('ytd-page-manager')[0];
      const playerData = pageManager && (pageManager.data || (typeof pageManager.getCurrentData === 'function' ? pageManager.getCurrentData() : null));
      const player = (playerData && playerData.playerResponse) || document.getElementById('movie_player')?.getPlayerResponse?.();
      if (!player || !player.videoDetails) return null;

      let playerUCID = player.videoDetails.channelId;
      try {
        const ownerRenderer = document.getElementsByTagName('ytd-video-owner-renderer')[0];
        const owner = ownerRenderer && (ownerRenderer.data || (typeof ownerRenderer.getCurrentData === 'function' ? ownerRenderer.getCurrentData() : null));
        const ownerUCID = owner?.title?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId;
        if (ownerUCID && playerUCID !== ownerUCID) {
          playerUCID = [playerUCID, ownerUCID];
        }
      } catch (e) {}

      return {
        channelData: {
          text: player.videoDetails.author,
          id: playerUCID,
        },
        videoData: {
          text: player.videoDetails.title,
          id: player.videoDetails.videoId,
        }
      };
    } catch (e) {
      return null;
    }
  }

  function getBlockData(parentDom, parentData, isDataFromRightHandSide, menuAction) {
    let channelData, videoData;
    let removeParent = true;
    let stopPlayer = false;

    if (parentDom && (parentDom.tagName === 'YTD-VIDEO-PRIMARY-INFO-RENDERER' || parentDom.tagName === 'YTD-WATCH-METADATA')) {
      const watchInfo = extractWatchPageActiveData();
      if (!watchInfo) return null;
      channelData = watchInfo.channelData;
      videoData = watchInfo.videoData;
      removeParent = false;
      stopPlayer = true;
    } else if (isDataFromRightHandSide) {
      if (parentData && parentData.blockTube?.metadata) {
        channelData = {
          id: parentData.blockTube.metadata.channelId,
          text: parentData.blockTube.metadata.channelName,
        };
        videoData = {
          id: parentData.blockTube.metadata.videoId,
          text: parentData.blockTube.metadata.videoName,
        };
        removeParent = false;
        stopPlayer = false;
      } else if (window.location.pathname.startsWith('/watch')) {
        const watchInfo = extractWatchPageActiveData();
        if (!watchInfo) return null;
        channelData = watchInfo.channelData;
        videoData = watchInfo.videoData;
        removeParent = false;
        stopPlayer = true;
      } else {
        return null;
      }
    } else if (parentData) {
      const attrKey = parentData._btOriginalAttr;
      const searchIn = mergedFilterRules[attrKey]?.properties || mergedFilterRules[attrKey];
      if (!searchIn) return null;

      channelData = {
        id: getFlattenByPath(parentData, searchIn.channelId),
        text: getFlattenByPath(parentData, searchIn.channelName),
      };

      videoData = {
        id: getFlattenByPath(parentData, searchIn.videoId),
        text: getFlattenByPath(parentData, searchIn.title),
      };
    } else {
      return null;
    }

    let result;
    switch (menuAction.trim()) {
      case 'Block Channel':
      case 'Заблокировать канал':
        result = { type: 'channelId', data: channelData };
        break;
      case 'Block Video':
      case 'Заблокировать видео':
        result = { type: 'videoId', data: videoData };
        break;
      default:
        return null;
    }

    return {
      ...result,
      removeParent,
      stopPlayer,
      videoId: videoData?.id,
      channelId: channelData?.id
    };
  }

  function getParentDomAndData(isDataFromRightHandSide, element) {
    let parentDom;
    let parentData;

    if (isDataFromRightHandSide) {
      let cur = element;
      while (cur && cur !== document.body) {
        if (cur.componentProps && cur.componentProps.data) {
          parentDom = cur;
          const parentDomData = cur.componentProps.data;
          const symbols = Object.getOwnPropertySymbols(parentDomData);
          if (symbols.length > 0 && parentDomData[symbols[0]]?.value) {
            parentData = parentDomData[symbols[0]].value;
            break;
          }
        }
        cur = cur.parentElement;
      }
    } else {
      const eventSink =
        getObjectByPath(element.parentElement?.parentElement, 'polymerController.forwarder_.eventSink') ||
        getObjectByPath(element.parentElement, '__dataHost.eventSink_') ||
        getObjectByPath(element.parentElement, '__dataHost.forwarder_.eventSink') ||
        getObjectByPath(element.parentElement, '__dataHost.hostElement.inst.eventSink_');

      if (!eventSink) {
        return {};
      }

      parentDom = eventSink.parentComponent || eventSink.parentElement?.__dataHost?.hostElement || eventSink.parentElement?.parentElement;
      parentData = parentDom?.data;
    }

    return { parentDom, parentData };
  }

  function removeParentHelper(isDataFromRightHandSide, parentDom) {
    if (!parentDom) return;
    if (['YTD-BACKSTAGE-POST-RENDERER', 'YTD-POST-RENDERER'].includes(parentDom.tagName)) {
      parentDom.parentNode.remove();
    } else if (['YTD-PLAYLIST-PANEL-VIDEO-RENDERER', 'YTD-MOVIE-RENDERER'].includes(parentDom.tagName)) {
      parentDom.remove();
    } else if ('YTD-COMMENT-RENDERER' === parentDom.tagName) {
      if (parentDom.parentNode.tagName === 'YTD-COMMENT-THREAD-RENDERER') {
        parentDom.parentNode.remove();
      } else {
        parentDom.remove();
      }
    } else {
      parentDom.dismissedRenderer = {
        notificationMultiActionRenderer: {
          responseText: { simpleText: 'Blocked' },
        }
      };
      parentDom.setAttribute('is-dismissed', '');
      parentDom.style.setProperty('display', 'none', 'important');
    }
  }

  function hideBlockedCardInDomImmediately(videoId, channelId) {
    const cardSelectors = 'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer, ytd-reel-item-renderer, yt-lockup-view-model, .shortsLockupViewModelHost';
    if (videoId) {
      const vids = Array.isArray(videoId) ? videoId : [videoId];
      vids.forEach(vid => {
        if (!vid) return;
        window.__bt_blocked_videos.add(vid);
        document.querySelectorAll(`a[href*="${vid}"]`).forEach(a => {
          const card = a.closest(cardSelectors);
          if (card && !card.closest('ytd-reel-video-renderer, ytd-shorts')) {
            card.style.setProperty('display', 'none', 'important');
          }
        });
      });
    }
    if (channelId) {
      const cids = Array.isArray(channelId) ? channelId : [channelId];
      cids.forEach(cid => {
        if (!cid) return;
        document.querySelectorAll(`a[href*="${cid}"]`).forEach(a => {
          const card = a.closest(cardSelectors);
          if (card && !card.closest('ytd-reel-video-renderer, ytd-shorts')) {
            card.style.setProperty('display', 'none', 'important');
          }
        });
      });
    }
  }

  function menuOnTap(event) {
    if (storageData === undefined) return;

    if (this.classList && this.classList.contains('bt-shorts-sheet-item')) {
      return;
    }

    const { isDataFromRightHandSide, menuAction } = getActionMenuData(this);
    const trimmedAction = menuAction.trim();

    if (isCommentsToggleMenuItemElement(this) || ['Показать комментарии', 'Скрыть комментарии', 'Show comments', 'Hide comments'].includes(trimmedAction)) {
      const vid = getCurrentVideoId();
      if (vid) {
        const nextAllowed = !allowedCommentsVideos.has(vid);
        setVideoCommentsAllowed(vid, nextAllowed, false);
        updateMenuServiceItemLabel(this, getCommentsToggleLabel(vid));
      }
      const dropdown = this.closest('tp-yt-iron-dropdown');
      if (dropdown) dropdown.style.display = 'none';
      return;
    }

    if (!['Block Channel', 'Block Video', 'Заблокировать канал', 'Заблокировать видео'].includes(trimmedAction)) {
      event.preventDefault();
      return;
    }

    if (window.btReloadRequired) {
      window.btExports.openToast("AntiShit was updated, this tab needs to be reloaded to use this function", 5000);
      return;
    }

    const { parentDom, parentData } = getParentDomAndData(isDataFromRightHandSide, this);
    const blockInfo = getBlockData(parentDom, parentData, isDataFromRightHandSide, menuAction);
    if (!blockInfo || !blockInfo.data || !blockInfo.data.id) return;

    const { type, data, removeParent, stopPlayer, videoId, channelId } = blockInfo;

    const ids = Array.isArray(data.id) ? data.id : [data.id];
    if (storageData.filterData && Array.isArray(storageData.filterData[type])) {
      ids.forEach(id => {
        if (id) {
          try {
            storageData.filterData[type].push(new RegExp(`^${id}$`));
          } catch (e) {}
        }
      });
    }

    postMessage('contextBlockData', { type, info: data });
    emitVideoTriggerHistory({
      videoId: Array.isArray(videoId) ? videoId[0] : (videoId || ''),
      title: (type === 'videoId' ? data.text : '') || '',
      channelName: (type === 'channelId' ? data.text : '') || '',
      channelId: Array.isArray(channelId) ? channelId[0] : (channelId || ''),
      isShort: window.location.pathname.startsWith('/shorts/'),
      ruleType: 'contextMenu',
      rule: String(data.text || (Array.isArray(data.id) ? data.id[0] : data.id) || ''),
      matchedWord: ''
    });

    hideBlockedCardInDomImmediately(videoId, type === 'channelId' ? channelId : null);

    const dropdown = this.closest('tp-yt-iron-dropdown');
    if (dropdown) dropdown.style.display = 'none';

    if (removeParent && parentDom) {
      removeParentHelper(isDataFromRightHandSide, parentDom);
    } else if (stopPlayer) {
      const mp = document.getElementById('movie_player');
      if (mp && typeof mp.stopVideo === 'function') mp.stopVideo();
      postMessage('videoBlockedAtPlayer', { videoId: videoId || (new URLSearchParams(window.location.search)).get('v') });
    }

    if (this.data && this.data.serviceEndpoint) {
      if (this.onTap) this.onTap(event);
      else if (this.onTap_) this.onTap_(event);
    }
  }

  console.info('AntiShit Init');

  const isMobileInterface = document.location.hostname.startsWith('m.');

  window.btExports = {
    spfFilter,
    fetchFilter,
    openToast,
    menuOnTap,
    menuOnTapMobile
  };

  try {
    const rawCached = localStorage.getItem('__bt_cached_storage_v1');
    if (rawCached) {
      const parsedCached = JSON.parse(rawCached);
      if (parsedCached && typeof parsedCached === 'object') {
        storageReceived(parsedCached, true);
      }
    }
  } catch (e) {}

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (!event.data.from || event.data.from !== 'BLOCKTUBE_CONTENT') return;

    switch (event.data.type) {
      case 'storageData': {
        freshStorageReceived = true;
        storageReceived(event.data.data, false);
        flushPendingHistoryPosts();
        if (!storageData?.options?.disable_comments) {
          allowedCommentsVideos.clear();
        }
        syncWatchMenuCommentsItem();
        break;
      }
      case 'toggleCommentsForVideo': {
        const vid = (event.data.data && event.data.data.videoId) || getCurrentVideoId();
        if (vid) {
          const nextAllowed = (event.data.data && typeof event.data.data.allow === 'boolean')
            ? event.data.data.allow
            : !allowedCommentsVideos.has(vid);
          setVideoCommentsAllowed(vid, nextAllowed, !!(event.data.data && event.data.data.openPanel));
        }
        break;
      }
      case 'hydrateDisabledCommentsMsg': {
        hydrateDisabledCommentsMessages();
        break;
      }
      case 'executeNotInterestedFeedback': {
        const reqId = event.data.data && event.data.data.requestId;
        const items = (event.data.data && Array.isArray(event.data.data.items)) ? event.data.data.items : [];
        sendNotInterestedFeedbackBatch(items).then(({ results, error }) => {
          postMessage('notInterestedFeedbackResponse', { requestId: reqId, results, error });
        }).catch(() => {
          postMessage('notInterestedFeedbackResponse', { requestId: reqId, results: [], error: 'FETCH_ERROR' });
        });
        break;
      }
      case 'reloadRequired':
        window.btReloadRequired = true;
        openToast("AntiShit was updated. Reload this tab to reactivate it.", 15000);
        break;
      default:
        break;
    }
  }, true);

  window.addEventListener('yt-navigate-finish', () => {
    syncWatchMenuCommentsItem();
  });

  postMessage('ready');
  let readyRetries = 0;
  const readyTimer = setInterval(() => {
    readyRetries++;
    if (freshStorageReceived || readyRetries > 15) {
      clearInterval(readyTimer);
      return;
    }
    postMessage('ready');
  }, 100);
}());
