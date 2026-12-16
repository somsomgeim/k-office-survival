// K-Office Survival v2.0 — Korean Real-World Economy, Tax, Housing & Markov Macro Engine
// All monetary values are denominated in KRW 만원 (1 = 10,000 KRW; 100 = 1,000,000 KRW; 10,000 = 1억 KRW)

export const MACRO_REGIMES = {
  LOW:    { id: 'LOW',    rate: 0.0225, nameKo: '저금리 완화기', nameEn: 'Low-Rate Easing',  color: '#34d399', stockDrift: 0.008,  realtyDrift: 0.006,  cryptoDrift: 0.015 },
  HIKE:   { id: 'HIKE',   rate: 0.0425, nameKo: '금리 인상기',   nameEn: 'Rate Hike Cycle',  color: '#fbbf24', stockDrift: 0.001,  realtyDrift: 0.000,  cryptoDrift: -0.012 },
  CRISIS: { id: 'CRISIS', rate: 0.0625, nameKo: '고금리 침체기', nameEn: 'High-Rate Crunch', color: '#f87171', stockDrift: -0.014, realtyDrift: -0.010, cryptoDrift: -0.042 },
  BUBBLE: { id: 'BUBBLE', rate: 0.0300, nameKo: '유동성 버블기', nameEn: 'Liquidity Bubble', color: '#c084fc', stockDrift: 0.016,  realtyDrift: 0.012,  cryptoDrift: 0.036 }
};

export const REGIME_ORDER = ['LOW', 'HIKE', 'CRISIS', 'BUBBLE'];

// Quarterly Markov transition matrix (rows: current regime, cols: LOW, HIKE, CRISIS, BUBBLE)
export const MARKOV_MATRIX = {
  LOW:    [0.55, 0.30, 0.00, 0.15],
  HIKE:   [0.10, 0.50, 0.30, 0.10],
  CRISIS: [0.35, 0.10, 0.50, 0.05],
  BUBBLE: [0.15, 0.45, 0.25, 0.15]
};

export const HOUSING_TIERS = [
  { tier: 0, id: 'goshiwon',    nameKo: '창문 없는 고시원',          nameEn: 'Windowless Goshiwon',       bgKey: 'tier1', priceMan: 0,      depositMan: 50,    monthlyRentMan: 42, ltvMax: 0.0, hpRegen: -4, mentalRegen: -6, prestige: 0 },
  { tier: 1, id: 'banjiha',     nameKo: '관악구 반지하 월세',        nameEn: 'Gwanak Semi-Basement',      bgKey: 'tier1', priceMan: 0,      depositMan: 1000,  monthlyRentMan: 55, ltvMax: 0.8, hpRegen: -1, mentalRegen: -2, prestige: 5 },
  { tier: 2, id: 'oneroom',     nameKo: '역세권 풀옵션 원룸 전세',    nameEn: 'Subway Studio (Jeonse)',    bgKey: 'tier2', priceMan: 0,      depositMan: 18000, monthlyRentMan: 0,  ltvMax: 0.8, hpRegen: 3,  mentalRegen: 3,  prestige: 15 },
  { tier: 3, id: 'officetel',   nameKo: '판교·강남 신축 오피스텔',    nameEn: 'Pangyo Modern Officetel',   bgKey: 'tier2', priceMan: 42000,  depositMan: 0,     monthlyRentMan: 0,  ltvMax: 0.7, hpRegen: 6,  mentalRegen: 6,  prestige: 30 },
  { tier: 4, id: 'mayongseong', nameKo: '마용성 24평 갭투자/입주',    nameEn: 'Mayongseong 24-Pyung Apt',  bgKey: 'tier3', priceMan: 135000, depositMan: 0,     monthlyRentMan: 0,  ltvMax: 0.6, hpRegen: 9,  mentalRegen: 12, prestige: 60 },
  { tier: 5, id: 'banpo_xi',    nameKo: '반포 한강뷰 34평 대장주',    nameEn: 'Banpo Han-River Luxury',    bgKey: 'tier3', priceMan: 380000, depositMan: 0,     monthlyRentMan: 0,  ltvMax: 0.5, hpRegen: 14, mentalRegen: 18, prestige: 120 },
  { tier: 6, id: 'signiel',     nameKo: '시그니엘 스카이 펜트하우스', nameEn: 'Signiel 100F Penthouse',    bgKey: 'tier4', priceMan: 950000, depositMan: 0,     monthlyRentMan: 0,  ltvMax: 0.4, hpRegen: 22, mentalRegen: 28, prestige: 300 }
];

export const MARKET_ASSETS = [
  { id: 'KR_DIV',    nameKo: '국내 고배당·금융 ETF',  nameEn: 'KR Dividend ETF',      basePrice: 100, vol: 0.032, divYieldAnnual: 0.055, driftBias: 0.002, taxRate: 0.154 },
  { id: 'US_SP500',  nameKo: '미국 S&P500 · 나스닥',  nameEn: 'US S&P500 / Nasdaq',   basePrice: 100, vol: 0.055, divYieldAnnual: 0.015, driftBias: 0.0075, taxRate: 0.22 },
  { id: 'KR_THEME',  nameKo: '국장 2차전지·AI 테마',  nameEn: 'KR AI & Battery Theme',basePrice: 100, vol: 0.105, divYieldAnnual: 0.004, driftBias: 0.001, taxRate: 0.002 },
  { id: 'CRYPTO',    nameKo: '비트코인 · 김치알트',   nameEn: 'BTC & Kimchi Alts',    basePrice: 100, vol: 0.210, divYieldAnnual: 0.0,   driftBias: 0.006, taxRate: 0.0 }
];

// Gaussian Box-Muller helper (injectable RNG for deterministic Monte Carlo tests!)
export function randNormal(rng = Math.random) {
  let u = 0, v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// Roll next Markov macro regime (scheduled 2 months ahead so News Ticker gives fair early warning!)
export function rollNextRegime(currentId, rng = Math.random) {
  const probs = MARKOV_MATRIX[currentId] || MARKOV_MATRIX.LOW;
  const r = rng();
  let acc = 0;
  for (let i = 0; i < REGIME_ORDER.length; i++) {
    acc += probs[i];
    if (r <= acc) return REGIME_ORDER[i];
  }
  return REGIME_ORDER[0];
}

// 2026~2027 Korean Progressive Annual Income Tax (input & output in 만원)
export function calcKoreanAnnualIncomeTax(taxableMan) {
  const T = Math.max(0, taxableMan);
  if (T <= 1400)  return T * 0.06;
  if (T <= 5000)  return 84 + (T - 1400) * 0.15;
  if (T <= 8800)  return 624 + (T - 5000) * 0.24;
  if (T <= 15000) return 1536 + (T - 8800) * 0.35;
  if (T <= 30000) return 3706 + (T - 15000) * 0.38;
  return 9406 + (T - 30000) * 0.42;
}

// Korean Corporate Tax (when player forms a 1-person corporation -> avoids 42% personal top bracket + NHIS surcharge!)
export function calcCorporateAnnualTax(profitMan) {
  const P = Math.max(0, profitMan);
  if (P <= 20000) return P * 0.09;
  return 1800 + (P - 20000) * 0.19;
}

// Non-wage NHIS Health Insurance surcharge (8.09% on annual non-wage personal income above 2,000만)
export function calcNonWageNhisMonthly(annualPersonalNonWageMan, hasCorporation) {
  if (hasCorporation) return 0; // Corporate retained earnings avoid personal non-wage NHIS bomb!
  const excess = Math.max(0, annualPersonalNonWageMan - 2000);
  return (excess * 0.0809) / 12;
}

// Annual Property + Comprehensive Real Estate Holding Tax (종부세, charged every December)
export function calcAnnualHoldingTax(ownedRealEstateMarketMan, propertyCount, isMarriedJoint, hasMultiHomeShield) {
  if (ownedRealEstateMarketMan <= 0) return 0;
  const vTax = ownedRealEstateMarketMan * 0.69 * 0.60;
  const propTax = vTax * 0.0025;
  const deduction = propertyCount >= 2 ? 90000 : (isMarriedJoint ? 180000 : 120000);
  const excess = Math.max(0, vTax - deduction);
  let jongbuRate = propertyCount >= 2 ? 0.018 : 0.008;
  if (excess > 120000) jongbuRate += 0.007;
  let jongbu = excess * jongbuRate;
  if (hasMultiHomeShield && propertyCount >= 2) jongbu *= 0.5;
  return propTax + jongbu;
}

// Monthly Living Cost with Inflation + Lifestyle Creep (Housing Tier Prestige)
export function calcMonthlyLivingCost(month, housingTierObj, inflationAnnual = 0.032, emptyRelicSlots = 0, hasMinimalistRelic = false, hasCorpCard = false, hasChild = false) {
  const base = 95; // 95만원 basic food, phone, transport
  const creep = 0.09 * housingTierObj.prestige;
  const childCost = hasChild ? 140 : 0;
  const inflFactor = Math.pow(1 + inflationAnnual, month / 12);
  let cost = (base + housingTierObj.monthlyRentMan + creep + childCost) * inflFactor;
  if (hasMinimalistRelic && emptyRelicSlots > 0) {
    cost *= Math.max(0.35, 1 - emptyRelicSlots * 0.22);
  }
  if (hasCorpCard) {
    cost *= 0.58; // Legitimate/aggressive corporate expense deduction
  }
  return Math.round(cost);
}

// Compute current total Net Worth (만원)
export function calcNetWorth(state) {
  let stockVal = 0;
  for (const a of MARKET_ASSETS) {
    const pos = state.portfolio[a.id];
    if (pos && pos.shares > 0) {
      stockVal += pos.shares * state.marketPrices[a.id];
    }
  }
  const realEstateVal = state.ownedHomeValueMan + (state.extraPropertiesValueMan || 0);
  const depositVal = state.jeonseDepositMan || 0;
  const soEstimated = (state.stockOptions || 0) * (state.soEstimatedPriceMan || 0);
  return Math.round(state.cash + stockVal + realEstateVal + depositVal + soEstimated - state.debt);
}

// Bilingual compact currency formatter (만원 -> 한국어 억/만원 or English USD PPP equivalent)
export function formatMoney(man, lang = 'ko', signed = false) {
  const abs = Math.abs(Math.round(man));
  const sign = man < 0 ? '-' : (signed && man > 0 ? '+' : '');
  if (lang === 'en') {
    // 135 만원 ~= $1,000 USD purchasing parity
    const usd = Math.round((abs / 135) * 1000);
    if (usd >= 1_000_000) return `${sign}$${(usd / 1_000_000).toFixed(2)}M`;
    if (usd >= 1_000) return `${sign}$${(usd / 1_000).toFixed(1)}K`;
    return `${sign}$${usd}`;
  }
  if (abs >= 10000) {
    const eok = Math.floor(abs / 10000);
    const rem = abs % 10000;
    return rem >= 100 ? `${sign}${eok}억 ${rem.toLocaleString()}만` : `${sign}${eok}억`;
  }
  return `${sign}${abs.toLocaleString()}만`;
}

// Realistic Korean National Percentile Rank based on Net Worth (만원) & Age
export function calcNationalPercentile(netWorthMan) {
  if (netWorthMan >= 3000000) return '0.01%';
  if (netWorthMan >= 1000000) return '0.08%';
  if (netWorthMan >= 500000)  return '0.4%';
  if (netWorthMan >= 250000)  return '1.8%';
  if (netWorthMan >= 120000)  return '5.5%';
  if (netWorthMan >= 60000)   return '14.2%';
  if (netWorthMan >= 30000)   return '28.5%';
  if (netWorthMan >= 10000)   return '49.0%';
  if (netWorthMan >= 3000)    return '68.0%';
  if (netWorthMan >= 0)       return '85.0%';
  return '97.5%';
}
