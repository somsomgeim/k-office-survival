// K-Office Survival v2.0 — Neo-Seoul Hi-Bit Pixel Art Interactive UI Controller
import {
  MACRO_REGIMES, HOUSING_TIERS, MARKET_ASSETS,
  calcNetWorth, formatMoney, calcNationalPercentile
} from '../engine/economy.js';
import { CAREER_RANKS, CAREER_ACTIONS, SIDE_HUSTLES } from '../data/career_side.js';
import { RELICS, RELIC_MAP } from '../data/relics.js';
import { ORIGINS, KARMA_PERKS, ENDINGS, ACHIEVEMENTS } from '../data/meta.js';
import {
  loadMeta, saveMeta, loadRun, saveRun, clearSavedRun, perkLv,
  createNewRun, hasRelic, getEffectiveMaxRelicSlots,
  performCareerAction, acceptJobOffer, buyMarketAsset, sellMarketAsset,
  upgradeHousing, repayDebt, workSideHustle, automateSideHustle,
  incorporateCompany, repeatLastRoutine, endMonth, rollRelicDraft,
  pickRelicFromDraft, sellRelic, checkChoiceReq, resolveEventChoice,
  useTimeMachineRescue, finalizeRun, buyKarmaPerk
} from '../engine/sim.js';
import { sfx } from '../audio/sfx.js';

// Asset map (works identically via relative paths in GitHub Pages, Itch.io, and bundled builds!)
const BG_SRC = {
  tier1: './art/bg_tier1.webp',
  tier2: './art/bg_tier2.webp',
  tier3: './art/bg_tier3.webp',
  tier4: './art/bg_tier4.webp',
  px_bg_tier1_goshiwon: './art/bg_tier1.webp',
  px_bg_tier2_pangyo: './art/bg_tier2.webp',
  px_bg_tier3_gangnam: './art/bg_tier3.webp',
  px_bg_tier4_signiel: './art/bg_tier4.webp'
};

const NPC_SRC = {
  rookie: './art/npc_rookie.webp',
  exec: './art/npc_exec.webp',
  boss: './art/npc_boss.webp',
  mz: './art/npc_mz.webp',
  mentor: './art/npc_mentor.webp',
  tax: './art/npc_tax.webp'
};

let meta = loadMeta();
let state = null;
let screen = 'title'; // 'title' | 'play'
let activeTab = 'career'; // 'career' | 'invest' | 'side' | 'relics'
let modalOverlay = null; // null | 'karma' | 'codex' | 'relicInspect' | 'swapRelic'
let inspectRelicIdx = -1;
let pendingDraftRelicId = null;
let hardModeToggle = false;
let toastMsg = null;
let toastTimer = null;
let animFiringRelicId = null;
let stageShaking = false;
let floatPops = [];
let bgmActive = false;

const $root = document.getElementById('app');

function t(ko, en) {
  return meta.lang === 'en' ? en : ko;
}

// Store builds (e.g. ONE store) hide external DLC/store links to keep store review clean.
function isOneStorePlatform() {
  return typeof window !== 'undefined' && window.__KOFFICE_PLATFORM__ === 'onestore';
}

function showToast(ko, en) {
  toastMsg = t(ko, en);
  render();
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastMsg = null; render(); }, 2800);
}

function spawnFloat(text, tone = '') {
  const id = Date.now() + Math.random();
  floatPops.push({ id, text, tone });
  render();
  setTimeout(() => {
    floatPops = floatPops.filter(p => p.id !== id);
    render();
  }, 1150);
}

function triggerStageShake() {
  stageShaking = true;
  render();
  setTimeout(() => { stageShaking = false; render(); }, 180);
}

// Crisp inline SVG Sparkline generator
function renderSparkline(values, color = '#38bdf8', h = 38) {
  if (!values || values.length < 2) {
    return `<svg viewBox="0 0 200 ${h}" style="width:100%;height:${h}px;display:block"><line x1="0" y1="${h/2}" x2="200" y2="${h/2}" stroke="${color}" stroke-opacity="0.35" stroke-width="2"/></svg>`;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 200;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg viewBox="0 0 200 ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px;display:block">
    <polyline fill="none" stroke="${color}" stroke-width="2.2" points="${pts}"/>
  </svg>`;
}

// =========================================================================
// ANIMATED BALATRO SETTLEMENT SEQUENCE
// =========================================================================
async function runAnimatedEndMonth() {
  if (!state || state.ended || state.activeEvent || state.draftOffer) return;
  const res = endMonth(state, meta);
  if (!res.ok) return;
  const s = res.settlement;
  saveRun(state);

  const triggers = s.chain?.triggers || [];
  const stepMs = state.settleSpeed === 0 ? 0 : (state.settleSpeed === 2 ? 150 : 320);

  if (triggers.length > 0 && stepMs > 0) {
    for (let i = 0; i < triggers.length; i++) {
      const tr = triggers[i];
      animFiringRelicId = tr.id;
      sfx.comboTrigger(i);
      spawnFloat(`${tr.icon} ${tr.badge}`, '');
      triggerStageShake();
      render();
      await new Promise(r => setTimeout(r, stepMs));
    }
    animFiringRelicId = null;
    if (s.chain.finalMult > 1.05) {
      spawnFloat(`TOTAL x${s.chain.finalMult}!`, 'good');
    }
  } else {
    if (s.netCashFlow >= 0) sfx.coin(s.netCashFlow >= 800);
    else sfx.loss();
    spawnFloat(formatMoney(s.netCashFlow, meta.lang, true), s.netCashFlow >= 0 ? 'good' : 'bad');
  }

  if (state.activeEvent) sfx.alert();
  else if (state.draftOffer) sfx.levelUp();
  else if (state.ended) {
    const isBad = /^END_0[1-5]_/.test(state.endingId || '');
    sfx.ending(!isBad);
  }
  render();
}

// =========================================================================
// SHAREABLE RESULT CARD PNG EXPORTER (1080x1350 KakaoTalk / X / Itch)
// =========================================================================
function exportResultCardPng() {
  if (!state) return;
  const c = document.createElement('canvas');
  c.width = 900; c.height = 1120;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090d1a';
  ctx.fillRect(0, 0, 900, 1120);

  // Accent frame
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, 860, 1080);

  const endObj = ENDINGS.find(e => e.id === state.endingId) || ENDINGS[ENDINGS.length - 1];
  const nw = calcNetWorth(state);
  const pct = calcNationalPercentile(nw);
  const housing = HOUSING_TIERS[state.housingTier];

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('K-OFFICE SURVIVAL v2.0  ·  2,000만 분의 1', 56, 86);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(t(endObj.nameKo, endObj.nameEn), 56, 165);

  ctx.fillStyle = '#141e38';
  ctx.fillRect(56, 210, 788, 220);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 210, 788, 220);

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(t('최종 순자산 (대한민국 상위 ' + pct + ')', 'FINAL NET WORTH (Top ' + pct + ')'), 90, 265);
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(formatMoney(nw, meta.lang), 90, 350);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '24px sans-serif';
  ctx.fillText(`${t('최종 주거', 'Home')}: ${t(housing.nameKo, housing.nameEn)}  |  ${t('생존', 'Survived')}: ${state.month - 1}개월`, 90, 402);

  // Stats grid
  const rows = [
    [t('최고 순자산', 'Peak Net Worth'), formatMoney(state.peakNetWorth, meta.lang)],
    [t('완주 스토리 아크', 'Story Arcs Completed'), `${state.completedArcs.length} / 6`],
    [t('장착 시너지 유물', 'Equipped Relics'), state.relics.map(id => RELIC_MAP[id]?.icon || '🃏').join(' ') || '-'],
    [t('획득 전생 카르마', 'Karma Earned'), `+${state.karmaAwarded} K`],
    [t('수집 엔딩 도감', 'Endings Unlocked'), `${meta.unlockedEndings.length} / ${ENDINGS.length}`]
  ];
  let y = 500;
  for (const [k, v] of rows) {
    ctx.fillStyle = '#11182c';
    ctx.fillRect(56, y, 788, 76);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(k, 86, y + 48);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(String(v), 470, y + 48);
    y += 94;
  }

  ctx.fillStyle = '#64748b';
  ctx.font = '22px sans-serif';
  ctx.fillText('Play Free: zeroslove-ai.github.io/k-office-survival', 56, 1055);

  const a = document.createElement('a');
  a.download = `k-office-survival-${state.endingId || 'result'}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
  sfx.coin(true);
  showToast('결과 카드 PNG가 저장되었습니다! 카톡/SNS에 자랑해 보세요.', 'Result card PNG downloaded!');
}

// =========================================================================
// RENDERERS
// =========================================================================
function renderTopBar() {
  return `
    <header class="topbar">
      <div class="brand-chip" style="cursor:pointer" data-act="go-title">
        <span>🏙️ ${t('2,000만 분의 1', '1 in 20M')}</span>
        <span class="brand-badge">v2.0 PIXEL</span>
        ${!isOneStorePlatform() && meta.vipFounder ? `<span class="brand-badge" style="border-color:#f59e0b;color:#fcd34d;background:rgba(245,158,11,0.18);">👑 VIP FOUNDER</span>` : ''}
      </div>
      <div class="top-controls">
        ${screen === 'play' && state ? `
          <button class="icon-btn" data-act="cycle-speed" title="Settle Speed">
            ${state.settleSpeed === 1 ? '1x' : (state.settleSpeed === 2 ? '2x' : '⚡')}
          </button>
        ` : ''}
        <button class="icon-btn" data-act="open-karma">✨ ${meta.karma}K</button>
        <button class="icon-btn" data-act="open-codex">📖 ${meta.unlockedEndings.length}/20</button>
        <button class="icon-btn ${bgmActive ? 'active' : ''}" data-act="toggle-bgm">${bgmActive ? '🎵 ON' : '🎵'}</button>
        <button class="icon-btn" data-act="toggle-mute">${sfx.muted ? '🔇' : '🔊'}</button>
        <button class="icon-btn" data-act="toggle-lang">${meta.lang === 'ko' ? 'EN' : '한'}</button>
      </div>
    </header>
  `;
}

function renderTitleScreen() {
  const saved = loadRun();
  return `
    <main class="title-screen">
      <div class="title-hero" ${meta.vipFounder ? 'style="border-color:#f59e0b;box-shadow:0 0 28px rgba(245,158,11,0.28);"' : ''}>
        <img class="px-art" src="./art/cover_title.webp" alt="K-Office Survival Pixel Art Cover" />
        <div class="title-overlay">
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="brand-badge">120-TURN ROGUELIKE TYCOON</span>
            <span class="brand-badge" style="border-color:#34d399;color:#34d399;">24 BALATRO RELICS · 6 ARCS · 20 ENDINGS</span>
          </div>
          <h1 class="title-h1">${t('2,000만 분의 1: 대한민국 직장인 생존기 v2.0', 'K-Office Survival v2.0: 1 in 20 Million')}</h1>
          <p class="title-sub">${t('창문 없는 고시원에서 시그니엘 100층까지 — 금리·세금·부업·유물 시너지로 살아남아라', 'From a rainy Seoul Goshiwon to a 100F Signiel Penthouse — Master Taxes, Leverage, Side Empires & Relic Combos')}</p>
        </div>
      </div>

      ${saved && !saved.ended ? `
        <div class="section-card" style="border-color:var(--accent-emerald);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:900;color:var(--accent-emerald);font-size:14px;">▶ ${t('진행 중인 인생 이어하기', 'Resume Saved Run')}</div>
            <div style="font-size:12px;color:var(--text-dim);">
              ${t(`${saved.month}개월차 · 순자산 ${formatMoney(calcNetWorth(saved), 'ko')} · ${HOUSING_TIERS[saved.housingTier]?.nameKo}`, `Month ${saved.month} · Net Worth ${formatMoney(calcNetWorth(saved), 'en')}`)}
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn-end-month" data-act="resume-run">${t('이어서 플레이 ▶', 'Resume ▶')}</button>
            <button class="mini-btn sell" data-act="discard-run">${t('삭제', 'Reset')}</button>
          </div>
        </div>
      ` : ''}

      <div class="section-card">
        <div class="section-title">
          <span>🎯 ${t('턴 0: 출발 빌드(Origin Draft)를 선택하세요', 'Turn 0: Pick Your Starting Origin')}</span>
          ${meta.hardModeUnlocked ? `
            <button class="mini-btn ${hardModeToggle ? 'gold' : ''}" data-act="toggle-hard">
              ${hardModeToggle ? '🔥 ' + t('네오서울 하드모드 ON (x2.5 K)', 'Hard Mode ON (2.5x K)') : t('하드모드 OFF', 'Hard Mode OFF')}
            </button>
          ` : `<span style="font-size:11px;color:var(--text-dim);">${t(`누적 회차 ${meta.runsPlayed}회 · 최고 ${formatMoney(meta.bestNetWorth, 'ko')}`, `Runs: ${meta.runsPlayed} · Best: ${formatMoney(meta.bestNetWorth, 'en')}`)}</span>`}
        </div>

        <div class="origin-grid">
          ${ORIGINS.map(o => {
            const rel = RELIC_MAP[o.starterRelicId];
            return `
              <button class="act-card" data-act="start-origin" data-id="${o.id}" style="padding:12px;border-width:2px;">
                <div style="display:flex;gap:10px;align-items:center;">
                  <img class="px-art" src="${NPC_SRC[o.npcKey]}" style="width:56px;height:56px;border-radius:8px;border:2px solid var(--accent-cyan);" />
                  <div>
                    <div class="act-name" style="color:#fff;">${t(o.nameKo, o.nameEn)}</div>
                    <div style="font-size:11px;color:var(--accent-gold);margin-top:2px;">
                      ${t(`초봉 ${o.initialStats.salaryAnnualMan}만 · 시드 ${o.initialStats.cashMan}만`, `Pay ${formatMoney(o.initialStats.salaryAnnualMan, 'en')} · Cash ${formatMoney(o.initialStats.cashMan, 'en')}`)}
                    </div>
                  </div>
                </div>
                <div class="act-desc" style="margin-top:4px;">${t(o.taglineKo, o.taglineEn)}</div>
                <div style="margin-top:auto;padding-top:6px;border-top:1px solid var(--border-px);font-size:11px;color:var(--accent-emerald);font-weight:700;">
                  ${rel ? `${rel.icon} ${t('스타터 유물: ' + rel.nameKo, 'Starter Relic: ' + rel.nameEn)}` : ''}
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>

      <div class="section-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:12px;color:var(--text-dim);">
        <div>✨ ${t('전생 카르마로 영구 특전 12종을 해금하고 20개 엔딩 도감을 완성하세요.', 'Unlock 12 permanent Karma perks across runs and complete all 20 endings.')}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button class="mini-btn gold" data-act="open-karma">✨ ${t('전생 특전 트리', 'Karma Prestige')} (${meta.karma}K)</button>
          <button class="mini-btn" data-act="open-codex">📖 ${t('엔딩·업적 도감', 'Codex')} (${meta.unlockedEndings.length}/20)</button>
          ${isOneStorePlatform() ? '' : (meta.vipFounder
            ? `<span class="brand-badge" style="border-color:#f59e0b;color:#fcd34d;">👑 ${t('시그니엘 VIP 해금됨 (+300K)', 'VIP Founder Unlocked (+300K)')}</span>`
            : `<button class="mini-btn gold" data-act="redeem-vip">👑 ${t('VIP 코드 입력', 'VIP Code')}</button>`)}
          ${isOneStorePlatform() ? '' : `<a href="https://itch.io/c/8689890/unityvrm-tools-3d-winter-sale-25-to-40" target="_blank" rel="noopener" class="mini-btn" style="text-decoration:none;color:var(--accent-cyan);">🛠️ Studio Assets & Winter Sale</a>`}
        </div>
      </div>
    </main>
  `;
}

function renderVisualStage() {
  const housing = HOUSING_TIERS[state.housingTier];
  const regime = MACRO_REGIMES[state.macroRegime];
  const nw = calcNetWorth(state);
  const pct = calcNationalPercentile(nw);
  const rank = CAREER_RANKS[state.rankLevel] || CAREER_RANKS[0];
  const age = state.ageStart + Math.floor((state.month - 1) / 12);
  const yr = Math.floor((state.month - 1) / 12) + 1;
  const mo = ((state.month - 1) % 12) + 1;
  const playerNpc = (state.rankLevel >= 5 || nw >= 250000 || state.isFounderQuit) ? 'exec' : 'rookie';

  // Future Almanac forecast badge if player unlocked KP_02_FUTURE_ALMANAC or REL_15_ALPHA_SIGNAL
  const canSeeExactNext = hasRelic(state, 'REL_15_ALPHA_SIGNAL') || state.month <= state.almanacMonths;
  const nextReg = MACRO_REGIMES[state.scheduledNextRegime];

  return `
    <div class="pixel-stage ${stageShaking ? 'shake-hit' : ''}">
      <img class="stage-bg px-art" src="${BG_SRC[housing.bgKey]}" alt="Stage Background" />
      <div class="stage-scanlines"></div>

      <div class="stage-hud-top">
        <div class="networth-box">
          <div class="networth-label">
            <span>${t('순자산', 'NET WORTH')}</span>
            <span class="rank-pill">${t('상위 ' + pct, 'TOP ' + pct)}</span>
            ${state.hardMode ? `<span class="rank-pill" style="color:#fb7185;border-color:#fb7185;">HARD</span>` : ''}
          </div>
          <div class="networth-val ${nw >= 0 ? 'positive' : 'negative'}">${formatMoney(nw, meta.lang)}</div>
        </div>
        <div class="date-box">
          <div class="date-turn">Y${yr} M${mo} · ${t(age + '세', 'Age ' + age)} (${state.month}/${state.maxMonths})</div>
          <div class="regime-pill" style="color:${regime.color};">
            ${t(regime.nameKo, regime.nameEn)} ${(regime.rate * 100).toFixed(2)}%
          </div>
          ${canSeeExactNext ? `<div style="font-size:10px;color:#cbd5e1;">${t('다음: ' + nextReg.nameKo, 'Next: ' + nextReg.nameEn)} (${state.monthsUntilRegimeShift}M)</div>` : ''}
        </div>
      </div>

      <div class="stage-info-bl">
        <div class="stage-role-line">
          ${t(rank.titleKo, rank.titleEn)} ${state.hasCorporation ? '🏢' : ''} ${state.isMarried ? '💍' : ''}
          ${!state.isFounderQuit ? `· ${t('연봉 ' + formatMoney(state.salaryMan, 'ko'), formatMoney(state.salaryMan, 'en') + '/yr')}` : ''}
        </div>
        <div class="stage-housing-line">🏠 ${t(housing.nameKo, housing.nameEn)} · ${t('AI자동화', 'AI Auto')} Lv.${state.aiAutomationLv}</div>
      </div>

      <div class="stage-portrait-wrap">
        <img class="px-art" src="${NPC_SRC[playerNpc]}" alt="Player Portrait" />
      </div>

      <div class="news-ticker">📰 ${t(state.macroHeadlineKo, state.macroHeadlineEn)}</div>

      <div class="float-layer">
        ${floatPops.map(p => `<div class="float-pop ${p.tone}">${p.text}</div>`).join('')}
      </div>
    </div>
  `;
}

function renderStatsAndRelics() {
  const maxSlots = getEffectiveMaxRelicSlots(state);
  const lastMult = state.lastSettlement?.chain?.finalMult || 1.0;
  const hpPct = Math.round((state.hp / state.maxHp) * 100);
  const mnPct = Math.round((state.mental / state.maxMental) * 100);

  return `
    <div class="stats-panel">
      <div class="kpi-grid">
        <div class="stat-mini">
          <div class="lbl">${t('가용 현금', 'Cash')}</div>
          <div class="val ${state.cash < 0 ? 'warn' : 'ok'}">${formatMoney(state.cash, meta.lang)}</div>
        </div>
        <div class="stat-mini">
          <div class="lbl">${t('총 부채', 'Debt')}</div>
          <div class="val ${state.debt > 0 ? 'warn' : ''}">${formatMoney(state.debt, meta.lang)}</div>
        </div>
        <div class="stat-mini">
          <div class="lbl">${t('스펙 / 정치', 'Skill / Pol')}</div>
          <div class="val">${state.spec} / ${state.politics}</div>
        </div>
        <div class="stat-mini">
          <div class="lbl">${t('고과 / 연차', 'KPI / PTO')}</div>
          <div class="val">${state.kpi} / ${state.ptoDays}d</div>
        </div>
      </div>

      <div class="bars-row">
        <div class="bar-item">
          <div class="bar-head">
            <span>❤️ ${t('체력 HP', 'HP')}</span>
            <span style="color:${state.hp <= 25 ? '#fb7185' : '#34d399'}">${state.hp}/${state.maxHp}</span>
          </div>
          <div class="bar-track"><div class="bar-fill ${state.hp <= 15 ? 'danger' : 'hp'}" style="width:${hpPct}%"></div></div>
        </div>
        <div class="bar-item">
          <div class="bar-head">
            <span>🧠 ${t('멘탈', 'Sanity')}</span>
            <span style="color:${state.mental <= 25 ? '#fb7185' : '#38bdf8'}">${state.mental}/${state.maxMental}</span>
          </div>
          <div class="bar-track"><div class="bar-fill ${state.mental <= 15 ? 'danger' : 'mental'}" style="width:${mnPct}%"></div></div>
        </div>
      </div>

      ${state.dangerState ? `
        <div style="background:rgba(239,68,68,0.2);border:1.5px solid #ef4444;border-radius:6px;padding:6px 8px;margin-bottom:8px;font-size:11.5px;color:#fecaca;font-weight:800;">
          🚨 ${t('번아웃 응급 경보! 이번 달에 [연차 휴식]을 쓰지 않으면 응급실 입원 엔딩이 발동합니다!', 'BURNOUT WARNING! Take PTO Recovery this month or collapse!')}
        </div>
      ` : ''}

      <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--text-dim);margin-bottom:4px;">
        <span>🃏 ${t('유물 시너지 독', 'Relic Synergy Dock')} (${state.relics.length}/${maxSlots})</span>
        <span style="color:var(--accent-gold);font-weight:800;">${t('최근 배수', 'Last Mult')}: x${lastMult.toFixed(2)}</span>
      </div>

      <div class="relic-dock">
        ${Array.from({ length: maxSlots }).map((_, idx) => {
          const rid = state.relics[idx];
          if (!rid) {
            return `<div class="relic-slot empty"><div class="ricon">＋</div><div class="rname">${t('빈 슬롯', 'Empty')}</div></div>`;
          }
          const r = RELIC_MAP[rid];
          const trig = state.lastSettlement?.chain?.triggers?.find(x => x.id === rid);
          const rarityClass = 'rarity-' + (r.rarity.charAt(0) + r.rarity.slice(1).toLowerCase());
          return `
            <div class="relic-slot ${rarityClass} ${animFiringRelicId === rid ? 'firing' : ''}" data-act="inspect-relic" data-idx="${idx}">
              ${trig ? `<span class="rbadge">${trig.badge}</span>` : ''}
              <div class="ricon">${r.icon}</div>
              <div class="rname">${t(r.nameKo, r.nameEn)}</div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="sparkline-wrap">
        <div class="sparkline-head">
          <span>📈 ${t('순자산 성장 추이', 'Net Worth Trajectory')}</span>
          <span>${t('월 수지', 'Last Net')}: <strong style="color:${(state.lastSettlement?.netCashFlow || 0) >= 0 ? '#34d399' : '#fb7185'}">${formatMoney(state.lastSettlement?.netCashFlow || 0, meta.lang, true)}</strong></span>
        </div>
        ${renderSparkline(state.netWorthHistory.slice(-36), '#34d399', 36)}
      </div>
    </div>
  `;
}

function renderCareerTab() {
  const nextRank = !state.isFounderQuit && state.rankLevel < 6 ? CAREER_RANKS[state.rankLevel + 1] : null;
  return `
    ${state.jobOffers ? `
      <div class="section-card" style="border-color:var(--accent-gold);">
        <div class="section-title" style="color:var(--accent-gold);">🎯 ${t('헤드헌터 이직 오퍼 도착!', 'Headhunter Offers Arrived!')}</div>
        <div class="action-grid">
          ${state.jobOffers.map((of, i) => `
            <button class="act-card" style="border-color:var(--accent-gold);" data-act="accept-offer" data-idx="${i}">
              <div class="act-name">${t(of.titleKo, of.titleEn)}</div>
              <div class="act-desc">
                ${t(`연봉 ${formatMoney(of.newSalaryMan, 'ko')} · 사이닝 +${formatMoney(of.signingBonusMan, 'ko')}`, `Pay ${formatMoney(of.newSalaryMan, 'en')} · Signing +${formatMoney(of.signingBonusMan, 'en')}`)}
                ${of.stockOptions > 0 ? `<br><strong style="color:var(--accent-violet);">+ ${t('비상장 스톡옵션 ' + of.stockOptions.toLocaleString() + '주', of.stockOptions.toLocaleString() + ' Stock Options')}</strong>` : ''}
              </div>
            </button>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div class="section-card">
      <div class="section-title">
        <span>💼 ${t('월간 커리어 행동 (AP 소모)', 'Monthly Career Actions')}</span>
        ${nextRank ? `<span style="font-size:11px;color:var(--text-dim);">${t(`다음 승진[${nextRank.titleKo}]: KPI ${nextRank.minKpi} / 스펙 ${nextRank.minSpec} / 정치 ${nextRank.minPolitics}`, `Next[${nextRank.titleEn}]: KPI ${nextRank.minKpi} / Skill ${nextRank.minSpec} / Pol ${nextRank.minPolitics}`)}</span>` : ''}
      </div>

      <div class="action-grid">
        ${CAREER_ACTIONS.map(a => {
          let effAp = a.ap;
          if (a.id === 'ACT_CRUNCH_OT' && hasRelic(state, 'REL_01_CAFFEINE_VEIN') && state.otUsedThisMonth === 0) effAp = 0;
          if (a.id === 'ACT_DEEP_WORK' && state.aiAutomationLv >= 1 && state.thisMonthActions.length === 0) effAp = Math.max(0, effAp - 1);
          const lockedPolitics = a.id === 'ACT_LINE_POLITICS' && hasRelic(state, 'REL_07_SMALLTALK_ALLERGY');
          const disabled = state.apLeft < effAp || state.cash < a.costMan || lockedPolitics ||
            (a.id === 'ACT_AI_AUTOMATE' && (state.aiAutomationLv >= 3 || state.spec < 25)) ||
            (a.id === 'ACT_HEADHUNTER' && state.headhunterCd > 0) ||
            (state.isFounderQuit && ['ACT_DEEP_WORK', 'ACT_CRUNCH_OT', 'ACT_LINE_POLITICS', 'ACT_HEADHUNTER'].includes(a.id));
          return `
            <button class="act-card" data-act="career-act" data-id="${a.id}" ${disabled ? 'disabled' : ''}>
              <div class="act-head">
                <span class="act-name">${a.icon} ${t(a.nameKo, a.nameEn)}</span>
                <span class="ap-pill ${effAp === 0 ? 'free' : ''}">${effAp === 0 ? 'FREE 0 AP' : effAp + ' AP'}${a.costMan ? ' · -' + a.costMan + '만' : ''}</span>
              </div>
              <div class="act-desc">${t(a.descKo, a.descEn)}</div>
            </button>
          `;
        }).join('')}
      </div>

      ${state.month >= 60 ? `
        <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border-px);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:11.5px;color:var(--text-dim);">${t('충분한 자산을 모았다면 지금 명예 파이어 은퇴하고 카르마를 정산할 수 있습니다.', 'Ready to FIRE? Retire early to bank Karma & unlock Endings.')}</span>
          <button class="mini-btn gold" data-act="retire-early">🏖️ ${t('지금 명예 은퇴하기', 'Retire Early (FIRE)')}</button>
        </div>
      ` : ''}
    </div>
  `;
}

function renderInvestTab() {
  const curHousing = HOUSING_TIERS[state.housingTier];
  const nextHousing = HOUSING_TIERS[state.housingTier + 1];
  return `
    <div class="section-card">
      <div class="section-title">
        <span>📊 ${t('유동 자산 포트폴리오 (AP 0 · 실시간 매매)', 'Liquid Market Portfolio (0 AP)')}</span>
        ${state.stockOptions > 0 ? `<span style="font-size:11px;color:var(--accent-violet);">🦄 SO ${state.stockOptions.toLocaleString()}주</span>` : ''}
      </div>

      ${MARKET_ASSETS.map(a => {
        const price = state.marketPrices[a.id];
        const hist = state.priceHistory[a.id];
        const prev = hist.length >= 2 ? hist[hist.length - 2] : price;
        const chgPct = ((price - prev) / prev) * 100;
        const pos = state.portfolio[a.id];
        const val = Math.round(pos.shares * price);
        const pnlPct = pos.shares > 0.001 && pos.avgCost > 0 ? (((price - pos.avgCost) / pos.avgCost) * 100).toFixed(1) : null;
        const buy10 = Math.max(100, Math.round(state.cash * 0.15));
        const buy50 = Math.max(200, Math.round(state.cash * 0.50));
        return `
          <div class="asset-row">
            <div class="asset-top">
              <div>
                <div style="font-weight:800;font-size:13px;">${t(a.nameKo, a.nameEn)}</div>
                <div style="font-size:11px;color:var(--text-dim);">
                  ${t('보유', 'Held')}: <strong style="color:#fff;">${formatMoney(val, meta.lang)}</strong>
                  ${pnlPct !== null ? `<span style="color:${Number(pnlPct) >= 0 ? '#34d399' : '#fb7185'};font-weight:800;"> (${Number(pnlPct) >= 0 ? '+' : ''}${pnlPct}%)</span>` : ''}
                  ${a.divYieldAnnual > 0 ? ` · ${t('배당', 'Div')} ${(a.divYieldAnnual*100).toFixed(1)}%` : ''}
                </div>
              </div>
              <div style="text-align:right;min-width:96px;">
                <div style="font-family:var(--font-px);font-size:13px;color:${chgPct >= 0 ? '#34d399' : '#fb7185'};">
                  ${price.toFixed(1)} (${chgPct >= 0 ? '+' : ''}${chgPct.toFixed(1)}%)
                </div>
                <div style="width:92px;margin-left:auto;">${renderSparkline(hist, chgPct >= 0 ? '#34d399' : '#fb7185', 22)}</div>
              </div>
            </div>
            <div class="asset-btns">
              <button class="mini-btn buy" data-act="buy-asset" data-id="${a.id}" data-amt="${buy10}" ${state.cash < 100 ? 'disabled' : ''}>${t('매수 ' + formatMoney(buy10, 'ko'), 'Buy ' + formatMoney(buy10, 'en'))}</button>
              <button class="mini-btn buy" data-act="buy-asset" data-id="${a.id}" data-amt="${buy50}" ${state.cash < 200 ? 'disabled' : ''}>${t('50% 매수', 'Buy 50%')}</button>
              <button class="mini-btn sell" data-act="sell-asset" data-id="${a.id}" data-frac="0.5" ${pos.shares <= 0.001 ? 'disabled' : ''}>${t('절반 매도', 'Sell 50%')}</button>
              <button class="mini-btn sell" data-act="sell-asset" data-id="${a.id}" data-frac="1" ${pos.shares <= 0.001 ? 'disabled' : ''}>${t('전량 매도', 'Sell All')}</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div class="section-card">
      <div class="section-title">
        <span>🏠 ${t('7단계 서울 부동산 사다리 & 대출 관리', '7-Tier Seoul Housing Ladder & Mortgage')}</span>
        ${state.debt > 0 ? `<button class="mini-btn gold" data-act="repay-debt">${t('대출 5,000만 상환', 'Repay Debt')}</button>` : ''}
      </div>
      <div style="font-size:12px;margin-bottom:10px;color:var(--text-dim);">
        ${t(`현재: ${curHousing.nameKo} (시가 ${formatMoney(state.ownedHomeValueMan || state.jeonseDepositMan, 'ko')} · 월 체력 ${curHousing.hpRegen >= 0 ? '+' : ''}${curHousing.hpRegen} / 멘탈 ${curHousing.mentalRegen >= 0 ? '+' : ''}${curHousing.mentalRegen})`,
            `Current: ${curHousing.nameEn} (HP ${curHousing.hpRegen}/mo, Sanity ${curHousing.mentalRegen}/mo)`)}
      </div>

      ${nextHousing ? (() => {
        const price = nextHousing.priceMan > 0 ? nextHousing.priceMan : nextHousing.depositMan;
        const ltv = Math.min(0.85, nextHousing.ltvMax + (hasRelic(state, 'REL_04_LEVERAGE_GOD') ? 0.10 : 0));
        const loan = Math.round(price * ltv);
        const equity = Math.max(0, (state.ownedHomeValueMan || 0) + (state.jeonseDepositMan || 0) - state.debt);
        const needLev = Math.max(0, price - loan - equity);
        const needCash = Math.max(0, price - equity);
        return `
          <div class="asset-row" style="border-color:var(--accent-gold);">
            <div style="font-weight:900;font-size:13.5px;color:var(--accent-gold);">⬆️ Tier ${nextHousing.tier}: ${t(nextHousing.nameKo, nextHousing.nameEn)}</div>
            <div style="font-size:11.5px;color:var(--text-dim);margin:4px 0 8px;">
              ${t(`가격/보증금 ${formatMoney(price, 'ko')} · 최대 LTV ${Math.round(ltv*100)}% (대출 ${formatMoney(loan, 'ko')}) · 매월 체력 ${nextHousing.hpRegen >= 0 ? '+' : ''}${nextHousing.hpRegen} / 멘탈 ${nextHousing.mentalRegen >= 0 ? '+' : ''}${nextHousing.mentalRegen}`,
                  `Price ${formatMoney(price, 'en')} · Max LTV ${Math.round(ltv*100)}% · Regen HP ${nextHousing.hpRegen >= 0 ? '+' : ''}${nextHousing.hpRegen} / Sanity ${nextHousing.mentalRegen >= 0 ? '+' : ''}${nextHousing.mentalRegen}`)}
            </div>
            <div class="asset-btns">
              ${ltv > 0 ? `<button class="mini-btn gold" data-act="upgrade-home" data-tier="${nextHousing.tier}" data-lev="1" ${state.cash < needLev ? 'disabled' : ''}>🏦 ${t('주담대 영끌 입성 (현금 ' + formatMoney(needLev, 'ko') + ')', 'Buy w/ Mortgage (' + formatMoney(needLev, 'en') + ')')}</button>` : ''}
              <button class="mini-btn buy" data-act="upgrade-home" data-tier="${nextHousing.tier}" data-lev="0" ${state.cash < needCash ? 'disabled' : ''}>💵 ${t('무차입 현금 입성 (' + formatMoney(needCash, 'ko') + ')', 'Buy Cash (' + formatMoney(needCash, 'en') + ')')}</button>
            </div>
          </div>
        `;
      })() : `<div style="color:var(--accent-gold);font-weight:800;">👑 ${t('최고 등급 [시그니엘 스카이 펜트하우스] 정복 완료!', 'Maximum Tier [Signiel 100F Penthouse] Conquered!')}</div>`}
    </div>
  `;
}

function renderSideTab() {
  const corpCost = Math.round((state.corpDiscountUnlocked ? 500 : 2000) * state.corpCostMult);
  return `
    <div class="section-card">
      <div class="section-title">
        <span>🚀 ${t('사이드 프로젝트 & 부업 제국 (6단계)', 'Side Hustle Empires (6 Tiers)')}</span>
        <span style="font-size:11px;color:var(--text-dim);">${t('겸업 노출도', 'HR Risk')}: ${state.sideExposure}%</span>
      </div>

      ${!state.hasCorporation ? `
        <div class="asset-row" style="border-color:var(--accent-violet);margin-bottom:10px;">
          <div style="font-weight:800;font-size:13px;color:var(--accent-violet);">🏢 ${t('1인 법인 설립 (자본금 ' + formatMoney(corpCost, 'ko') + ')', 'Form 1-Person Corp (' + formatMoney(corpCost, 'en') + ')')}</div>
          <div class="act-desc" style="margin:4px 0 8px;">${t('유물 슬롯 +2칸 확장, 건보료 폭탄 0원, 법인세 9% 절세, B2B 에이전시 해금!', '+2 Relic Slots, 9% Corporate Tax Shield, Zero NHIS Surcharge, unlocks B2B Agency!')}</div>
          <div class="asset-btns">
            <button class="mini-btn gold" data-act="form-corp" data-quit="0" ${state.cash < corpCost ? 'disabled' : ''}>${t('재직 중 법인 설립', 'Form Corp (Keep Job)')}</button>
            <button class="mini-btn buy" data-act="form-corp" data-quit="1" ${state.cash < corpCost ? 'disabled' : ''}>${t('사표 던지고 전업 대표 독립 (+1 AP!)', 'Quit & Go Full-Time CEO (+1 AP!)')}</button>
          </div>
        </div>
      ` : ''}

      <div class="action-grid">
        ${SIDE_HUSTLES.map(s => {
          const cur = state.sides[s.id];
          const cost = cur.level === 0 ? Math.max(s.unlockCash, s.investCostMan) : Math.round(s.investCostMan * Math.pow(1.48, cur.level));
          const reqAutoLv = Math.max(1, Math.ceil(s.autoLevel * state.autoThresholdMult));
          const canWork = cur.level < 10 && (!s.requiresCorp || state.hasCorporation) && state.cash >= cost && (state.apLeft + state.sideBonusApLeft) >= s.apCost && (cur.level > 0 || state.spec >= s.unlockSpec);
          const canAuto = !cur.automated && cur.level >= reqAutoLv && state.cash >= s.autoHireCostMan && (s.id !== 'SIDE_INDIE_SAAS' || state.aiAutomationLv >= 2);
          return `
            <div class="asset-row" style="margin:0;border-color:${cur.automated ? 'var(--accent-emerald)' : 'var(--border-px)'};">
              <div class="act-head">
                <span class="act-name">${s.icon} ${t(s.nameKo, s.nameEn)}</span>
                <span class="ap-pill ${cur.automated ? 'free' : ''}">${cur.automated ? '🤖 AUTO' : `Lv.${cur.level}/10`}</span>
              </div>
              <div style="font-size:11.5px;color:var(--accent-emerald);font-weight:800;margin:3px 0;">
                ${t('월 매출', 'Monthly')}: ${formatMoney(cur.monthlyRevMan, meta.lang)} ${cur.automated && s.autoUpkeepMan ? `(-${s.autoUpkeepMan}만)` : ''}
              </div>
              <div class="act-desc" style="margin-bottom:8px;">${t(s.descKo, s.descEn)}</div>
              <div class="asset-btns">
                <button class="mini-btn buy" data-act="work-side" data-id="${s.id}" ${!canWork ? 'disabled' : ''}>
                  ${cur.level === 0 ? t(`시작 (${s.apCost}AP · ${formatMoney(cost,'ko')})`, `Start (${s.apCost}AP)`) : t(`성장 Lv.${cur.level+1} (${s.apCost}AP · ${formatMoney(cost,'ko')})`, `Grow Lv.${cur.level+1} (${s.apCost}AP)`)}
                </button>
                ${!cur.automated && cur.level > 0 ? `
                  <button class="mini-btn gold" data-act="auto-side" data-id="${s.id}" ${!canAuto ? 'disabled' : ''}>
                    🤖 ${t(`자동화(Lv.${reqAutoLv}+ · ${s.autoHireCostMan}만)`, `Automate(Lv.${reqAutoLv}+)`)}
                  </button>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function renderRelicsAndLogTab() {
  const s = state.lastSettlement;
  return `
    ${s ? `
      <div class="section-card">
        <div class="section-title">
          <span>🧾 ${t(`${s.monthJustFinished}개월차 월말 정산 영수증`, `Month ${s.monthJustFinished} Settlement Ledger`)}</span>
          <span style="color:${s.netCashFlow >= 0 ? '#34d399' : '#fb7185'};font-weight:900;">${formatMoney(s.netCashFlow, meta.lang, true)}</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11.5px;">
          <div>${t('세전 급여·보너스', 'Gross Salary/Bonus')}: <strong style="color:#34d399">+${formatMoney(s.grossMonthlySalary + s.yearEndBonusMan + s.ptoCashMan + s.febTaxRefund, meta.lang)}</strong></div>
          <div>${t('부업 순수익 (x' + s.chain.finalMult + ')', 'Side Net (x' + s.chain.finalMult + ')')}: <strong style="color:#34d399">+${formatMoney(s.boostedSideNet, meta.lang)}</strong></div>
          <div>${t('배당·유물·배우자', 'Div/Relic/Spouse')}: <strong style="color:#34d399">+${formatMoney(s.divIncome + s.extraCashFromRelics + s.spouseIncomeMan, meta.lang)}</strong></div>
          <div>${t('소득세·4대보험·건보', 'Income Tax & Ins')}: <strong style="color:#fb7185">-${formatMoney(s.monthlyIncomeTax + s.monthlyNhisExtra + s.decHoldingTax, meta.lang)}</strong></div>
          <div>${t('대출 이자', 'Debt Interest')}: <strong style="color:#fb7185">-${formatMoney(s.monthlyInterest, meta.lang)}</strong></div>
          <div>${t('생활비·인플레', 'Living Cost')}: <strong style="color:#fb7185">-${formatMoney(s.livingCost, meta.lang)}</strong></div>
        </div>
      </div>
    ` : ''}

    <div class="section-card">
      <div class="section-title"><span>📜 ${t('실시간 커리어·경제 로그', 'Live Activity Log')}</span></div>
      <div class="log-feed">
        ${state.logs.length ? state.logs.map(l => `
          <div class="log-row ${l.tone}">[M${l.month}] ${t(l.ko, l.en)}</div>
        `).join('') : `<div class="log-row">${t('첫 턴을 시작하세요!', 'Start your first turn!')}</div>`}
      </div>
    </div>
  `;
}

// =========================================================================
// MODALS (STORY ARC, RELIC DRAFT, KARMA TREE, CODEX, ENDING)
// =========================================================================
function renderActiveEventModal() {
  const ev = state.activeEvent;
  if (!ev) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="border-color:var(--accent-gold);">
        <div class="event-hero">
          <div class="event-portrait">
            <img class="px-art" src="${NPC_SRC[ev.npcKey] || NPC_SRC.rookie}" alt="NPC" />
          </div>
          <div>
            <div style="font-size:11px;color:var(--accent-gold);font-weight:800;margin-bottom:3px;">
              ${ev.arcId ? `📖 ${t('연속 분기 스토리 아크', 'STORY ARC')} · Stage ${ev.stage}/4` : `⚡ ${t('돌발 직장 이벤트', 'OFFICE EVENT')}`}
            </div>
            <h2 style="margin:0 0 6px;font-size:16px;color:#fff;">${t(ev.titleKo, ev.titleEn)}</h2>
            <p style="margin:0;font-size:13px;color:#e2e8f0;line-height:1.5;">${t(ev.bodyKo, ev.bodyEn)}</p>
          </div>
        </div>

        <div>
          ${ev.choices.map((c, idx) => {
            const ok = checkChoiceReq(state, c.req);
            const reqLabels = [];
            if (c.req?.minSpec) reqLabels.push(t(`스펙 ${c.req.minSpec}+`, `Skill ${c.req.minSpec}+`));
            if (c.req?.minPolitics) reqLabels.push(t(`정치 ${c.req.minPolitics}+`, `Politics ${c.req.minPolitics}+`));
            if (c.req?.minCashMan) reqLabels.push(t(`현금 ${formatMoney(c.req.minCashMan,'ko')}+`, `Cash ${formatMoney(c.req.minCashMan,'en')}+`));
            if (c.req?.minAiLv) reqLabels.push(`AI Lv.${c.req.minAiLv}+`);
            if (c.req?.rateType) reqLabels.push(c.req.rateType);
            return `
              <button class="choice-btn" data-act="event-choice" data-idx="${idx}" ${!ok ? 'disabled' : ''}>
                <div style="font-weight:800;font-size:13px;">${idx + 1}. ${t(c.labelKo, c.labelEn)}</div>
                <div style="font-size:11px;color:var(--text-dim);display:flex;gap:8px;flex-wrap:wrap;">
                  ${reqLabels.length ? `<span style="color:${ok ? '#34d399' : '#fb7185'}">[${reqLabels.join(' · ')}]</span>` : ''}
                  ${c.nextStage ? `<span style="color:var(--accent-gold);">🪃 ${t(`${c.delayMonths || 4}개월 뒤 후속 결과`, `Boomerang in ${c.delayMonths || 4} mos`)}</span>` : ''}
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderRelicDraftModal() {
  if (!state.draftOffer) return '';
  const maxSlots = getEffectiveMaxRelicSlots(state);
  const full = state.relics.length >= maxSlots;
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="border-color:var(--accent-violet);">
        <div class="section-title" style="color:var(--accent-violet);margin-bottom:4px;">
          <span>🃏 ${t('분기 Balatro 유물 드래프트 상점!', 'Quarterly Relic Synergy Draft!')}</span>
          <span style="font-size:11px;color:var(--text-dim);">${t(`슬롯 ${state.relics.length}/${maxSlots}`, `Slots ${state.relics.length}/${maxSlots}`)}</span>
        </div>
        <p style="margin:0 0 12px;font-size:12px;color:var(--text-dim);">
          ${full ? t('슬롯이 가득 찼습니다. 유물을 선택하면 기존 슬롯과 교체할 수 있습니다.', 'Slots full — pick a card to swap with an equipped relic.') : t('시너지를 폭발시킬 유물 1장을 무료로 선택하세요!', 'Pick 1 synergy relic to supercharge your monthly multiplier chain!')}
        </p>

        <div class="draft-grid">
          ${state.draftOffer.map(rid => {
            const r = RELIC_MAP[rid];
            const rarityCls = 'rarity-' + (r.rarity.charAt(0) + r.rarity.slice(1).toLowerCase());
            return `
              <div class="draft-card ${rarityCls}" data-act="pick-draft" data-id="${rid}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span style="font-size:26px;">${r.icon}</span>
                  <span class="ap-pill">${r.rarity}</span>
                </div>
                <div style="font-weight:900;font-size:13.5px;color:#fff;">${t(r.nameKo, r.nameEn)}</div>
                <div style="font-size:11.5px;color:var(--text-dim);line-height:1.4;">${t(r.descKo, r.descEn)}</div>
              </div>
            `;
          }).join('')}
        </div>

        ${pendingDraftRelicId ? `
          <div style="margin-top:12px;padding:10px;background:#0c1324;border:1.5px solid var(--accent-gold);border-radius:8px;">
            <div style="font-size:12px;font-weight:800;color:var(--accent-gold);margin-bottom:6px;">
              ${t(`교체할 기존 유물을 클릭하세요 (새 유물: ${RELIC_MAP[pendingDraftRelicId]?.nameKo})`, `Select an equipped relic to replace:`)}
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${state.relics.map((eid, idx) => `
                <button class="mini-btn sell" data-act="swap-draft" data-idx="${idx}">${RELIC_MAP[eid]?.icon} ${t(RELIC_MAP[eid]?.nameKo, RELIC_MAP[eid]?.nameEn)}</button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div style="margin-top:12px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button class="mini-btn gold" data-act="reroll-draft" ${state.rerollsLeft <= 0 && state.cash < 300 ? 'disabled' : ''}>
            🎲 ${state.rerollsLeft > 0 ? t(`무료 리롤 (${state.rerollsLeft}회 남음)`, `Free Reroll (${state.rerollsLeft})`) : t('VIP 리롤 (-300만)', 'VIP Reroll (-300)')}
          </button>
          <button class="mini-btn" data-act="skip-draft">${t('건너뛰기 (+150만 보너스)', 'Skip (+150 Cash)')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderEndingModal() {
  if (!state || !state.ended) return '';
  const endObj = ENDINGS.find(e => e.id === state.endingId) || ENDINGS[ENDINGS.length - 1];
  const nw = calcNetWorth(state);
  const isBad = endObj.tier === 'BAD';
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="border-color:${isBad ? '#fb7185' : '#fbbf24'};">
        <div style="position:relative;border-radius:10px;overflow:hidden;margin-bottom:12px;border:2px solid var(--border-hi);">
          <img class="px-art" src="${BG_SRC[endObj.bgKey] || BG_SRC.tier1}" style="width:100%;max-height:175px;object-fit:cover;display:block;" />
          <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent,rgba(6,10,22,0.92));display:flex;align-items:flex-end;gap:12px;padding:12px;">
            <img class="px-art" src="${NPC_SRC[endObj.npcKey] || NPC_SRC.rookie}" style="width:68px;height:68px;border-radius:8px;border:2px solid var(--accent-gold);" />
            <div>
              <span class="ap-pill" style="margin-bottom:4px;display:inline-block;">${endObj.tier} ENDING</span>
              <h2 style="margin:0;font-size:18px;color:#fff;">${t(endObj.nameKo, endObj.nameEn)}</h2>
            </div>
          </div>
        </div>

        <div class="kpi-grid" style="margin-bottom:12px;">
          <div class="stat-mini"><div class="lbl">${t('최종 순자산', 'Final NW')}</div><div class="val ok">${formatMoney(nw, meta.lang)}</div></div>
          <div class="stat-mini"><div class="lbl">${t('상위 백분위', 'Rank')}</div><div class="val">${calcNationalPercentile(nw)}</div></div>
          <div class="stat-mini"><div class="lbl">${t('획득 카르마', 'Karma')}</div><div class="val" style="color:var(--accent-gold);">+${state.karmaAwarded}K</div></div>
          <div class="stat-mini"><div class="lbl">${t('엔딩 도감', 'Endings')}</div><div class="val">${meta.unlockedEndings.length}/20</div></div>
        </div>

        ${isBad && !state.timeMachineUsed && state.snapshotsRing.length > 0 ? `
          <button class="choice-btn" style="border-color:var(--accent-cyan);text-align:center;" data-act="time-machine">
            <strong style="color:var(--accent-cyan);">⏳ ${t('[회차당 1회] 6개월 전 포트폴리오로 타임머신 긴급 복구!', '[1x/Run] Emergency Time Machine — Restore 6 Months Ago!')}</strong>
          </button>
        ` : ''}

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
          <button class="btn-end-month" style="flex:1;" data-act="open-karma-after-end">✨ ${t('전생 특전 찍고 다음 회차 ▶', 'Spend Karma & New Run ▶')}</button>
          <button class="mini-btn gold" data-act="export-png">📸 ${t('결과 카드 저장', 'Save PNG Card')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderKarmaModal() {
  if (modalOverlay !== 'karma') return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="border-color:var(--accent-gold);">
        <div class="section-title" style="color:var(--accent-gold);">
          <span>✨ ${t('다회차 전생 영구 특전 트리 (12종)', 'Permanent Karma Prestige Tree (12 Perks)')}</span>
          <span style="font-family:var(--font-px);font-size:14px;">${meta.karma} KARMA</span>
        </div>
        <div class="action-grid">
          ${KARMA_PERKS.map(p => {
            const lv = perkLv(meta, p.id);
            const maxed = lv >= p.costs.length;
            const cost = maxed ? 0 : p.costs[lv];
            return `
              <button class="act-card" data-act="buy-karma" data-id="${p.id}" ${maxed || meta.karma < cost ? 'disabled' : ''}>
                <div class="act-head">
                  <span class="act-name">${t(p.nameKo, p.nameEn)}</span>
                  <span class="ap-pill ${maxed ? 'free' : ''}">${maxed ? 'MAX' : `Lv.${lv}/${p.maxLevel} · ${cost}K`}</span>
                </div>
                <div class="act-desc">${t(p.descKo, p.descEn)}</div>
              </button>
            `;
          }).join('')}
        </div>
        <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px;">
          <button class="btn-end-month" data-act="close-modal-title">${t('닫기 / 새 회차 시작', 'Close')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderCodexModal() {
  if (modalOverlay !== 'codex') return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card">
        <div class="section-title">
          <span>📖 ${t(`수집 도감 — 엔딩 ${meta.unlockedEndings.length}/20 · 업적 ${meta.unlockedAchievements.length}/${ACHIEVEMENTS.length}`, `Codex — Endings ${meta.unlockedEndings.length}/20 · Achievements ${meta.unlockedAchievements.length}/${ACHIEVEMENTS.length}`)}</span>
          <button class="mini-btn" data-act="close-modal">✕</button>
        </div>
        <div style="font-size:12px;font-weight:800;color:var(--accent-gold);margin-bottom:6px;">${t('멀티 엔딩 20종', '20 Collectible Endings')}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:14px;">
          ${ENDINGS.map(e => {
            const got = meta.unlockedEndings.includes(e.id);
            return `
              <div style="padding:7px 8px;border-radius:6px;background:${got ? '#172544' : '#0b1020'};border:1px solid ${got ? 'var(--accent-gold)' : 'var(--border-px)'};font-size:11.5px;opacity:${got ? 1 : 0.5};">
                <div style="font-weight:800;color:${got ? '#fff' : '#94a3b8'};">${got ? '🏆 ' + t(e.nameKo, e.nameEn) : '🔒 ' + e.id.slice(0, 6) + ' ???'}</div>
                <div style="font-size:10px;color:var(--text-dim);">${e.tier} · +${e.karmaBonus}K</div>
              </div>
            `;
          }).join('')}
        </div>
        <div style="font-size:12px;font-weight:800;color:var(--accent-emerald);margin-bottom:6px;">${t('업적 12종', '12 Achievements')}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          ${ACHIEVEMENTS.map(a => {
            const got = meta.unlockedAchievements.includes(a.id);
            return `<div style="padding:6px 8px;border-radius:6px;background:#0c1324;border:1px solid ${got ? 'var(--accent-emerald)' : 'var(--border-px)'};font-size:11.5px;opacity:${got ? 1 : 0.45};">${a.icon} ${t(a.nameKo, a.nameEn)}</div>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

function renderRelicInspectModal() {
  if (modalOverlay !== 'relicInspect' || !state || inspectRelicIdx < 0) return '';
  const rid = state.relics[inspectRelicIdx];
  const r = RELIC_MAP[rid];
  if (!r) return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="max-width:420px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="font-size:28px;">${r.icon}</span>
          <span class="ap-pill">${r.rarity} · ${r.tag}</span>
        </div>
        <h3 style="margin:0 0 6px;color:#fff;">${t(r.nameKo, r.nameEn)}</h3>
        <p style="margin:0 0 14px;font-size:13px;color:#cbd5e1;">${t(r.descKo, r.descEn)}</p>
        <div style="display:flex;justify-content:space-between;gap:8px;">
          <button class="mini-btn sell" data-act="sell-relic" data-idx="${inspectRelicIdx}">🗑️ ${t('유물 처분 (+150만)', 'Sell (+150)')}</button>
          <button class="mini-btn" data-act="close-modal">${t('닫기', 'Close')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderVipModal() {
  if (modalOverlay !== 'vip') return '';
  return `
    <div class="modal-backdrop">
      <div class="modal-card" style="max-width:420px;border-color:var(--accent-gold);">
        <div class="section-title" style="color:var(--accent-gold);">
          <span>👑 ${t('Executive Founder Pack VIP 코드', 'Executive Founder Pack VIP Code')}</span>
          <button class="mini-btn" data-act="close-modal">✕</button>
        </div>
        <p style="font-size:12.5px;color:#cbd5e1;margin:0 0 10px;">${t('Itch.io $1.99 서포터 팩에 동봉된 VIP 코드를 입력하면 +300 카르마와 골드 시그니엘 프레임이 영구 적용됩니다.', 'Enter the VIP code included in the $1.99 Itch.io Supporter Pack to permanently unlock +300 Karma and the Golden Signiel frame.')}</p>
        <input id="vip-code-input" type="text" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SIGNIEL2027" aria-label="VIP Code" style="width:100%;padding:11px 12px;border-radius:8px;border:1px solid var(--accent-gold);background:#0b1020;color:#fff;font-family:var(--font-px);font-size:18px;letter-spacing:2px;text-transform:uppercase;outline:none;box-sizing:border-box;" />
        <div style="margin-top:12px;display:flex;justify-content:flex-end;gap:8px;">
          <button class="mini-btn" data-act="close-modal">${t('취소', 'Cancel')}</button>
          <button class="mini-btn gold" data-act="submit-vip">${t('코드 등록', 'Redeem Code')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderPlayScreen() {
  const tabBody = activeTab === 'career' ? renderCareerTab()
    : activeTab === 'invest' ? renderInvestTab()
    : activeTab === 'side' ? renderSideTab()
    : renderRelicsAndLogTab();

  const totalAp = state.apMax;
  return `
    <div class="play-layout">
      <div class="left-column">
        ${renderVisualStage()}
        ${renderStatsAndRelics()}
      </div>
      <div class="right-column">
        <div class="tabs-bar">
          <button class="tab-btn ${activeTab === 'career' ? 'active' : ''}" data-act="tab" data-tab="career"><span>💼</span><span>${t('커리어', 'Career')}</span></button>
          <button class="tab-btn ${activeTab === 'invest' ? 'active' : ''}" data-act="tab" data-tab="invest"><span>📈</span><span>${t('투자·집', 'Invest')}</span></button>
          <button class="tab-btn ${activeTab === 'side' ? 'active' : ''}" data-act="tab" data-tab="side"><span>🚀</span><span>${t('부업제국', 'Empires')}</span></button>
          <button class="tab-btn ${activeTab === 'relics' ? 'active' : ''}" data-act="tab" data-tab="relics"><span>🧾</span><span>${t('정산·로그', 'Ledger')}</span></button>
        </div>
        ${tabBody}
      </div>
    </div>

    <div class="turn-bar">
      <div class="turn-bar-inner">
        <div class="ap-dots">
          <span>AP</span>
          ${Array.from({ length: totalAp }).map((_, i) => `<span class="ap-pip ${i < state.apLeft ? 'filled' : ''}"></span>`).join('')}
          ${state.sideBonusApLeft > 0 ? `<span class="ap-pill free">+${state.sideBonusApLeft} 부업</span>` : ''}
        </div>
        <div class="turn-cta-group">
          <button class="btn-routine" data-act="repeat-routine" ${state.lastMonthRoutine.length === 0 || state.apLeft === 0 ? 'disabled' : ''}>
            ⚡ ${t('루틴 반복', 'Repeat')}
          </button>
          <button class="btn-end-month" data-act="end-month">
            ${t('월말 정산 ▶', 'End Month ▶')}
          </button>
        </div>
      </div>
    </div>

    ${renderActiveEventModal()}
    ${!state.activeEvent ? renderRelicDraftModal() : ''}
    ${renderEndingModal()}
  `;
}

function render() {
  $root.innerHTML = `
    ${renderTopBar()}
    ${screen === 'title' ? renderTitleScreen() : renderPlayScreen()}
    ${renderKarmaModal()}
    ${renderCodexModal()}
    ${renderRelicInspectModal()}
    ${renderVipModal()}
    ${toastMsg ? `<div class="toast-bar">${toastMsg}</div>` : ''}
  `;
}

// =========================================================================
// UNIFIED EVENT DELEGATION
// =========================================================================
$root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;

  if (act === 'toggle-lang') {
    meta.lang = meta.lang === 'ko' ? 'en' : 'ko';
    saveMeta(meta);
    sfx.click();
    render();
  } else if (act === 'toggle-mute') {
    sfx.toggleMute();
    if (sfx.muted) bgmActive = false;
    render();
  } else if (act === 'toggle-bgm') {
    bgmActive = sfx.toggleBgm();
    render();
  } else if (act === 'go-title') {
    sfx.tab();
    if (state && !state.ended) saveRun(state);
    screen = 'title';
    modalOverlay = null;
    render();
  } else if (act === 'toggle-hard') {
    hardModeToggle = !hardModeToggle;
    sfx.click();
    render();
  } else if (act === 'start-origin') {
    sfx.levelUp();
    state = createNewRun(el.dataset.id, meta, { hardMode: hardModeToggle });
    saveRun(state);
    screen = 'play';
    activeTab = 'career';
    render();
  } else if (act === 'resume-run') {
    const saved = loadRun();
    if (saved) {
      state = saved;
      screen = 'play';
      sfx.tab();
      render();
    }
  } else if (act === 'discard-run') {
    clearSavedRun();
    sfx.loss();
    render();
  } else if (act === 'tab') {
    activeTab = el.dataset.tab;
    sfx.tab();
    render();
  } else if (act === 'cycle-speed') {
    state.settleSpeed = state.settleSpeed === 1 ? 2 : (state.settleSpeed === 2 ? 0 : 1);
    sfx.click();
    render();
  } else if (act === 'career-act') {
    const r = performCareerAction(state, el.dataset.id);
    if (r.ok) {
      sfx.click();
      saveRun(state);
      showToast(r.toastKo, r.toastEn);
    } else if (r.reasonKo) {
      sfx.loss();
      showToast(r.reasonKo, r.reasonEn);
    }
  } else if (act === 'accept-offer') {
    const r = acceptJobOffer(state, Number(el.dataset.idx));
    if (r.ok) { sfx.levelUp(); saveRun(state); render(); }
  } else if (act === 'buy-asset') {
    const r = buyMarketAsset(state, el.dataset.id, Number(el.dataset.amt));
    if (r.ok) { sfx.coin(false); saveRun(state); render(); }
  } else if (act === 'sell-asset') {
    const r = sellMarketAsset(state, el.dataset.id, Number(el.dataset.frac));
    if (r.ok) {
      r.profit >= 0 ? sfx.coin(true) : sfx.loss();
      saveRun(state);
      showToast(`매도 완료! 실현손익 ${formatMoney(r.profit, 'ko', true)}`, `Sold! PnL ${formatMoney(r.profit, 'en', true)}`);
    }
  } else if (act === 'upgrade-home') {
    const r = upgradeHousing(state, Number(el.dataset.tier), el.dataset.lev === '1');
    if (r.ok) { sfx.levelUp(); triggerStageShake(); saveRun(state); render(); }
    else if (r.reasonKo) { sfx.loss(); showToast(r.reasonKo, r.reasonEn); }
  } else if (act === 'repay-debt') {
    const r = repayDebt(state, 5000);
    if (r.ok) { sfx.coin(false); saveRun(state); showToast(`대출 ${formatMoney(r.paid,'ko')} 상환!`, `Repaid ${formatMoney(r.paid,'en')} debt!`); }
  } else if (act === 'work-side') {
    const r = workSideHustle(state, el.dataset.id);
    if (r.ok) { sfx.click(); saveRun(state); render(); }
    else if (r.reasonKo) { sfx.loss(); showToast(r.reasonKo, r.reasonEn); }
  } else if (act === 'auto-side') {
    const r = automateSideHustle(state, el.dataset.id);
    if (r.ok) { sfx.levelUp(); saveRun(state); render(); }
    else if (r.reasonKo) { sfx.loss(); showToast(r.reasonKo, r.reasonEn); }
  } else if (act === 'form-corp') {
    const r = incorporateCompany(state, el.dataset.quit === '1');
    if (r.ok) { sfx.levelUp(); saveRun(state); render(); }
    else if (r.reasonKo) { sfx.loss(); showToast(r.reasonKo, r.reasonEn); }
  } else if (act === 'repeat-routine') {
    const r = repeatLastRoutine(state);
    if (r.ok) {
      sfx.comboTrigger(2);
      saveRun(state);
      showToast(r.stoppedWarning ? r.reasonKo : `⚡ 지난달 루틴 ${r.executed}개 일괄 실행!`, r.stoppedWarning ? r.reasonEn : `⚡ Repeated ${r.executed} actions!`);
    } else if (r.reasonKo) {
      sfx.loss();
      showToast(r.reasonKo, r.reasonEn);
    }
  } else if (act === 'end-month') {
    runAnimatedEndMonth();
  } else if (act === 'event-choice') {
    const r = resolveEventChoice(state, meta, Number(el.dataset.idx));
    if (r.ok) {
      if (r.instantMultPreview) {
        sfx.comboTrigger(3);
        spawnFloat(`x${r.instantMultPreview}!`, 'good');
        triggerStageShake();
      } else {
        sfx.click();
      }
      if (!state.ended) saveRun(state);
      render();
    }
  } else if (act === 'pick-draft') {
    const rid = el.dataset.id;
    const maxSlots = getEffectiveMaxRelicSlots(state);
    if (state.relics.length >= maxSlots) {
      pendingDraftRelicId = rid;
      sfx.click();
      render();
    } else {
      const r = pickRelicFromDraft(state, rid);
      if (r.ok) { pendingDraftRelicId = null; sfx.levelUp(); saveRun(state); render(); }
    }
  } else if (act === 'swap-draft') {
    if (pendingDraftRelicId) {
      const r = pickRelicFromDraft(state, pendingDraftRelicId, Number(el.dataset.idx));
      if (r.ok) { pendingDraftRelicId = null; sfx.levelUp(); saveRun(state); render(); }
    }
  } else if (act === 'reroll-draft') {
    if (state.rerollsLeft > 0) {
      state.rerollsLeft--;
      state.draftOffer = rollRelicDraft(state, true);
      pendingDraftRelicId = null;
      sfx.tab();
      render();
    } else if (state.cash >= 300) {
      state.cash -= 300;
      state.draftOffer = rollRelicDraft(state, true);
      pendingDraftRelicId = null;
      sfx.tab();
      render();
    }
  } else if (act === 'skip-draft') {
    state.draftOffer = null;
    pendingDraftRelicId = null;
    state.cash += 150;
    sfx.coin(false);
    saveRun(state);
    render();
  } else if (act === 'inspect-relic') {
    inspectRelicIdx = Number(el.dataset.idx);
    modalOverlay = 'relicInspect';
    sfx.click();
    render();
  } else if (act === 'sell-relic') {
    sellRelic(state, Number(el.dataset.idx));
    modalOverlay = null;
    inspectRelicIdx = -1;
    sfx.coin(false);
    saveRun(state);
    render();
  } else if (act === 'retire-early') {
    finalizeRun(state, meta, null);
    sfx.ending(true);
    render();
  } else if (act === 'time-machine') {
    if (useTimeMachineRescue(state).ok) {
      sfx.levelUp();
      saveRun(state);
      render();
    }
  } else if (act === 'export-png') {
    exportResultCardPng();
  } else if (act === 'open-karma' || act === 'open-karma-after-end') {
    if (act === 'open-karma-after-end') screen = 'title';
    modalOverlay = 'karma';
    sfx.tab();
    render();
  } else if (act === 'open-codex') {
    modalOverlay = 'codex';
    sfx.tab();
    render();
  } else if (act === 'buy-karma') {
    const r = buyKarmaPerk(meta, el.dataset.id);
    if (r.ok) { sfx.levelUp(); render(); }
  } else if (act === 'redeem-vip') {
    modalOverlay = 'vip';
    sfx.tab();
    render();
    const inp = document.getElementById('vip-code-input');
    if (inp) inp.focus();
  } else if (act === 'submit-vip') {
    const code = (document.getElementById('vip-code-input')?.value || '').trim().toUpperCase();
    modalOverlay = null;
    if (code === 'SIGNIEL2027' || code === 'FOUNDER2027' || code === 'EXECUTIVE2027') {
      if (!meta.vipFounder) {
        meta.vipFounder = true;
        meta.karma = (meta.karma || 0) + 300;
        saveMeta(meta);
        sfx.levelUp();
        showToast('👑 시그니엘 VIP Founder 해금! +300 카르마 & 골드 프레임이 적용되었습니다!', '👑 Signiel VIP Founder Unlocked! +300 Karma & Gold Executive Frame active!');
      } else {
        showToast('이미 VIP Founder 특전이 활성화되어 있습니다.', 'VIP Founder perks are already active.');
      }
    } else if (!code) {
      showToast('VIP 코드를 입력해 주세요. Itch.io Executive Founder Pack($1.99)에 동봉되어 있습니다.', 'Please enter your VIP code. It is included in the $1.99 Executive Founder Pack on Itch.io.');
    } else {
      sfx.loss();
      showToast('유효하지 않은 코드입니다. Itch.io Executive Founder Pack($1.99)에서 확인하세요.', 'Invalid code. Check the $1.99 Executive Founder Pack on Itch.io.');
    }
  } else if (act === 'close-modal' || act === 'close-modal-title') {
    modalOverlay = null;
    sfx.click();
    render();
  }
});

$root.addEventListener('keydown', (e) => {
  if (e.target && e.target.id === 'vip-code-input' && e.key === 'Enter') {
    e.preventDefault();
    const btn = $root.querySelector('[data-act="submit-vip"]');
    if (btn) btn.click();
  }
});

// Platform hooks (used by ONE store H5 SDK wrapper and other WebView hosts).
// Safe no-ops when the game runs standalone in a normal browser.
window.KOffice = {
  pause() { try { if (sfx.ctx && sfx.ctx.state === 'running') sfx.ctx.suspend(); } catch {} },
  resume() { try { if (sfx.ctx && sfx.ctx.state === 'suspended') sfx.ctx.resume(); } catch {} },
  saveNow() {
    try { if (state && !state.ended) saveRun(state); saveMeta(meta); } catch {}
  },
  handleBack() {
    if (modalOverlay) {
      modalOverlay = null;
      try { sfx.click(); } catch {}
      render();
      return true;
    }
    return false;
  }
};

// Boot!
render();
