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
// PLAIN-KOREAN UI COPY (v3 UX overhaul: no jargon, big clear choices)
// =========================================================================
const ACTION_ORDER = ['ACT_DEEP_WORK', 'ACT_CRUNCH_OT', 'ACT_THERAPY_LEAVE', 'ACT_LINE_POLITICS', 'ACT_AI_AUTOMATE', 'ACT_HEADHUNTER'];
const ACTION_UI = {
  ACT_DEEP_WORK: {
    tone: 'cyan', icon: '💻',
    ko: { name: '집중해서 일하기', sub: '가장 안전한 승진 기본기', pills: [['📊', '실적 +14', 'good'], ['🛠', '실력 +3', 'cyan'], ['❤️', '체력 -9', 'bad']] },
    en: { name: 'Focus & Work', sub: 'The safe promotion builder', pills: [['📊', 'KPI +14', 'good'], ['🛠', 'Skill +3', 'cyan'], ['❤️', 'HP -9', 'bad']] },
    reactionKo: ['집중 끝! 실적이 쑥 올랐다.', '오늘 일이 술술 풀리네 ㅋㅋ', '딥워크 성공! 승진에 한 걸음.'],
    reactionEn: ['Deep focus done! KPI up.', 'Crushed it today!']
  },
  ACT_CRUNCH_OT: {
    tone: 'rose', icon: '🔥',
    ko: { name: '야근하고 수당 받기', sub: '실적 폭발! 대신 몸이 갈려요', pills: [['📊', '실적 +22', 'good'], ['💵', '야근수당 즉시', 'gold'], ['❤️', '체력 -20', 'bad'], ['🧠', '멘탈 -13', 'bad']] },
    en: { name: 'Overtime Grind', sub: 'Big KPI & instant OT pay, heavy drain', pills: [['📊', 'KPI +22', 'good'], ['💵', 'Instant OT pay', 'gold'], ['❤️', 'HP -20', 'bad'], ['🧠', 'Mental -13', 'bad']] },
    reactionKo: ['야근 완료… 통장은 웃고 몸은 운다 ㅋㅋ', '수당 들어왔다! 근데 눈이 침침해…'],
    reactionEn: ['OT done! Paid, but exhausted…', 'Money in, HP out.']
  },
  ACT_THERAPY_LEAVE: {
    tone: 'cyan', icon: '☕',
    ko: { name: '연차 쓰고 푹 쉬기', sub: '체력·멘탈 회복! 번아웃 탈출', pills: [['❤️', '체력 +28', 'good'], ['🧠', '멘탈 +30', 'good'], ['🌴', '번아웃 해제', 'cyan']] },
    en: { name: 'Take PTO & Rest', sub: 'Recover HP & sanity, clear burnout', pills: [['❤️', 'HP +28', 'good'], ['🧠', 'Mental +30', 'good'], ['🌴', 'Clears burnout', 'cyan']] },
    reactionKo: ['아아… 연차 최고! 체력 회복 완료.', '오늘은 아무 생각 안 해도 돼 ㅋㅋ'],
    reactionEn: ['PTO = best day ever!', 'Recharged to the max!']
  },
  ACT_LINE_POLITICS: {
    tone: 'gold', icon: '🍻',
    ko: { name: '회식으로 라인 타기', sub: '상사에게 찍히는 처세술', pills: [['🤝', '처세 +14', 'good'], ['👍', '상사 호감 +18', 'good'], ['🧠', '멘탈 -7', 'bad'], ['💸', '-15만', 'bad']] },
    en: { name: 'Team Dinner Politics', sub: 'Win over the boss with BBQ & drinks', pills: [['🤝', 'Politics +14', 'good'], ['👍', 'Boss favor +18', 'good'], ['🧠', 'Mental -7', 'bad'], ['💸', '-150K', 'bad']] },
    reactionKo: ['한 잔 하니 상사가 형님 된다 ㅋㅋ', '회식 테이블 분위기 장악 완료!'],
    reactionEn: ['One drink and the boss loves you!', 'Table conquered!']
  },
  ACT_AI_AUTOMATE: {
    tone: 'violet', icon: '🤖',
    ko: { name: 'AI 비서 만들기', sub: '한 번 만들면 평생 일이 빨라져요', pills: [['⚡', '본업·부업 효율 +25%', 'violet'], ['🤖', '최대 3단계', 'violet'], ['🛠', '실력 25 필요', '']] },
    en: { name: 'Build an AI Assistant', sub: 'Permanent +25% work & side efficiency', pills: [['⚡', 'Work & side +25%', 'violet'], ['🤖', 'Up to Lv.3', 'violet'], ['🛠', 'Needs Skill 25', '']] },
    reactionKo: ['AI 비서 합류! 이제 일이 두 배 빨라진다.', '자동화 성공! 야근이 줄어들지도?'],
    reactionEn: ['AI assistant online!', 'Automation success!']
  },
  ACT_HEADHUNTER: {
    tone: 'emerald', icon: '🎯',
    ko: { name: '이직 면접 보기', sub: '연봉 점프 오퍼 2장을 뽑아요', pills: [['💰', '연봉 +8~32%', 'good'], ['🦄', '스톡옵션 오퍼', 'violet'], ['🕒', '6개월 쿨타임', '']] },
    en: { name: 'Headhunter Interview', sub: 'Draw 2 job offers with a pay jump', pills: [['💰', 'Pay +8~32%', 'good'], ['🦄', 'Stock options', 'violet'], ['🕒', '6-mo cooldown', '']] },
    reactionKo: ['헤드헌터 전화 왔다! 오퍼 확인해봐.', '이직 오퍼 2장 도착! 판을 바꿀 기회!'],
    reactionEn: ['Headhunter called! 2 offers in!', 'Two offers arrived!']
  }
};

const ORIGIN_UI = {
  ORIGIN_PANGYO_DEV: {
    tone: 'cyan', ribbonKo: '👍 초보 추천', ribbonEn: '👍 Beginner Pick',
    jobKo: '판교 IT 개발자', jobEn: 'Pangyo IT Developer',
    traitKo: '월급은 높지만 야근에 멘탈이 약해요. AI 자동화의 달인!',
    traitEn: 'High pay, fragile sanity. AI automation master!',
    bonusKo: '첫 야근은 수당 두 배 · AI 자동화 특화', bonusEn: 'Double OT pay & AI automation edge'
  },
  ORIGIN_YEOUIDO_ANT: {
    tone: 'gold', ribbonKo: '💎 안정형', ribbonEn: '💎 Steady Pick',
    jobKo: '여의도 대기업 재무', jobEn: 'Yeouido Corp Finance',
    traitKo: '목돈과 멘탈이 든든해요. 주식·배당·부동산에 강함!',
    traitEn: 'Solid seed cash & sanity. Strong at stocks, dividends & realty!',
    bonusKo: '시작 현금 3,500만 · 멘탈 80', bonusEn: 'Starts with 35M cash & 80 sanity'
  },
  ORIGIN_ROOM_HUSTLER: {
    tone: 'violet', ribbonKo: '🚀 성장형', ribbonEn: '🚀 Growth Pick',
    jobKo: '고시원 N잡러 마케터', jobEn: 'Goshiwon Side-Hustler',
    traitKo: '현금은 적지만 체력·멘탈이 강철! 부업 성장이 폭발해요.',
    traitEn: 'Low cash, iron grit. Side hustles explode!',
    bonusKo: '블로그 부업 Lv.1 시작 · 멘탈 85', bonusEn: 'Starts with Blog Lv.1 & 85 sanity'
  }
};

const SPEECH_TIPS = [
  { ko: '회식은 처세, 야근은 실적이야 ㅋㅋ', en: 'Dinner = politics, OT = KPI. ㅋㅋ' },
  { ko: '2개월차부터 주식이 열려! 조금만 버텨!', en: 'Stocks unlock at Month 2!' },
  { ko: '월급날이 제일 설레지…', en: 'Payday is the best day…' },
  { ko: '체력 0 되면 큰일 나! 연차 챙겨!', en: 'HP 0 = disaster! Take PTO!' },
  { ko: '비법 카드가 겹치면 배수가 터진다!', en: 'Stack relics to explode your multiplier!' },
  { ko: '고시원에서 시그니엘까지 10년이야!', en: 'Goshiwon to Signiel in 10 years!' }
];

const TAB_DEFS = [
  { id: 'career', icon: '💼', ko: '회사생활', en: 'Career', unlockMonth: 1 },
  { id: 'invest', icon: '📈', ko: '재테크', en: 'Invest', unlockMonth: 2 },
  { id: 'side', icon: '🚀', ko: '부업', en: 'Side', unlockMonth: 3 },
  { id: 'relics', icon: '🧾', ko: '영수증', en: 'Receipt', unlockMonth: 2 }
];

function t(ko, en) {
  return meta.lang === 'en' ? en : ko;
}

// Store builds (e.g. ONE store) hide external DLC/store links to keep store review clean.
function isOneStorePlatform() {
  return typeof window !== 'undefined' && window.__KOFFICE_PLATFORM__ === 'onestore';
}

// ---------- v3 flow & game-feel helpers ----------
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
  speech = { ko, en, mood };
}

function spawnFloat(text, tone = '') {
  if (!text) return;
  spawnFloats([{ text, tone }]);
}

function spawnFloats(items) {
  if (!items || !items.length) return;
  const ids = [];
  const maxPops = (typeof window !== 'undefined' && window.innerWidth <= 640) ? 3 : 5;
  floatPops = [];
  items.slice(0, maxPops).forEach((it, i) => {
    const id = Date.now() + Math.random() + i;
    ids.push(id);
    floatPops.push({ id, text: it.text, tone: it.tone || '' });
  });
  render();
  setTimeout(() => {
    floatPops = floatPops.filter(p => !ids.includes(p.id));
    if (floatPops.length === 0) render();
  }, 1400);
}

function snapshotStats() {
  return { cash: state.cash, hp: state.hp, mental: state.mental, kpi: state.kpi, spec: state.spec, politics: state.politics, ptoDays: state.ptoDays };
}

function applyActionFeedback(before, opts = {}) {
  const pops = [];
  const add = (key, icon, ko, en, good) => {
    const d = state[key] - before[key];
    if (Math.abs(d) >= 0.5) {
      const val = (d > 0 ? '+' : '') + d;
      pops.push({ text: `${icon} ${t(ko, en)} ${val}`, tone: good ? 'good' : 'bad' });
      flashStats[key] = good ? 'up' : 'down';
    }
  };
  add('kpi', '📊', '실적', 'KPI', true);
  add('spec', '🛠', '실력', 'Skill', true);
  add('politics', '🤝', '처세', 'Politics', true);
  add('hp', '❤️', '체력', 'HP', false);
  add('mental', '🧠', '멘탈', 'Mental', false);
  add('ptoDays', '🏖', '연차', 'PTO', false);
  const cashDelta = state.cash - before.cash;
  if (Math.abs(cashDelta) >= 1) {
    pops.push({ text: `💵 ${formatMoney(cashDelta, meta.lang, true)}`, tone: cashDelta > 0 ? 'good' : 'bad' });
    flashStats.cash = cashDelta > 0 ? 'up' : 'down';
  }
  if (opts.extra) pops.push(...opts.extra);
  flashStats._t = Date.now();
  if (pops.length) spawnFloats(pops);
  setTimeout(() => { if (flashStats._t && Date.now() - flashStats._t >= 650) { flashStats = {}; } }, 780);
}

function flashClass(key) {
  if (!flashStats[key]) return '';
  if (flashStats._t && Date.now() - flashStats._t > 800) return '';
  return 'flash-' + flashStats[key];
}

function statFlashClass(key) {
  if (!flashStats[key]) return '';
  if (flashStats._t && Date.now() - flashStats._t > 800) return '';
  return flashStats[key] === 'up' ? 'flash-up' : 'flash-down';
}

function spawnBurst(x, y, tone = 'cyan') {
  if (typeof document === 'undefined' || x == null || y == null) return;
  const colors = { cyan: '#38bdf8', good: '#34d399', gold: '#fbbf24', bad: '#fb7185', violet: '#c084fc' };
  const color = colors[tone] || colors.cyan;
  for (let i = 0; i < 9; i++) {
    const dot = document.createElement('span');
    dot.className = 'burst-dot';
    const ang = (Math.PI * 2 * i) / 9 + Math.random() * 0.6;
    const dist = 36 + Math.random() * 48;
    dot.style.left = x + 'px';
    dot.style.top = y + 'px';
    dot.style.background = color;
    dot.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
    dot.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 620);
  }
}

function tabUnlocked(id) {
  const def = TAB_DEFS.find(x => x.id === id);
  if (!def || !state) return id === 'career';
  return state.month >= def.unlockMonth;
}

function getCoachLine() {
  if (!state) return { ko: '', en: '' };
  const ap = state.apLeft;
  const used = (state.thisMonthActions || []).length;
  if (state.dangerState) return { ko: '🚨 번아웃 직전! ☕ [연차 쓰고 푹 쉬기] 카드를 눌러 체력을 회복하세요!', en: '🚨 Burnout alert! Tap [Take PTO & Rest] now!' };
  if (ap <= 0) {
    if (autoPending) return { ko: '💰 월급날! 잠시 후 자동으로 다음 달로 넘어가요… (바로 가려면 아래 버튼)', en: '💰 Payday! Advancing automatically… (or tap the button)' };
    return { ko: '👏 이번 달 행동 끝! 아래 [💰 월급날! 다음 달로] 버튼을 누르세요!', en: '👏 Month actions done! Tap [💰 Payday! Next Month] below!' };
  }
  if (state.jobOffers) return { ko: '🎯 이직 오퍼가 도착했어요! 위의 노란 카드에서 마음에 드는 곳을 고르세요.', en: '🎯 Job offers arrived! Pick one in the gold card above.' };
  if (used === 0) {
    if (state.month === 1) return { ko: '👇 큰 카드 하나를 콕 누르면 이번 달 행동! 처음엔 💻 [집중해서 일하기]를 추천해요.', en: '👇 Tap one big card for this month’s action! Try 💻 [Focus & Work] first.' };
    return { ko: `👇 큰 카드 하나를 눌러 이번 달 행동을 시작하세요! (행동력 ⚡${ap}개)`, en: `👇 Tap one big card to start this month’s actions! (⚡${ap} AP)` };
  }
  if (used === 1) return { ko: `👍 좋아요! 행동력이 ⚡${ap}개 남았어요. 카드를 더 눌러 이번 달을 채워보세요!`, en: `👍 Nice! ⚡${ap} action point(s) left — tap more cards!` };
  return { ko: `⚡ 행동력 ${ap}개 남음 — 카드를 누르면 바로 실행돼요!`, en: `⚡ ${ap} action point(s) left — tap a card to act!` };
}

function getStageSpeech() {
  if (speech) return speech;
  if (!state) return { ko: '', en: '', mood: '' };
  if (state.dangerState) return { ko: '😱 번아웃 직전! 연차 카드를 눌러!', en: '😱 Burnout! Take PTO now!', mood: 'bad' };
  if (state.hp <= 30) return { ko: '😵 체력이 바닥이야… 좀 쉬어야 해', en: '😵 HP is low… need rest', mood: 'bad' };
  if (state.mental <= 30) return { ko: '😩 멘탈 이탈 직전… 회식은 무리야', en: '😩 Sanity critical…', mood: 'bad' };
  if (state.jobOffers) return { ko: '🎯 이직 오퍼 도착! 위에서 골라봐', en: '🎯 Job offers! Pick one above', mood: 'gold' };
  if (state.month === 1 && (state.thisMonthActions || []).length === 0) return { ko: '👆 아래 큰 카드부터 눌러봐!', en: '👆 Tap a big card below!', mood: 'gold' };
  const tip = SPEECH_TIPS[(state.month + (state.thisMonthActions || []).length) % SPEECH_TIPS.length];
  return { ko: tip.ko, en: tip.en, mood: '' };
}

function choiceEffectChips(c) {
  const e = c.effects || {};
  const out = [];
  const num = (key, icon, ko, en, goodWhenPositive = true) => {
    const v = e[key];
    if (typeof v === 'number' && v !== 0) {
      const val = (v > 0 ? '+' : '') + v;
      out.push([icon, `${t(ko, en)} ${val}`, (v > 0) === goodWhenPositive ? 'good' : 'bad']);
    }
  };
  num('kpi', '📊', '실적', 'KPI');
  num('spec', '🛠', '실력', 'Skill');
  num('politics', '🤝', '처세', 'Politics');
  num('hp', '❤️', '체력', 'HP');
  num('mental', '🧠', '멘탈', 'Mental');
  const en = meta.lang === 'en';
  if (typeof e.cashMan === 'number' && e.cashMan !== 0) out.push(['💵', `${t('현금', 'Cash')} ${formatMoney(e.cashMan, meta.lang, true)}`, e.cashMan > 0 ? 'good' : 'bad']);
  if (typeof e.salaryMult === 'number') out.push(['💰', t(`연봉 x${e.salaryMult}`, `Pay x${e.salaryMult}`), 'gold']);
  if (typeof e.stockOptions === 'number' && e.stockOptions > 0) out.push(['🦄', t(`스톡옵션 ${e.stockOptions.toLocaleString()}주`, `${e.stockOptions.toLocaleString()} stock options`), 'violet']);
  if (e.instantMultPreview) out.push(['⚡', t(`이번 달 배수 x${e.instantMultPreview}!`, `This month x${e.instantMultPreview}!`), 'gold']);
  if (e.unlockTickerTutorial) out.push(['📈', t('주식창 해금!', 'Stock market unlocked!'), 'good']);
  if (e.rateType) out.push(['🏦', e.rateType === 'FIXED' ? t('고정금리 전환', 'Switch to fixed rate') : t('변동금리', 'Floating rate'), 'cyan']);
  if (e.grantRelicId) out.push(['🃏', t('비법 카드 획득!', 'Secret relic gained!'), 'gold']);
  if (e.propertyEquityGainMan) out.push(['🏠', t(`집값 +${formatMoney(e.propertyEquityGainMan, 'ko')}`, `Home value +${formatMoney(e.propertyEquityGainMan, 'en')}`), 'good']);
  if (e.quitDayJobToFounder) out.push(['🏢', t('사표 내고 대표 독립!', 'Quit job, become CEO!'), 'gold']);
  if (e.isMarried) out.push(['💍', t('결혼!', 'Married!'), 'gold']);
  if (e.hasChild) out.push(['👶', t('자녀 계획!', 'Planning a child!'), 'gold']);
  if (e.spouseIncomeMan) out.push(['💞', t('배우자 수입 발생', 'Spouse income added'), 'good']);
  return { chips: out, en };
}

function showToast(ko, en) {
  toastMsg = t(ko, en);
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
  if (!state.activeEvent && !state.draftOffer && !state.ended) {
    setSpeech(`💰 월급날! ${s.monthJustFinished}개월차 정산 완료 (${formatMoney(s.netCashFlow, meta.lang, true)})`, `💰 Payday! Month ${s.monthJustFinished} settled (${formatMoney(s.netCashFlow, meta.lang, true)})`, 'gold');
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
  ctx.fillText('K-OFFICE SURVIVAL  ·  2,000만 분의 1', 56, 86);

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
  ctx.fillText('Play Free: somsomgeim.github.io/k-office-survival', 56, 1055);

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
      <button class="brand-chip" data-act="go-title" title="${t('처음 화면으로', 'Home')}">
        <span>🏙️</span>
        <span>${t('2,000만 분의 1', '1 in 20M')}</span>
        <span class="brand-badge">${t('직장인 생존기', 'K-OFFICE')}</span>
        ${!isOneStorePlatform() && meta.vipFounder ? `<span class="brand-badge" style="border-color:#fbbf24;color:#fcd34d;background:rgba(251,191,36,.14);">👑 VIP</span>` : ''}
      </button>
      <div class="top-controls">
        ${screen === 'play' && state ? `
          <button class="icon-btn" data-act="cycle-speed" title="${t('정산 속도', 'Settle speed')}">${state.settleSpeed === 1 ? '1x' : (state.settleSpeed === 2 ? '2x' : '⚡')}</button>
        ` : ''}
        <button class="icon-btn" data-act="open-karma" title="${t('전생 특전', 'Karma perks')}">✨ ${meta.karma}K</button>
        <button class="icon-btn" data-act="open-codex" title="${t('엔딩 도감', 'Ending codex')}">📖 ${meta.unlockedEndings.length}/20</button>
        <button class="icon-btn hide-sm ${bgmActive ? 'active' : ''}" data-act="toggle-bgm" title="${t('배경음악', 'BGM')}">🎵</button>
        <button class="icon-btn" data-act="toggle-mute" title="${t('소리 켜기/끄기', 'Sound')}">${sfx.muted ? '🔇' : '🔊'}</button>
        <button class="icon-btn" data-act="toggle-lang" title="Language">${meta.lang === 'ko' ? 'EN' : '한'}</button>
      </div>
    </header>
  `;
}

function renderTitleScreen() {
  const saved = loadRun();
  return `
    <main class="title-screen">
      <section class="title-hero">
        <img class="px-art" src="./art/cover_title.webp" alt="2,000만 분의 1 — 대한민국 직장인 생존기" />
        <div class="title-overlay">
          <div class="title-chips">
            <span class="chip hot">🎮 ${t('무료 웹게임', 'FREE WEB GAME')}</span>
            <span class="chip">${t('10년 인생 한 판', '10-YEAR LIFE RUN')}</span>
            <span class="chip">${t('한국어 / English', 'KO / EN')}</span>
          </div>
          <h1 class="title-h1">${t('2,000만 분의 1', '1 in 20 Million')}</h1>
          <h2 class="title-h2">${t('대한민국 직장인 생존기', 'K-Office Survival')}</h2>
          <p class="title-sub">${t('고시원 월세방에서 시작해 시그니엘 100층까지! 카드 3번 누르면 월급날 — 10년 한 판 가자.', 'From a tiny Goshiwon to a 100F Signiel penthouse. Tap cards, get paid, survive 10 years!')}</p>
        </div>
      </section>

      <div class="how-strip">
        <div class="how-step"><span class="num">1</span><div>${t('직업을 고르면 <b>바로 시작!</b>', 'Pick a job to <b>start instantly!</b>')}</div></div>
        <div class="how-step"><span class="num">2</span><div>${t('큰 카드를 <b>콕콕 누르기</b>', 'Tap the <b>big action cards</b>')}</div></div>
        <div class="how-step"><span class="num">3</span><div>${t('월급날 정산하고 <b>부자 되기</b>', 'Get paid on payday & <b>get rich</b>')}</div></div>
      </div>

      ${saved && !saved.ended ? `
        <div class="resume-row">
          <button class="resume-card" data-act="resume-run">
            <span class="resume-icon">▶</span>
            <span class="resume-text">
              <b>${t('이어서 하기', 'Continue Run')}</b>
              <span>${t(`${saved.month}개월차 · 내 총재산 ${formatMoney(calcNetWorth(saved), 'ko')} · ${HOUSING_TIERS[saved.housingTier]?.nameKo}`, `Month ${saved.month} · Net Worth ${formatMoney(calcNetWorth(saved), 'en')} · ${HOUSING_TIERS[saved.housingTier]?.nameEn}`)}</span>
            </span>
            <span class="resume-go">${t('계속 ▶', 'GO ▶')}</span>
          </button>
          <button class="resume-del" data-act="discard-run" title="${t('저장된 판 삭제', 'Delete saved run')}">${t('삭제', 'Reset')}</button>
        </div>
      ` : ''}

      <section class="section-card origin-section">
        <div class="section-title big">
          <span>🎮 ${t('어떤 직업으로 시작할까요?', 'Pick your starting job')}</span>
          <span class="title-note">${t('👉 카드를 누르면 바로 1년차 시작!', '👉 Tap a card to start Year 1 right now!')}</span>
        </div>
        <div class="origin-grid">
          ${ORIGINS.map(o => {
            const ui = ORIGIN_UI[o.id] || { tone: 'cyan', ribbonKo: '', ribbonEn: '', jobKo: '', jobEn: '', traitKo: o.taglineKo, traitEn: o.taglineEn };
            const rel = RELIC_MAP[o.starterRelicId];
            const ribbon = t(ui.ribbonKo || '', ui.ribbonEn || '');
            return `
              <button class="origin-card tone-${ui.tone}" data-act="start-origin" data-id="${o.id}">
                ${ribbon ? `<span class="origin-ribbon">${ribbon}</span>` : ''}
                <div class="origin-top">
                  <img class="px-art origin-portrait" src="${NPC_SRC[o.npcKey]}" alt="${t(o.nameKo, o.nameEn)}" />
                  <div>
                    <div class="origin-name">${t(o.nameKo, o.nameEn)}</div>
                    <div class="origin-job">${t(ui.jobKo, ui.jobEn)}</div>
                  </div>
                </div>
                <div class="origin-tagline">${t(ui.traitKo, ui.traitEn)}</div>
                <div class="origin-pills">
                  <span class="pill good">💰 ${t('연봉', 'Pay')} ${formatMoney(o.initialStats.salaryAnnualMan, meta.lang)}</span>
                  <span class="pill cyan">🏦 ${t('현금', 'Cash')} ${formatMoney(o.initialStats.cashMan, meta.lang)}</span>
                  <span class="pill gold">❤️ ${o.initialStats.hp} · 🧠 ${o.initialStats.mental}</span>
                </div>
                <div class="origin-relic">${rel ? `${rel.icon} ${t('첫 비법 카드', 'Starter relic')}: ${t(rel.nameKo, rel.nameEn)}` : ''}</div>
                <div class="origin-start">${t('이 직업으로 시작', 'Start with this job')} ▶</div>
              </button>
            `;
          }).join('')}
        </div>
      </section>

      <div class="title-foot">
        ${(() => {
          const isNewbie = (meta.runsPlayed || 0) === 0 && (meta.unlockedEndings || []).length === 0 && !(meta.karma > 0);
          if (isNewbie) {
            return `
              <span style="font-size:13px;color:#fde68a;font-weight:800;width:100%;text-align:center;">💡 ${t('첫 엔딩을 보면 ✨전생 특전과 📖엔딩 도감이 열려요!', 'Finish your first ending to unlock ✨Karma Perks & 📖Codex!')}</span>
              ${isOneStorePlatform() ? '' : (meta.vipFounder
                ? `<span class="pill gold">👑 ${t('VIP Founder 적용 중', 'VIP Founder active')}</span>`
                : `<button class="mini-btn" data-act="redeem-vip">👑 ${t('VIP 코드 입력', 'VIP Code')}</button>`)}
              ${isOneStorePlatform() ? '' : `<a href="https://itch.io/c/8689890/unityvrm-tools-3d-winter-sale-25-to-40" target="_blank" rel="noopener" class="mini-btn" style="min-height:36px;font-size:12.5px;opacity:.8;">🛠️ ${t('스튜디오 굿즈', 'Studio Assets')}</a>`}
            `;
          }
          return `
            <button class="mini-btn gold" data-act="open-karma">✨ ${t('전생 특전', 'Karma Perks')} (${meta.karma}K)</button>
            <button class="mini-btn" data-act="open-codex">📖 ${t('엔딩 도감', 'Codex')} (${meta.unlockedEndings.length}/20)</button>
            ${meta.hardModeUnlocked ? `<button class="mini-btn ${hardModeToggle ? 'gold' : ''}" data-act="toggle-hard">${hardModeToggle ? t('🔥 하드모드 ON', '🔥 Hard Mode ON') : t('하드모드 OFF', 'Hard Mode OFF')}</button>` : ''}
            ${isOneStorePlatform() ? '' : (meta.vipFounder
              ? `<span class="pill gold">👑 ${t('VIP Founder 적용 중', 'VIP Founder active')}</span>`
              : `<button class="mini-btn gold" data-act="redeem-vip">👑 ${t('VIP 코드 입력', 'VIP Code')}</button>`)}
            ${isOneStorePlatform() ? '' : `<a href="https://itch.io/c/8689890/unityvrm-tools-3d-winter-sale-25-to-40" target="_blank" rel="noopener" class="mini-btn">🛠️ ${t('스튜디오 굿즈', 'Studio Assets')}</a>`}
            <span style="font-size:12px;color:var(--text-dim);width:100%;text-align:center;margin-top:2px;">${t(`플레이 ${meta.runsPlayed}판 · 최고 기록 ${formatMoney(meta.bestNetWorth, 'ko')}`, `Runs: ${meta.runsPlayed} · Best: ${formatMoney(meta.bestNetWorth, 'en')}`)}</span>
          `;
        })()}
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
  const talk = getStageSpeech();
  const talkText = t(talk.ko, talk.en);
  const canSeeExactNext = hasRelic(state, 'REL_15_ALPHA_SIGNAL') || state.month <= state.almanacMonths;
  const nextReg = MACRO_REGIMES[state.scheduledNextRegime];
  const jobLine = state.isFounderQuit
    ? t('🏢 1인 법인 대표이사', '🏢 Solo Corp CEO')
    : `${t(rank.titleKo, rank.titleEn)} · ${t('월급', 'Pay')} ${formatMoney(Math.round(state.salaryMan / 12), meta.lang)}`;
  const houseLine = `🏠 ${t(housing.nameKo, housing.nameEn)}${state.debt > 0 ? ` · 💳 ${t('빚', 'Debt')} ${formatMoney(state.debt, meta.lang)}` : ''}`;

  return `
    <div class="pixel-stage ${stageShaking ? 'shake-hit' : ''}">
      <img class="stage-bg px-art" src="${BG_SRC[housing.bgKey]}" alt="${t(housing.nameKo, housing.nameEn)}" />
      <div class="stage-scanlines"></div>

      <div class="stage-hud-top">
        <div class="networth-box">
          <div class="networth-label">
            <span>💰 ${t('내 총재산', 'MY NET WORTH')}</span>
            <span class="rank-pill">${t('상위 ' + pct, 'TOP ' + pct)}</span>
            ${state.hardMode ? `<span class="rank-pill" style="color:#fda4af;border-color:#fb7185;">HARD</span>` : ''}
          </div>
          <div class="networth-val ${nw >= 0 ? 'positive' : 'negative'}">${formatMoney(nw, meta.lang)}</div>
        </div>
        <div class="date-box">
          <div class="date-turn">${t(`${yr}년차 ${mo}월`, `Year ${yr} · M${mo}`)}</div>
          <div class="date-sub">${t(`${age}세 · ${state.month}/${state.maxMonths}개월`, `Age ${age} · ${state.month}/${state.maxMonths}`)}</div>
          <div class="regime-pill" style="color:${regime.color};">${t(regime.nameKo, regime.nameEn)} ${(regime.rate * 100).toFixed(2)}%</div>
        </div>
      </div>

      ${talkText && !floatPops.length ? `<div class="speech-bubble ${talk.mood || ''}" aria-live="polite">${talkText}</div>` : ''}

      <div class="stage-info-bl">
        <div class="stage-role-line">${jobLine}</div>
        <div class="stage-housing-line">${houseLine}</div>
      </div>
      <div class="stage-portrait-wrap" data-act="tap-portrait" title="${t('캐릭터를 눌러 한마디 듣기', 'Tap for a tip')}">
        <img class="px-art" src="${NPC_SRC[playerNpc]}" alt="Player" />
      </div>

      <div class="news-ticker">📰 ${t(state.macroHeadlineKo, state.macroHeadlineEn)}${canSeeExactNext ? ` · ${t('다음 금리', 'Next')}: ${t(nextReg.nameKo, nextReg.nameEn)} (${state.monthsUntilRegimeShift}${t('개월', 'mo')})` : ''}</div>

      <div class="float-layer">
        ${floatPops.length ? `<div class="float-stack">${floatPops.map((p, i) => `<div class="float-pop ${p.tone}" style="animation-delay:${i * 90}ms">${p.text}</div>`).join('')}</div>` : ''}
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
      <div class="money-chips">
        <div class="money-chip cash ${flashClass('cash')}"><span>💵 ${t('현금', 'Cash')}</span><b>${formatMoney(state.cash, meta.lang)}</b></div>
        ${state.month >= 2 || state.debt > 0 ? `<div class="money-chip debt ${state.debt <= 0 ? 'zero' : ''} ${flashClass('debt')}"><span>💳 ${t('빚', 'Debt')}</span><b>${state.debt > 0 ? formatMoney(state.debt, meta.lang) : t('없음', 'None')}</b></div>` : ''}
      </div>

      <div class="vitals-row">
        <div class="bar-item ${flashStats.hp ? 'flash-flash' : ''}">
          <div class="bar-head"><span>❤️ ${t('체력', 'HP')}</span><span style="color:${state.hp <= 25 ? '#fda4af' : '#6ee7b7'}">${state.hp}/${state.maxHp}</span></div>
          <div class="bar-track"><div class="bar-fill ${state.hp <= 15 ? 'danger' : 'hp'}" style="width:${hpPct}%"></div></div>
        </div>
        <div class="bar-item ${flashStats.mental ? 'flash-flash' : ''}">
          <div class="bar-head"><span>🧠 ${t('멘탈', 'Sanity')}</span><span style="color:${state.mental <= 25 ? '#fda4af' : '#7dd3fc'}">${state.mental}/${state.maxMental}</span></div>
          <div class="bar-track"><div class="bar-fill ${state.mental <= 15 ? 'danger' : 'mental'}" style="width:${mnPct}%"></div></div>
        </div>
      </div>

      ${state.dangerState ? `
        <div class="danger-banner">🚨 ${t('번아웃 직전! 이번 달에 [연차 쓰고 푹 쉬기]를 꼭 누르세요. 안 그러면 쓰러져요!', 'BURNOUT! Tap [Take PTO & Rest] this month or you will collapse!')}</div>
      ` : ''}

      <div class="kpi-grid">
        <div class="stat-mini ${statFlashClass('kpi')}"><div class="lbl">📊 ${t('실적', 'KPI')}</div><div class="val">${state.kpi}</div></div>
        <div class="stat-mini ${statFlashClass('spec')}"><div class="lbl">🛠 ${t('실력', 'Skill')}</div><div class="val">${state.spec}</div></div>
        <div class="stat-mini ${statFlashClass('politics')}"><div class="lbl">🤝 ${t('처세', 'Politics')}</div><div class="val">${state.politics}</div></div>
        <div class="stat-mini ${statFlashClass('ptoDays')}"><div class="lbl">🏖 ${t('연차', 'PTO')}</div><div class="val">${state.ptoDays}${t('일', 'd')}</div></div>
      </div>

      <div class="relic-head">
        <span>🃏 ${t('비법 카드', 'Secret Relics')} (${state.relics.length}/${maxSlots}) <span style="font-size:12px;color:var(--text-dim);font-weight:700;">— ${t('눌러서 설명 보기', 'tap to inspect')}</span></span>
        <span style="color:var(--accent-gold);font-weight:900;">${t('지난달 배수', 'Last Mult')} x${lastMult.toFixed(2)}</span>
      </div>
      <div class="relic-dock">
        ${Array.from({ length: maxSlots }).map((_, idx) => {
          const rid = state.relics[idx];
          if (!rid) {
            return `<div class="relic-slot empty"><div class="ricon">＋</div><div class="rname">${t('빈 칸', 'Empty')}</div></div>`;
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

      ${state.month >= 2 ? `
        <div class="sparkline-wrap">
          <div class="sparkline-head">
            <span>📈 ${t('재산 성장 그래프', 'Net Worth Trend')}</span>
            <span>${t('지난달 수지', 'Last Net')}: <strong style="color:${(state.lastSettlement?.netCashFlow || 0) >= 0 ? '#6ee7b7' : '#fda4af'}">${state.lastSettlement ? formatMoney(state.lastSettlement.netCashFlow, meta.lang, true) : '-'}</strong></span>
          </div>
          ${renderSparkline(state.netWorthHistory.slice(-36), '#34d399', 34)}
        </div>
      ` : ''}
    </div>
  `;
}

function renderCareerTab() {
  const nextRank = !state.isFounderQuit && state.rankLevel < 6 ? CAREER_RANKS[state.rankLevel + 1] : null;
  const firstTime = state.month === 1 && (state.thisMonthActions || []).length === 0;
  // Progressive disclosure: Month 1 shows only the 3 core cards; Month 2+ unlocks all 6.
  const CORE_ACTIONS = ['ACT_DEEP_WORK', 'ACT_CRUNCH_OT', 'ACT_THERAPY_LEAVE'];
  const actions = ACTION_ORDER
    .filter(id => state.month >= 2 || CORE_ACTIONS.includes(id))
    .map(id => CAREER_ACTIONS.find(a => a.id === id))
    .filter(Boolean);
  return `
    ${state.jobOffers ? `
      <div class="offer-card">
        <div class="section-title" style="color:var(--accent-gold); margin-bottom:2px;"><span>🎯 ${t('헤드헌터 이직 오퍼 도착!', 'Headhunter offers arrived!')}</span></div>
        <div style="font-size:13.5px;color:#fde68a;font-weight:700;">${t('마음에 드는 곳 하나를 고르면 바로 연봉 협상 완료!', 'Pick one to accept the new offer instantly!')}</div>
        ${state.jobOffers.map((of, i) => `
          <button class="offer-btn" data-act="accept-offer" data-idx="${i}">
            <div class="offer-title">${t(of.titleKo, of.titleEn)}</div>
            <div class="act-pills">
              <span class="pill good">💰 ${t('새 연봉', 'New pay')} ${formatMoney(of.newSalaryMan, meta.lang)}</span>
              <span class="pill gold">🎁 ${t('사이닝 보너스', 'Signing bonus')} +${formatMoney(of.signingBonusMan, meta.lang)}</span>
              ${of.stockOptions > 0 ? `<span class="pill violet">🦄 ${t('스톡옵션', 'Stock options')} ${of.stockOptions.toLocaleString()}${t('주', 'sh')}</span>` : ''}
            </div>
            <div style="font-size:13.5px;color:#93c5fd;font-weight:800;">${t('이 오퍼 수락하기 ▶', 'Accept this offer ▶')}</div>
          </button>
        `).join('')}
      </div>
    ` : ''}

    ${nextRank ? `
      <div class="quest-strip">
        <span>🎯 ${t('다음 승진 목표', 'Next promotion')}: <b style="color:#fcd34d;">${t(nextRank.titleKo, nextRank.titleEn)}</b></span>
        <span class="pill ${state.kpi >= nextRank.minKpi ? 'good' : ''}">📊 ${t('실적', 'KPI')} ${state.kpi}/${nextRank.minKpi}</span>
        <span class="pill ${state.spec >= nextRank.minSpec ? 'good' : ''}">🛠 ${t('실력', 'Skill')} ${state.spec}/${nextRank.minSpec}</span>
        <span class="pill ${state.politics >= nextRank.minPolitics ? 'good' : ''}">🤝 ${t('처세', 'Politics')} ${state.politics}/${nextRank.minPolitics}</span>
      </div>
    ` : state.isFounderQuit ? `
      <div class="quest-strip"><span>🏢 ${t('1인 법인 대표! 회사생활 대신 재테크·부업으로 승부하세요.', 'Solo Corp CEO! Focus on investing & side hustles.')}</span></div>
    ` : ''}

    <div class="section-card" style="padding:12px 12px 13px;">
      <div class="section-title" style="margin-bottom:8px;">
        <span>⚡ ${t('이번 달 행동 카드 — 누르면 바로 실행!', 'This month’s action cards — tap to act!')}</span>
      </div>
      <div class="action-grid cols-2">
        ${actions.map(a => {
          const ui = ACTION_UI[a.id] || { tone: 'cyan', icon: a.icon, ko: { name: a.nameKo, sub: '', pills: [] }, en: { name: a.nameEn, sub: '', pills: [] } };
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
          if (lockedPolitics) reason = t('🙊 스몰토크 알레르기 카드로 봉인됨', '🙊 Sealed by Small-Talk Allergy relic');
          else if (quit) reason = t('🏢 법인 대표라 회사 업무는 안 해요', '🏢 You are your own CEO now');
          else if (noAp) reason = t(`⚡ 행동력 부족 (${effAp}개 필요)`, `⚡ Not enough AP (need ${effAp})`);
          else if (noCash) reason = t(`💵 현금 부족 (${a.costMan}만 필요)`, `💵 Not enough cash (need ${a.costMan})`);
          else if (a.id === 'ACT_AI_AUTOMATE' && state.aiAutomationLv >= 3) reason = t('🤖 이미 최고 레벨!', '🤖 Already max level!');
          else if (a.id === 'ACT_AI_AUTOMATE' && state.spec < 25) reason = t('🛠 실력 25가 되면 열려요', '🛠 Unlocks at Skill 25');
          else if (hhCd) reason = t(`🕒 쿨타임 ${state.headhunterCd}개월 남음`, `🕒 Cooldown: ${state.headhunterCd} mo left`);
          const isCoach = firstTime && a.id === 'ACT_DEEP_WORK' && !disabled;
          return `
            <button class="act-card tone-${ui.tone} ${isCoach ? 'coach-glow' : ''}" data-act="career-act" data-id="${a.id}" ${disabled ? 'disabled' : ''}>
              ${isCoach ? `<span class="recommend-tag">👆 ${t('여기부터 눌러보세요!', 'Start here!')}</span>` : ''}
              <div class="act-main">
                <div class="act-icon">${ui.icon}</div>
                <div class="act-title-wrap">
                  <div class="act-name">${L.name}</div>
                  <div class="act-sub">${L.sub}</div>
                </div>
                <span class="act-ap-badge ${effAp === 0 ? 'free' : ''}">${effAp === 0 ? t('무료!', 'FREE!') : `⚡${effAp}`}</span>
              </div>
              <div class="act-pills">
                ${L.pills.map(pl => `<span class="pill ${pl[2] || ''}">${pl[0]} ${pl[1]}</span>`).join('')}
              </div>
              ${reason ? `<div class="act-reason">${reason}</div>` : ''}
            </button>
          `;
        }).join('')}
      </div>

      ${state.month < 2 ? `
        <div class="quest-strip" style="margin-top:10px;">
          <span>🔓 ${t('2개월차에 [회식 · AI 비서 · 이직] 카드가 추가로 열려요!', 'Month 2 unlocks [Dinner · AI · Job Interview] cards!')}</span>
        </div>
      ` : ''}

      ${state.month >= 60 ? `
        <div style="margin-top:12px;padding-top:10px;border-top:1.5px solid var(--border-px);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:13.5px;color:var(--text-dim);font-weight:700;">${t('충분히 모았다면 지금 명예 은퇴하고 새 인생으로 갈 수 있어요.', 'Ready to FIRE? Retire early and bank Karma.')}</span>
          <button class="mini-btn gold" data-act="retire-early">🏖️ ${t('명예 은퇴하기', 'Retire Early')}</button>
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
        <span>📈 ${t('재테크 — 주식·코인 사고팔기', 'Invest — Stocks & Crypto')}</span>
        <span class="pill gold">⚡ ${t('행동력 0! 마음껏 거래', '0 AP — trade freely')}</span>
      </div>
      <div style="font-size:13.5px;color:var(--text-dim);font-weight:700;margin-bottom:10px;">${t('싸게 사서 비싸게 팔면 돈이 불어나요. 월급날 전에 원하는 만큼 거래하세요!', 'Buy low, sell high. Trade as much as you like before payday!')}</div>
      ${MARKET_ASSETS.map(a => {
        const price = state.marketPrices[a.id];
        const hist = state.priceHistory[a.id];
        const prev = hist.length >= 2 ? hist[hist.length - 2] : price;
        const chgPct = ((price - prev) / prev) * 100;
        const pos = state.portfolio[a.id];
        const val = Math.round(pos.shares * price);
        const pnlPct = pos.shares > 0.001 && pos.avgCost > 0 ? (((price - pos.avgCost) / pos.avgCost) * 100).toFixed(1) : null;
        const buy15 = Math.max(100, Math.round(state.cash * 0.15));
        const held = pos.shares > 0.001;
        return `
          <div class="asset-row">
            <div class="asset-top">
              <div>
                <div class="asset-name">${t(a.nameKo, a.nameEn)}</div>
                <div class="asset-sub">
                  ${held ? `${t('내 보유', 'Held')}: <strong style="color:#fff;">${formatMoney(val, meta.lang)}</strong>${pnlPct !== null ? ` <span style="color:${Number(pnlPct) >= 0 ? '#6ee7b7' : '#fda4af'};font-weight:900;">(${Number(pnlPct) >= 0 ? '+' : ''}${pnlPct}%)</span>` : ''}` : t('아직 안 샀어요', 'Not held yet')}
                  ${a.divYieldAnnual > 0 ? ` · ${t('배당', 'Div')} ${(a.divYieldAnnual * 100).toFixed(1)}%` : ''}
                </div>
              </div>
              <div>
                <div class="asset-price" style="color:${chgPct >= 0 ? '#6ee7b7' : '#fda4af'};">${price.toFixed(1)} (${chgPct >= 0 ? '+' : ''}${chgPct.toFixed(1)}%)</div>
                <div style="width:96px;margin-left:auto;">${renderSparkline(hist, chgPct >= 0 ? '#34d399' : '#fb7185', 22)}</div>
              </div>
            </div>
            <div class="asset-btns">
              <button class="mini-btn buy big" data-act="buy-asset" data-id="${a.id}" data-amt="${buy15}" ${state.cash < 100 ? 'disabled' : ''}>💰 ${t('사기', 'Buy')} ${formatMoney(buy15, meta.lang)}</button>
              <button class="mini-btn sell big" data-act="sell-asset" data-id="${a.id}" data-frac="1" ${!held ? 'disabled' : ''}>💸 ${t('전액 팔기', 'Sell All')}</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div class="section-card">
      <div class="section-title">
        <span>🏠 ${t('내 집 마련 — 이사 가기', 'Housing Ladder — Move Up')}</span>
        ${state.debt > 0 ? `<button class="mini-btn gold" data-act="repay-debt">${t('빚 5,000만 갚기', 'Repay 50M debt')}</button>` : ''}
      </div>
      <div class="asset-row">
        <div class="asset-name">🏠 ${t('지금 사는 곳', 'Current Home')}: ${t(curHousing.nameKo, curHousing.nameEn)}</div>
        <div class="asset-sub">${t(`집값/보증금 ${formatMoney(state.ownedHomeValueMan || state.jeonseDepositMan, 'ko')} · 매달 체력 ${curHousing.hpRegen >= 0 ? '+' : ''}${curHousing.hpRegen} / 멘탈 ${curHousing.mentalRegen >= 0 ? '+' : ''}${curHousing.mentalRegen}`, `Value ${formatMoney(state.ownedHomeValueMan || state.jeonseDepositMan, 'en')} · Monthly HP ${curHousing.hpRegen >= 0 ? '+' : ''}${curHousing.hpRegen} / Sanity ${curHousing.mentalRegen >= 0 ? '+' : ''}${curHousing.mentalRegen}`)}</div>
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
            <div class="asset-name" style="color:#fcd34d;">⬆️ ${t('다음 집', 'Next Home')}: ${t(nextHousing.nameKo, nextHousing.nameEn)}</div>
            <div class="asset-sub" style="margin:4px 0 10px;">${t(`가격 ${formatMoney(price, 'ko')} · 대출 한도 ${Math.round(ltv * 100)}% (${formatMoney(loan, 'ko')}) · 매달 체력 ${nextHousing.hpRegen >= 0 ? '+' : ''}${nextHousing.hpRegen} / 멘탈 ${nextHousing.mentalRegen >= 0 ? '+' : ''}${nextHousing.mentalRegen}`, `Price ${formatMoney(price, 'en')} · Max loan ${Math.round(ltv * 100)}% (${formatMoney(loan, 'en')}) · Monthly HP ${nextHousing.hpRegen >= 0 ? '+' : ''}${nextHousing.hpRegen} / Sanity ${nextHousing.mentalRegen >= 0 ? '+' : ''}${nextHousing.mentalRegen}`)}</div>
            <div class="asset-btns">
              ${ltv > 0 ? `<button class="mini-btn gold big" data-act="upgrade-home" data-tier="${nextHousing.tier}" data-lev="1" ${state.cash < needLev ? 'disabled' : ''}>🏦 ${t('대출 끼고 이사', 'Buy w/ Loan')} (${formatMoney(needLev, meta.lang)})</button>` : ''}
              <button class="mini-btn buy big" data-act="upgrade-home" data-tier="${nextHousing.tier}" data-lev="0" ${state.cash < needCash ? 'disabled' : ''}>💵 ${t('현금으로 이사', 'Buy in Cash')} (${formatMoney(needCash, meta.lang)})</button>
            </div>
          </div>
        `;
      })() : `<div class="asset-row" style="border-color:var(--accent-gold);"><div class="asset-name" style="color:#fcd34d;">👑 ${t('시그니엘 100층 펜트하우스 정복 완료!', 'Signiel 100F Penthouse conquered!')}</div></div>`}
    </div>
  `;
}

function renderSideTab() {
  const corpCost = Math.round((state.corpDiscountUnlocked ? 500 : 2000) * state.corpCostMult);
  return `
    <div class="section-card">
      <div class="section-title">
        <span>🚀 ${t('부업 — 월급 말고 또 벌자!', 'Side Hustles — More Income')}</span>
        <span class="pill ${state.sideExposure >= 60 ? 'bad' : ''}">${t('들킬 위험', 'HR Risk')} ${state.sideExposure}%</span>
      </div>
      <div style="font-size:13.5px;color:var(--text-dim);font-weight:700;margin-bottom:10px;">${t('한 번 키워두면 매달 자동으로 돈이 들어와요. 레벨을 올려 🤖 자동화까지!', 'Level up to earn every month — then automate for passive income!')}</div>

      ${!state.hasCorporation ? `
        <div class="asset-row" style="border-color:var(--accent-violet);">
          <div class="asset-name" style="color:#d8b4fe;">🏢 ${t('1인 법인 만들기', 'Form a 1-Person Corp')} (${formatMoney(corpCost, meta.lang)})</div>
          <div class="asset-sub" style="margin:4px 0 10px;">${t('비법 카드 칸 +2, 세금 9% 절세, 건보료 폭탄 면제!', '+2 relic slots, 9% corp tax, no NHIS surcharge!')}</div>
          <div class="asset-btns">
            <button class="mini-btn gold big" data-act="form-corp" data-quit="0" ${state.cash < corpCost ? 'disabled' : ''}>${t('회사 다니며 법인 세우기', 'Keep job & form corp')}</button>
            <button class="mini-btn buy big" data-act="form-corp" data-quit="1" ${state.cash < corpCost ? 'disabled' : ''}>${t('사표 내고 전업 대표! (+⚡1)', 'Quit & go CEO (+⚡1)')}</button>
          </div>
        </div>
      ` : ''}

      ${SIDE_HUSTLES.map(s => {
        const cur = state.sides[s.id];
        const cost = cur.level === 0 ? Math.max(s.unlockCash, s.investCostMan) : Math.round(s.investCostMan * Math.pow(1.48, cur.level));
        const reqAutoLv = Math.max(1, Math.ceil(s.autoLevel * state.autoThresholdMult));
        const canWork = cur.level < 10 && (!s.requiresCorp || state.hasCorporation) && state.cash >= cost && (state.apLeft + state.sideBonusApLeft) >= s.apCost && (cur.level > 0 || state.spec >= s.unlockSpec);
        const canAuto = !cur.automated && cur.level >= reqAutoLv && state.cash >= s.autoHireCostMan && (s.id !== 'SIDE_INDIE_SAAS' || state.aiAutomationLv >= 2);
        return `
          <div class="asset-row" style="border-color:${cur.automated ? 'var(--accent-emerald)' : 'var(--border-px)'};">
            <div class="asset-top">
              <div>
                <div class="asset-name">${s.icon} ${t(s.nameKo, s.nameEn)}</div>
                <div class="asset-sub">${t(s.descKo, s.descEn)}</div>
              </div>
              <span class="act-ap-badge ${cur.automated ? 'free' : ''}">${cur.automated ? '🤖 AUTO' : `Lv.${cur.level}/10`}</span>
            </div>
            <div style="font-size:15px;color:#6ee7b7;font-weight:900;margin:2px 0 10px;">${t('이번 달 매출', 'Monthly')}: ${formatMoney(cur.monthlyRevMan, meta.lang)}${cur.automated && s.autoUpkeepMan ? ` <span style="color:#94a3b8;font-size:12.5px;">(-${t('관리비', 'upkeep')} ${s.autoUpkeepMan}만)</span>` : ''}</div>
            <div class="asset-btns">
              <button class="mini-btn buy big" data-act="work-side" data-id="${s.id}" ${!canWork ? 'disabled' : ''}>
                ${cur.level === 0 ? t(`🚀 시작하기 (⚡${s.apCost} · ${formatMoney(cost, 'ko')})`, `🚀 Start (⚡${s.apCost} · ${formatMoney(cost, 'en')})`) : t(`📈 키우기 Lv.${cur.level + 1} (⚡${s.apCost} · ${formatMoney(cost, 'ko')})`, `📈 Grow Lv.${cur.level + 1} (⚡${s.apCost} · ${formatMoney(cost, 'en')})`)}
              </button>
              ${!cur.automated && cur.level > 0 ? `
                <button class="mini-btn gold big" data-act="auto-side" data-id="${s.id}" ${!canAuto ? 'disabled' : ''}>
                  🤖 ${t(`자동화 (Lv.${reqAutoLv}+ · ${s.autoHireCostMan}만)`, `Automate (Lv.${reqAutoLv}+)`)}
                </button>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderRelicsAndLogTab() {
  const s = state.lastSettlement;
  return `
    ${s ? `
      <div class="section-card" style="border-color:var(--accent-gold);">
        <div class="section-title" style="color:var(--accent-gold);">
          <span>🧾 ${t(`${s.monthJustFinished}개월차 월급날 영수증`, `Month ${s.monthJustFinished} Payday Receipt`)}</span>
          <span style="color:${s.netCashFlow >= 0 ? '#6ee7b7' : '#fda4af'};font-weight:900;font-size:18px;">${formatMoney(s.netCashFlow, meta.lang, true)}</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div class="money-chip">${t('월급+보너스', 'Salary+Bonus')} <b style="color:#6ee7b7;">+${formatMoney(s.grossMonthlySalary + s.yearEndBonusMan + s.ptoCashMan + s.febTaxRefund, meta.lang)}</b></div>
          <div class="money-chip">${t('부업 수익', 'Side net')} <b style="color:#6ee7b7;">+${formatMoney(s.boostedSideNet, meta.lang)}</b></div>
          <div class="money-chip">${t('배당·카드효과', 'Div/Relics')} <b style="color:#6ee7b7;">+${formatMoney(s.divIncome + s.extraCashFromRelics + s.spouseIncomeMan, meta.lang)}</b></div>
          <div class="money-chip">${t('세금·보험', 'Tax & Ins')} <b style="color:#fda4af;">-${formatMoney(s.monthlyIncomeTax + s.monthlyNhisExtra + s.decHoldingTax, meta.lang)}</b></div>
          <div class="money-chip">${t('대출 이자', 'Interest')} <b style="color:#fda4af;">-${formatMoney(s.monthlyInterest, meta.lang)}</b></div>
          <div class="money-chip">${t('생활비', 'Living cost')} <b style="color:#fda4af;">-${formatMoney(s.livingCost, meta.lang)}</b></div>
        </div>
        <div style="margin-top:8px;font-size:13px;color:var(--text-dim);font-weight:700;">${t(`비법 카드 배수 x${s.chain.finalMult.toFixed(2)} 적용됨`, `Relic multiplier x${s.chain.finalMult.toFixed(2)} applied`)}</div>
      </div>
    ` : `
      <div class="section-card" style="text-align:center;color:var(--text-dim);font-weight:700;font-size:14.5px;">${t('첫 월급날이 지나면 여기에 영수증이 쌓여요!', 'Your payday receipt will appear here after Month 1!')}</div>
    `}
    <div class="section-card">
      <div class="section-title"><span>📜 ${t('지금까지 있었던 일', 'What Happened So Far')}</span></div>
      <div class="log-feed">
        ${state.logs.length ? state.logs.map(l => `<div class="log-row ${l.tone}">[${l.month}개월] ${t(l.ko, l.en)}</div>`).join('') : `<div class="log-row">${t('아직 기록이 없어요. 카드를 눌러 인생을 시작하세요!', 'No records yet. Tap a card to start!')}</div>`}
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
            <div class="event-kicker">${ev.arcId ? `📖 ${t('스토리', 'STORY')} · ${ev.stage}/4` : `⚡ ${t('돌발 상황!', 'SURPRISE EVENT!')}`}</div>
            <h2 class="event-title">${t(ev.titleKo, ev.titleEn)}</h2>
            <p class="event-body">${t(ev.bodyKo, ev.bodyEn)}</p>
          </div>
        </div>

        <div>
          ${ev.choices.map((c, idx) => {
            const ok = checkChoiceReq(state, c.req);
            const reqLabels = [];
            if (c.req?.minSpec) reqLabels.push(t(`실력 ${c.req.minSpec}+`, `Skill ${c.req.minSpec}+`));
            if (c.req?.minPolitics) reqLabels.push(t(`처세 ${c.req.minPolitics}+`, `Politics ${c.req.minPolitics}+`));
            if (c.req?.minCashMan) reqLabels.push(t(`현금 ${formatMoney(c.req.minCashMan, 'ko')}+`, `Cash ${formatMoney(c.req.minCashMan, 'en')}+`));
            if (c.req?.minAiLv) reqLabels.push(`AI 비서 Lv.${c.req.minAiLv}+`);
            if (c.req?.rateType) reqLabels.push(c.req.rateType === 'FIXED' ? t('고정금리', 'Fixed rate') : t('변동금리', 'Floating'));
            const { chips } = choiceEffectChips(c);
            return `
              <button class="choice-btn" data-act="event-choice" data-idx="${idx}" ${!ok ? 'disabled' : ''}>
                <div class="choice-label">${idx + 1}. ${t(c.labelKo, c.labelEn)}</div>
                <div class="choice-meta">
                  ${reqLabels.length ? `<span class="pill ${ok ? 'good' : 'bad'}">${ok ? '✅' : '🔒'} ${reqLabels.join(' · ')}</span>` : ''}
                  ${chips.map(ch => `<span class="pill ${ch[2]}">${ch[0]} ${ch[1]}</span>`).join('')}
                  ${c.nextStage ? `<span class="pill gold">🪃 ${t(`${c.delayMonths || 4}개월 뒤 후속 사건!`, `Boomerang in ${c.delayMonths || 4} mos!`)}</span>` : ''}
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
        <div class="section-title" style="color:var(--accent-violet);font-size:20px;margin-bottom:4px;">
          <span>🃏 ${t('분기 보상! 비법 카드 1장을 고르세요', 'Quarterly Reward! Pick 1 Secret Relic')}</span>
          <span class="pill">${t(`장착 ${state.relics.length}/${maxSlots}`, `Slots ${state.relics.length}/${maxSlots}`)}</span>
        </div>
        <p style="margin:0 0 12px;font-size:14.5px;color:#cbd5e1;font-weight:700;">
          ${full ? t('카드 칸이 가득 찼어요. 새 카드를 고르면 바꿀 기존 카드를 선택해요.', 'Slots full — pick a card, then choose one to replace.') : t('매달 부업 수익을 폭발시키는 비법 카드! 하나를 콕 고르세요.', 'Pick one relic to supercharge your monthly income!')}
        </p>

        <div class="draft-grid">
          ${state.draftOffer.map(rid => {
            const r = RELIC_MAP[rid];
            const rarityCls = 'rarity-' + (r.rarity.charAt(0) + r.rarity.slice(1).toLowerCase());
            return `
              <div class="draft-card ${rarityCls}" data-act="pick-draft" data-id="${rid}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="draft-ico">${r.icon}</span>
                  <span class="ap-pill">${r.rarity}</span>
                </div>
                <div class="draft-name">${t(r.nameKo, r.nameEn)}</div>
                <div class="draft-desc">${t(r.descKo, r.descEn)}</div>
                <div class="origin-start" style="min-height:40px;font-size:14.5px;margin-top:auto;">${t('이 카드 받기', 'Take this card')} ▶</div>
              </div>
            `;
          }).join('')}
        </div>

        ${pendingDraftRelicId ? `
          <div style="margin-top:12px;padding:12px;background:#0c1324;border:2px solid var(--accent-gold);border-radius:14px;">
            <div style="font-size:15px;font-weight:900;color:var(--accent-gold);margin-bottom:8px;">
              ${t(`바꿀 기존 카드를 누르세요 (새 카드: ${RELIC_MAP[pendingDraftRelicId]?.nameKo})`, 'Tap an equipped relic to replace:')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${state.relics.map((eid, idx) => `
                <button class="mini-btn sell" data-act="swap-draft" data-idx="${idx}">${RELIC_MAP[eid]?.icon} ${t(RELIC_MAP[eid]?.nameKo, RELIC_MAP[eid]?.nameEn)}</button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <div style="margin-top:14px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button class="mini-btn gold" data-act="reroll-draft" ${state.rerollsLeft <= 0 && state.cash < 300 ? 'disabled' : ''}>
            🎲 ${state.rerollsLeft > 0 ? t(`무료 리롤 (${state.rerollsLeft}회 남음)`, `Free Reroll (${state.rerollsLeft})`) : t('리롤 (-300만)', 'Reroll (-300)')}
          </button>
          <button class="mini-btn" data-act="skip-draft">${t('건너뛰고 +150만 받기', 'Skip & take +150')}</button>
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
        <div class="ending-hero">
          <img class="px-art bg" src="${BG_SRC[endObj.bgKey] || BG_SRC.tier1}" />
          <div class="ending-hero-overlay">
            <img class="px-art portrait" src="${NPC_SRC[endObj.npcKey] || NPC_SRC.rookie}" />
            <div>
              <span class="pill ${isBad ? 'bad' : 'gold'}">${endObj.tier} ENDING</span>
              <h2 class="ending-title">${t(endObj.nameKo, endObj.nameEn)}</h2>
            </div>
          </div>
        </div>

        <div class="kpi-grid" style="margin-bottom:12px;">
          <div class="stat-mini"><div class="lbl">${t('최종 총재산', 'Final NW')}</div><div class="val ok">${formatMoney(nw, meta.lang)}</div></div>
          <div class="stat-mini"><div class="lbl">${t('전국 상위', 'Rank')}</div><div class="val">${calcNationalPercentile(nw)}</div></div>
          <div class="stat-mini"><div class="lbl">${t('획득 카르마', 'Karma')}</div><div class="val" style="color:var(--accent-gold);">+${state.karmaAwarded}K</div></div>
          <div class="stat-mini"><div class="lbl">${t('엔딩 도감', 'Endings')}</div><div class="val">${meta.unlockedEndings.length}/20</div></div>
        </div>

        ${isBad && !state.timeMachineUsed && state.snapshotsRing.length > 0 ? `
          <button class="choice-btn" style="border-color:var(--accent-cyan);" data-act="time-machine">
            <strong style="color:#7dd3fc;font-size:16px;">⏳ ${t('[1회 한정] 6개월 전으로 타임머신 긴급 복구!', '[Once] Time Machine — go back 6 months!')}</strong>
          </button>
        ` : ''}

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
          <button class="btn-end-month ready" style="flex:1;min-width:200px;animation:none;" data-act="open-karma-after-end">✨ ${t('전생 특전 찍고 다음 판 ▶', 'Spend Karma & New Run ▶')}</button>
          <button class="mini-btn gold big" data-act="export-png">📸 ${t('결과 카드 저장', 'Save PNG Card')}</button>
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

function renderTurnHeader() {
  const coach = getCoachLine();
  return `
    <div class="turn-header">
      <div class="turn-header-top">
        <div class="turn-title">⚡ ${t('이번 달 뭘 할까?', 'What’s the move this month?')}</div>
        <div class="ap-big" title="${t('행동력', 'Action Points')}">
          <span>⚡ ${t('행동력', 'AP')}</span>
          ${Array.from({ length: state.apMax }).map((_, i) => `<span class="ap-pip ${i < state.apLeft ? 'filled' : ''}"></span>`).join('')}
          ${state.sideBonusApLeft > 0 ? `<span class="pill free" style="padding:2px 6px;font-size:11px;border-radius:8px;">+${state.sideBonusApLeft}</span>` : ''}
        </div>
      </div>
      <div class="coach-line">${autoPending ? `<span class="pulse-arrow">👇</span> ` : ''}${t(coach.ko, coach.en)}</div>
    </div>
  `;
}

function renderTabsBar() {
  return `
    <div class="tabs-bar" style="grid-template-columns:repeat(${TAB_DEFS.length}, minmax(0,1fr));">
      ${TAB_DEFS.map(td => {
        const unlocked = tabUnlocked(td.id);
        const active = activeTab === td.id && unlocked;
        const isNew = unlocked && (((td.id === 'invest' || td.id === 'relics') && state.month === 2) || (td.id === 'side' && state.month === 3));
        const hasOffer = td.id === 'career' && !!state.jobOffers;
        return `
          <button class="tab-btn ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-act="${unlocked ? 'tab' : 'locked-tab'}" data-tab="${td.id}" data-need="${td.unlockMonth}">
            <span class="tab-ico">${unlocked ? td.icon : '🔒'}</span>
            <span>${t(td.ko, td.en)}</span>
            ${!unlocked ? `<span style="font-size:10.5px;font-weight:800;color:#8ea2c6;">${t(`${td.unlockMonth}개월차`, `M${td.unlockMonth}`)}</span>` : ''}
            ${isNew ? `<span class="new-dot">NEW</span>` : ''}
            ${hasOffer ? `<span class="new-dot">🎯</span>` : ''}
          </button>
        `;
      }).join('')}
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
  const routineAvail = state.lastMonthRoutine.length > 0 && state.apLeft > 0;
  return `
    <div class="play-layout">
      <div class="left-column">
        ${renderVisualStage()}
        ${renderStatsAndRelics()}
      </div>
      <div class="right-column">
        ${renderTurnHeader()}
        ${renderTabsBar()}
        ${tabBody}
      </div>
    </div>

    <div class="turn-bar">
      <div class="turn-bar-inner">
        <div class="ap-dots">
          <div class="ap-dots-top">
            <span class="ap-label">⚡ ${t('행동력', 'AP')}</span>
            ${Array.from({ length: state.apMax }).map((_, i) => `<span class="ap-pip ${i < state.apLeft ? 'filled' : ''}"></span>`).join('')}
            <span class="ap-sub" style="display:inline;">${state.apLeft}/${state.apMax}</span>
          </div>
          <div class="ap-sub">${ready ? t('이번 달 행동 끝! 월급날!', 'Month done — payday!') : t('카드를 누르면 행동력이 줄어요', 'Tap cards to spend AP')}</div>
        </div>
        <div class="turn-cta-group">
          <button class="auto-toggle ${autoOn ? 'on' : ''}" data-act="toggle-auto" title="${t('행동력을 다 쓰면 자동으로 다음 달로 넘어가요', 'Auto-advance when AP hits 0')}">${autoOn ? t('🤖 자동진행 ON', '🤖 Auto ON') : t('✋ 자동진행 OFF', '✋ Auto OFF')}</button>
          ${routineAvail ? `<button class="btn-routine" data-act="repeat-routine" title="${t('지난달에 누른 행동을 그대로 반복', 'Repeat last month’s routine')}">⚡ ${t('지난달 반복', 'Repeat')}</button>` : ''}
          <button class="btn-end-month ${ready ? 'ready' : 'not-ready'}" data-act="end-month">
            ${autoPending ? t('⏭ 다음 달 준비 중… (바로 가기)', '⏭ Advancing… (tap now)') : ready ? t('💰 월급날! 다음 달로 ▶', '💰 Payday! Next Month ▶') : t(`월급날 ▶ (⚡${state.apLeft} 남음)`, `Payday ▶ (⚡${state.apLeft} left)`)}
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
    speech = { ko: '좋아, 10년 한 판 시작이다! 첫 선택을 골라봐.', en: 'Let’s go! Make your first choice.', mood: 'gold' };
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
    showToast(`🔒 ${need}개월차에 열려요! 지금은 [회사생활] 카드로 돈을 모아보세요.`, `🔒 Unlocks at Month ${need}! Focus on your Career cards for now.`);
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
      setSpeech('이직 성공! 연봉이 점프했다 ㅋㅋ', 'New job! Pay jumped!', 'gold');
      saveRun(state);
      applyActionFeedback(before);
      render();
    }
  } else if (act === 'buy-asset') {
    const r = buyMarketAsset(state, el.dataset.id, Number(el.dataset.amt));
    if (r.ok) {
      sfx.coin(false);
      setSpeech('매수 완료! 떡상 가자 ㅋㅋ', 'Bought! To the moon!', '');
      spawnFloat(`📈 ${t('매수 완료', 'Bought')}`, 'good');
      saveRun(state);
      render();
    }
  } else if (act === 'sell-asset') {
    const r = sellMarketAsset(state, el.dataset.id, Number(el.dataset.frac));
    if (r.ok) {
      r.profit >= 0 ? sfx.coin(true) : sfx.loss();
      setSpeech(r.profit >= 0 ? '매도 완료! 이익 실현 ㅋㅋ' : '손절… 다음 기회를 노려야지', r.profit >= 0 ? 'Sold for profit!' : 'Cut losses…', r.profit >= 0 ? 'gold' : 'bad');
      spawnFloat(formatMoney(r.profit, meta.lang, true), r.profit >= 0 ? 'good' : 'bad');
      saveRun(state);
      render();
    }
  } else if (act === 'upgrade-home') {
    const r = upgradeHousing(state, Number(el.dataset.tier), el.dataset.lev === '1');
    if (r.ok) {
      sfx.levelUp();
      speech = { ko: '집이 커졌다! 🏠 이제 진짜 서울 시민 ㅋㅋ', en: 'New home unlocked! 🏠', mood: 'gold' };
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
      setSpeech('빚 청산! 어깨가 가볍다 ㅋㅋ', 'Debt paid down!', 'gold');
      spawnFloat(`💳 ${t('빚 갚음', 'Debt paid')}`, 'good');
      saveRun(state);
      render();
    }
  } else if (act === 'work-side') {
    const before = snapshotStats();
    const r = workSideHustle(state, el.dataset.id);
    if (r.ok) {
      sfx.punch();
      spawnBurst(e.clientX, e.clientY, 'violet');
      setSpeech('부업 수익 발생! 통장이 두둑해진다 ㅋㅋ', 'Side income incoming!', '');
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
      setSpeech('자동화 완료! 이제 잠자도 돈 번다 ㅋㅋ', 'Automated! Passive income!', 'gold');
      spawnFloat('🤖 AUTO!', 'good');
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
      speech = { ko: '법인 설립! 이제 나도 사장님 ㅋㅋ', en: 'Corp formed! Boss life!', mood: 'gold' };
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
      setSpeech(r.stoppedWarning ? '루틴 반복 중 몸이 버티질 못했어…' : '지난달 루틴 한 번에 반복 완료! ㅋㅋ', r.stoppedWarning ? 'Routine stopped — too exhausted!' : 'Repeated last month’s routine!', r.stoppedWarning ? 'bad' : '');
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
        setSpeech(`이번 달 배수 x${r.instantMultPreview} 발동! 월급날 기대해!`, `This month’s multiplier x${r.instantMultPreview} activated!`, 'gold');
        spawnFloat(`x${r.instantMultPreview}!`, 'good');
        triggerStageShake();
      } else {
        sfx.punch();
        setSpeech('좋아, 결정했어! 결과는 통장과 체력으로 증명된다.', 'Choice locked in!', '');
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
        spawnFloat(`🃏 ${t('획득!', 'GOT!')}`, 'good');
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

// Arcade ripple ink on press (before click re-render swaps the DOM)
$root.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('.act-card, .origin-card, .btn-end-month, .draft-card');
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
