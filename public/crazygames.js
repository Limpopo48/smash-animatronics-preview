(() => {
  'use strict';
  const state = { initialized: false, available: false, ready: false };
  let sdk = null, wantsPlay = false, playing = false, initPromise;
  let storage, switchingAccount = false;
  const memory = new Map();
  const volatile = {
    getItem: k => memory.get(k) ?? null,
    setItem: (k,v) => memory.set(k, String(v)),
    removeItem: k => memory.delete(k)
  };
  try { storage = window.localStorage; } catch { storage = volatile; }
  window.GameStore = {
    getItem: key => storage.getItem(key),
    setItem(key, value) { if (!switchingAccount) storage.setItem(key, value); },
    removeItem(key) { if (!switchingAccount) storage.removeItem(key); }
  };
  let muted = false, platformMuted = false, adMuted = false;
  const media = new Set(), outputs = new Map();
  let trackedSinceSweep=0;
  function track(element) {
    if (++trackedSinceSweep>=64) {
      trackedSinceSweep=0;
      for (const ref of media) if (!ref.deref()) media.delete(ref);
    }

    media.add(new WeakRef(element));
    element.muted = muted;
    return element;
  }
  const pendingEffects = new WeakMap();
  function playEffect(element, deadline=220) {
    const previous = pendingEffects.get(element);
    if (previous) previous();
    let timer;
    function done() {
      clearTimeout(timer);
      element.removeEventListener('playing',done);
      if (pendingEffects.get(element)===done) pendingEffects.delete(element);
    }
    pendingEffects.set(element,done);
    element.addEventListener('playing',done,{once:true});
    timer=setTimeout(()=>{
      done();
      if (!element.ended && element.currentTime===0) element.pause();
    },deadline);
    try {return Promise.resolve(element.play()).then(done,error=>{done();throw error;});}
    catch (error) {done();return Promise.reject(error);}
  }
  window.GameSound = {
    playEffect,
    media: (...args) => track(new Audio(...args)), track,
    output(context) {
      if (!outputs.has(context)) {
        const gain = context.createGain();
        gain.gain.value = muted ? 0 : 1;
        gain.connect(context.destination);
        outputs.set(context,gain);
      }
      return outputs.get(context);
    }
  };
  function setMuted(settings) {
    platformMuted = !!settings?.muteAudio;
    applyMute();
  }
  function applyMute() {
    muted = platformMuted || adMuted;
    for (const ref of media) {
      const el = ref.deref();
      if (el) el.muted = muted; else media.delete(ref);
    }
    for (const gain of outputs.values()) gain.gain.value = muted ? 0 : 1;
  }
  function report(method) {
    try { sdk?.game[method](); } catch (e) { console.warn('CrazyGames '+method, e); }
  }
  function syncGameplay() {
    const ui = window.__FNAF_UI;
    const active = !!(state.ready && wantsPlay && !document.hidden && !ui?.modal &&
      !ui?.panelOpen && !window.__FNAF_ENV_MODAL_OPEN && !window.__FNAF_RUNTIME?.isPaused());
    if (active === playing) return;
    playing = active;
    report(active ? 'gameplayStart' : 'gameplayStop');
  }
  async function connect() {
    const script = document.createElement('script');
    script.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
    const loaded = new Promise((resolve,reject) => {
      script.onload = resolve;
      script.onerror = () => reject(new Error('SDK script unavailable'));
    });
    document.head.append(script);
    await loaded;
    const candidate = window.CrazyGames.SDK;
    await candidate.init();
    if (candidate.environment === 'disabled') throw new Error('Standalone environment');
    return candidate;
  }
  async function initialize() {
    let timer;
    try {
      if (window.__FNAF_PREVIEW_HOST) throw new Error('Preview mode: SDK intentionally disabled');
      sdk = await Promise.race([connect(), new Promise((_,reject) => {
        timer = setTimeout(() => reject(new Error('SDK timeout')), 10000);
      })]);
      state.available = true;
      report('loadingStart');
      try {
        sdk.data.getItem('freddy-v11-stats');
        storage = sdk.data;
      } catch (e) { console.warn('CrazyGames Data unavailable', e); }
      setMuted(sdk.game.settings);
      sdk.game.addSettingsChangeListener?.(setMuted);
      sdk.user?.addAuthListener?.(() => {
        switchingAccount = true;
        location.reload();
      });
    } catch (e) { if (!window.__FNAF_PREVIEW_HOST) console.warn('Platform initialization:', e); }
    finally { clearTimeout(timer); }
    const locale = (sdk?.user?.systemInfo?.locale || (sdk ? 'en' : navigator.language) || 'en').toLowerCase().split(/[-_]/)[0];
    api.lang = ['ru','tr'].includes(locale) ? locale : 'en';
    document.documentElement.lang = api.lang;
    document.documentElement.dataset.lang = api.lang;
    state.initialized = true;
    window.dispatchEvent(new CustomEvent('fnaf-sdk-ready'));
  }
  const offerAfter = 60;
  const cooldownKey = 'cg-next-reward-video';
  let busy = false, adsDisabled = false, nextOfferAt = 0;
  function canOffer() {
    const progress = window.__FNAF_META_PROGRESS;
    if (!window.CG_REWARDED_VIDEO || !sdk?.ad?.requestAd || !state.ready ||
        switchingAccount || adsDisabled || !progress || progress.state.playSeconds < offerAfter) return false;
    let saved = 0;
    try { saved = Number(GameStore.getItem(cooldownKey)) || 0; } catch {}
    return Date.now() >= Math.max(nextOfferAt, saved);
  }
  function rewardVideo() {
    if (busy || !canOffer() || window.__FNAF_META_UI?.view !== 'bonus')
      return Promise.resolve('unavailable');
    busy = true;
    // The bonus menu already has the scene paused. Keep an independent pause reason for the ad.
    window.__FNAF_RUNTIME?.pause('rewardVideo');
    syncGameplay();
    return new Promise(resolve => {
      let settled = false;
      const finish = async (won, error) => {
        if (settled) return;
        settled = true;
        let result = 'unavailable';
        try {
          if (won && !switchingAccount) {
            await window.__FNAF_META_PROGRESS.grantGems(250);
            nextOfferAt = Date.now() + 180000;
            result = 'granted';
            try { GameStore.setItem(cooldownKey, String(nextOfferAt)); } catch {}
          } else {
            if (['adsDisabled','adsDisabledBasicLaunch','adblock'].includes(error?.code))
              adsDisabled = true;
            nextOfferAt = Date.now() + 30000;
          }
        } catch (e) { console.warn('Reward save', e); }
        finally {
          adMuted = false;
          applyMute();
          busy = false;
          window.__FNAF_RUNTIME?.resume('rewardVideo');
          syncGameplay();
          resolve(result);
        }
      };
      try {
        const request = sdk.ad.requestAd('rewarded', {
          adStarted() { if (!settled) { adMuted = true; applyMute(); } },
          adFinished: () => finish(true),
          adError: error => finish(false, error)
        });
        request?.catch?.(error => finish(false, error));
      } catch (e) { finish(false, e); }
    });
  }
  // Block game controls while an auction/video owns input. SDK controls are outside the game UI.
  for (const event of ['keydown','keyup','pointerdown','pointerup','click','wheel','touchstart','touchend']) {
    window.addEventListener(event, e => {
      if (!busy) return;
      const el = e.target;
      if (el === document.body || el === document.documentElement || el?.closest?.('canvas,#fnaf-meta-root')) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, {capture:true, passive:false});
  }
  const api = window.FNAF_SDK = {
    ads: {canOffer, rewardVideo, get busy() {return busy;}},
    state, lang: 'en', init: () => initPromise ??= initialize(),
    markGameReady() {
      if (state.ready) return;
      state.ready = true;
      document.documentElement.dataset.gameReady = 'true';
      report('loadingStop');
      syncGameplay();
    },
    setGameplayDesired(value) { wantsPlay = !!value; syncGameplay(); },
    setPauseReason(reason, active) {
      if (active) window.__FNAF_RUNTIME?.pause(reason);
      else window.__FNAF_RUNTIME?.resume(reason);
      syncGameplay();
    },
    syncGameplay
  };
  document.addEventListener('visibilitychange', syncGameplay);
  setInterval(syncGameplay, 150);
  api.init();
})();
