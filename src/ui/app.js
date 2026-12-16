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
let speech = null;          // stage speech bubble override { ko, en, mood }
let flashStats = {};        // stat keys to flash on next render + timestamp
let autoMonthPref = (() => {
  try { const v = localStorage.getItem('koffice_auto_month'); return v === null ? null : v === '1'; } catch { return null; }
})();
let autoMonthTimer = null;
let autoPending = false;

const $root = document.getElementById('app');

// =========================================================================
// v4 UI COPY (warm editorial paper · plain Korean · zero OS emoji)
// =========================================================================
const ACTION_ORDER = ['ACT_DEEP_WORK', 'ACT_CRUNCH_OT', 'ACT_THERAPY_LEAVE', 'ACT_LINE_POLITICS', 'ACT_AI_AUTOMATE', 'ACT_HEADHUNTER'];
const ACTION_UI = {
  ACT_DEEP_WORK: {
    tone: 'cyan',
    ko: {
      name: '집중해서 일하기', sub: '가장 안전한 승진 기본기',
      deltas: [['실적 +14', 'pos'], ['실력 +3', 'pos'], ['체력 -9', 'neg']]
    },
    en: {
      name: 'Focus & Work', sub: 'The safe promotion builder',
      deltas: [['KPI +14', 'pos'], ['Skill +3', 'pos'], ['HP -9', 'neg']]
    },
    reactionKo: ['집중 끝. 실적이 쑥 올랐다.', '오늘 일이 술술 풀린다.', '딥워크 성공. 승진에 한 걸음.'],
    reactionEn: ['Deep focus done. KPI up.', 'Crushed it today.', 'Deep work complete — one step closer.']
  },
  ACT_CRUNCH_OT: {
    tone: 'rose',
    ko: {
      name: '야근하고 수당 받기', sub: '실적은 오르지만 몸이 갈립니다',
      deltas: [['실적 +22', 'pos'], ['수당 즉시', 'pos'], ['체력 -20', 'neg'], ['멘탈 -13', 'neg']]
    },
    en: {
      name: 'Overtime Grind', sub: 'Big KPI, instant OT pay, heavy drain',
      deltas: [['KPI +22', 'pos'], ['Instant OT pay', 'pos'], ['HP -20', 'neg'], ['Mental -13', 'neg']]
    },
    reactionKo: ['야근 완료. 통장은 웃고 몸은 운다.', '수당은 들어왔다. 눈이 침침하다.'],
    reactionEn: ['Overtime done. Paid, but drained.', 'Money in, HP out.']
  },
  ACT_THERAPY_LEAVE: {
    tone: 'cyan',
    ko: {
      name: '연차 쓰고 푹 쉬기', sub: '체력과 멘탈을 한 번에 회복',
      deltas: [['체력 +28', 'pos'], ['멘탈 +30', 'pos'], ['번아웃 해제', 'neu']]
    },
    en: {
      name: 'Take PTO & Rest', sub: 'Recover HP and sanity, clear burnout',
      deltas: [['HP +28', 'pos'], ['Mental +30', 'pos'], ['Clears burnout', 'neu']]
    },
    reactionKo: ['아아, 연차 최고. 체력 회복 완료.', '오늘은 아무 생각 안 해도 된다.'],
    reactionEn: ['PTO is the best day ever.', 'Recharged to the max.']
  },
  ACT_LINE_POLITICS: {
    tone: 'gold',
    ko: {
      name: '회식으로 라인 타기', sub: '상사에게 찍히는 처세술',
      deltas: [['처세 +14', 'pos'], ['상사 호감 +18', 'pos'], ['멘탈 -7', 'neg'], ['-15만', 'neg']]
    },
    en: {
      name: 'Team Dinner', sub: 'Win over the boss with BBQ and drinks',
      deltas: [['Politics +14', 'pos'], ['Boss favor +18', 'pos'], ['Mental -7', 'neg'], ['-150K', 'neg']]
    },
    reactionKo: ['한 잔 하니 상사가 형님이 된다.', '회식 테이블 분위기 장악 완료.'],
    reactionEn: ['One drink and the boss loves you.', 'Table conquered.']
  },
  ACT_AI_AUTOMATE: {
    tone: 'violet',
    ko: {
      name: 'AI 비서 만들기', sub: '한 번 만들면 일이 빨라집니다',
      deltas: [['본업·부업 효율 +25%', 'pos'], ['최대 3단계', 'neu'], ['실력 25 필요', 'neu']]
    },
    en: {
      name: 'AI Assistant', sub: 'Permanent work and side efficiency',
      deltas: [['Work & side +25%', 'pos'], ['Up to Lv.3', 'neu'], ['Needs Skill 25', 'neu']]
    },
    reactionKo: ['AI 비서 합류. 이제 일이 두 배 빨라진다.', '자동화 성공. 야근이 줄어들지도.'],
    reactionEn: ['AI assistant online.', 'Automation success.']
  },
  ACT_HEADHUNTER: {
    tone: 'emerald',
    ko: {
      name: '이직 면접 보기', sub: '연봉 점프 오퍼 2장을 뽑습니다',
      deltas: [['연봉 +8~32%', 'pos'], ['스톡옵션 오퍼', 'neu'], ['쿨타임 6개월', 'neu']]
    },
    en: {
      name: 'Job Interview', sub: 'Draw 2 job offers with a pay jump',
      deltas: [['Pay +8–32%', 'pos'], ['Stock options', 'neu'], ['6-mo cooldown', 'neu']]
    },
    reactionKo: ['헤드헌터 전화가 왔다. 오퍼를 확인해 보자.', '이직 오퍼 2장 도착. 판을 바꿀 기회.'],
    reactionEn: ['Headhunter called. Two offers in.', 'Two offers arrived.']
  }
};

const SPEECH_TIPS = [
  { ko: '회식은 처세, 야근은 실적. 둘 다 과하면 몸이 먼저 운다.', en: 'Dinner builds politics, overtime builds KPI. Too much of either breaks you.' },
  { ko: '2개월차부터 주식과 부동산이 열린다. 조금만 버텨봐.', en: 'Stocks and real estate unlock in Month 2.' },
  { ko: '월급날이 제일 설레지. 통장에 숫자가 찍히는 순간.', en: 'Payday hits different.' },
  { ko: '체력이 0에 가까워지면 크게 무너진다. 연차를 챙겨.', en: 'Let HP hit zero and you collapse. Take your PTO.' },
  { ko: '비법 카드가 겹치면 배수가 터진다.', en: 'Stack relics and the multiplier explodes.' },
  { ko: '고시원에서 시그니엘까지 10년. 아직 갈 길이 멀다.', en: 'Goshiwon to Signiel in ten years. Long way to go.' }
];

const TAB_DEFS = [
  { id: 'career', ko: '회사생활', en: 'Career', unlockMonth: 1 },
  { id: 'invest', ko: '재테크·집', en: 'Assets & Home', unlockMonth: 2 },
  { id: 'side', ko: '부업', en: 'Side', unlockMonth: 3 },
  { id: 'relics', ko: '정산기록', en: 'Receipts', unlockMonth: 2 }
];

const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}\u{200D}]/gu;

function t(ko, en) {
  return meta.lang === 'en' ? en : ko;
}

function plain(str) {
  return String(str == null ? '' : str).replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();
}

function splitOriginTitle(rawTitle) {
  const m = String(rawTitle || '').match(/^(.+?)\s*\((.+)\)\s*$/);
  return m ? { main: m[1].trim(), role: m[2].trim() } : { main: rawTitle, role: '' };
}

function deltaSpans(items) {
  return (items || []).map((d, i) => `${i ? '<span class="v4-dotsep">·</span>' : ''}<span class="v4-delta-${d[1] || 'neu'}">${d[0]}</span>`).join('');
}

// Store builds (e.g. ONE store) hide external DLC/store links to keep store review clean.
function isOneStorePlatform() {
  return typeof window !== 'undefined' && window.__KOFFICE_PLATFORM__ === 'onestore';
}

// ---------- v4 flow & game-feel helpers ----------
function rndPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function isAutoMonthOn() {
  if (autoMonthPref !== null) return autoMonthPref;
  return true;
}

function cancelAutoMonth(silent = false) {
  if (autoMonthTimer) { clearTimeout(autoMonthTimer); autoMonthTimer = null; }
  if (autoPending) {
    autoPending = false;
    if (!silent) render();
  }
}

function scheduleAutoMonth() {
  if (!state || state.ended || state.activeEvent || state.draftOffer || modalOverlay) return false;
  if (screen !== 'play' || state.apLeft > 0 || !isAutoMonthOn()) return false;
  if (autoMonthTimer) clearTimeout(autoMonthTimer);
  autoPending = true;
  render();
  autoMonthTimer = setTimeout(() => {
    autoMonthTimer = null;
    if (!autoPending) return;
    autoPending = false;
    if (state && !state.ended && !state.activeEvent && !state.draftOffer && state.apLeft <= 0 && isAutoMonthOn() && screen === 'play' && !modalOverlay) {
      runAnimatedEndMonth();
    } else {
      render();
    }
  }, 900);
  return true;
}

function setSpeech(ko, en, mood = '') {
  speech = { ko: plain(ko), en: plain(en), mood };
}

function spawnFloat(text, tone = '') {
  if (!text) return;
  spawnFloats([{ text, tone }]);
}

let floatClearTimer = null;
function spawnFloats(items) {
  if (!items || !items.length) return;
  floatPops = items.slice(0, 4).map((it, i) => ({
    id: Date.now() + Math.random() + i,
    text: plain(it.text),
    tone: it.tone || ''
  }));
  render();
  if (floatClearTimer) clearTimeout(floatClearTimer);
  floatClearTimer = setTimeout(() => {
    floatClearTimer = null;
    floatPops = [];
    render();
  }, 1500);
}

function snapshotStats() {
  return { cash: state.cash, hp: state.hp, mental: state.mental, kpi: state.kpi, spec: state.spec, politics: state.politics, ptoDays: state.ptoDays };
}

function applyActionFeedback(before, opts = {}) {
  const pops = [];
  const add = (key, ko, en, good) => {
    const d = state[key] - before[key];
    if (Math.abs(d) >= 0.5) {
      const val = (d > 0 ? '+' : '') + (Math.round(d * 10) / 10);
      pops.push({ text: `${t(ko, en)} ${val}`, tone: good ? 'good' : 'bad' });
      flashStats[key] = good ? 'up' : 'down';
    }
  };
  add('kpi', '실적', 'KPI', true);
  add('spec', '실력', 'Skill', true);
  add('politics', '처세', 'Politics', true);
  add('hp', '체력', 'HP', false);
  add('mental', '멘탈', 'Mental', false);
  add('ptoDays', '연차', 'PTO', false);
  const cashDelta = state.cash - before.cash;
  if (Math.abs(cashDelta) >= 1) {
    pops.push({ text: `${t('현금', 'Cash')} ${formatMoney(cashDelta, meta.lang, true)}`, tone: cashDelta > 0 ? 'good' : 'bad' });
    flashStats.cash = cashDelta > 0 ? 'up' : 'down';
  }
  if (opts.extra) pops.push(...opts.extra);
  flashStats._t = Date.now();
  if (pops.length) spawnFloats(pops);
  setTimeout(() => { if (flashStats._t && Date.now() - flashStats._t >= 650) { flashStats = {}; } }, 780);
}

function statFlashClass(key) {
  if (!flashStats[key]) return '';
  if (flashStats._t && Date.now() - flashStats._t > 800) return '';
  return flashStats[key] === 'up' ? 'flash-up' : 'flash-down';
}

function spawnBurst(x, y, tone = 'cyan') {
  if (typeof document === 'undefined' || x == null || y == null) return;
  const colors = { cyan: '#161615', good: '#0F8A5F', gold: '#D9480F', bad: '#C92A2A', violet: '#0F8A5F' };
  const color = colors[tone] || colors.cyan;
  for (let i = 0; i < 8; i++) {
    const dot = document.createElement('span');
    dot.className = 'burst-dot';
    const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.6;
    const dist = 30 + Math.random() * 42;
    dot.style.left = x + 'px';
    dot.style.top = y + 'px';
    dot.style.background = color;
    dot.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    dot.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 640);
  }
}

function tabUnlocked(id) {
  const def = TAB_DEFS.find(x => x.id === id);
  if (!def || !state) return id === 'career';
  return state.month >= def.unlockMonth;
}

function getStageSpeech() {
  if (speech) return speech;
  if (!state) return { ko: '', en: '', mood: '' };
  if (state.dangerState) return { ko: '번아웃 직전이다. 이번 달엔 꼭 연차를 써야 해.', en: 'Close to burnout. Take PTO this month.', mood: 'bad' };
  if (state.hp <= 30) return { ko: '체력이 바닥이다. 좀 쉬어야 해.', en: 'HP is bottoming out. I need rest.', mood: 'bad' };
  if (state.mental <= 30) return { ko: '멘탈이 흔들린다. 회식은 무리야.', en: 'Sanity is fraying. Skip the dinner.', mood: 'bad' };
  if (state.jobOffers) return { ko: '이직 오퍼가 도착했다. 회사생활 탭에서 골라봐.', en: 'Job offers arrived. Pick one in the Career tab.', mood: 'gold' };
  if (state.month === 1 && (state.thisMonthActions || []).length === 0) return { ko: '아래 카드 중 하나를 눌러 첫 달을 시작해 보자.', en: 'Tap a card below to start your first month.', mood: '' };
  const tip = SPEECH_TIPS[(state.month + (state.thisMonthActions || []).length) % SPEECH_TIPS.length];
  return { ko: tip.ko, en: tip.en, mood: '' };
}

function choiceEffectChips(c) {
  const e = c.effects || {};
  const out = [];
  const num = (key, ko, en, goodWhenPositive = true) => {
    const v = e[key];
    if (typeof v === 'number' && v !== 0) {
      const val = (v > 0 ? '+' : '') + v;
      out.push({ text: `${t(ko, en)} ${val}`, tone: (v > 0) === goodWhenPositive ? 'pos' : 'neg' });
    }
  };
  num('kpi', '실적', 'KPI');
  num('spec', '실력', 'Skill');
  num('politics', '처세', 'Politics');
  num('hp', '체력', 'HP');
  num('mental', '멘탈', 'Mental');
  if (typeof e.cashMan === 'number' && e.cashMan !== 0) out.push({ text: `${t('현금', 'Cash')} ${formatMoney(e.cashMan, meta.lang, true)}`, tone: e.cashMan > 0 ? 'pos' : 'neg' });
  if (typeof e.salaryMult === 'number') out.push({ text: t(`연봉 x${e.salaryMult}`, `Pay x${e.salaryMult}`), tone: 'acc' });
  if (typeof e.stockOptions === 'number' && e.stockOptions > 0) out.push({ text: t(`스톡옵션 ${e.stockOptions.toLocaleString()}주`, `${e.stockOptions.toLocaleString()} stock options`), tone: 'acc' });
  if (e.instantMultPreview) out.push({ text: t(`이번 달 배수 x${e.instantMultPreview}`, `This month x${e.instantMultPreview}`), tone: 'acc' });
  if (e.unlockTickerTutorial) out.push({ text: t('주식창 해금', 'Stock market unlocked'), tone: 'pos' });
  if (e.rateType) out.push({ text: e.rateType === 'FIXED' ? t('고정금리 전환', 'Switch to fixed rate') : t('변동금리', 'Floating rate'), tone: 'neu' });
  if (e.grantRelicId) out.push({ text: t('비법 카드 획득', 'Secret relic gained'), tone: 'acc' });
  if (e.propertyEquityGainMan) out.push({ text: t(`집값 +${formatMoney(e.propertyEquityGainMan, 'ko')}`, `Home value +${formatMoney(e.propertyEquityGainMan, 'en')}`), tone: 'pos' });
  if (e.quitDayJobToFounder) out.push({ text: t('사표 내고 대표 독립', 'Quit job, become CEO'), tone: 'acc' });
  if (e.isMarried) out.push({ text: t('결혼', 'Married'), tone: 'acc' });
  if (e.hasChild) out.push({ text: t('자녀 계획', 'Planning a child'), tone: 'acc' });
  if (e.spouseIncomeMan) out.push({ text: t('배우자 수입 발생', 'Spouse income added'), tone: 'pos' });
  return { chips: out, en: meta.lang === 'en' };
}

function showToast(ko, en) {
  toastMsg = plain(t(ko, en));
  render();
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastMsg = null; render(); }, 2800);
}

function triggerStageShake() {
  stageShaking = true;
  render();
  setTimeout(() => { stageShaking = false; render(); }, 180);
}

// Crisp inline SVG Sparkline generator
function renderSparkline(values, color = '#161615', h = 34) {
  if (!values || values.length < 2) {
    return `<svg viewBox="0 0 200 ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px;display:block"><line x1="0" y1="${h / 2}" x2="200" y2="${h / 2}" stroke="${color}" stroke-opacity="0.28" stroke-width="2"/></svg>`;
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
  cancelAutoMonth(true);
  speech = null;
  flashStats = {};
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
      spawnFloat(plain(tr.badge), '');
      triggerStageShake();
      render();
      await new Promise(r => setTimeout(r, stepMs));
    }
    animFiringRelicId = null;
    if (s.chain.finalMult > 1.05) {
      spawnFloat(`${t('배수', 'Mult')} x${s.chain.finalMult.toFixed(2)}`, 'good');
      await new Promise(r => setTimeout(r, stepMs));
    }
  } else {
    if (s.netCashFlow >= 0) sfx.coin(s.netCashFlow >= 800);
    else sfx.loss();
    spawnFloat(`${t('정산', 'Settled')} ${formatMoney(s.netCashFlow, meta.lang, true)}`, s.netCashFlow >= 0 ? 'good' : 'bad');
  }

  if (state.activeEvent) sfx.alert();
  else if (state.draftOffer) sfx.levelUp();
  else if (state.ended) {
    const isBad = /^END_0[1-5]_/.test(state.endingId || '');
    sfx.ending(!isBad);
  }
  if (!state.activeEvent && !state.draftOffer && !state.ended) {
    setSpeech(`월급날. ${s.monthJustFinished}개월차 정산 완료 (${formatMoney(s.netCashFlow, meta.lang, true)})`, `Payday. Month ${s.monthJustFinished} settled (${formatMoney(s.netCashFlow, meta.lang, true)})`, 'gold');
  }
  render();
}

// =========================================================================
// SHAREABLE RESULT CARD PNG EXPORTER (paper editorial style)
// =========================================================================
function exportResultCardPng() {
  if (!state) return;
  const c = document.createElement('canvas');
  c.width = 900; c.height = 1120;
  const ctx = c.getContext('2d');
  const bg = '#F5F4EF', ink = '#161615', muted = '#6B6A65', line = '#E2E0D8', accent = '#D9480F', jade = '#0F8A5F';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 1120);

  const endObj = ENDINGS.find(e => e.id === state.endingId) || ENDINGS[ENDINGS.length - 1];
  const nw = calcNetWorth(state);
  const pct = calcNationalPercentile(nw);
  const housing = HOUSING_TIERS[state.housingTier] || HOUSING_TIERS[0];

  ctx.fillStyle = muted;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('2,000만 분의 1  ·  대한민국 직장인 생존기', 56, 74);

  ctx.fillStyle = ink;
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(t(endObj.nameKo, endObj.nameEn), 56, 152);

  ctx.fillStyle = accent;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`${endObj.tier} ENDING`, 56, 190);

  // Net worth panel
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(56, 226, 788, 216, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText(t('최종 순자산 (대한민국 상위 ' + pct + ')', 'FINAL NET WORTH (Top ' + pct + ')'), 86, 280);
  ctx.fillStyle = ink;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(formatMoney(nw, meta.lang), 86, 362);
  ctx.fillStyle = muted;
  ctx.font = '22px sans-serif';
  ctx.fillText(`${t('최종 주거', 'Home')}: ${t(housing.nameKo, housing.nameEn)}  ·  ${t('생존', 'Survived')}: ${state.month - 1}${t('개월', ' mo')}`, 86, 408);

  const relicNames = state.relics.map(id => t(RELIC_MAP[id]?.nameKo, RELIC_MAP[id]?.nameEn)).filter(Boolean);
  const relicStr = relicNames.length ? `${relicNames.slice(0, 2).join(' · ')}${relicNames.length > 2 ? ` ${t('외', '+')}${relicNames.length - 2}${t('개', '')}` : ''}` : '-';
  const rows = [
    [t('최고 순자산', 'Peak Net Worth'), formatMoney(state.peakNetWorth, meta.lang)],
    [t('완주 스토리 아크', 'Story Arcs Completed'), `${state.completedArcs.length} / 6`],
    [t('장착 비법 카드', 'Equipped Relics'), relicStr],
    [t('획득 전생 카르마', 'Karma Earned'), `+${state.karmaAwarded} K`],
    [t('수집 엔딩 도감', 'Endings Unlocked'), `${meta.unlockedEndings.length} / ${ENDINGS.length}`]
  ];
  let y = 470;
  for (const [k, v] of rows) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(56, y, 788, 76, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = muted;
    ctx.font = 'bold 23px sans-serif';
    ctx.fillText(k, 82, y + 47);
    ctx.fillStyle = ink;
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(String(v), 816, y + 47);
    ctx.textAlign = 'left';
    y += 90;
  }

  ctx.fillStyle = muted;
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('somsomgeim.github.io/k-office-survival', 56, 1058);

  const a = document.createElement('a');
  a.download = `k-office-survival-${state.endingId || 'result'}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
  sfx.coin(true);
  showToast('결과 카드 PNG를 저장했습니다. 카톡이나 SNS에 공유해 보세요.', 'Result card PNG downloaded. Share it on socials.');
}

// =========================================================================
// RENDERERS — v4 editorial shell
// =========================================================================
function renderTopBar() {
  if (screen === 'title') {
    return `
      <header class="v4-topbar">
        <div class="v4-brand">
          <span class="v4-brand-title">${t('2,000만 분의 1', '1 in 20 Million')}</span>
          <span class="v4-brand-meta only-wide">${t('대한민국 직장인 10년 생존기', 'K-Office Survival · 10-Year Run')}</span>
          ${!isOneStorePlatform() && meta.vipFounder ? `<span class="v4-vip-mark">VIP</span>` : ''}
        </div>
        <div class="v4-top-tools">
          <button class="v4-tool-btn" data-act="open-karma" title="${t('전생 특전', 'Karma perks')}"><span class="only-wide">${t('전생 특전', 'Karma')} </span><span class="only-narrow">${t('전생', 'Karma')} </span>${meta.karma}K</button>
          <button class="v4-tool-btn" data-act="open-codex" title="${t('엔딩 도감', 'Ending codex')}"><span class="only-wide">${t('엔딩 도감', 'Codex')} </span><span class="only-narrow">${t('도감', 'Codex')} </span>${meta.unlockedEndings.length}/20</button>
          <button class="v4-tool-btn" data-act="toggle-lang" title="Language">${meta.lang === 'ko' ? 'EN' : 'KO'}</button>
        </div>
      </header>
    `;
  }
  const yr = Math.floor((state.month - 1) / 12) + 1;
  const mo = ((state.month - 1) % 12) + 1;
  const age = state.ageStart + yr - 1;
  const regime = MACRO_REGIMES[state.macroRegime] || MACRO_REGIMES.LOW;
  const rate = (regime.rate * 100).toFixed(2);
  const spd = state.settleSpeed === 1 ? '1x' : (state.settleSpeed === 2 ? '2x' : t('즉시', 'Fast'));
  return `
    <header class="v4-topbar">
      <button class="v4-brand v4-brand-btn" data-act="go-title" title="${t('처음 화면으로', 'Back to title')}">
        <span class="v4-brand-title">${t('2,000만 분의 1', '1 in 20 Million')}</span>
        <span class="v4-brand-meta">
          <span class="only-wide">${t(`${yr}년차 ${mo}월`, `Year ${yr} · M${mo}`)} (${t(`${age}세`, `Age ${age}`)}) · ${t('기준금리', 'Base rate')} ${rate}%</span>
          <span class="only-narrow">${t(`${yr}년차 ${mo}월`, `Y${yr} M${mo}`)} · ${rate}%</span>
        </span>
        ${!isOneStorePlatform() && meta.vipFounder ? `<span class="v4-vip-mark">VIP</span>` : ''}
      </button>
      <div class="v4-top-tools">
        <button class="v4-tool-btn" data-act="cycle-speed" title="${t('정산 속도', 'Settlement speed')}">${spd}</button>
        <button class="v4-tool-btn only-wide ${bgmActive ? '' : 'is-off'}" data-act="toggle-bgm" title="${t('배경음악 켜기/끄기', 'Toggle BGM')}">${t('음악', 'BGM')}</button>
        <button class="v4-tool-btn ${sfx.muted ? 'is-off' : ''}" data-act="toggle-mute" title="${t('소리 켜기/끄기', 'Toggle sound')}">${sfx.muted ? t('음소거', 'Muted') : t('소리', 'Sound')}</button>
        <button class="v4-tool-btn" data-act="toggle-lang" title="Language">${meta.lang === 'ko' ? 'EN' : 'KO'}</button>
      </div>
    </header>
  `;
}

function renderTitleScreen() {
  const saved = loadRun();
  const savedValid = saved && !saved.ended;
  const continueBanner = savedValid ? (() => {
    const nw = calcNetWorth(saved);
    const yr = Math.floor((saved.month - 1) / 12) + 1;
    const mo = ((saved.month - 1) % 12) + 1;
    const ht = HOUSING_TIERS[saved.housingTier] || HOUSING_TIERS[0];
    return `
      <div class="v4-continue">
        <div class="v4-continue-info">
          <div class="v4-continue-kicker">${t('진행 중인 기록', 'Saved run')}</div>
          <div class="v4-continue-main">${t(`${yr}년차 ${mo}월 · 순자산 ${formatMoney(nw, 'ko')} · ${ht.nameKo}`, `Year ${yr} · M${mo} · Net worth ${formatMoney(nw, 'en')} · ${ht.nameEn}`)}</div>
        </div>
        <div class="v4-continue-actions">
          <button class="v4-btn v4-btn-ink v4-btn-sm" data-act="resume-run">${t('이어하기', 'Continue')}</button>
          <button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="discard-run">${t('초기화', 'Reset')}</button>
        </div>
      </div>
    `;
  })() : '';

  const cardsHtml = ORIGINS.map(o => {
    const { main, role } = splitOriginTitle(t(o.nameKo, o.nameEn));
    const s = o.initialStats;
    const rel = RELIC_MAP[o.starterRelicId];
    return `
      <button class="v4-origin-card" data-act="start-origin" data-id="${o.id}">
        <div>
          <div class="v4-origin-head">
            <img class="v4-avatar" src="${NPC_SRC[o.npcKey] || NPC_SRC.rookie}" alt="${main}" />
            <div class="v4-origin-title-wrap">
              <span class="v4-origin-role">${role}</span>
              <h3 class="v4-origin-name">${main}</h3>
            </div>
          </div>
          <p class="v4-origin-desc">${t(o.taglineKo, o.taglineEn)}</p>
        </div>
        <div class="v4-origin-specs">
          <div>${t(`초봉 ${formatMoney(s.salaryAnnualMan, 'ko')} · 현금 ${formatMoney(s.cashMan, 'ko')}`, `Starting pay ${formatMoney(s.salaryAnnualMan, 'en')} · Cash ${formatMoney(s.cashMan, 'en')}`)}</div>
          <div>${t(`체력 ${s.hp} · 멘탈 ${s.mental}`, `HP ${s.hp} · Mental ${s.mental}`)}</div>
          <div class="v4-origin-specs-muted">${rel ? t(`첫 비법 · ${rel.nameKo}`, `Starter relic · ${rel.nameEn}`) : ''}</div>
        </div>
      </button>
    `;
  }).join('');

  const isNewbie = (meta.runsPlayed || 0) === 0 && (meta.unlockedEndings || []).length === 0 && !(meta.karma > 0);
  const links = [];
  if (!isOneStorePlatform()) {
    if (meta.vipFounder) links.push(`<span class="v4-tag-text">${t('VIP Founder 적용 중', 'VIP Founder active')}</span>`);
    else links.push(`<button class="v4-link-btn" data-act="redeem-vip">${t('VIP 코드', 'VIP Code')}</button>`);
    links.push(`<a href="https://itch.io/c/8689890/unityvrm-tools-3d-winter-sale-25-to-40" target="_blank" rel="noopener" class="v4-link-btn">${t('스튜디오 굿즈', 'Studio Assets')}</a>`);
  }
  if (meta.hardModeUnlocked) {
    links.push(`<button class="v4-link-btn ${hardModeToggle ? 'is-on' : ''}" data-act="toggle-hard">${hardModeToggle ? t('하드 모드 ON', 'Hard Mode ON') : t('하드 모드 OFF', 'Hard Mode OFF')}</button>`);
  }

  return `
    <section class="v4-hero-frame">
      <img class="v4-hero-img" src="./art/cover_title.webp" alt="${t('2,000만 분의 1', '1 in 20 Million')}" />
      <div class="v4-hero-overlay">
        <span class="v4-hero-kicker">${t('10년 120개월 현실 경제 시뮬레이션', 'A 120-month real-world economic simulation')}</span>
        <h1 class="v4-hero-h1">${t('고시원 월세방에서 시그니엘까지', 'From a goshiwon room to the Signiel penthouse')}</h1>
        <p class="v4-hero-sub">${t('매달 3번의 선택으로 월급을 불리고, 금리 사이클과 사내정치를 돌파하세요.', 'Three choices a month. Outgrow the rate cycle and office politics.')}</p>
      </div>
    </section>

    ${continueBanner}

    <div class="v4-sec-head">
      <h2 class="v4-sec-title">${t('출발 직군 선택', 'Choose your starting job')}</h2>
      <span class="v4-sec-note">${t('카드를 누르면 1년차 1월이 바로 시작됩니다', 'Tap a card to start Year 1, Month 1 right away')}</span>
    </div>
    <section class="v4-origin-grid">${cardsHtml}</section>

    <div class="v4-title-links">
      ${links.length ? `<div class="v4-links-group">${links.join('')}</div>` : ''}
      <span class="v4-title-hint">${isNewbie
        ? t('첫 엔딩을 보면 전생 특전과 엔딩 도감이 열립니다.', 'Finish your first ending to unlock Karma perks and the Ending Codex.')
        : t(`플레이 ${meta.runsPlayed}판 · 최고 기록 ${formatMoney(meta.bestNetWorth, 'ko')} · 엔딩 ${meta.unlockedEndings.length}/20`, `Runs played ${meta.runsPlayed} · Best ${formatMoney(meta.bestNetWorth, 'en')} · Endings ${meta.unlockedEndings.length}/20`)}</span>
    </div>
  `;
}

function renderVisualStage() {
  const housing = HOUSING_TIERS[state.housingTier] || HOUSING_TIERS[0];
  const nw = calcNetWorth(state);
  const pct = calcNationalPercentile(nw);
  const rank = CAREER_RANKS[state.rankLevel] || CAREER_RANKS[0];
  const playerNpc = (state.rankLevel >= 5 || nw >= 250000 || state.isFounderQuit) ? 'exec' : 'rookie';
  const talk = getStageSpeech();
  const talkText = t(talk.ko, talk.en);
  const rawHeadline = t(state.macroHeadlineKo, state.macroHeadlineEn);
  const headline = plain(rawHeadline);
  const jobTitle = state.isFounderQuit ? t('1인 법인 대표', 'Solo Corp CEO') : t(rank.titleKo, rank.titleEn);
  const houseTitle = t(housing.nameKo, housing.nameEn);
  const tag = `${jobTitle} · ${houseTitle}${state.hardMode ? ' · HARD' : ''}`;

  return `
    <div class="v4-stage-box ${stageShaking ? 'shake-hit' : ''}">
      <div class="v4-stage-viewport">
        <img class="v4-stage-bg" src="${BG_SRC[housing.bgKey] || BG_SRC.tier1}" alt="${houseTitle}" />
        <div class="v4-scanlines"></div>
        <div class="v4-stage-hud">
          <div>
            <div class="v4-networth-lbl">${t(`순자산 · 상위 ${pct}`, `Net worth · Top ${pct}`)}</div>
            <div class="v4-networth-val ${nw < 0 ? 'is-neg' : ''}">${formatMoney(nw, meta.lang)}</div>
          </div>
          <span class="v4-housing-tag" title="${tag}">${tag}</span>
        </div>
        ${floatPops.length ? `<div class="v4-float-strip" aria-live="polite">${floatPops.map((p, i) => `${i ? '<span class="v4-dotsep">·</span>' : ''}<span>${p.text}</span>`).join('')}</div>` : ''}
      </div>
      <div class="v4-dialogue-dock">
        <button class="v4-dialogue-avatar" data-act="tap-portrait" title="${t('캐릭터를 눌러 한마디 더 듣기', 'Tap for another line')}">
          <img class="v4-avatar" src="${NPC_SRC[playerNpc]}" alt="Player" />
        </button>
        <div class="v4-dialogue-body">
          <span class="v4-dialogue-speaker" title="${rawHeadline}">${t('내 독백', 'Inner voice')} · ${headline}</span>
          <p class="v4-dialogue-line">${talkText}</p>
        </div>
      </div>
    </div>
  `;
}

function renderStatsAndRelics() {
  const maxSlots = getEffectiveMaxRelicSlots(state);
  const lastMult = state.lastSettlement?.chain?.finalMult || 1.0;
  const hpPct = Math.max(0, Math.min(100, Math.round((state.hp / state.maxHp) * 100)));
  const mnPct = Math.max(0, Math.min(100, Math.round((state.mental / state.maxMental) * 100)));
  const nextRank = !state.isFounderQuit && state.rankLevel < 6 ? CAREER_RANKS[state.rankLevel + 1] : null;
  const kpiVal = state.isFounderQuit ? '—' : (nextRank ? `${state.kpi}/${nextRank.minKpi}` : `${state.kpi}`);
  const salaryTxt = state.isFounderQuit
    ? t('법인 급여 없음', 'No salary')
    : `${t('세전 월급', 'Gross pay')} ${formatMoney(Math.round(state.salaryMan / 12), meta.lang)}`;

  return `
    <div class="v4-ledger">
      <div class="v4-money-row">
        <div>
          <span class="v4-money-lbl">${t('보유 현금', 'Cash')}</span>
          <span class="v4-money-val ${statFlashClass('cash')}">${formatMoney(state.cash, meta.lang)}</span>
        </div>
        <div class="v4-money-right">
          <span>${salaryTxt}</span>
          ${state.debt > 0 ? `<span class="v4-money-debt">${t('빚', 'Debt')} ${formatMoney(state.debt, meta.lang)}</span>` : ''}
        </div>
      </div>

      <div class="v4-bars-row">
        <div class="v4-meter">
          <div class="v4-meter-head"><span>${t('체력', 'HP')}</span><strong class="${statFlashClass('hp')}">${state.hp}/${state.maxHp}</strong></div>
          <div class="v4-meter-track"><div class="v4-meter-fill ${state.hp <= 25 ? 'is-danger' : ''}" style="width:${hpPct}%"></div></div>
        </div>
        <div class="v4-meter">
          <div class="v4-meter-head"><span>${t('멘탈', 'Mental')}</span><strong class="${statFlashClass('mental')}">${state.mental}/${state.maxMental}</strong></div>
          <div class="v4-meter-track"><div class="v4-meter-fill ${state.mental <= 25 ? 'is-danger' : ''}" style="width:${mnPct}%"></div></div>
        </div>
      </div>

      ${state.dangerState ? `<div class="v4-alert-line">${t('번아웃 직전입니다. 이번 달 [연차 쓰고 푹 쉬기]를 눌러 체력을 회복하세요.', 'Burnout imminent. Tap [Take PTO & Rest] this month to recover.')}</div>` : ''}

      <div class="v4-substats-row">
        <span class="v4-substat ${statFlashClass('kpi')}">${t('승진실적', 'KPI')}<strong>${kpiVal}</strong></span>
        <span class="v4-substat ${statFlashClass('spec')}">${t('실력', 'Skill')}<strong>${state.spec}</strong></span>
        <span class="v4-substat ${statFlashClass('politics')}">${t('처세', 'Politics')}<strong>${state.politics}</strong></span>
        <span class="v4-substat ${statFlashClass('ptoDays')}">${t('연차', 'PTO')}<strong>${state.ptoDays}${t('일', 'd')}</strong></span>
      </div>

      <div class="v4-relic-row">
        <span class="v4-relic-label">${t('비법', 'Relics')} <strong>${state.relics.length}/${maxSlots}</strong></span>
        <div class="v4-relic-list">
          ${Array.from({ length: maxSlots }).map((_, idx) => {
            const rid = state.relics[idx];
            if (!rid) return `<span class="v4-relic-empty" aria-hidden="true">+</span>`;
            const r = RELIC_MAP[rid];
            if (!r) return '';
            const rarity = r.rarity.charAt(0) + r.rarity.slice(1).toLowerCase();
            const tip = t(r.descKo, r.descEn).replace(/"/g, '&quot;');
            return `<button class="v4-relic-chip ${animFiringRelicId === rid ? 'is-firing' : ''}" data-act="inspect-relic" data-idx="${idx}" title="${tip}"><span class="v4-rdot rarity-${rarity}"></span>${t(r.nameKo, r.nameEn)}</button>`;
          }).join('')}
        </div>
        ${state.lastSettlement ? `<span class="v4-relic-mult" title="${t('지난달 비법 카드 배수', 'Last month relic multiplier')}">x${lastMult.toFixed(2)}</span>` : ''}
      </div>
    </div>
  `;
}

function renderTabsBar() {
  return `<nav class="v4-tabs" aria-label="${t('메뉴', 'Sections')}">${TAB_DEFS.map(td => {
    const unlocked = tabUnlocked(td.id);
    const active = activeTab === td.id && unlocked;
    const hasOffer = td.id === 'career' && !!state.jobOffers;
    return `<button class="v4-tab ${active ? 'is-active' : ''}" data-act="${unlocked ? 'tab' : 'locked-tab'}" data-tab="${td.id}" data-need="${td.unlockMonth}" ${!unlocked ? 'disabled' : ''} title="${!unlocked ? t(`${td.unlockMonth}개월차에 열림`, `Unlocks at month ${td.unlockMonth}`) : ''}">${t(td.ko, td.en)}${!unlocked ? `<span class="v4-tab-lock only-wide">${t(`(${td.unlockMonth}개월~)`, `(M${td.unlockMonth}+)`)}</span>` : ''}${hasOffer ? `<span class="v4-tab-dot" aria-label="${t('새 오퍼', 'New offer')}"></span>` : ''}</button>`;
  }).join('')}</nav>`;
}

function renderDeckHeader() {
  const ap = Math.max(0, state.apLeft);
  const dots = Array.from({ length: state.apMax }).map((_, i) => `<span class="v4-ap-dot ${i < ap ? 'is-on' : ''}"></span>`).join('');
  const routineAvail = state.lastMonthRoutine && state.lastMonthRoutine.length > 0 && state.apLeft > 0;
  return `
    <div class="v4-deck-header">
      <div class="v4-ap-indicator">
        <span>${t('이번 달 남은 행동', 'Actions left')}</span>
        <span class="v4-ap-dots" aria-label="${ap}/${state.apMax}">${dots}</span>
        ${state.sideBonusApLeft > 0 ? `<span class="v4-ap-extra">+${state.sideBonusApLeft}</span>` : ''}
      </div>
      <div class="v4-deck-tools">
        ${routineAvail ? `<button class="v4-tool-btn" data-act="repeat-routine" title="${t('지난달에 누른 행동을 그대로 반복합니다', 'Repeat last month’s actions')}">${t('지난달 반복', 'Repeat routine')}</button>` : ''}
      </div>
    </div>
  `;
}

function renderCareerTab() {
  const nextRank = !state.isFounderQuit && state.rankLevel < 6 ? CAREER_RANKS[state.rankLevel + 1] : null;
  const firstTime = state.month === 1 && (state.thisMonthActions || []).length === 0;
  const CORE_ACTIONS = ['ACT_DEEP_WORK', 'ACT_CRUNCH_OT', 'ACT_THERAPY_LEAVE'];
  const actions = ACTION_ORDER
    .filter(id => state.month >= 2 || CORE_ACTIONS.includes(id))
    .map(id => CAREER_ACTIONS.find(a => a.id === id))
    .filter(Boolean);

  const offerHtml = state.jobOffers ? `
    <div class="v4-offer-card">
      <div class="v4-offer-kicker">${t('헤드헌터 이직 오퍼', 'HEADHUNTER OFFERS')}</div>
      <div class="v4-offer-title">${t('마음에 드는 곳 하나를 고르면 바로 연봉 협상이 끝납니다.', 'Pick one offer to close the deal instantly.')}</div>
      <div class="v4-offer-list">
        ${state.jobOffers.map((of, i) => `
          <button class="v4-offer-btn" data-act="accept-offer" data-idx="${i}">
            <div class="v4-offer-top">
              <span class="v4-offer-name">${t(of.titleKo, of.titleEn)}</span>
              <span class="v4-offer-cta">${t('이 오퍼 수락 →', 'Accept offer →')}</span>
            </div>
            <div class="v4-inline-deltas">
              <span class="v4-delta-pos">${t('새 연봉', 'New pay')} ${formatMoney(of.newSalaryMan, meta.lang)}</span>
              <span class="v4-dotsep">·</span>
              <span class="v4-delta-pos">${t('사이닝 보너스', 'Signing bonus')} +${formatMoney(of.signingBonusMan, meta.lang)}</span>
              ${of.stockOptions > 0 ? `<span class="v4-dotsep">·</span><span class="v4-delta-acc">${t('스톡옵션', 'Stock options')} ${of.stockOptions.toLocaleString()}${t('주', ' sh')}</span>` : ''}
            </div>
          </button>`).join('')}
      </div>
    </div>
  ` : '';

  let goalHtml = '';
  if (nextRank) {
    const items = [
      [state.kpi >= nextRank.minKpi, t('실적', 'KPI'), `${state.kpi}/${nextRank.minKpi}`],
      [state.spec >= nextRank.minSpec, t('실력', 'Skill'), `${state.spec}/${nextRank.minSpec}`],
      [state.politics >= nextRank.minPolitics, t('처세', 'Politics'), `${state.politics}/${nextRank.minPolitics}`]
    ];
    goalHtml = `
      <div class="v4-goal-strip">
        <span class="v4-goal-title">${t('다음 승진', 'Next promotion')} · <strong>${t(nextRank.titleKo, nextRank.titleEn)}</strong></span>
        <span class="v4-goal-items">${items.map(it => `<span class="v4-goal-item ${it[0] ? 'is-met' : ''}">${it[1]}<strong>${it[2]}</strong></span>`).join('')}</span>
      </div>`;
  } else if (state.isFounderQuit) {
    goalHtml = `<div class="v4-goal-strip"><span class="v4-goal-title">${t('1인 법인 대표 — 회사생활 대신 재테크와 부업으로 승부하세요.', 'Solo Corp CEO — win through investments and side hustles.')}</span></div>`;
  }

  const cardsHtml = actions.map(a => {
    const ui = ACTION_UI[a.id] || { tone: 'cyan', ko: { name: a.nameKo, sub: '', deltas: [] }, en: { name: a.nameEn, sub: '', deltas: [] } };
    const L = meta.lang === 'en' ? ui.en : ui.ko;
    let effAp = a.ap;
    if (a.id === 'ACT_CRUNCH_OT' && hasRelic(state, 'REL_01_CAFFEINE_VEIN') && state.otUsedThisMonth === 0) effAp = 0;
    if (a.id === 'ACT_DEEP_WORK' && state.aiAutomationLv >= 1 && state.thisMonthActions.length === 0) effAp = Math.max(0, effAp - 1);
    const lockedPolitics = a.id === 'ACT_LINE_POLITICS' && hasRelic(state, 'REL_07_SMALLTALK_ALLERGY');
    const noAp = state.apLeft < effAp;
    const noCash = state.cash < a.costMan;
    const aiMax = a.id === 'ACT_AI_AUTOMATE' && (state.aiAutomationLv >= 3 || state.spec < 25);
    const hhCd = a.id === 'ACT_HEADHUNTER' && state.headhunterCd > 0;
    const quit = state.isFounderQuit && ['ACT_DEEP_WORK', 'ACT_CRUNCH_OT', 'ACT_LINE_POLITICS', 'ACT_HEADHUNTER'].includes(a.id);
    const disabled = noAp || noCash || lockedPolitics || aiMax || hhCd || quit;
    let reason = '';
    if (lockedPolitics) reason = t('스몰토크 알레르기 카드로 봉인됨', 'Sealed by Small-Talk Allergy relic');
    else if (quit) reason = t('법인 대표는 회사 업무를 보지 않습니다', 'You are your own CEO now');
    else if (noAp) reason = t(`행동력 부족 (${effAp}개 필요)`, `Not enough AP (need ${effAp})`);
    else if (noCash) reason = t(`현금 부족 (${a.costMan}만 필요)`, `Not enough cash (need ${a.costMan})`);
    else if (a.id === 'ACT_AI_AUTOMATE' && state.aiAutomationLv >= 3) reason = t('이미 최고 단계입니다', 'Already at max level');
    else if (a.id === 'ACT_AI_AUTOMATE' && state.spec < 25) reason = t('실력 25가 되면 열립니다', 'Unlocks at Skill 25');
    else if (hhCd) reason = t(`쿨타임 ${state.headhunterCd}개월 남음`, `Cooldown: ${state.headhunterCd} mo left`);
    const isRec = firstTime && a.id === 'ACT_DEEP_WORK' && !disabled;
    const costLabel = effAp === 0 ? t('행동력 무료', 'Free AP') : t(`행동력 ${effAp}`, `${effAp} AP`);
    return `
      <button class="v4-action-card ${isRec ? 'is-recommended' : ''}" data-act="career-act" data-id="${a.id}" ${disabled ? 'disabled' : ''}>
        <div>
          <div class="v4-ac-top">
            <h3 class="v4-ac-title">${L.name}</h3>
            <span class="v4-ac-cost ${effAp === 0 ? 'is-free' : ''}">${isRec ? `<span class="v4-ac-rec">${t('추천', 'Start')}</span>` : ''}${costLabel}</span>
          </div>
          <p class="v4-ac-desc ${disabled && reason ? 'is-reason' : ''}">${disabled && reason ? reason : L.sub}</p>
        </div>
        <div class="v4-ac-deltas">${deltaSpans(L.deltas)}</div>
      </button>`;
  }).join('');

  return `
    ${offerHtml}
    ${goalHtml}
    <div class="v4-card-grid ${actions.length <= 3 ? 'cols-1' : ''}">${cardsHtml}</div>
    ${state.month < 2 ? `<p class="v4-note-line">${t('2개월차에 회식·AI 비서·이직 카드가 추가로 열립니다.', 'Month 2 unlocks Team Dinner, AI Assistant, and Job Interview cards.')}</p>` : ''}
    ${state.month >= 60 ? `
      <div class="v4-retire-row">
        <span>${t('충분히 모았다면 지금 명예 은퇴하고 새 인생으로 넘어갈 수 있습니다.', 'Ready to FIRE? Retire early and bank Karma for the next run.')}</span>
        <button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="retire-early">${t('명예 은퇴하기', 'Retire early')}</button>
      </div>` : ''}
  `;
}

function renderInvestTab() {
  const curHousing = HOUSING_TIERS[state.housingTier] || HOUSING_TIERS[0];
  const nextHousing = HOUSING_TIERS[state.housingTier + 1];
  const regime = MACRO_REGIMES[state.macroRegime] || MACRO_REGIMES.LOW;
  const canSeeNext = hasRelic(state, 'REL_15_ALPHA_SIGNAL') || state.month <= state.almanacMonths;
  const nextReg = MACRO_REGIMES[state.scheduledNextRegime];
  const rateNote = (canSeeNext && nextReg)
    ? t(`기준금리 ${(regime.rate * 100).toFixed(2)}% · 다음 전환 ${nextReg.nameKo} (${state.monthsUntilRegimeShift}개월 후)`, `Base rate ${(regime.rate * 100).toFixed(2)}% · Next ${nextReg.nameEn} in ${state.monthsUntilRegimeShift} mo`)
    : t(`기준금리 ${(regime.rate * 100).toFixed(2)}%`, `Base rate ${(regime.rate * 100).toFixed(2)}%`);

  const assetsHtml = MARKET_ASSETS.map(a => {
    const price = state.marketPrices[a.id];
    const hist = state.priceHistory[a.id] || [];
    const prev = hist.length >= 2 ? hist[hist.length - 2] : price;
    const chgPct = ((price - prev) / (prev || 1)) * 100;
    const pos = state.portfolio[a.id] || { shares: 0, avgCost: 0 };
    const val = Math.round(pos.shares * price);
    const pnlPct = pos.shares > 0.001 && pos.avgCost > 0 ? (((price - pos.avgCost) / pos.avgCost) * 100).toFixed(1) : null;
    const buy15 = Math.max(100, Math.round(state.cash * 0.15));
    const held = pos.shares > 0.001;
    const up = chgPct >= 0;
    return `
      <div class="v4-row-card">
        <div class="v4-row-top">
          <div class="v4-row-main">
            <div class="v4-row-name">${t(a.nameKo, a.nameEn)}</div>
            <p class="v4-row-desc">
              ${held
                ? t(`보유 ${formatMoney(val, 'ko')}`, `Held ${formatMoney(val, 'en')}`) + (pnlPct !== null ? ` <strong class="${Number(pnlPct) >= 0 ? 'v4-delta-pos' : 'v4-delta-neg'}">${Number(pnlPct) >= 0 ? '+' : ''}${pnlPct}%</strong>` : '')
                : t('아직 보유하지 않음', 'Not held yet')}${a.divYieldAnnual > 0 ? ` · ${t('배당', 'Yield')} ${(a.divYieldAnnual * 100).toFixed(1)}%` : ''}
            </p>
          </div>
          <div class="v4-row-side">
            <div class="v4-price">${price.toFixed(1)}</div>
            <div class="v4-chg ${up ? 'is-pos' : 'is-neg'}">${up ? '+' : ''}${chgPct.toFixed(1)}%</div>
            <div class="v4-spark">${renderSparkline(hist, up ? '#0F8A5F' : '#C92A2A', 22)}</div>
          </div>
        </div>
        <div class="v4-row-actions">
          <button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="buy-asset" data-id="${a.id}" data-amt="${buy15}" ${state.cash < 100 ? 'disabled' : ''}>${t('사기', 'Buy')} ${formatMoney(buy15, meta.lang)}</button>
          <button class="v4-btn v4-btn-ghost v4-btn-sm is-danger" data-act="sell-asset" data-id="${a.id}" data-frac="1" ${!held ? 'disabled' : ''}>${t('전액 팔기', 'Sell all')}</button>
        </div>
      </div>`;
  }).join('');

  let invVal = 0, invCost = 0;
  for (const a of MARKET_ASSETS) {
    const pos = state.portfolio[a.id];
    if (pos && pos.shares > 0.001) {
      invVal += pos.shares * state.marketPrices[a.id];
      invCost += pos.shares * pos.avgCost;
    }
  }
  const invPnl = invVal - invCost;
  const invPct = invCost > 0 ? (invPnl / invCost) * 100 : 0;
  const invSummary = invVal > 0.5 ? `
    <div class="v4-goal-strip">
      <span class="v4-goal-title">${t('투자 평가액', 'Portfolio value')} · <strong>${formatMoney(Math.round(invVal), meta.lang)}</strong></span>
      <span class="v4-goal-items"><span class="v4-goal-item ${invPnl >= 0 ? 'is-met' : 'is-loss'}">${t('평가손익', 'Unrealized P/L')} <strong>${formatMoney(Math.round(invPnl), meta.lang, true)} (${invPnl >= 0 ? '+' : ''}${invPct.toFixed(1)}%)</strong></span></span>
    </div>` : '';

  const curValue = state.ownedHomeValueMan || state.jeonseDepositMan || 0;
  const ladderHtml = `
    <div class="v4-ladder" aria-hidden="true">
      <div class="v4-ladder-track">${HOUSING_TIERS.map(h => `<div class="v4-ladder-seg ${h.tier < state.housingTier ? 'is-done' : ''} ${h.tier === state.housingTier ? 'is-current' : ''}"></div>`).join('')}</div>
      <div class="v4-ladder-caption">
        <span>${t('현재', 'Now')} <strong>${t(curHousing.nameKo, curHousing.nameEn)}</strong></span>
        <span>${t(`${state.housingTier + 1} / ${HOUSING_TIERS.length}단계`, `Step ${state.housingTier + 1} of ${HOUSING_TIERS.length}`)}</span>
      </div>
    </div>`;
  const curCard = `
    <div class="v4-row-card">
      <div class="v4-row-name">${t('지금 사는 곳', 'Current home')} · ${t(curHousing.nameKo, curHousing.nameEn)}</div>
      <p class="v4-row-desc">${t(`가치 ${formatMoney(curValue, 'ko')} · 매달 체력 ${curHousing.hpRegen >= 0 ? '+' : ''}${curHousing.hpRegen} / 멘탈 ${curHousing.mentalRegen >= 0 ? '+' : ''}${curHousing.mentalRegen}`, `Value ${formatMoney(curValue, 'en')} · Monthly HP ${curHousing.hpRegen >= 0 ? '+' : ''}${curHousing.hpRegen} / Mental ${curHousing.mentalRegen >= 0 ? '+' : ''}${curHousing.mentalRegen}`)}</p>
    </div>`;
  let nextCard = '';
  if (nextHousing) {
    const price = nextHousing.priceMan > 0 ? nextHousing.priceMan : nextHousing.depositMan;
    const ltv = Math.min(0.85, nextHousing.ltvMax + (hasRelic(state, 'REL_04_LEVERAGE_GOD') ? 0.10 : 0));
    const loan = Math.round(price * ltv);
    const equity = Math.max(0, (state.ownedHomeValueMan || 0) + (state.jeonseDepositMan || 0) - state.debt);
    const needLev = Math.max(0, price - loan - equity);
    const needCash = Math.max(0, price - equity);
    nextCard = `
      <div class="v4-row-card">
        <div class="v4-row-top">
          <div class="v4-row-main">
            <div class="v4-row-name">${t('다음 집', 'Next home')} · ${t(nextHousing.nameKo, nextHousing.nameEn)}</div>
            <p class="v4-row-desc">${t(`가격 ${formatMoney(price, 'ko')} · 대출 한도 ${Math.round(ltv * 100)}% (${formatMoney(loan, 'ko')})`, `Price ${formatMoney(price, 'en')} · Max loan ${Math.round(ltv * 100)}% (${formatMoney(loan, 'en')})`)}<br>${t(`매달 체력 ${nextHousing.hpRegen >= 0 ? '+' : ''}${nextHousing.hpRegen} / 멘탈 ${nextHousing.mentalRegen >= 0 ? '+' : ''}${nextHousing.mentalRegen}`, `Monthly HP ${nextHousing.hpRegen >= 0 ? '+' : ''}${nextHousing.hpRegen} / Mental ${nextHousing.mentalRegen >= 0 ? '+' : ''}${nextHousing.mentalRegen}`)}</p>
          </div>
        </div>
        <div class="v4-row-actions">
          ${ltv > 0 ? `<button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="upgrade-home" data-tier="${nextHousing.tier}" data-lev="1" ${state.cash < needLev ? 'disabled' : ''}>${t('대출 끼고 이사', 'Buy with loan')} (${formatMoney(needLev, meta.lang)})</button>` : ''}
          <button class="v4-btn v4-btn-ink v4-btn-sm" data-act="upgrade-home" data-tier="${nextHousing.tier}" data-lev="0" ${state.cash < needCash ? 'disabled' : ''}>${t('현금으로 이사', 'Buy in cash')} (${formatMoney(needCash, meta.lang)})</button>
        </div>
      </div>`;
  } else {
    nextCard = `<div class="v4-row-card"><div class="v4-row-name">${t('시그니엘 100층 펜트하우스 정복 완료', 'Signiel 100F Penthouse conquered')}</div></div>`;
  }

  return `
    <div class="v4-tab-intro">
      <div class="v4-tab-intro-top">
        <h2 class="v4-tab-title">${t('재테크', 'Invest')}</h2>
        <span class="v4-tab-meta">${rateNote}</span>
      </div>
      <p class="v4-tab-note">${t('주식·코인은 행동력을 쓰지 않습니다. 월급날 전에 원하는 만큼 거래하세요.', 'Stocks and crypto cost no AP. Trade freely before payday.')}</p>
    </div>
    ${invSummary}
    <div class="v4-list">${assetsHtml}</div>

    <div class="v4-subhead">
      <h3>${t('내 집 마련', 'Housing ladder')}</h3>
      ${state.debt > 0 ? `<button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="repay-debt">${t('빚 5,000만 갚기', 'Repay 50M debt')}</button>` : `<span class="v4-subhead-note">${t('7단계 주거 사다리', '7-step housing ladder')}</span>`}
    </div>
    ${ladderHtml}
    <div class="v4-list v4-mt-6">${curCard}${nextCard}</div>
  `;
}

function renderSideTab() {
  const corpCost = Math.round((state.corpDiscountUnlocked ? 500 : 2000) * state.corpCostMult);
  const risk = state.sideExposure || 0;
  const corpHtml = state.hasCorporation ? `
    <div class="v4-goal-strip">
      <span class="v4-goal-title">${t('1인 법인 가동 중', '1-person corp active')}</span>
      <span class="v4-goal-items">
        <span class="v4-goal-item is-met">${t('비법 칸 +2', '+2 relic slots')}</span>
        <span class="v4-goal-item is-met">${t('법인세 9%', '9% corp tax')}</span>
        ${state.isFounderQuit ? `<span class="v4-goal-item is-met">${t('전업 대표', 'Full-time CEO')}</span>` : ''}
      </span>
    </div>` : `
    <div class="v4-feature-card">
      <div class="v4-row-top">
        <div class="v4-row-main">
          <div class="v4-row-name">${t('1인 법인 만들기', 'Form a 1-person corp')} · ${formatMoney(corpCost, meta.lang)}</div>
          <p class="v4-feature-desc">${t('비법 카드 칸 +2, 법인세 9% 절세, 건보료 폭탄 면제. 사표를 내고 전업 대표가 되면 행동력도 +1.', '+2 relic slots, 9% corporate tax, no health-insurance surcharge. Quitting your day job adds +1 AP.')}</p>
        </div>
      </div>
      <div class="v4-row-actions">
        <button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="form-corp" data-quit="0" ${state.cash < corpCost ? 'disabled' : ''}>${t('회사 다니며 법인 세우기', 'Keep job & form corp')}</button>
        <button class="v4-btn v4-btn-ink v4-btn-sm" data-act="form-corp" data-quit="1" ${state.cash < corpCost ? 'disabled' : ''}>${t('사표 내고 전업 대표 (+행동력 1)', 'Quit & go CEO (+1 AP)')}</button>
      </div>
    </div>`;

  const sidesHtml = SIDE_HUSTLES.map(s => {
    const cur = state.sides[s.id];
    const cost = cur.level === 0 ? Math.max(s.unlockCash, s.investCostMan) : Math.round(s.investCostMan * Math.pow(1.48, cur.level));
    const reqAutoLv = Math.max(1, Math.ceil(s.autoLevel * state.autoThresholdMult));
    const canWork = cur.level < 10 && (!s.requiresCorp || state.hasCorporation) && state.cash >= cost && (state.apLeft + state.sideBonusApLeft) >= s.apCost && (cur.level > 0 || state.spec >= s.unlockSpec);
    const canAuto = !cur.automated && cur.level >= reqAutoLv && state.cash >= s.autoHireCostMan && (s.id !== 'SIDE_INDIE_SAAS' || state.aiAutomationLv >= 2);
    const lvl = cur.level === 0 ? t('시작 전', 'Not started') : `Lv.${cur.level}/10`;
    const reqs = [];
    if (!canWork) {
      if (cur.level >= 10) reqs.push(t('최고 레벨', 'Max level'));
      if (s.requiresCorp && !state.hasCorporation) reqs.push(t('1인 법인 필요', 'Needs 1-person corp'));
      if (cur.level === 0 && state.spec < s.unlockSpec) reqs.push(t(`실력 ${s.unlockSpec} 필요`, `Skill ${s.unlockSpec} required`));
      if (state.cash < cost) reqs.push(t(`현금 ${formatMoney(cost, 'ko')} 필요`, `Cash ${formatMoney(cost, 'en')} required`));
      if ((state.apLeft + state.sideBonusApLeft) < s.apCost) reqs.push(t(`행동력 ${s.apCost} 필요`, `${s.apCost} AP required`));
    }
    const autoReqs = [];
    if (!canAuto) {
      if (cur.level < reqAutoLv) autoReqs.push(t(`Lv.${reqAutoLv} 필요`, `Lv.${reqAutoLv} required`));
      if (state.cash < s.autoHireCostMan) autoReqs.push(t(`현금 ${formatMoney(s.autoHireCostMan, 'ko')} 필요`, `Cash ${formatMoney(s.autoHireCostMan, 'en')} required`));
      if (s.id === 'SIDE_INDIE_SAAS' && state.aiAutomationLv < 2) autoReqs.push(t('AI 비서 Lv.2 필요', 'AI Assistant Lv.2 required'));
    }
    return `
      <div class="v4-row-card">
        <div class="v4-row-top">
          <div class="v4-row-main">
            <div class="v4-row-name">${t(s.nameKo, s.nameEn)}</div>
            <p class="v4-row-desc">${t(s.descKo, s.descEn)}</p>
            <div class="v4-rev-line">${t('이번 달 매출', 'Monthly revenue')} ${formatMoney(cur.monthlyRevMan, meta.lang)}${cur.automated && s.autoUpkeepMan ? ` <span>· ${t('관리비', 'upkeep')} -${formatMoney(s.autoUpkeepMan, meta.lang)}</span>` : ''}</div>
          </div>
          <div class="v4-row-side"><span class="v4-tag-text ${cur.automated ? 'is-auto' : ''}">${cur.automated ? t('자동화', 'Automated') : lvl}</span></div>
        </div>
        <div class="v4-row-actions">
          <button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="work-side" data-id="${s.id}" ${!canWork ? 'disabled' : ''} title="${reqs.join(' · ')}">
            ${cur.level === 0
              ? t(`시작하기 (행동력 ${s.apCost} · ${formatMoney(cost, 'ko')})`, `Start (${s.apCost} AP · ${formatMoney(cost, 'en')})`)
              : t(`키우기 Lv.${cur.level + 1} (행동력 ${s.apCost} · ${formatMoney(cost, 'ko')})`, `Grow Lv.${cur.level + 1} (${s.apCost} AP · ${formatMoney(cost, 'en')})`)}
          </button>
          ${!cur.automated && cur.level > 0 ? `<button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="auto-side" data-id="${s.id}" ${!canAuto ? 'disabled' : ''} title="${autoReqs.join(' · ')}">${t(`자동화 (Lv.${reqAutoLv}+ · ${formatMoney(s.autoHireCostMan, 'ko')})`, `Automate (Lv.${reqAutoLv}+ · ${formatMoney(s.autoHireCostMan, 'en')})`)}</button>` : ''}
        </div>
      </div>`;
  }).join('');

  return `
    <div class="v4-tab-intro">
      <div class="v4-tab-intro-top">
        <h2 class="v4-tab-title">${t('부업', 'Side hustles')}</h2>
        <span class="v4-tab-meta ${risk >= 60 ? 'is-danger' : ''}">${t('들킬 위험', 'HR risk')} ${risk}%</span>
      </div>
      <p class="v4-tab-note">${t('한 번 키워두면 매달 자동으로 돈이 들어옵니다. 레벨을 올려 자동화까지 노려보세요.', 'Level up to earn every month, then automate for passive income.')}</p>
    </div>
    ${corpHtml}
    <div class="v4-list">${sidesHtml}</div>
  `;
}

function receiptRow(label, val, tone) {
  return `<div class="v4-receipt-row"><span class="v4-receipt-lbl">${label}</span><span class="v4-receipt-val ${tone ? 'is-' + tone : ''}">${val}</span></div>`;
}

function renderRelicsAndLogTab() {
  const s = state.lastSettlement;
  const plus = v => v > 0 ? `+${formatMoney(v, meta.lang)}` : formatMoney(0, meta.lang);
  const minus = v => v > 0 ? `-${formatMoney(v, meta.lang)}` : formatMoney(0, meta.lang);
  const receiptHtml = s ? `
    <div class="v4-receipt">
      <div class="v4-receipt-head">
        <div>
          <div class="v4-receipt-title">${t(`${s.monthJustFinished}개월차 월급날 영수증`, `Month ${s.monthJustFinished} payday receipt`)}</div>
          <div class="v4-receipt-sub">${t('세금·보험·생활비를 모두 반영한 달별 정산', 'Monthly settlement after tax, insurance, and living costs')}</div>
        </div>
        <div class="v4-receipt-net">
          <span class="v4-receipt-net-lbl">${t('이번 달 순수지', 'Net this month')}</span>
          <span class="v4-receipt-net-val ${s.netCashFlow >= 0 ? 'is-pos' : 'is-neg'}">${formatMoney(s.netCashFlow, meta.lang, true)}</span>
        </div>
      </div>
      <div class="v4-receipt-rows">
        ${receiptRow(t('월급 + 보너스 + 연차수당', 'Salary + bonus + PTO cash'), plus(s.grossMonthlySalary + s.yearEndBonusMan + s.ptoCashMan + s.febTaxRefund), 'pos')}
        ${receiptRow(t('부업 순수익', 'Side hustle net'), plus(s.boostedSideNet), s.boostedSideNet > 0 ? 'pos' : '')}
        ${receiptRow(t('배당 · 카드 효과 · 배우자', 'Dividends · relic effects · spouse'), plus(s.divIncome + s.extraCashFromRelics + s.spouseIncomeMan), 'pos')}
        ${receiptRow(t('세금 · 건강보험', 'Tax & health insurance'), minus(s.monthlyIncomeTax + s.monthlyNhisExtra + s.decHoldingTax), 'neg')}
        ${receiptRow(t('대출 이자', 'Loan interest'), minus(s.monthlyInterest), s.monthlyInterest > 0 ? 'neg' : '')}
        ${receiptRow(t('생활비', 'Living costs'), minus(s.livingCost), 'neg')}
      </div>
      <div class="v4-receipt-foot">
        <span>${t('비법 카드 배수', 'Relic multiplier')} <strong>x${(s.chain?.finalMult || 1).toFixed(2)}</strong></span>
        ${s.chain?.wasSoftCapped ? `<span>${t('상한 적용됨', 'Soft cap applied')}</span>` : ''}
      </div>
    </div>` : `<div class="v4-empty">${t('첫 월급날이 지나면 여기에 정산 영수증이 쌓입니다.', 'Your payday receipt appears here after Month 1.')}</div>`;

  const histVals = (state.netWorthHistory || []).slice(-36);
  const trendHtml = state.month >= 2 ? `
    <div class="v4-trend-card">
      <div class="v4-trend-head"><span>${t('순자산 추이', 'Net worth trend')}</span><strong>${formatMoney(calcNetWorth(state), meta.lang)}</strong></div>
      ${renderSparkline(histVals, '#161615', 34)}
    </div>` : '';

  const logs = state.logs || [];
  const logsHtml = logs.length ? logs.map(l => {
    const tone = ['good', 'bad', 'gold', 'epic'].includes(l.tone) ? l.tone : '';
    return `<div class="v4-log-row ${tone}"><span class="v4-log-month">${t(`${l.month}개월`, `M${l.month}`)}</span><span class="v4-log-text">${plain(t(l.ko, l.en))}</span></div>`;
  }).join('') : `<div class="v4-empty">${t('아직 기록이 없습니다. 카드를 눌러 첫 달을 시작하세요.', 'No records yet. Tap a card to start your first month.')}</div>`;

  return `
    <div class="v4-tab-intro">
      <div class="v4-tab-intro-top">
        <h2 class="v4-tab-title">${t('정산기록', 'Receipts & log')}</h2>
        <span class="v4-tab-meta">${t('지난달까지의 기록', 'Up to last month')}</span>
      </div>
    </div>
    ${trendHtml}
    ${receiptHtml}
    <div class="v4-subhead"><h3>${t('최근 기록', 'Recent log')}</h3></div>
    <div class="v4-log-list">${logsHtml}</div>
  `;
}

// =========================================================================
// MODALS (STORY ARC, RELIC DRAFT, KARMA TREE, CODEX, ENDING)
// =========================================================================
function renderActiveEventModal() {
  const ev = state.activeEvent;
  if (!ev) return '';
  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-card">
        <div class="v4-event-head">
          <div class="v4-event-portrait">
            <img src="${NPC_SRC[ev.npcKey] || NPC_SRC.rookie}" alt="" />
          </div>
          <div>
            <div class="v4-event-kicker ${ev.arcId ? '' : 'is-muted'}">${ev.arcId ? t(`스토리 · ${ev.stage}/4`, `STORY · ${ev.stage}/4`) : t('돌발 상황', 'SURPRISE EVENT')}</div>
            <h2 class="v4-event-title">${t(ev.titleKo, ev.titleEn)}</h2>
            <p class="v4-event-body">${t(ev.bodyKo, ev.bodyEn)}</p>
          </div>
        </div>
        <div class="v4-choices">
          ${ev.choices.map((c, idx) => {
            const ok = checkChoiceReq(state, c.req);
            const reqLabels = [];
            if (c.req?.minSpec) reqLabels.push(t(`실력 ${c.req.minSpec}+`, `Skill ${c.req.minSpec}+`));
            if (c.req?.minPolitics) reqLabels.push(t(`처세 ${c.req.minPolitics}+`, `Politics ${c.req.minPolitics}+`));
            if (c.req?.minCashMan) reqLabels.push(t(`현금 ${formatMoney(c.req.minCashMan, 'ko')}+`, `Cash ${formatMoney(c.req.minCashMan, 'en')}+`));
            if (c.req?.minAiLv) reqLabels.push(`AI Lv.${c.req.minAiLv}+`);
            if (c.req?.rateType) reqLabels.push(c.req.rateType === 'FIXED' ? t('고정금리', 'Fixed rate') : t('변동금리', 'Floating rate'));
            const { chips } = choiceEffectChips(c);
            const metaParts = [];
            if (reqLabels.length) metaParts.push(`<span class="v4-req ${ok ? 'is-ok' : 'is-bad'}">${t('조건', 'Req')} · ${reqLabels.join(' / ')}</span>`);
            chips.forEach(ch => metaParts.push(`<span class="v4-delta-${ch.tone}">${ch.text}</span>`));
            if (c.nextStage) metaParts.push(`<span class="v4-boomerang">${t(`${c.delayMonths || 4}개월 뒤 후속 사건`, `Follow-up in ${c.delayMonths || 4} mo`)}</span>`);
            return `
              <button class="v4-choice" data-act="event-choice" data-idx="${idx}" ${!ok ? 'disabled' : ''}>
                <span class="v4-choice-label"><span class="v4-choice-num">${idx + 1}.</span>${t(c.labelKo, c.labelEn)}</span>
                ${metaParts.length ? `<span class="v4-choice-meta">${metaParts.join('<span class="v4-dotsep">·</span>')}</span>` : ''}
              </button>`;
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
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-card v4-modal-wide">
        <div class="v4-modal-head">
          <div class="v4-modal-head-main">
            <div class="v4-modal-kicker">${t('분기 보상', 'QUARTERLY REWARD')}</div>
            <h2 class="v4-modal-title">${t('비법 카드 1장을 고르세요', 'Pick one secret relic')}</h2>
            <p class="v4-modal-sub">${full
              ? t('카드 칸이 가득 찼습니다. 새 카드를 고른 뒤 바꿀 기존 카드를 선택하세요.', 'Your slots are full. Pick a new card, then choose one to replace.')
              : t('매달 정산 배수를 키워 주는 비법 카드입니다. 하나를 선택하세요.', 'Relics multiply your monthly payout. Choose one.')}</p>
          </div>
          <span class="v4-slots-note">${t(`장착 ${state.relics.length}/${maxSlots}`, `Slots ${state.relics.length}/${maxSlots}`)}</span>
        </div>

        <div class="v4-draft-grid">
          ${state.draftOffer.map(rid => {
            const r = RELIC_MAP[rid];
            if (!r) return '';
            const rarity = r.rarity.charAt(0) + r.rarity.slice(1).toLowerCase();
            return `
              <button class="v4-draft-card ${pendingDraftRelicId === rid ? 'is-pending' : ''}" data-act="pick-draft" data-id="${rid}">
                <span class="v4-draft-rarity"><span class="v4-rdot rarity-${rarity}"></span>${r.rarity}</span>
                <span class="v4-draft-name">${t(r.nameKo, r.nameEn)}</span>
                <span class="v4-draft-desc">${t(r.descKo, r.descEn)}</span>
                <span class="v4-draft-cta">${t('이 카드 받기 →', 'Take this card →')}</span>
              </button>`;
          }).join('')}
        </div>

        ${pendingDraftRelicId ? `
          <div class="v4-swap-box">
            <div class="v4-swap-title">${t(`바꿀 기존 카드를 선택하세요. 새 카드: ${RELIC_MAP[pendingDraftRelicId]?.nameKo || ''}`, `Choose a relic to replace. New card: ${RELIC_MAP[pendingDraftRelicId]?.nameEn || ''}`)}</div>
            <div class="v4-chip-list">
              ${state.relics.map((eid, idx) => `<button class="v4-chip-btn" data-act="swap-draft" data-idx="${idx}">${t(RELIC_MAP[eid]?.nameKo, RELIC_MAP[eid]?.nameEn)}</button>`).join('')}
            </div>
          </div>` : ''}

        <div class="v4-modal-actions is-spread">
          <button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="reroll-draft" ${state.rerollsLeft <= 0 && state.cash < 300 ? 'disabled' : ''}>
            ${state.rerollsLeft > 0 ? t(`무료 리롤 (${state.rerollsLeft}회 남음)`, `Free reroll (${state.rerollsLeft} left)`) : t('리롤 (-300만)', 'Reroll (-300)')}
          </button>
          <button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="skip-draft">${t('건너뛰고 +150만 받기', 'Skip and take +150')}</button>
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
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-card">
        <div class="v4-ending-hero">
          <img src="${BG_SRC[endObj.bgKey] || BG_SRC.tier1}" alt="" />
          <div class="v4-ending-overlay">
            <img class="v4-ending-avatar" src="${NPC_SRC[endObj.npcKey] || NPC_SRC.rookie}" alt="" />
            <div>
              <span class="v4-ending-tier ${isBad ? 'is-bad' : 'is-good'}">${endObj.tier} ENDING</span>
              <h2 class="v4-ending-title">${t(endObj.nameKo, endObj.nameEn)}</h2>
            </div>
          </div>
        </div>

        <div class="v4-ending-stats">
          <div class="v4-stat-box"><div class="v4-stat-lbl">${t('최종 순자산', 'Final net worth')}</div><div class="v4-stat-val">${formatMoney(nw, meta.lang)}</div></div>
          <div class="v4-stat-box"><div class="v4-stat-lbl">${t('전국 상위', 'National top')}</div><div class="v4-stat-val">${calcNationalPercentile(nw)}</div></div>
          <div class="v4-stat-box"><div class="v4-stat-lbl">${t('획득 카르마', 'Karma earned')}</div><div class="v4-stat-val is-accent">+${state.karmaAwarded}K</div></div>
          <div class="v4-stat-box"><div class="v4-stat-lbl">${t('엔딩 도감', 'Endings')}</div><div class="v4-stat-val">${meta.unlockedEndings.length}/20</div></div>
        </div>

        ${isBad && !state.timeMachineUsed && state.snapshotsRing.length > 0 ? `
          <button class="v4-choice is-accent" data-act="time-machine">
            <span class="v4-choice-label">${t('6개월 전으로 타임머신 긴급 복구', 'Time machine — go back 6 months')}</span>
            <span class="v4-choice-sub">${t('1회 한정 · 이번 엔딩을 되돌리고 이어서 플레이합니다.', 'Once per run · Undo this ending and keep playing.')}</span>
          </button>` : ''}

        <div class="v4-modal-actions">
          <button class="v4-btn v4-btn-accent" data-act="open-karma-after-end">${t('전생 특전 찍고 다음 판 →', 'Spend Karma & start next run →')}</button>
          <button class="v4-btn v4-btn-ghost" data-act="export-png">${t('결과 카드 저장', 'Save result card')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderKarmaModal() {
  if (modalOverlay !== 'karma') return '';
  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-card v4-modal-mid">
        <div class="v4-modal-head">
          <div class="v4-modal-head-main">
            <div class="v4-modal-kicker">${t('다회차 영구 특전', 'PERMANENT PRESTIGE')}</div>
            <h2 class="v4-modal-title">${t('전생 특전', 'Karma perks')}</h2>
            <p class="v4-modal-sub">${t('엔딩을 볼 때마다 쌓이는 카르마로 다음 판의 시작을 바꿉니다.', 'Spend Karma earned from endings to change how your next run starts.')}</p>
          </div>
          <div class="v4-karma-count">${meta.karma}K</div>
        </div>
        <div class="v4-karma-grid">
          ${KARMA_PERKS.map(p => {
            const lv = perkLv(meta, p.id);
            const maxed = lv >= p.costs.length;
            const cost = maxed ? 0 : p.costs[lv];
            return `
              <button class="v4-karma-card" data-act="buy-karma" data-id="${p.id}" ${maxed || meta.karma < cost ? 'disabled' : ''}>
                <span class="v4-karma-top">
                  <span class="v4-karma-name">${t(p.nameKo, p.nameEn)}</span>
                  <span class="v4-karma-meta ${maxed ? 'is-max' : (meta.karma >= cost ? 'is-buy' : '')}">${maxed ? t('최고 단계', 'MAX') : `Lv.${lv}/${p.maxLevel} · ${cost}K`}</span>
                </span>
                <span class="v4-karma-desc">${t(p.descKo, p.descEn)}</span>
              </button>`;
          }).join('')}
        </div>
        <div class="v4-modal-actions">
          <button class="v4-btn v4-btn-ghost" data-act="close-modal-title">${t('닫기', 'Close')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderCodexModal() {
  if (modalOverlay !== 'codex') return '';
  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-card v4-modal-mid">
        <div class="v4-modal-head">
          <div class="v4-modal-head-main">
            <div class="v4-modal-kicker is-muted">${t('수집 도감', 'COLLECTION')}</div>
            <h2 class="v4-modal-title">${t(`엔딩 ${meta.unlockedEndings.length}/20 · 업적 ${meta.unlockedAchievements.length}/${ACHIEVEMENTS.length}`, `Endings ${meta.unlockedEndings.length}/20 · Achievements ${meta.unlockedAchievements.length}/${ACHIEVEMENTS.length}`)}</h2>
          </div>
          <button class="modal-close" data-act="close-modal" aria-label="${t('닫기', 'Close')}">×</button>
        </div>
        <div class="v4-modal-sec">${t(`멀티 엔딩 ${ENDINGS.length}종`, `${ENDINGS.length} endings`)}</div>
        <div class="v4-codex-grid">
          ${ENDINGS.map(e => {
            const got = meta.unlockedEndings.includes(e.id);
            return `<div class="v4-codex-item ${got ? 'is-got' : 'is-locked'}"><span class="v4-codex-dot"></span><div class="v4-codex-body"><div class="v4-codex-name">${got ? t(e.nameKo, e.nameEn) : '???'}</div><div class="v4-codex-meta">${e.tier} · +${e.karmaBonus}K</div></div></div>`;
          }).join('')}
        </div>
        <div class="v4-modal-sec">${t(`업적 ${ACHIEVEMENTS.length}종`, `${ACHIEVEMENTS.length} achievements`)}</div>
        <div class="v4-codex-grid">
          ${ACHIEVEMENTS.map(a => {
            const got = meta.unlockedAchievements.includes(a.id);
            return `<div class="v4-codex-item ${got ? 'is-got' : 'is-locked'}"><span class="v4-codex-dot"></span><div class="v4-codex-body"><div class="v4-codex-name">${t(a.nameKo, a.nameEn)}</div></div></div>`;
          }).join('')}
        </div>
        <div class="v4-modal-actions">
          <button class="v4-btn v4-btn-ghost" data-act="close-modal">${t('닫기', 'Close')}</button>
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
  const rarity = r.rarity.charAt(0) + r.rarity.slice(1).toLowerCase();
  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-card v4-modal-sm">
        <div class="v4-modal-head">
          <div class="v4-modal-head-main">
            <div class="v4-inspect-meta"><span class="v4-rdot rarity-${rarity}"></span>${r.rarity} · ${r.tag}</div>
            <h3 class="v4-inspect-title">${t(r.nameKo, r.nameEn)}</h3>
          </div>
          <button class="modal-close" data-act="close-modal" aria-label="${t('닫기', 'Close')}">×</button>
        </div>
        <p class="v4-inspect-desc">${t(r.descKo, r.descEn)}</p>
        <div class="v4-modal-actions is-spread">
          <button class="v4-btn v4-btn-ghost v4-btn-sm is-danger" data-act="sell-relic" data-idx="${inspectRelicIdx}">${t('처분 (+150만)', 'Sell (+150)')}</button>
          <button class="v4-btn v4-btn-ghost v4-btn-sm" data-act="close-modal">${t('닫기', 'Close')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderVipModal() {
  if (modalOverlay !== 'vip') return '';
  return `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="modal-card v4-modal-sm">
        <div class="v4-modal-head">
          <div class="v4-modal-head-main">
            <div class="v4-modal-kicker">${t('후원자 팩', 'SUPPORTER PACK')}</div>
            <h2 class="v4-modal-title">Executive Founder Pack</h2>
          </div>
          <button class="modal-close" data-act="close-modal" aria-label="${t('닫기', 'Close')}">×</button>
        </div>
        <p class="v4-modal-sub">${t('Itch.io $1.99 서포터 팩에 동봉된 VIP 코드를 입력하면 +300 카르마와 골드 시그니엘 프레임이 영구 적용됩니다.', 'Enter the VIP code from the $1.99 Itch.io Supporter Pack to unlock +300 Karma and the Golden Signiel frame permanently.')}</p>
        <input id="vip-code-input" class="v4-input" type="text" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SIGNIEL2027" aria-label="VIP Code" />
        <div class="v4-modal-actions">
          <button class="v4-btn v4-btn-ghost" data-act="close-modal">${t('취소', 'Cancel')}</button>
          <button class="v4-btn v4-btn-accent" data-act="submit-vip">${t('코드 등록', 'Redeem code')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderPlayScreen() {
  if (!tabUnlocked(activeTab)) activeTab = 'career';
  const tabBody = activeTab === 'career' ? renderCareerTab()
    : activeTab === 'invest' ? renderInvestTab()
    : activeTab === 'side' ? renderSideTab()
    : renderRelicsAndLogTab();
  const ready = state.apLeft <= 0;
  const autoOn = isAutoMonthOn();
  const payLabel = autoPending ? t('다음 달로 넘어가는 중… (바로 가기)', 'Advancing… (tap to skip)')
    : ready ? t('월급날 정산 받기 →', 'Go to payday →')
    : t(`남은 행동 마치고 월급날 가기 (${state.apLeft}회 남음)`, `Skip remaining actions & go to payday (${state.apLeft} left)`);

  return `
    <main class="v4-play-grid">
      <section class="v4-left">
        ${renderVisualStage()}
        ${renderStatsAndRelics()}
      </section>
      <section class="v4-right">
        ${renderTabsBar()}
        ${renderDeckHeader()}
        ${tabBody}
        <div class="v4-payday-bar">
          <button class="v4-btn-payday ${ready ? 'is-ready' : ''}" data-act="end-month">${payLabel}</button>
        </div>
        <div class="v4-under-bar">
          <button class="v4-textbtn ${autoOn ? 'is-on' : ''}" data-act="toggle-auto" title="${t('행동력을 다 쓰면 자동으로 다음 달로 넘어갑니다', 'Auto-advance when AP reaches zero')}">${autoOn ? t('월급날 자동 진행 켜짐', 'Auto payday on') : t('월급날 자동 진행 꺼짐', 'Auto payday off')}</button>
        </div>
      </section>
    </main>
    ${renderActiveEventModal()}
    ${!state.activeEvent && !state.ended ? renderRelicDraftModal() : ''}
    ${renderEndingModal()}
  `;
}

function render() {
  const overlayModals = `${renderKarmaModal()}${renderCodexModal()}${renderRelicInspectModal()}${renderVipModal()}`;
  $root.innerHTML = `
    <div class="v4-wrap">
      ${renderTopBar()}
      ${screen === 'title' ? renderTitleScreen() : renderPlayScreen()}
    </div>
    ${overlayModals}
    ${toastMsg ? `<div class="toast-bar" role="status">${toastMsg}</div>` : ''}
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
    cancelAutoMonth(true);
    sfx.tab();
    if (state && !state.ended) saveRun(state);
    screen = 'title';
    modalOverlay = null;
    render();
  } else if (act === 'toggle-hard') {
    hardModeToggle = !hardModeToggle;
    sfx.punch();
    render();
  } else if (act === 'start-origin') {
    cancelAutoMonth(true);
    sfx.punch();
    if (e.clientX) spawnBurst(e.clientX, e.clientY, 'gold');
    state = createNewRun(el.dataset.id, meta, { hardMode: hardModeToggle });
    saveRun(state);
    screen = 'play';
    activeTab = 'career';
    speech = { ko: '10년 한 판 시작이다. 첫 달 선택을 골라봐.', en: 'Ten years, one run. Make your first move.', mood: '' };
    flashStats = {};
    floatPops = [];
    render();
  } else if (act === 'resume-run') {
    cancelAutoMonth(true);
    const saved = loadRun();
    if (saved) {
      state = saved;
      screen = 'play';
      if (!tabUnlocked(activeTab)) activeTab = 'career';
      speech = null;
      flashStats = {};
      sfx.punch();
      render();
    }
  } else if (act === 'discard-run') {
    clearSavedRun();
    speech = null;
    sfx.loss();
    render();
  } else if (act === 'tab') {
    cancelAutoMonth(true);
    activeTab = el.dataset.tab;
    sfx.tab();
    render();
  } else if (act === 'locked-tab') {
    const need = Number(el.dataset.need || 2);
    cancelAutoMonth(true);
    sfx.loss();
    showToast(`${need}개월차에 열립니다. 지금은 회사생활 카드로 돈을 모아보세요.`, `Unlocks at Month ${need}. Focus on your Career cards for now.`);
  } else if (act === 'toggle-auto') {
    const cur = isAutoMonthOn();
    autoMonthPref = !cur;
    try { localStorage.setItem('koffice_auto_month', autoMonthPref ? '1' : '0'); } catch {}
    sfx.click();
    if (autoMonthPref) {
      if (!scheduleAutoMonth()) render();
    } else {
      cancelAutoMonth(true);
      render();
    }
  } else if (act === 'tap-portrait') {
    speech = null;
    sfx.tab();
    render();
  } else if (act === 'cycle-speed') {
    cancelAutoMonth(true);
    state.settleSpeed = state.settleSpeed === 1 ? 2 : (state.settleSpeed === 2 ? 0 : 1);
    sfx.click();
    render();
  } else if (act === 'career-act') {
    const before = snapshotStats();
    const r = performCareerAction(state, el.dataset.id);
    if (r.ok) {
      sfx.punch();
      const ui = ACTION_UI[el.dataset.id];
      if (ui) setSpeech(rndPick(ui.reactionKo), rndPick(ui.reactionEn), '');
      const toneMap = { cyan: 'cyan', rose: 'bad', emerald: 'good', gold: 'gold', violet: 'violet' };
      spawnBurst(e.clientX, e.clientY, toneMap[ui?.tone] || 'cyan');
      saveRun(state);
      applyActionFeedback(before);
      if (!scheduleAutoMonth()) render();
    } else if (r.reasonKo) {
      sfx.loss();
      showToast(r.reasonKo, r.reasonEn);
    }
  } else if (act === 'accept-offer') {
    const before = snapshotStats();
    const r = acceptJobOffer(state, Number(el.dataset.idx));
    if (r.ok) {
      sfx.levelUp();
      spawnBurst(e.clientX, e.clientY, 'gold');
      setSpeech('이직 성공. 연봉이 점프했다.', 'New job. Pay jumped.', 'gold');
      saveRun(state);
      applyActionFeedback(before);
      render();
    }
  } else if (act === 'buy-asset') {
    const r = buyMarketAsset(state, el.dataset.id, Number(el.dataset.amt));
    if (r.ok) {
      sfx.coin(false);
      setSpeech('매수 완료. 오르면 좋겠다.', 'Bought. Fingers crossed.', '');
      spawnFloat(t('매수 완료', 'Bought'), 'good');
      saveRun(state);
      render();
    }
  } else if (act === 'sell-asset') {
    const r = sellMarketAsset(state, el.dataset.id, Number(el.dataset.frac));
    if (r.ok) {
      r.profit >= 0 ? sfx.coin(true) : sfx.loss();
      setSpeech(r.profit >= 0 ? '매도 완료. 이익을 실현했다.' : '손절. 다음 기회를 노려야지.', r.profit >= 0 ? 'Sold for profit.' : 'Cut losses. Next time.', r.profit >= 0 ? 'gold' : 'bad');
      spawnFloat(formatMoney(r.profit, meta.lang, true), r.profit >= 0 ? 'good' : 'bad');
      saveRun(state);
      render();
    }
  } else if (act === 'upgrade-home') {
    const r = upgradeHousing(state, Number(el.dataset.tier), el.dataset.lev === '1');
    if (r.ok) {
      sfx.levelUp();
      speech = { ko: '집이 커졌다. 이제 진짜 서울 시민이다.', en: 'New home unlocked.', mood: 'gold' };
      triggerStageShake();
      saveRun(state);
      render();
    } else if (r.reasonKo) {
      sfx.loss();
      showToast(r.reasonKo, r.reasonEn);
    }
  } else if (act === 'repay-debt') {
    const r = repayDebt(state, 5000);
    if (r.ok) {
      sfx.coin(false);
      setSpeech('빚 청산. 어깨가 가볍다.', 'Debt cleared. Lighter already.', 'gold');
      spawnFloat(t('빚 갚음', 'Debt paid'), 'good');
      saveRun(state);
      render();
    }
  } else if (act === 'work-side') {
    const before = snapshotStats();
    const r = workSideHustle(state, el.dataset.id);
    if (r.ok) {
      sfx.punch();
      spawnBurst(e.clientX, e.clientY, 'violet');
      setSpeech('부업 수익 발생. 통장이 두둑해진다.', 'Side income incoming.', '');
      saveRun(state);
      applyActionFeedback(before);
      if (!scheduleAutoMonth()) render();
    } else if (r.reasonKo) {
      sfx.loss();
      showToast(r.reasonKo, r.reasonEn);
    }
  } else if (act === 'auto-side') {
    const r = automateSideHustle(state, el.dataset.id);
    if (r.ok) {
      sfx.levelUp();
      setSpeech('자동화 완료. 이제 자도 돈이 들어온다.', 'Automated. Passive income is live.', 'gold');
      spawnFloat(t('자동화 완료', 'Automated'), 'good');
      saveRun(state);
      render();
    } else if (r.reasonKo) {
      sfx.loss();
      showToast(r.reasonKo, r.reasonEn);
    }
  } else if (act === 'form-corp') {
    const before = snapshotStats();
    const r = incorporateCompany(state, el.dataset.quit === '1');
    if (r.ok) {
      sfx.levelUp();
      speech = { ko: '법인 설립. 이제 나도 사장님이다.', en: 'Corp formed. Boss life.', mood: 'gold' };
      triggerStageShake();
      saveRun(state);
      applyActionFeedback(before);
      if (!scheduleAutoMonth()) render();
    } else if (r.reasonKo) {
      sfx.loss();
      showToast(r.reasonKo, r.reasonEn);
    }
  } else if (act === 'repeat-routine') {
    const before = snapshotStats();
    const r = repeatLastRoutine(state);
    if (r.ok) {
      sfx.punch();
      sfx.comboTrigger(2);
      setSpeech(r.stoppedWarning ? '루틴을 반복하다 몸이 버티지 못했다.' : '지난달 루틴을 한 번에 반복했다.', r.stoppedWarning ? 'Routine stopped. Too exhausted.' : 'Repeated last month’s routine.', r.stoppedWarning ? 'bad' : '');
      saveRun(state);
      applyActionFeedback(before);
      if (!scheduleAutoMonth()) render();
    } else if (r.reasonKo) {
      sfx.loss();
      showToast(r.reasonKo, r.reasonEn);
    }
  } else if (act === 'end-month') {
    cancelAutoMonth(true);
    runAnimatedEndMonth();
  } else if (act === 'event-choice') {
    const before = snapshotStats();
    const r = resolveEventChoice(state, meta, Number(el.dataset.idx));
    if (r.ok) {
      if (r.instantMultPreview) {
        sfx.comboTrigger(3);
        setSpeech(`이번 달 배수 x${r.instantMultPreview} 발동. 월급날이 기대된다.`, `This month’s multiplier x${r.instantMultPreview} activated.`, 'gold');
        spawnFloat(`x${r.instantMultPreview}!`, 'good');
        triggerStageShake();
      } else {
        sfx.punch();
        setSpeech('결정했다. 결과는 통장과 체력으로 증명된다.', 'Choice locked in.', '');
      }
      if (e.clientX) spawnBurst(e.clientX, e.clientY, 'gold');
      if (!state.ended) saveRun(state);
      applyActionFeedback(before);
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
      if (r.ok) {
        pendingDraftRelicId = null;
        sfx.levelUp();
        speech = { ko: `비법 카드 [${RELIC_MAP[rid]?.nameKo}] 획득!`, en: `Relic [${RELIC_MAP[rid]?.nameEn}] acquired!`, mood: 'gold' };
        spawnFloat(t('비법 획득', 'Relic acquired'), 'good');
        saveRun(state);
        render();
      }
    }
  } else if (act === 'swap-draft') {
    if (pendingDraftRelicId) {
      const r = pickRelicFromDraft(state, pendingDraftRelicId, Number(el.dataset.idx));
      if (r.ok) {
        pendingDraftRelicId = null;
        sfx.levelUp();
        speech = { ko: `비법 카드 [${RELIC_MAP[r.relicId || pendingDraftRelicId]?.nameKo || 'NEW'}]로 교체 완료!`, en: 'Relic swapped in!', mood: 'gold' };
        saveRun(state);
        render();
      }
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
      sfx.coin(false);
      render();
    }
  } else if (act === 'skip-draft') {
    state.draftOffer = null;
    pendingDraftRelicId = null;
    state.cash += 150;
    sfx.coin(false);
    spawnFloat('+150만', 'good');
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
    cancelAutoMonth(true);
    if (act === 'open-karma-after-end') screen = 'title';
    modalOverlay = 'karma';
    sfx.tab();
    render();
  } else if (act === 'open-codex') {
    cancelAutoMonth(true);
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
        showToast('시그니엘 VIP Founder 해금. +300 카르마와 골드 프레임이 적용되었습니다.', 'Signiel VIP Founder unlocked. +300 Karma and the Gold frame are active.');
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

// Arcade ripple ink on press (before click re-render swaps the DOM)
$root.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.v4-action-card, .v4-origin-card, .v4-btn-payday, .v4-draft-card, .v4-choice, .v4-offer-btn');
  if (!el || el.disabled) return;
  const rect = el.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 1.5;
  const ink = document.createElement('span');
  ink.className = 'ripple-ink';
  ink.style.width = ink.style.height = size + 'px';
  ink.style.left = (e.clientX - rect.left - size / 2) + 'px';
  ink.style.top = (e.clientY - rect.top - size / 2) + 'px';
  el.appendChild(ink);
  setTimeout(() => ink.remove(), 480);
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
