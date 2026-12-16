// Zero-overhead HTML5 Ad Portal Bridge (CrazyGames SDK v3 + GameDistribution + Standalone No-Op)
// Safely auto-detects portal SDKs when hosted on CrazyGames / GameDistribution,
// and gracefully no-ops on standalone HTTPS web, Itch.io, and ONE store builds.

class Html5AdsBridge {
  constructor() {
    this.provider = 'none';
    this.initialized = false;
    this.adBusy = false;
  }

  async init() {
    if (this.initialized) return this.provider;
    try {
      if (typeof window !== 'undefined' && window.CrazyGames && window.CrazyGames.SDK) {
        if (typeof window.CrazyGames.SDK.init === 'function') {
          await window.CrazyGames.SDK.init();
        }
        this.provider = 'crazygames';
      } else if (typeof window !== 'undefined' && window.gdsdk && typeof window.gdsdk.showAd === 'function') {
        this.provider = 'gamedistribution';
      } else {
        this.provider = 'none';
      }
    } catch (_) {
      this.provider = 'none';
    }
    this.initialized = true;
    return this.provider;
  }

  isAdPortal() {
    return this.provider === 'crazygames' || this.provider === 'gamedistribution';
  }

  isRewardedAvailable() {
    return this.isAdPortal() && !this.adBusy;
  }

  gameplayStart() {
    try {
      if (this.provider === 'crazygames') {
        window.CrazyGames?.SDK?.game?.gameplayStart?.();
      }
    } catch (_) {}
  }

  gameplayStop() {
    try {
      if (this.provider === 'crazygames') {
        window.CrazyGames?.SDK?.game?.gameplayStop?.();
      }
    } catch (_) {}
  }

  happytime() {
    try {
      if (this.provider === 'crazygames') {
        window.CrazyGames?.SDK?.game?.happytime?.();
      }
    } catch (_) {}
  }

  async showRewarded(onPauseAudio, onResumeAudio) {
    if (!this.isRewardedAvailable()) return { rewarded: false, reason: 'no_sdk' };
    this.adBusy = true;
    try {
      if (this.provider === 'crazygames') {
        return await new Promise((resolve) => {
          window.CrazyGames.SDK.ad.requestAd('rewarded', {
            adStarted: () => { try { onPauseAudio?.(); } catch (_) {} },
            adFinished: () => {
              this.adBusy = false;
              try { onResumeAudio?.(); } catch (_) {}
              resolve({ rewarded: true });
            },
            adError: (err) => {
              this.adBusy = false;
              try { onResumeAudio?.(); } catch (_) {}
              resolve({ rewarded: false, error: String(err || 'ad_error') });
            }
          });
        });
      }
      if (this.provider === 'gamedistribution') {
        try { onPauseAudio?.(); } catch (_) {}
        await window.gdsdk.showAd('rewarded');
        this.adBusy = false;
        try { onResumeAudio?.(); } catch (_) {}
        return { rewarded: true };
      }
    } catch (e) {
      this.adBusy = false;
      try { onResumeAudio?.(); } catch (_) {}
      return { rewarded: false, error: String(e) };
    }
    this.adBusy = false;
    return { rewarded: false };
  }

  async showMidgame(onPauseAudio, onResumeAudio) {
    if (!this.isAdPortal() || this.adBusy) return { shown: false };
    this.adBusy = true;
    try {
      if (this.provider === 'crazygames') {
        return await new Promise((resolve) => {
          window.CrazyGames.SDK.ad.requestAd('midgame', {
            adStarted: () => { try { onPauseAudio?.(); } catch (_) {} },
            adFinished: () => {
              this.adBusy = false;
              try { onResumeAudio?.(); } catch (_) {}
              resolve({ shown: true });
            },
            adError: () => {
              this.adBusy = false;
              try { onResumeAudio?.(); } catch (_) {}
              resolve({ shown: false });
            }
          });
        });
      }
      if (this.provider === 'gamedistribution') {
        try { onPauseAudio?.(); } catch (_) {}
        await window.gdsdk.showAd('interstitial');
        this.adBusy = false;
        try { onResumeAudio?.(); } catch (_) {}
        return { shown: true };
      }
    } catch (_) {
      this.adBusy = false;
      try { onResumeAudio?.(); } catch (_) {}
    }
    this.adBusy = false;
    return { shown: false };
  }
}

export const adsBridge = new Html5AdsBridge();
