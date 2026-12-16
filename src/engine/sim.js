// K-Office Survival v2.0 — Core Simulation & Roguelike Turn Engine
// 100% ID-aligned with Carbon Round 2 Master Spec (24 Relics, 24 Arc Nodes, 12 Karma Perks, 20 Endings)

import {
  MACRO_REGIMES, HOUSING_TIERS, MARKET_ASSETS,
  randNormal, rollNextRegime, calcKoreanAnnualIncomeTax, calcCorporateAnnualTax,
  calcNonWageNhisMonthly, calcAnnualHoldingTax, calcMonthlyLivingCost,
  calcNetWorth, calcNationalPercentile
} from './economy.js';
import { CAREER_RANKS, CAREER_ACTIONS, SIDE_HUSTLES } from '../data/career_side.js';
import { RELICS, evaluateRelicChain } from '../data/relics.js';
import { OPENING_HOOK, STORY_ARCS_MAP, MICRO_EVENTS, pickArcEntry } from '../data/arcs.js';
import { ORIGINS, KARMA_PERKS, ENDINGS, ACHIEVEMENTS, evaluateEnding, evaluateAchievements } from '../data/meta.js';

export const META_STORAGE_KEY = 'koffice_v2_meta_v2';
export const RUN_STORAGE_KEY = 'koffice_v2_run_v2';

export function createDefaultMeta() {
  return {
    karma: 0,
    totalKarmaEarned: 0,
    runsPlayed: 0,
    bestNetWorth: 0,
    karmaPerks: {},
    unlockedEndings: [],
    unlockedAchievements: [],
    inheritedRelicId: null,
    hardModeUnlocked: false,
    lang: 'ko'
  };
}

export function loadMeta() {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return createDefaultMeta();
    return { ...createDefaultMeta(), ...JSON.parse(raw) };
  } catch {
    return createDefaultMeta();
  }
}

export function saveMeta(meta) {
  try { localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta)); } catch {}
}

export function saveRun(state) {
  try { localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(state)); } catch {}
}

export function loadRun() {
  try {
    const raw = localStorage.getItem(RUN_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSavedRun() {
  try { localStorage.removeItem(RUN_STORAGE_KEY); } catch {}
}

export function perkLv(meta, id) {
  return (meta?.karmaPerks && meta.karmaPerks[id]) || 0;
}

export function createNewRun(originId, meta, opts = {}) {
  const origin = ORIGINS.find(o => o.id === originId) || ORIGINS[0];
  const init = origin.initialStats;
  const hardMode = !!opts.hardMode;
  const rng = opts.rng || Math.random;

  // Apply ALL 12 permanent Carbon Karma Perks!
  const seedBonus      = [0, 2000, 5000, 12000][perkLv(meta, 'KP_01_SEED_FUND')] || 0;
  const almanacMonths  = [0, 18, 36][perkLv(meta, 'KP_02_FUTURE_ALMANAC')] || 0;
  const baseAp         = 3 + (perkLv(meta, 'KP_03_EXTRA_AP') >= 1 ? 1 : 0);
  const drainMult      = [1.0, 0.88, 0.78, 0.68][perkLv(meta, 'KP_04_IRON_MENTAL')] || 1.0;
  const maxRelicSlots  = [4, 5, 6][perkLv(meta, 'KP_05_RELIC_SLOTS')] || 4;
  const startStatBonus = [0, 15, 30, 45][perkLv(meta, 'KP_06_JUNIOR_VETERAN')] || 0;
  const startSalMult   = [1.0, 1.10, 1.20, 1.30][perkLv(meta, 'KP_06_JUNIOR_VETERAN')] || 1.0;
  const taxDiscount    = perkLv(meta, 'KP_07_UNCLE_CPA') >= 1 ? 0.15 : 0;
  const rateDiscount   = [0, 0.007, 0.014][perkLv(meta, 'KP_09_PRIME_RATE')] || 0;
  const autoThreshMult = perkLv(meta, 'KP_10_SERIAL_FOUNDER') >= 1 ? 0.70 : 1.0;
  const corpCostMult   = perkLv(meta, 'KP_10_SERIAL_FOUNDER') >= 1 ? 0.50 : 1.0;
  const freeRerolls    = perkLv(meta, 'KP_11_FREE_REROLL');

  const firstRegime = 'LOW';
  const nextRegime = rollNextRegime(firstRegime, rng);

  // Starting relics: Origin signature relic + optional Heirloom inherited relic!
  const relics = [];
  if (origin.starterRelicId) relics.push(origin.starterRelicId);
  if (perkLv(meta, 'KP_08_HEIRLOOM_RELIC') >= 1 && meta.inheritedRelicId && !relics.includes(meta.inheritedRelicId)) {
    relics.push(meta.inheritedRelicId);
  }

  const initialPrices = {};
  const priceHistory = {};
  const portfolio = {};
  for (const a of MARKET_ASSETS) {
    initialPrices[a.id] = a.basePrice;
    priceHistory[a.id] = [a.basePrice];
    portfolio[a.id] = { shares: 0, avgCost: 0 };
  }

  const sides = {};
  for (const s of SIDE_HUSTLES) {
    sides[s.id] = { level: 0, automated: false, monthlyRevMan: 0 };
  }
  if (origin.unlockedSideId && sides[origin.unlockedSideId]) {
    sides[origin.unlockedSideId].level = 1;
  }

  const startHousing = init.housingTier || 0;
  const maxHp = relics.includes('REL_20_DAWN_GYM') ? 125 : 100;

  const state = {
    version: 2,
    originId: origin.id,
    hardMode,
    month: 1,
    maxMonths: 120,
    ageStart: 27,
    apMax: baseAp,
    apLeft: baseAp,
    sideBonusApLeft: relics.includes('REL_17_SLACK_GHOST') ? 1 : 0,
    otUsedThisMonth: 0,
    monthsWithoutOt: 0,
    settleSpeed: 1, // 1 = Balatro chain, 2 = fast, 0 = instant

    // Core Stats
    cash: init.cashMan + seedBonus,
    debt: 0,
    rateType: 'FLOATING',
    rateDiscount,
    taxDiscount,
    drainMult,
    almanacMonths,
    autoThresholdMult: autoThreshMult,
    corpCostMult,
    freeRerollsPerDraft: freeRerolls,
    rerollsLeft: freeRerolls,

    hp: Math.min(maxHp, init.hp),
    maxHp,
    mental: init.mental,
    maxMental: 100,
    consecutiveZeroMonths: 0,
    burnoutStack: 0,
    dangerState: false,

    // Career
    rankLevel: 0,
    salaryMan: Math.round(init.salaryAnnualMan * startSalMult),
    kpi: 0,
    yearKpi: 0,
    spec: init.spec + startStatBonus,
    politics: init.politics + startStatBonus,
    bossFavor: 50,
    aiAutomationLv: 0,
    ptoDays: 15,
    headhunterCd: 0,
    jobOffers: null,
    isFounderQuit: false,
    hasCorporation: false,
    corpDiscountUnlocked: false,
    taxRisk: 0,
    taxAuditImmuneMonths: 0,
    stockOptions: 0,
    soEstimatedPriceMan: 0,

    // Housing & Family
    housingTier: startHousing,
    ownedHomeValueMan: HOUSING_TIERS[startHousing].priceMan,
    jeonseDepositMan: HOUSING_TIERS[startHousing].depositMan,
    extraPropertiesCount: 0,
    extraPropertiesValueMan: 0,
    monthsInGoshiwon: 0,
    yearsHomeless: 0,
    lotteryDiscountUsed: false,
    isMarried: false,
    spouseIncomeMan: 0,
    hasChild: false,

    // Market & Macro
    macroRegime: firstRegime,
    scheduledNextRegime: nextRegime,
    monthsUntilRegimeShift: 2,
    macroHeadlineKo: '한국은행 저금리 기조 유지, 유동성 장세 초기 신호 포착',
    macroHeadlineEn: 'BOK holds low rates; early liquidity tailwinds building',
    marketPrices: initialPrices,
    priceHistory,
    portfolio,
    consecutiveDivMonths: 0,
    crisisBuys: 0,
    lastCryptoProfitMan: 0,

    // Side Hustles & Relics
    sides,
    sideExposure: 0,
    relics,
    maxRelicSlots,
    draftOffer: null,
    timeMachineUsed: false,
    snapshotsRing: [],

    // Story Arcs & Flags
    arcFlags: {},
    startedArcs: [],
    completedArcs: [],
    delayedEventQueue: [],
    activeEvent: null,

    // Routine & Tracking
    thisMonthActions: [],
    lastMonthRoutine: [],
    netWorthHistory: [],
    peakNetWorth: 0,
    totalPtoCashMan: 0,
    maxMonthlySideRevMan: 0,
    heldCrisisHighLtv: false,
    logs: [],
    lastSettlement: null,
    ended: false,
    endingId: null,
    karmaAwarded: 0
  };

  state.peakNetWorth = calcNetWorth(state);
  state.netWorthHistory.push(state.peakNetWorth);
  state.activeEvent = OPENING_HOOK;
  return state;
}

export function hasRelic(state, id) {
  return state.relics.includes(id);
}

export function getEffectiveMaxRelicSlots(state) {
  return state.maxRelicSlots + (state.hasCorporation ? 2 : 0);
}

export function pushLog(state, ko, en, tone = 'info') {
  state.logs.unshift({ month: state.month, ko, en, tone });
  if (state.logs.length > 60) state.logs.pop();
}

export function applyMentalDelta(state, delta) {
  let d = delta;
  if (d < 0) d = Math.round(d * (state.drainMult || 1));
  state.mental = Math.max(0, Math.min(state.maxMental, state.mental + d));
}

export function applyHpDelta(state, delta) {
  let d = delta;
  if (d < 0) d = Math.round(d * (state.drainMult || 1));
  state.hp = Math.max(0, Math.min(state.maxHp, state.hp + d));
}

// =========================================================================
// TAB 1: CAREER AP ACTIONS
// =========================================================================
export function performCareerAction(state, actionId, opts = {}) {
  if (state.ended || state.activeEvent) return { ok: false, reason: 'BUSY' };
  const act = CAREER_ACTIONS.find(a => a.id === actionId);
  if (!act) return { ok: false, reason: 'INVALID' };
  const rng = opts.rng || Math.random;

  if (state.isFounderQuit && ['ACT_DEEP_WORK', 'ACT_CRUNCH_OT', 'ACT_LINE_POLITICS', 'ACT_HEADHUNTER'].includes(actionId)) {
    return { ok: false, reasonKo: '퇴사 후 법인 대표 상태입니다. 부업/투자 탭에 집중하세요!', reasonEn: 'You quit your day job! Focus on Side Empires & Investments.' };
  }

  if (actionId === 'ACT_LINE_POLITICS' && hasRelic(state, 'REL_07_SMALLTALK_ALLERGY')) {
    return { ok: false, reasonKo: '[스몰토크 알레르기] 유물로 사내 라인타기가 봉인되었습니다.', reasonEn: 'Office Politics sealed by [Small-Talk Allergy] relic.' };
  }

  let apCost = act.ap;
  if (actionId === 'ACT_CRUNCH_OT' && hasRelic(state, 'REL_01_CAFFEINE_VEIN') && state.otUsedThisMonth === 0) {
    apCost = 0;
  }
  if (actionId === 'ACT_DEEP_WORK' && state.aiAutomationLv >= 1 && state.thisMonthActions.length === 0) {
    apCost = Math.max(0, apCost - 1);
  }
  if (state.apLeft < apCost) {
    return { ok: false, reasonKo: `행동력(AP)이 부족합니다 (필요 ${apCost} AP)`, reasonEn: `Not enough AP (Need ${apCost} AP)` };
  }
  if (state.cash < act.costMan) {
    return { ok: false, reasonKo: `현금이 부족합니다 (필요 ${act.costMan}만)`, reasonEn: `Not enough cash (${act.costMan})` };
  }
  if (actionId === 'ACT_AI_AUTOMATE') {
    if (state.aiAutomationLv >= 3) return { ok: false, reasonKo: 'AI 업무 자동화가 이미 최고 Lv.3입니다!', reasonEn: 'AI Automation already maxed at Lv.3!' };
    if (state.spec < 25) return { ok: false, reasonKo: '실무 스펙 25 이상 필요합니다.', reasonEn: 'Requires Skill 25+.' };
  }
  if (actionId === 'ACT_HEADHUNTER' && state.headhunterCd > 0) {
    return { ok: false, reasonKo: `이직 쿨타임 ${state.headhunterCd}개월 남음`, reasonEn: `Headhunter cooldown: ${state.headhunterCd}mo left` };
  }

  state.apLeft -= apCost;
  state.cash -= act.costMan;
  if (!opts.skipRecordRoutine) state.thisMonthActions.push({ kind: 'career', id: actionId });

  const specMult = hasRelic(state, 'REL_07_SMALLTALK_ALLERGY') ? 1.8 : 1.0;
  const aiBoost = 1 + state.aiAutomationLv * 0.25;
  let toastKo = '', toastEn = '';

  if (actionId === 'ACT_DEEP_WORK') {
    const kpiGain = Math.round(14 * aiBoost * (1 + state.spec / 170));
    const specGain = Math.round(3 * specMult);
    state.kpi += kpiGain;
    state.yearKpi += kpiGain;
    state.spec = Math.min(200, state.spec + specGain);
    applyHpDelta(state, -9);
    toastKo = `딥워크 완료! 고과 +${kpiGain}, 스펙 +${specGain}`;
    toastEn = `Deep Work done! KPI +${kpiGain}, Skill +${specGain}`;
  } else if (actionId === 'ACT_CRUNCH_OT') {
    const otPayBase = Math.round((state.salaryMan / 12) * 0.16);
    const otPay = hasRelic(state, 'REL_06_OT_CRUSHER') ? Math.round(otPayBase * 2.2) : otPayBase;
    const hpLoss = hasRelic(state, 'REL_01_CAFFEINE_VEIN') ? -10 : -20;
    const kpiGain = Math.round(22 * aiBoost);
    state.kpi += kpiGain;
    state.yearKpi += kpiGain;
    state.cash += otPay;
    state.otUsedThisMonth++;
    state.monthsWithoutOt = 0;
    state.burnoutStack++;
    applyHpDelta(state, hpLoss);
    applyMentalDelta(state, -13);
    toastKo = `야근 크런치! 고과 +${kpiGain}, 야근수당 +${otPay}만`;
    toastEn = `Overtime Crunch! KPI +${kpiGain}, OT Pay +${otPay}`;
  } else if (actionId === 'ACT_LINE_POLITICS') {
    state.politics = Math.min(200, state.politics + 14);
    state.bossFavor = Math.min(100, state.bossFavor + 18);
    applyMentalDelta(state, -7);
    toastKo = '회식·라인타기 성공! 정치력 +14, 상사 호감도 +18';
    toastEn = 'Office politics win! Politics +14, Boss Favor +18';
  } else if (actionId === 'ACT_AI_AUTOMATE') {
    state.aiAutomationLv++;
    state.spec = Math.min(200, state.spec + 6);
    state.sideExposure = Math.max(0, state.sideExposure - 20);
    toastKo = `AI 업무 자동화 Lv.${state.aiAutomationLv} 달성! 본업/부업 효율 영구 상승`;
    toastEn = `AI Automation Lv.${state.aiAutomationLv}! Permanent efficiency boost`;
  } else if (actionId === 'ACT_HEADHUNTER') {
    state.headhunterCd = hasRelic(state, 'REL_14_HEADHUNTER_VIP') ? 3 : 6;
    const bumpA = (hasRelic(state, 'REL_19_GITHUB_STAR') ? 0.16 : 0.08) + rng() * 0.16 + (state.spec / 520);
    const bumpB = -0.04 + rng() * 0.12;
    const newSalA = Math.min(35000, Math.round(state.salaryMan * (1 + bumpA)));
    const newSalB = Math.min(30000, Math.round(state.salaryMan * (1 + Math.max(0.02, bumpB))));
    const soOffer = Math.round((8000 + state.spec * 110) / 1000) * 1000;
    const signA = hasRelic(state, 'REL_14_HEADHUNTER_VIP')
      ? Math.min(3000, Math.round(newSalA * 0.15))
      : Math.round(newSalA * 0.05);
    state.jobOffers = [
      {
        id: 'OFFER_CORP',
        titleKo: '대기업 / 네카라쿠배 경력 이직',
        titleEn: 'Big Tech / Tier-1 Corporate Offer',
        newSalaryMan: newSalA,
        stockOptions: 0,
        signingBonusMan: signA
      },
      {
        id: 'OFFER_STARTUP',
        titleKo: '시리즈B AI 스타트업 리드 (스톡옵션)',
        titleEn: 'Series-B AI Startup Lead (+Stock Options)',
        newSalaryMan: newSalB,
        stockOptions: soOffer,
        signingBonusMan: 200
      }
    ];
    toastKo = '헤드헌터 이직 오퍼 2건 도착! 커리어 탭에서 선택하세요.';
    toastEn = '2 Headhunter job offers arrived! Pick one in Career tab.';
  } else if (actionId === 'ACT_THERAPY_LEAVE') {
    if (state.ptoDays > 0) state.ptoDays--;
    applyHpDelta(state, 28);
    applyMentalDelta(state, 30);
    state.burnoutStack = Math.max(0, state.burnoutStack - 2);
    state.consecutiveZeroMonths = 0;
    state.dangerState = false;
    toastKo = '연차 휴식 & 멘탈 케어 완료! 체력 +28, 멘탈 +30';
    toastEn = 'PTO & Recovery complete! HP +28, Mental +30';
  }

  checkCareerPromotion(state);
  pushLog(state, toastKo, toastEn, 'good');
  return { ok: true, toastKo, toastEn };
}

export function acceptJobOffer(state, offerIndex) {
  if (!state.jobOffers || !state.jobOffers[offerIndex]) return { ok: false };
  const offer = state.jobOffers[offerIndex];
  const oldSal = state.salaryMan;
  state.salaryMan = offer.newSalaryMan;
  state.cash += offer.signingBonusMan;
  if (offer.stockOptions > 0) {
    state.stockOptions += offer.stockOptions;
    state.soEstimatedPriceMan = Math.max(state.soEstimatedPriceMan, 0.25);
  }
  state.bossFavor = 55;
  state.jobOffers = null;
  pushLog(
    state,
    `이직 성공! 연봉 ${oldSal.toLocaleString()}만 → ${offer.newSalaryMan.toLocaleString()}만 (+사이닝 ${offer.signingBonusMan.toLocaleString()}만)`,
    `Job switch! Salary ${oldSal} → ${offer.newSalaryMan} (+Signing ${offer.signingBonusMan})`,
    'epic'
  );
  return { ok: true, offer };
}

export function checkCareerPromotion(state) {
  if (state.isFounderQuit || state.rankLevel >= 6) return false;
  const next = CAREER_RANKS[state.rankLevel + 1];
  if (!next || next.isFounder) return false;
  if (state.kpi >= next.minKpi && state.spec >= next.minSpec && state.politics >= next.minPolitics) {
    state.rankLevel++;
    state.salaryMan = Math.max(Math.round(state.salaryMan * 1.18), next.baseSalaryMan);
    applyMentalDelta(state, 12);
    pushLog(state, `🎉 [${next.titleKo}] 승진! 연봉 ${state.salaryMan.toLocaleString()}만 달성!`, `🎉 Promoted to [${next.titleEn}]!`, 'epic');
    return true;
  }
  return false;
}

// =========================================================================
// TAB 2: INVESTMENTS & 7-TIER HOUSING LADDER
// =========================================================================
export function buyMarketAsset(state, assetId, amountMan) {
  if (state.ended || amountMan <= 0 || state.cash < amountMan) return { ok: false };
  const price = state.marketPrices[assetId];
  if (!price) return { ok: false };
  const shares = amountMan / price;
  const pos = state.portfolio[assetId];
  const totalCost = pos.shares * pos.avgCost + amountMan;
  pos.shares += shares;
  pos.avgCost = totalCost / pos.shares;
  state.cash -= amountMan;
  if (state.macroRegime === 'CRISIS') state.crisisBuys++;
  return { ok: true, shares };
}

export function sellMarketAsset(state, assetId, fraction = 1.0) {
  if (state.ended) return { ok: false };
  const pos = state.portfolio[assetId];
  const asset = MARKET_ASSETS.find(a => a.id === assetId);
  if (!pos || pos.shares <= 0.0001) return { ok: false };
  const sellShares = pos.shares * Math.min(1, Math.max(0.1, fraction));
  const price = state.marketPrices[assetId];
  const gross = sellShares * price;
  const costBasis = sellShares * pos.avgCost;
  let profit = gross - costBasis;
  if (profit > 0 && state.macroRegime !== 'CRISIS' && hasRelic(state, 'REL_08_CONTRARIAN_HEART') && state.crisisBuys > 0) {
    const extra = Math.min(50000, profit * 0.75);
    profit += extra;
  }
  let tax = 0;
  if (profit > 250 && asset.taxRate > 0) {
    tax = (profit - 250) * asset.taxRate * (1 - state.taxDiscount);
  }
  const netProceeds = Math.max(0, costBasis + profit - tax);
  pos.shares = Math.max(0, pos.shares - sellShares);
  if (pos.shares < 0.0001) { pos.shares = 0; pos.avgCost = 0; }
  state.cash += Math.round(netProceeds);
  return { ok: true, profit: Math.round(profit), tax: Math.round(tax) };
}

export function upgradeHousing(state, targetTier, useLeverage = true) {
  if (state.ended) return { ok: false };
  const target = HOUSING_TIERS[targetTier];
  if (!target || targetTier <= state.housingTier) return { ok: false };

  const currentEquity = Math.max(0, (state.ownedHomeValueMan || 0) + (state.jeonseDepositMan || 0) - state.debt);
  let price = target.priceMan > 0 ? target.priceMan : target.depositMan;
  let lotteryApplied = false;
  if (target.priceMan > 0 && !state.lotteryDiscountUsed && hasRelic(state, 'REL_11_LOTTERY_MASTER') && state.yearsHomeless >= 1) {
    price = Math.round(price * 0.75);
    lotteryApplied = true;
  }
  const ltvCap = Math.min(0.85, target.ltvMax + (hasRelic(state, 'REL_04_LEVERAGE_GOD') ? 0.10 : 0));
  const maxLoan = useLeverage ? Math.round(price * ltvCap) : 0;
  const acqTax = target.priceMan > 0 ? Math.round(price * 0.022 * (1 - state.taxDiscount)) : 0;
  const requiredCash = Math.max(0, price + acqTax - maxLoan - currentEquity);

  if (state.cash < requiredCash) {
    return { ok: false, reasonKo: `필요 현금 ${requiredCash.toLocaleString()}만 (보유 ${Math.round(state.cash).toLocaleString()}만)`, reasonEn: `Need ${requiredCash} cash` };
  }

  state.cash -= requiredCash;
  const leftoverEquity = Math.max(0, currentEquity - (price + acqTax - maxLoan));
  state.cash += leftoverEquity;
  state.debt = maxLoan;
  if (lotteryApplied) state.lotteryDiscountUsed = true;

  if (target.priceMan > 0) {
    state.ownedHomeValueMan = target.priceMan; // Market value is full market price!
    state.jeonseDepositMan = 0;
  } else {
    state.ownedHomeValueMan = 0;
    state.jeonseDepositMan = target.depositMan;
  }
  state.housingTier = targetTier;
  applyMentalDelta(state, 16);
  pushLog(state, `🏠 [${target.nameKo}] 입성!${lotteryApplied ? ' (청약 -25% 대박!)' : ''}`, `🏠 Moved to [${target.nameEn}]!`, 'epic');
  return { ok: true, tier: target };
}

export function repayDebt(state, amountMan) {
  const pay = Math.min(state.debt, Math.max(0, state.cash), amountMan);
  if (pay <= 0) return { ok: false };
  state.cash -= pay;
  state.debt -= pay;
  return { ok: true, paid: pay };
}

// =========================================================================
// TAB 3: SIDE HUSTLES & 1-PERSON CORPORATION
// =========================================================================
export function workSideHustle(state, sideId, opts = {}) {
  if (state.ended || state.activeEvent) return { ok: false };
  const s = SIDE_HUSTLES.find(x => x.id === sideId);
  if (!s) return { ok: false };
  const cur = state.sides[sideId];
  const netWorth = calcNetWorth(state);

  if (s.requiresCorp && !state.hasCorporation) {
    return { ok: false, reasonKo: '1인 법인 설립 후 해금됩니다!', reasonEn: 'Requires 1-Person Corporation!' };
  }
  if (cur.level === 0) {
    if (s.id === 'SIDE_ANGEL_VC' && netWorth < 50000) {
      return { ok: false, reasonKo: '순자산 5억 이상 필요합니다.', reasonEn: 'Requires 500M KRW net worth.' };
    }
    if (state.cash < s.unlockCash || state.spec < s.unlockSpec) {
      return { ok: false, reasonKo: `해금 조건: 현금 ${s.unlockCash}만, 스펙 ${s.unlockSpec}+`, reasonEn: `Unlock: Cash ${s.unlockCash}, Skill ${s.unlockSpec}+` };
    }
  }

  let apCost = s.apCost;
  if (state.sideBonusApLeft > 0 && apCost > 0) {
    apCost = Math.max(0, apCost - 1);
    state.sideBonusApLeft--;
  }
  if (state.apLeft < apCost) {
    return { ok: false, reasonKo: `행동력 ${apCost} AP 필요`, reasonEn: `Need ${apCost} AP` };
  }
  // Scaling side-hustle upgrade cost (max Lv.10) prevents infinite cheap exponential exploits!
  if (cur.level >= 10) {
    return { ok: false, reasonKo: '이미 최고 Lv.10 마스터 상태입니다!', reasonEn: 'Already maxed at Lv.10!' };
  }
  const cost = cur.level === 0
    ? Math.max(s.unlockCash, s.investCostMan)
    : Math.round(s.investCostMan * Math.pow(1.48, cur.level));
  if (state.cash < cost) {
    return { ok: false, reasonKo: `투자 비용 ${cost}만 부족`, reasonEn: `Need ${cost} cash` };
  }

  state.apLeft -= apCost;
  state.cash -= cost;
  cur.level++;
  applyHpDelta(state, -6);

  if (!state.isFounderQuit && !hasRelic(state, 'REL_17_SLACK_GHOST')) {
    const def = Math.max(0.25, 1 - state.aiAutomationLv * 0.25);
    state.sideExposure += Math.round(s.exposurePerWork * def);
  }
  if (!opts.skipRecordRoutine) state.thisMonthActions.push({ kind: 'side', id: sideId });
  pushLog(state, `${s.icon} ${s.nameKo} Lv.${cur.level} 성장!`, `${s.icon} ${s.nameEn} Lv.${cur.level}!`, 'good');
  return { ok: true, level: cur.level };
}

export function automateSideHustle(state, sideId) {
  const s = SIDE_HUSTLES.find(x => x.id === sideId);
  const cur = state.sides[sideId];
  if (!s || !cur || cur.automated) return { ok: false };
  const reqLv = Math.max(1, Math.ceil(s.autoLevel * state.autoThresholdMult));
  if (cur.level < reqLv) {
    return { ok: false, reasonKo: `자동화 조건: Lv.${reqLv} 이상`, reasonEn: `Requires Lv.${reqLv}+` };
  }
  if (sideId === 'SIDE_INDIE_SAAS' && state.aiAutomationLv < 2) {
    return { ok: false, reasonKo: 'AI 업무 자동화 Lv.2 이상 필요!', reasonEn: 'Requires AI Automation Lv.2+' };
  }
  if (state.cash < s.autoHireCostMan) {
    return { ok: false, reasonKo: `초기 구축/채용비 ${s.autoHireCostMan}만 부족`, reasonEn: `Need ${s.autoHireCostMan}` };
  }
  state.cash -= s.autoHireCostMan;
  cur.automated = true;
  pushLog(state, `🤖 [${s.nameKo}] 완전 자동화 전환! 매월 패시브 수익 가동!`, `🤖 [${s.nameEn}] Automated! Passive cashflow active!`, 'epic');
  return { ok: true };
}

export function incorporateCompany(state, quitDayJob = false) {
  if (state.hasCorporation) return { ok: false };
  const baseFee = state.corpDiscountUnlocked ? 500 : 2000;
  const cost = Math.round(baseFee * state.corpCostMult);
  if (state.cash < cost) return { ok: false, reasonKo: `법인 설립 자본금 ${cost}만 필요`, reasonEn: `Need ${cost} capital` };
  state.cash -= cost;
  state.hasCorporation = true;
  if (quitDayJob) {
    state.isFounderQuit = true;
    state.rankLevel = 7;
    state.salaryMan = 0;
    state.apMax += 1;
  }
  pushLog(
    state,
    quitDayJob ? '🏢 퇴사 & 1인 법인 대표이사 독립! (+2 유물슬롯, +1 AP, 법인세 9% 절세)' : '🏢 1인 법인 설립 완료! (+2 유물슬롯, 건보료 폭탄 방어)',
    quitDayJob ? '🏢 Quit day job & launched Solo Corp! (+2 Relic Slots, +1 AP)' : '🏢 Formed 1-Person Corp! (+2 Relic Slots, Corp Tax Shield)',
    'epic'
  );
  return { ok: true };
}

// =========================================================================
// PM ANTI-TEDIUM: 1-CLICK REPEAT LAST MONTH AP ROUTINE
// =========================================================================
export function repeatLastRoutine(state, opts = {}) {
  if (!state.lastMonthRoutine || state.lastMonthRoutine.length === 0) {
    return { ok: false, reasonKo: '먼저 이번 달 AP 행동을 실행해 루틴을 저장하세요.', reasonEn: 'Run actions this month first to save a routine.' };
  }
  let executed = 0;
  for (const step of state.lastMonthRoutine) {
    if (state.hp <= 18 && step.id !== 'ACT_THERAPY_LEAVE') {
      return { ok: executed > 0, executed, stoppedWarning: true, reasonKo: '체력 위험(18 이하)으로 루틴을 자동 중단했습니다!', reasonEn: 'Routine paused: Low HP safety guard!' };
    }
    const r = step.kind === 'career'
      ? performCareerAction(state, step.id, opts)
      : workSideHustle(state, step.id, opts);
    if (r.ok) executed++;
  }
  return { ok: executed > 0, executed };
}

// =========================================================================
// END MONTH SETTLEMENT (BALATRO RELIC CHAIN + MACRO + TAX + ARCS!)
// =========================================================================
export function endMonth(state, meta, opts = {}) {
  if (state.ended) return { ok: false };
  const rng = opts.rng || Math.random;

  state.snapshotsRing.push(JSON.stringify({
    month: state.month, cash: state.cash, debt: state.debt, hp: state.hp, mental: state.mental,
    portfolio: state.portfolio, marketPrices: state.marketPrices, housingTier: state.housingTier,
    ownedHomeValueMan: state.ownedHomeValueMan
  }));
  if (state.snapshotsRing.length > 6) state.snapshotsRing.shift();

  if (state.thisMonthActions.length > 0) {
    state.lastMonthRoutine = [...state.thisMonthActions];
  }

  const housing = HOUSING_TIERS[state.housingTier];

  if (state.housingTier <= 1) state.monthsInGoshiwon++;
  if (state.housingTier <= 2 && state.month % 12 === 0) state.yearsHomeless++;

  if (!state.isFounderQuit && hasRelic(state, 'REL_03_OFFICE_RADAR') && state.politics >= 70) {
    state.kpi += 10;
    state.yearKpi += 10;
  }

  if (hasRelic(state, 'REL_01_CAFFEINE_VEIN')) {
    if (state.otUsedThisMonth === 0) state.monthsWithoutOt++;
    if (state.monthsWithoutOt >= 3) {
      applyMentalDelta(state, -10);
      state.monthsWithoutOt = 0;
    }
  }

  // Monthly Salary + Dec Bonus/PTO
  const grossMonthlySalary = state.isFounderQuit ? 0 : (state.salaryMan / 12);
  let yearEndBonusMan = 0;
  let ptoCashMan = 0;
  if (!state.isFounderQuit && state.month % 12 === 0) {
    if (state.yearKpi >= 150) yearEndBonusMan = Math.round(grossMonthlySalary * 2.8);
    else if (state.yearKpi >= 95) yearEndBonusMan = Math.round(grossMonthlySalary * 1.2);
    const dailyWage = grossMonthlySalary / 21;
    ptoCashMan = Math.round(state.ptoDays * dailyWage * (hasRelic(state, 'REL_06_OT_CRUSHER') ? 1.8 : 1.0));
    state.totalPtoCashMan += ptoCashMan;
    state.yearKpi = 0;
    state.ptoDays = 15;
  }

    // Side Hustles
    let sideGross = 0;
    let sideUpkeep = 0;
    const aiSideMult = 1 + state.aiAutomationLv * 0.22;
    for (const s of SIDE_HUSTLES) {
      const cur = state.sides[s.id];
      if (cur.level <= 0) { cur.monthlyRevMan = 0; continue; }
      const workedThisMonth = state.thisMonthActions.some(a => a.kind === 'side' && a.id === s.id);
      const activeFactor = cur.automated ? 1.05 : (workedThisMonth ? 1.0 : 0.55);
      const noise = 0.88 + rng() * 0.24;
      let rev = s.baseMonthlyPerLv * Math.pow(cur.level, 1.15) * aiSideMult * activeFactor * noise;
      if (s.id === 'SIDE_ANGEL_VC' && rng() < 0.035) {
        rev += 12000;
        pushLog(state, '🦄 엔젤투자 포트폴리오 스타트업 세컨더리 엑싯! +1억 2,000만!', '🦄 Angel VC portfolio secondary exit!', 'epic');
      }
      cur.monthlyRevMan = Math.round(rev);
      sideGross += cur.monthlyRevMan;
      if (cur.automated) sideUpkeep += s.autoUpkeepMan;
    }
  const sideNetBase = Math.max(0, sideGross - sideUpkeep);
  state.maxMonthlySideRevMan = Math.max(state.maxMonthlySideRevMan, sideNetBase);

  // Market & Dividends
  const regime = MACRO_REGIMES[state.macroRegime];
  let divIncome = 0;
  let cryptoMonthlyDelta = 0;
  const emptySlots = Math.max(0, getEffectiveMaxRelicSlots(state) - state.relics.length);
  for (const a of MARKET_ASSETS) {
    const oldP = state.marketPrices[a.id];
    let drift = a.driftBias + (a.id === 'CRYPTO' ? regime.cryptoDrift : regime.stockDrift);
    if (a.id === 'US_SP500' && hasRelic(state, 'REL_23_MINIMAL_FIRE') && emptySlots > 0) {
      drift *= Math.min(1.66, 1 + emptySlots * 0.22);
    }
    let shock = randNormal(rng) * a.vol;
    if (a.id === 'CRYPTO' && shock < 0 && hasRelic(state, 'REL_18_KIMCHI_PREMIUM')) shock *= 1.15;
    const newP = Math.max(15, Number((oldP * (1 + Math.max(-0.35, Math.min(0.45, drift + shock)))).toFixed(2)));
    state.marketPrices[a.id] = newP;
    state.priceHistory[a.id].push(newP);
    if (state.priceHistory[a.id].length > 36) state.priceHistory[a.id].shift();

    const pos = state.portfolio[a.id];
    if (pos.shares > 0) {
      if (a.divYieldAnnual > 0) divIncome += (pos.shares * newP) * (a.divYieldAnnual / 12);
      if (a.id === 'CRYPTO') cryptoMonthlyDelta = pos.shares * (newP - oldP);
    }
  }
  divIncome = Math.round(divIncome);
  if (divIncome >= 10) state.consecutiveDivMonths++;
  state.lastCryptoProfitMan = Math.round(cryptoMonthlyDelta);

  if (state.ownedHomeValueMan > 0) {
    const reShock = regime.realtyDrift + randNormal(rng) * 0.012;
    state.ownedHomeValueMan = Math.max(Math.round(HOUSING_TIERS[state.housingTier].priceMan * 0.55), Math.round(state.ownedHomeValueMan * (1 + reShock)));
  }

  // BALATRO RELIC SYNERGY CHAIN (Left -> Right with Soft-Cap!)
  const chainResult = evaluateRelicChain(state, { grossMonthlySalary, sideNetBase, divIncome, cryptoMonthlyDelta });
  const boostedSideNet = Math.round(sideNetBase * chainResult.finalMult);
  const boostedBonus = Math.round(yearEndBonusMan * Math.min(2.2, 1 + (chainResult.finalMult - 1) * 0.35));
  const boostedDiv = Math.round(divIncome * Math.min(2.2, 1 + (chainResult.finalMult - 1) * 0.3));
  const spousePay = Math.round((state.spouseIncomeMan || 0) * (hasRelic(state, 'REL_21_DINKS_ENGINE') && state.isMarried ? 1.4 : 1.0));
  const extraCashFromRelics = chainResult.bonusCashMan;

  // Korean Taxes
  const annualWage = state.salaryMan + boostedBonus;
  const annualSide = boostedSideNet * 12;
  let monthlyIncomeTax = 0;
  let monthlyNhisExtra = 0;
  if (state.hasCorporation) {
    const wageTax = calcKoreanAnnualIncomeTax(Math.max(0, annualWage - 1600)) / 12;
    const corpTax = calcCorporateAnnualTax(annualSide) / 12;
    monthlyIncomeTax = (wageTax + corpTax) * (1 - state.taxDiscount);
  } else {
    monthlyIncomeTax = (calcKoreanAnnualIncomeTax(Math.max(0, annualWage + annualSide - 1600)) / 12) * (1 - state.taxDiscount);
    monthlyNhisExtra = calcNonWageNhisMonthly(annualSide + boostedDiv * 12, false);
  }
  const payrollIns = grossMonthlySalary * 0.09;

  let decHoldingTax = 0;
  if (state.month % 12 === 0 && state.ownedHomeValueMan > 0) {
    decHoldingTax = Math.round(calcAnnualHoldingTax(
      state.ownedHomeValueMan + state.extraPropertiesValueMan,
      1 + state.extraPropertiesCount,
      state.isMarried,
      hasRelic(state, 'REL_16_RENT_LORD')
    ));
  }

  let febTaxRefund = 0;
  if (state.month % 12 === 2 && !state.isFounderQuit) {
    febTaxRefund = Math.round(65 + state.spec * 0.6);
    if (hasRelic(state, 'REL_12_TAX_ALCHEMIST')) febTaxRefund = Math.min(450, Math.round(febTaxRefund * 2.5));
  }

  // Debt Interest & Living Cost
  const baseLoanRate = state.rateType === 'FIXED' ? 0.041 : (regime.rate + 0.015);
  let effectiveLoanRate = Math.max(0.018, baseLoanRate - state.rateDiscount - (state.taxAuditImmuneMonths > 0 ? 0.01 : 0));
  if (state.macroRegime === 'CRISIS' && hasRelic(state, 'REL_04_LEVERAGE_GOD')) effectiveLoanRate *= 1.35;
  const monthlyInterest = Math.round((state.debt * effectiveLoanRate) / 12);

  if (state.macroRegime === 'CRISIS' && state.ownedHomeValueMan > 0 && (state.debt / state.ownedHomeValueMan) >= 0.65) {
    state.heldCrisisHighLtv = true;
  }

  let livingCost = calcMonthlyLivingCost(
    state.month,
    housing,
    state.hardMode ? 0.048 : 0.032,
    emptySlots,
    hasRelic(state, 'REL_23_MINIMAL_FIRE'),
    false,
    state.hasChild
  );
  if (state.hasCorporation && hasRelic(state, 'REL_09_CORP_CARD_MAGE')) {
    const cut = Math.min(350, Math.round(livingCost * 0.55));
    livingCost = Math.max(40, livingCost - cut);
    state.taxRisk += 1;
  }
  if (state.taxAuditImmuneMonths > 0) state.taxAuditImmuneMonths--;

  const totalInflow = Math.round(grossMonthlySalary + boostedBonus + ptoCashMan + boostedSideNet + boostedDiv + febTaxRefund + extraCashFromRelics + spousePay);
  const totalOutflow = Math.round(monthlyIncomeTax + payrollIns + monthlyNhisExtra + decHoldingTax + monthlyInterest + livingCost);
  const netCashFlow = totalInflow - totalOutflow;
  state.cash += netCashFlow;

  // Regen & Burnout Grace Check
  if (hasRelic(state, 'REL_20_DAWN_GYM')) {
    state.cash -= 15;
    applyHpDelta(state, housing.hpRegen + 9);
    applyMentalDelta(state, housing.mentalRegen + 5);
  } else {
    applyHpDelta(state, housing.hpRegen);
    applyMentalDelta(state, housing.mentalRegen);
  }

  if (state.hp === 0 || state.mental === 0) {
    state.consecutiveZeroMonths++;
    state.dangerState = true;
  } else {
    state.consecutiveZeroMonths = 0;
    state.dangerState = false;
  }

  let forcedEndingId = null;
  if (state.consecutiveZeroMonths >= 2) {
    if (hasRelic(state, 'REL_24_GOLDEN_PARACHUTE')) {
      consumeGoldenParachute(state, '번아웃 응급실 위기');
    } else {
      forcedEndingId = 'END_01_ER_LAPTOP';
    }
  }
  if (!forcedEndingId && state.cash < -5000 && calcNetWorth(state) < -3000) {
    if (hasRelic(state, 'REL_24_GOLDEN_PARACHUTE')) {
      consumeGoldenParachute(state, '마진콜 파산 위기');
    } else {
      forcedEndingId = 'END_02_FORECLOSURE_BUST';
    }
  }

  // Macro Transition + Early Warning News
  state.monthsUntilRegimeShift--;
  if (state.monthsUntilRegimeShift <= 0) {
    state.macroRegime = state.scheduledNextRegime;
    state.scheduledNextRegime = rollNextRegime(state.macroRegime, rng);
    state.monthsUntilRegimeShift = 3;
    const accurate = hasRelic(state, 'REL_15_ALPHA_SIGNAL') || state.month <= state.almanacMonths || rng() < 0.78;
    const hinted = accurate ? state.scheduledNextRegime : state.macroRegime;
    const hints = {
      LOW:    ['[속보] 한은 총재 "내분기 기준금리 인하 검토" 시사 — 저금리 완화 예고', '[NEWS] Central Bank hints at rate cuts next quarter — liquidity easing ahead'],
      HIKE:   ['[속보] 소비자물가 3.8% 반등… 한은 금리 인상 사이클 경고등', '[NEWS] Inflation rebounds to 3.8% — Central Bank signals rate hikes'],
      CRISIS: ['[경보] 미 연준 매파 발언 + 채권금리 급등! 고금리 침체장 임박 주의', '[ALERT] Hawkish Fed & bond spike — High-Rate Crunch incoming, check debt LTV!'],
      BUBBLE: ['[속보] 글로벌 유동성 폭발! AI·반도체·서울 핵심지 랠리 조짐', '[NEWS] Global liquidity surge — AI equities & Seoul prime realty heating up!']
    };
    state.macroHeadlineKo = hints[hinted][0];
    state.macroHeadlineEn = hints[hinted][1];
  }

  state.month++;
  state.otUsedThisMonth = 0;
  state.thisMonthActions = [];
  state.apLeft = state.apMax;
  state.sideBonusApLeft = hasRelic(state, 'REL_17_SLACK_GHOST') ? 1 : 0;
  if (state.headhunterCd > 0) state.headhunterCd--;

  const netWorth = calcNetWorth(state);
  state.peakNetWorth = Math.max(state.peakNetWorth, netWorth);
  state.netWorthHistory.push(netWorth);

  // Quarterly Relic Draft Shop
  if (!forcedEndingId && state.month % 3 === 1 && state.month > 1) {
    state.rerollsLeft = state.freeRerollsPerDraft;
    state.draftOffer = rollRelicDraft(state, false, rng);
  }

  // Boomerang Story Arc Queue & Entry
  if (!forcedEndingId && !state.activeEvent) {
    const dueIdx = state.delayedEventQueue.findIndex(q => q.triggerTurn <= state.month);
    if (dueIdx >= 0) {
      const due = state.delayedEventQueue.splice(dueIdx, 1)[0];
      const node = STORY_ARCS_MAP[due.nodeId];
      if (node) state.activeEvent = node;
    } else {
      const newArcNode = pickArcEntry(state, rng);
      if (newArcNode) {
        state.startedArcs.push(newArcNode.arcId);
        state.activeEvent = newArcNode;
      } else if (state.month % 4 === 0 && rng() < 0.55) {
        const micro = MICRO_EVENTS[Math.floor(rng() * MICRO_EVENTS.length)];
        if (micro) state.activeEvent = micro;
      }
    }
  }

  if (forcedEndingId || state.month > state.maxMonths) {
    finalizeRun(state, meta, forcedEndingId);
  }

  const settlement = {
    monthJustFinished: state.month - 1,
    grossMonthlySalary: Math.round(grossMonthlySalary),
    yearEndBonusMan: boostedBonus,
    ptoCashMan,
    febTaxRefund,
    sideNetBase,
    boostedSideNet,
    divIncome: boostedDiv,
    extraCashFromRelics,
    spouseIncomeMan: spousePay,
    monthlyIncomeTax: Math.round(monthlyIncomeTax + payrollIns),
    monthlyNhisExtra: Math.round(monthlyNhisExtra),
    decHoldingTax,
    monthlyInterest,
    livingCost,
    netCashFlow,
    netWorth,
    percentile: calcNationalPercentile(netWorth),
    chain: chainResult,
    dangerState: state.dangerState,
    ended: state.ended
  };
  state.lastSettlement = settlement;
  return { ok: true, settlement };
}

function consumeGoldenParachute(state, reasonKo) {
  state.relics = state.relics.filter(r => r !== 'REL_24_GOLDEN_PARACHUTE');
  const payout = Math.min(15000, Math.max(3000, state.salaryMan));
  state.cash = Math.max(2000, state.cash + payout);
  state.hp = 70;
  state.mental = 70;
  state.consecutiveZeroMonths = 0;
  state.dangerState = false;
  pushLog(state, `🪂 [황금 낙하산] 발동! ${reasonKo} 무효화 + 위로금 +${payout.toLocaleString()}만!`, `🪂 [Golden Parachute] Nullified crisis + ${payout} payout!`, 'epic');
}

// =========================================================================
// RELIC DRAFT SHOP
// =========================================================================
export function rollRelicDraft(state, vipBoost = false, rng = Math.random) {
  const pool = RELICS.filter(r => !state.relics.includes(r.id));
  const picks = [];
  const copy = [...pool];
  while (picks.length < 3 && copy.length > 0) {
    const weights = copy.map(r => {
      if (r.rarity === 'LEGENDARY') return vipBoost ? 14 : 5;
      if (r.rarity === 'EPIC')      return vipBoost ? 24 : 11;
      if (r.rarity === 'RARE')      return vipBoost ? 34 : 22;
      if (r.rarity === 'UNCOMMON')  return 32;
      return 38;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let roll = rng() * sum;
    let chosenIdx = 0;
    for (let i = 0; i < copy.length; i++) {
      roll -= weights[i];
      if (roll <= 0) { chosenIdx = i; break; }
    }
    picks.push(copy.splice(chosenIdx, 1)[0].id);
  }
  return picks;
}

export function pickRelicFromDraft(state, relicId, replaceIndex = -1) {
  if (!state.draftOffer || !state.draftOffer.includes(relicId)) return { ok: false };
  const maxSlots = getEffectiveMaxRelicSlots(state);
  if (state.relics.length < maxSlots) {
    state.relics.push(relicId);
  } else if (replaceIndex >= 0 && replaceIndex < state.relics.length) {
    state.relics[replaceIndex] = relicId;
  } else {
    return { ok: false, reasonKo: '슬롯이 가득 찼습니다. 교체할 유물을 먼저 선택하세요.', reasonEn: 'Slots full! Pick a relic to replace.' };
  }
  if (relicId === 'REL_20_DAWN_GYM') state.maxHp = 125;
  state.draftOffer = null;
  const r = RELICS.find(x => x.id === relicId);
  pushLog(state, `✨ 유물 장착: [${r?.nameKo || relicId}]`, `✨ Relic equipped: [${r?.nameEn || relicId}]`, 'epic');
  return { ok: true };
}

export function sellRelic(state, idx) {
  if (idx < 0 || idx >= state.relics.length) return { ok: false };
  const removed = state.relics.splice(idx, 1)[0];
  state.cash += 150;
  pushLog(state, `유물 처분(+150만)`, `Sold relic (+150)`, 'info');
  return { ok: true };
}

// =========================================================================
// STORY ARC CHOICE RESOLUTION
// =========================================================================
export function checkChoiceReq(state, req) {
  if (!req) return true;
  if (req.minSpec && state.spec < req.minSpec) return false;
  if (req.minPolitics && state.politics < req.minPolitics) return false;
  if (req.minCashMan && state.cash < req.minCashMan) return false;
  if (req.maxCashMan !== undefined && state.cash > req.maxCashMan) return false;
  if (req.minAiLv && state.aiAutomationLv < req.minAiLv) return false;
  if (req.rateType && state.rateType !== req.rateType) return false;
  if (req.arcFlag && !state.arcFlags[req.arcFlag]) return false;
  if (req.notArcFlag && state.arcFlags[req.notArcFlag]) return false;
  if (req.anyArcFlag && !req.anyArcFlag.some(f => state.arcFlags[f])) return false;
  return true;
}

export function resolveEventChoice(state, meta, choiceIdx) {
  const ev = state.activeEvent;
  if (!ev || !ev.choices || !ev.choices[choiceIdx]) return { ok: false };
  const ch = ev.choices[choiceIdx];
  if (!checkChoiceReq(state, ch.req)) {
    return { ok: false, reasonKo: '조건을 만족하지 못했습니다.', reasonEn: 'Requirements not met.' };
  }
  const e = ch.effects || {};
  if (e.cashMan) state.cash += e.cashMan;
  if (e.debtMan) state.debt = Math.max(0, state.debt + e.debtMan);
  if (e.hp) applyHpDelta(state, e.hp);
  if (e.mental) applyMentalDelta(state, e.mental);
  if (e.kpi) { state.kpi += e.kpi; state.yearKpi += e.kpi; }
  if (e.spec) state.spec = Math.min(200, Math.max(0, state.spec + e.spec));
  if (e.politics) state.politics = Math.min(200, Math.max(0, state.politics + e.politics));
  if (e.salaryMult) state.salaryMan = Math.round(state.salaryMan * e.salaryMult);
  if (e.stockOptions) {
    state.stockOptions = Math.max(0, state.stockOptions + e.stockOptions);
    if (state.stockOptions > 0) state.soEstimatedPriceMan = Math.max(state.soEstimatedPriceMan, 0.35);
  }
  if (e.stockOptionsReset) { state.stockOptions = 0; state.soEstimatedPriceMan = 0; }
  if (e.exerciseAllSOPriceMan && state.stockOptions > 0) {
    const base = Math.round((state.stockOptions * e.exerciseAllSOPriceMan) / 10);
    const bonus = hasRelic(state, 'REL_22_SO_JACKPOT_TICKET') ? Math.min(150000, Math.round(base * 0.60)) : 0;
    const windfall = base + bonus;
    state.cash += windfall;
    state.stockOptions = 0;
    state.soEstimatedPriceMan = 0;
    pushLog(state, `🚀 스톡옵션 엑싯 대박! +${windfall.toLocaleString()}만 입금!`, `🚀 Stock Options Exit! +${windfall}!`, 'epic');
  }
  if (e.setHousingTier !== undefined) {
    state.housingTier = e.setHousingTier;
    const h = HOUSING_TIERS[e.setHousingTier];
    state.ownedHomeValueMan = h.priceMan;
    state.jeonseDepositMan = h.depositMan;
  }
  if (e.rateType) state.rateType = e.rateType;
  if (e.propertyEquityGainMan) state.ownedHomeValueMan += e.propertyEquityGainMan;
  if (e.taxRisk) state.taxRisk = Math.max(0, state.taxRisk + e.taxRisk);
  if (e.taxImmuneMonths) state.taxAuditImmuneMonths = e.taxImmuneMonths;
  if (e.unlockCorpDiscount) state.corpDiscountUnlocked = true;
  if (e.isMarried) state.isMarried = true;
  if (e.spouseIncomeMan) state.spouseIncomeMan = e.spouseIncomeMan;
  if (e.hasChild) state.hasChild = true;
  if (e.quitDayJobToFounder) {
    state.isFounderQuit = true;
    state.hasCorporation = true;
    state.rankLevel = 7;
    state.salaryMan = 0;
  }
  if (e.grantRelicId && !state.relics.includes(e.grantRelicId)) {
    if (state.relics.length < getEffectiveMaxRelicSlots(state)) state.relics.push(e.grantRelicId);
  }
  if (e.arcFlag) state.arcFlags[e.arcFlag] = true;

  let endingTrigger = ch.endingTrigger || null;
  if (endingTrigger === 'END_03_HR_FIRED' && hasRelic(state, 'REL_24_GOLDEN_PARACHUTE')) {
    consumeGoldenParachute(state, '징계 해고 위기');
    state.isFounderQuit = true;
    state.hasCorporation = true;
    state.rankLevel = 7;
    endingTrigger = null;
  }

  if (ch.nextStage) {
    state.delayedEventQueue.push({
      arcId: ev.arcId,
      nodeId: ch.nextStage,
      triggerTurn: state.month + Math.max(2, ch.delayMonths || 4)
    });
  } else if (ev.arcId && !state.completedArcs.includes(ev.arcId)) {
    state.completedArcs.push(ev.arcId);
  }

  // BAD endings terminate immediately; GRAND arc victories register & let player keep climbing to Month 120!
  const isBadEnding = endingTrigger && /^END_0[1-5]_/.test(endingTrigger);
  if (endingTrigger && !isBadEnding) {
    if (!state.achievedArcEndings) state.achievedArcEndings = [];
    if (!state.achievedArcEndings.includes(endingTrigger)) {
      state.achievedArcEndings.push(endingTrigger);
    }
    pushLog(state, `🏆 그랜드 아크 분기 달성! 10년 완주 또는 명예 은퇴 시 특수 엔딩 해금!`, `🏆 Grand Arc milestone unlocked! Complete run to claim special ending!`, 'epic');
    endingTrigger = null;
  }

  state.activeEvent = null;
  if (endingTrigger) {
    finalizeRun(state, meta, endingTrigger);
  }
  return { ok: true, instantMultPreview: e.instantMultPreview || null };
}

export function useTimeMachineRescue(state) {
  if (state.timeMachineUsed || state.snapshotsRing.length === 0) return { ok: false };
  const snap = JSON.parse(state.snapshotsRing[0]);
  state.cash = Math.max(snap.cash, 1500);
  state.debt = snap.debt;
  state.hp = Math.max(55, snap.hp);
  state.mental = Math.max(55, snap.mental);
  state.consecutiveZeroMonths = 0;
  state.dangerState = false;
  state.ended = false;
  state.endingId = null;
  state.timeMachineUsed = true;
  pushLog(state, '⏳ [타임머신 회귀] 6개월 전 포트폴리오로 긴급 복구 완료!', '⏳ [Time Machine] Restored portfolio from 6 months ago!', 'epic');
  return { ok: true };
}

export function finalizeRun(state, meta, forcedEndingId = null) {
  if (state.ended) return;
  state.ended = true;
  const endObj = evaluateEnding(state, forcedEndingId);
  state.endingId = endObj.id;

  const isNewEnding = !meta.unlockedEndings.includes(endObj.id);
  if (isNewEnding) meta.unlockedEndings.push(endObj.id);

  const newAchs = evaluateAchievements(state);
  for (const a of newAchs) {
    if (!meta.unlockedAchievements.includes(a.id)) meta.unlockedAchievements.push(a.id);
  }

  const nw = Math.max(10, state.peakNetWorth);
  let karma = Math.floor(
    15 * Math.log10(nw) +
    state.month * 1.15 +
    (isNewEnding ? (endObj.karmaBonus || 40) : Math.round((endObj.karmaBonus || 40) * 0.25)) +
    state.completedArcs.length * 25 +
    newAchs.length * 12
  );
  if (state.hardMode) karma = Math.round(karma * 2.5);
  state.karmaAwarded = karma;

  meta.karma += karma;
  meta.totalKarmaEarned += karma;
  meta.runsPlayed++;
  meta.bestNetWorth = Math.max(meta.bestNetWorth, state.peakNetWorth);
  if (state.relics.length > 0) meta.inheritedRelicId = state.relics[0];
  saveMeta(meta);
  clearSavedRun();
}

export function buyKarmaPerk(meta, perkId) {
  const p = KARMA_PERKS.find(x => x.id === perkId);
  if (!p) return { ok: false };
  const curLv = perkLv(meta, perkId);
  if (curLv >= p.costs.length) return { ok: false };
  const cost = p.costs[curLv];
  if (meta.karma < cost) return { ok: false };
  meta.karma -= cost;
  meta.karmaPerks[perkId] = curLv + 1;
  if (perkId === 'KP_12_NEO_SEOUL_MODE') meta.hardModeUnlocked = true;
  saveMeta(meta);
  return { ok: true, newLv: curLv + 1 };
}
