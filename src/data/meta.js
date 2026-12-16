// K-Office Survival v2.0 — 3 Origin Drafts, 12 Permanent Karma Perks, 20 Endings & Achievements
import { calcNetWorth } from '../engine/economy.js';

export const ORIGINS = [
  {
    "id": "ORIGIN_PANGYO_DEV",
    "npcKey": "mz",
    "bgKey": "px_bg_tier1_goshiwon",
    "nameKo": "판교 야근전사 (IT 개발자)",
    "nameEn": "Pangyo Crunch Coder (IT Dev)",
    "taglineKo": "높은 초봉과 AI 자동화 특화, 하지만 유리 멘탈로 시작합니다.",
    "taglineEn": "High starting salary & AI automation edge, fragile starting sanity.",
    "initialStats": {
      "salaryAnnualMan": 5200,
      "cashMan": 1500,
      "housingTier": 0,
      "hp": 75,
      "mental": 65,
      "spec": 55,
      "politics": 25
    },
    "starterRelicId": "REL_01_CAFFEINE_VEIN",
    "unlockedSideId": "SIDE_BLOG"
  },
  {
    "id": "ORIGIN_YEOUIDO_ANT",
    "npcKey": "mentor",
    "bgKey": "px_bg_tier1_goshiwon",
    "nameKo": "여의도 야생개미 (대기업 재무)",
    "nameEn": "Yeouido Retail Quant (Corp Finance)",
    "taglineKo": "탄탄한 시드머니와 금리 후각, 사내정치와 배당 복리에 강합니다.",
    "taglineEn": "Solid seed capital, macro rate radar, strong politics & dividend scaling.",
    "initialStats": {
      "salaryAnnualMan": 4600,
      "cashMan": 3500,
      "housingTier": 1,
      "hp": 80,
      "mental": 80,
      "spec": 35,
      "politics": 50
    },
    "starterRelicId": "REL_05_DIVIDEND_SNOWBALL",
    "unlockedSideId": null
  },
  {
    "id": "ORIGIN_ROOM_HUSTLER",
    "npcKey": "rookie",
    "bgKey": "px_bg_tier1_goshiwon",
    "nameKo": "고시원 N잡러 (중소 마케터)",
    "nameEn": "Goshiwon Side-Hustler (SME Marketer)",
    "taglineKo": "박봉과 고시원 바닥에서 시작하지만 독기 스택과 부업 속도가 폭발합니다.",
    "taglineEn": "Low pay in a tiny Goshiwon, but explosive grit scaling & early side-hustle speed.",
    "initialStats": {
      "salaryAnnualMan": 3200,
      "cashMan": 500,
      "housingTier": 0,
      "hp": 90,
      "mental": 85,
      "spec": 40,
      "politics": 35
    },
    "starterRelicId": "REL_10_GOSHIWON_GRIT",
    "unlockedSideId": "SIDE_BLOG"
  }
];

export const KARMA_PERKS = [
  {
    "id": "KP_01_SEED_FUND",
    "maxLevel": 3,
    "costs": [
      80,
      180,
      350
    ],
    "nameKo": "부모님 전세 보증금 지원",
    "nameEn": "Family Seed Gift",
    "descKo": "시작 종잣돈 +2,000만 / +5,000만 / +1.2억 추가",
    "descEn": "Start with +2,000만 / +5,000만 / +12,000만 extra cash",
    "values": [
      2000,
      5000,
      12000
    ]
  },
  {
    "id": "KP_02_FUTURE_ALMANAC",
    "maxLevel": 2,
    "costs": [
      120,
      260
    ],
    "nameKo": "회귀자의 금리 달력",
    "nameEn": "Regressor's Rate Almanac",
    "descKo": "첫 18개월 / 36개월 거시 금리 전환 시점을 타임라인에 사전 공개",
    "descEn": "Reveals exact macro interest rate shifts for the first 18 / 36 months",
    "values": [
      18,
      36
    ]
  },
  {
    "id": "KP_03_EXTRA_AP",
    "maxLevel": 1,
    "costs": [
      420
    ],
    "nameKo": "초집중 뇌구조 개방",
    "nameEn": "Hyper-Focus Cortex",
    "descKo": "매월 기본 행동력 3 AP -> 4 AP 영구 확장",
    "descEn": "Permanently increases base monthly Action Points from 3 AP to 4 AP",
    "values": [
      1
    ]
  },
  {
    "id": "KP_04_IRON_MENTAL",
    "maxLevel": 3,
    "costs": [
      70,
      150,
      280
    ],
    "nameKo": "선천적 강철 멘탈",
    "nameEn": "Titanium Nerves",
    "descKo": "모든 체력·멘탈 소모량 -12% / -22% / -32% 경감",
    "descEn": "Reduces all HP & Mental drain by 12% / 22% / 32%",
    "values": [
      0.88,
      0.78,
      0.68
    ]
  },
  {
    "id": "KP_05_RELIC_SLOTS",
    "maxLevel": 2,
    "costs": [
      200,
      460
    ],
    "nameKo": "유물 가방 확장",
    "nameEn": "Relic Deck Expansion",
    "descKo": "기본 유물 장착 슬롯 4칸 -> 5칸 -> 6칸 확장",
    "descEn": "Expands max equipped Relic slots from 4 -> 5 -> 6",
    "values": [
      5,
      6
    ]
  },
  {
    "id": "KP_06_JUNIOR_VETERAN",
    "maxLevel": 3,
    "costs": [
      90,
      190,
      320
    ],
    "nameKo": "경력직 같은 신입",
    "nameEn": "Day-One Senior",
    "descKo": "시작 스펙·정치 +15 / +30 / +45 및 초봉 +10% / +20% / +30%",
    "descEn": "Start with +15/+30/+45 Spec & Politics and +10%/+20%/+30% base salary",
    "values": [
      0.1,
      0.2,
      0.3
    ]
  },
  {
    "id": "KP_07_UNCLE_CPA",
    "maxLevel": 1,
    "costs": [
      240
    ],
    "nameKo": "세무사 작은아버지",
    "nameEn": "Uncle CPA",
    "descKo": "종합소득세·양도세·종부세 실효 세율 영구 -15% 합법 공제",
    "descEn": "Permanently reduces effective Income, Capital Gains & Holding taxes by 15%",
    "values": [
      0.85
    ]
  },
  {
    "id": "KP_08_HEIRLOOM_RELIC",
    "maxLevel": 1,
    "costs": [
      520
    ],
    "nameKo": "전생의 유물 계승",
    "nameEn": "Past-Life Heirloom",
    "descKo": "직전 회차 장착 유물 중 1개를 1턴부터 추가 장착한 채로 시작",
    "descEn": "Carry over 1 chosen Relic from your previous run at Turn 1",
    "values": [
      1
    ]
  },
  {
    "id": "KP_09_PRIME_RATE",
    "maxLevel": 2,
    "costs": [
      110,
      240
    ],
    "nameKo": "1금융 VIP 우대금리",
    "nameEn": "Tier-1 Bank Prime Rate",
    "descKo": "모든 주담대·전세대출 이자율 영구 -0.7%p / -1.4%p 인하",
    "descEn": "Permanently lowers all mortgage & Jeonse loan rates by -0.7%p / -1.4%p",
    "values": [
      0.7,
      1.4
    ]
  },
  {
    "id": "KP_10_SERIAL_FOUNDER",
    "maxLevel": 1,
    "costs": [
      310
    ],
    "nameKo": "연쇄 창업가 DNA",
    "nameEn": "Serial Founder DNA",
    "descKo": "부업 6종 자동화 요구치 -30% 단축 및 법인 설립 비용 50% 할인",
    "descEn": "Cuts Side-Empire automation thresholds by 30% & halves Corp setup cost",
    "values": [
      0.7
    ]
  },
  {
    "id": "KP_11_FREE_REROLL",
    "maxLevel": 2,
    "costs": [
      100,
      220
    ],
    "nameKo": "운명 리롤 티켓",
    "nameEn": "Fate Reroll Tokens",
    "descKo": "분기 유물 드래프트 및 이직 오퍼 무료 리롤 +1회 / +2회",
    "descEn": "+1 / +2 free rerolls on quarterly Relic shops & Headhunter job offers",
    "values": [
      1,
      2
    ]
  },
  {
    "id": "KP_12_NEO_SEOUL_MODE",
    "maxLevel": 1,
    "costs": [
      600
    ],
    "nameKo": "네오 서울 하드모드 개방",
    "nameEn": "Neo-Seoul Hard Mode",
    "descKo": "물가 1.5배 하드모드 해금 (유물 배수 캡 14.0 확장, 카르마 획득 x2.5, 진엔딩 #20 해금)",
    "descEn": "Unlocks 1.5x inflation Hard Mode (14.0x Mult Cap, 2.5x Karma, True Ending #20)",
    "values": [
      2.5
    ]
  }
];

export const ENDINGS = [
  {
    "id": "END_01_ER_LAPTOP",
    "priority": 100,
    "tier": "BAD",
    "bgKey": "px_bg_tier1_goshiwon",
    "npcKey": "rookie",
    "nameKo": "#01 응급실의 노트북",
    "nameEn": "#01 Laptop in the ER",
    "cond": {
      "burnoutCollapsed": true
    },
    "karmaBonus": 30
  },
  {
    "id": "END_02_FORECLOSURE_BUST",
    "priority": 99,
    "tier": "BAD",
    "bgKey": "px_bg_tier1_goshiwon",
    "npcKey": "mentor",
    "nameKo": "#02 경매 넘어간 영끌 아파트",
    "nameEn": "#02 Foreclosed Dream Home",
    "cond": {
      "marginCallBankrupt": true
    },
    "karmaBonus": 35
  },
  {
    "id": "END_03_HR_FIRED",
    "priority": 98,
    "tier": "BAD",
    "bgKey": "px_bg_tier1_goshiwon",
    "npcKey": "boss",
    "nameKo": "#03 징계해고 통지서",
    "nameEn": "#03 Summary Dismissal",
    "cond": {
      "arcTrigger": "END_03_HR_FIRED"
    },
    "karmaBonus": 35
  },
  {
    "id": "END_04_NTS_PHOTOLINE",
    "priority": 97,
    "tier": "BAD",
    "bgKey": "px_bg_tier1_goshiwon",
    "npcKey": "tax",
    "nameKo": "#04 국세청 포토라인",
    "nameEn": "#04 Tax Evasion Photoline",
    "cond": {
      "arcTrigger": "END_04_NTS_PHOTOLINE"
    },
    "karmaBonus": 40
  },
  {
    "id": "END_05_HANRIVER_CANBEER",
    "priority": 96,
    "tier": "BAD",
    "bgKey": "px_bg_tier1_goshiwon",
    "npcKey": "rookie",
    "nameKo": "#05 한강 편의점 캔맥주",
    "nameEn": "#05 Liquidated by Crypto",
    "cond": {
      "cryptoWipedOut": true,
      "maxNetWorthMan": 0
    },
    "karmaBonus": 35
  },
  {
    "id": "END_20_CAPITALISM_GRADUATE",
    "priority": 95,
    "tier": "TRUE",
    "bgKey": "px_bg_tier4_signiel",
    "npcKey": "exec",
    "nameKo": "#20 2,000만 분의 1: 자본주의 졸업자",
    "nameEn": "#20 1 in 20M: Capitalism Graduate",
    "cond": {
      "hardMode": true,
      "minNetWorthMan": 3000000,
      "minHousingTier": 6
    },
    "karmaBonus": 500
  },
  {
    "id": "END_19_GOSHIWON_TO_SIGNIEL",
    "priority": 90,
    "tier": "GRAND",
    "bgKey": "px_bg_tier4_signiel",
    "npcKey": "exec",
    "nameKo": "#19 고시원에서 시그니엘까지",
    "nameEn": "#19 From Goshiwon to Signiel",
    "cond": {
      "originId": "ORIGIN_ROOM_HUSTLER",
      "minHousingTier": 6,
      "minNetWorthMan": 1000000
    },
    "karmaBonus": 280
  },
  {
    "id": "END_12_SIGNIEL_FIRE",
    "priority": 88,
    "tier": "GRAND",
    "bgKey": "px_bg_tier4_signiel",
    "npcKey": "exec",
    "nameKo": "#12 시그니엘 100억 파이어족",
    "nameEn": "#12 Signiel Centi-Millionaire FIRE",
    "cond": {
      "minHousingTier": 6,
      "minNetWorthMan": 1000000
    },
    "karmaBonus": 240
  },
  {
    "id": "END_18_TRIPLE_CROWN_FAMILY",
    "priority": 86,
    "tier": "GRAND",
    "bgKey": "px_bg_tier3_gangnam",
    "npcKey": "exec",
    "nameKo": "#18 부·화목·학군 트리플 크라운",
    "nameEn": "#18 Wealth & Family Triple Crown",
    "cond": {
      "arcTrigger": "END_18_TRIPLE_CROWN_FAMILY",
      "minNetWorthMan": 450000
    },
    "karmaBonus": 220
  },
  {
    "id": "END_14_UNICORN_COFOUNDER",
    "priority": 85,
    "tier": "GRAND",
    "bgKey": "px_bg_tier4_signiel",
    "npcKey": "mz",
    "nameKo": "#14 실리콘밸리 유니콘 엑싯 신화",
    "nameEn": "#14 Silicon Valley Unicorn Exit",
    "cond": {
      "arcTrigger": "END_14_UNICORN_COFOUNDER",
      "minNetWorthMan": 400000
    },
    "karmaBonus": 210
  },
  {
    "id": "END_16_SOLO_SAAS_EXIT",
    "priority": 84,
    "tier": "GRAND",
    "bgKey": "px_bg_tier3_gangnam",
    "npcKey": "mz",
    "nameKo": "#16 1인 AI SaaS 글로벌 매각 신화",
    "nameEn": "#16 Solo AI SaaS Global Exit",
    "cond": {
      "arcTrigger": "END_16_SOLO_SAAS_EXIT",
      "minNetWorthMan": 300000
    },
    "karmaBonus": 200
  },
  {
    "id": "END_15_REAL_ESTATE_COUNT",
    "priority": 82,
    "tier": "GRAND",
    "bgKey": "px_bg_tier3_gangnam",
    "npcKey": "mentor",
    "nameKo": "#15 한강벨트 부동산 백작",
    "nameEn": "#15 Han-River Real Estate Baron",
    "cond": {
      "minHousingTier": 5,
      "minNetWorthMan": 500000,
      "maxDebtRatio": 0.25
    },
    "karmaBonus": 190
  },
  {
    "id": "END_17_DIVIDEND_EMPEROR",
    "priority": 80,
    "tier": "GRAND",
    "bgKey": "px_bg_tier3_gangnam",
    "npcKey": "mentor",
    "nameKo": "#17 숨만 쉬어도 억대 배당 황제",
    "nameEn": "#17 Six-Figure Dividend Emperor",
    "cond": {
      "minMonthlyPassiveDividendMan": 1000,
      "minNetWorthMan": 350000
    },
    "karmaBonus": 185
  },
  {
    "id": "END_13_YOUNGEST_EXEC",
    "priority": 78,
    "tier": "GRAND",
    "bgKey": "px_bg_tier3_gangnam",
    "npcKey": "exec",
    "nameKo": "#13 테헤란로 최연소 등기임원",
    "nameEn": "#13 Youngest Corporate VP",
    "cond": {
      "arcTrigger": "END_13_YOUNGEST_EXEC"
    },
    "karmaBonus": 180
  },
  {
    "id": "END_11_MAYONGSEONG_HOMEOWNER",
    "priority": 60,
    "tier": "NORMAL",
    "bgKey": "px_bg_tier3_gangnam",
    "npcKey": "rookie",
    "nameKo": "#11 마용성 내집마련 성실한 중산층",
    "nameEn": "#11 Solid Seoul Middle-Class Homeowner",
    "cond": {
      "minHousingTier": 4,
      "minNetWorthMan": 120000
    },
    "karmaBonus": 110
  },
  {
    "id": "END_10_JEONSE_SURVIVOR",
    "priority": 55,
    "tier": "NORMAL",
    "bgKey": "px_bg_tier2_pangyo",
    "npcKey": "rookie",
    "nameKo": "#10 금리 파도를 넘은 무차입 생존자",
    "nameEn": "#10 Debt-Free Rate-Cycle Survivor",
    "cond": {
      "maxDebtMan": 0,
      "minNetWorthMan": 70000
    },
    "karmaBonus": 95
  },
  {
    "id": "END_08_IRON_RICE_BOWL",
    "priority": 50,
    "tier": "NORMAL",
    "bgKey": "px_bg_tier2_pangyo",
    "npcKey": "rookie",
    "nameKo": "#08 워라밸 만렙 칼퇴 장인",
    "nameEn": "#08 Work-Life Balance Grandmaster",
    "cond": {
      "minHp": 80,
      "minMental": 80,
      "minNetWorthMan": 50000
    },
    "karmaBonus": 90
  },
  {
    "id": "END_09_COUNTRYSIDE_FARMER",
    "priority": 45,
    "tier": "NORMAL",
    "bgKey": "px_bg_tier2_pangyo",
    "npcKey": "rookie",
    "nameKo": "#09 판교 탈출 스마트팜 귀농러",
    "nameEn": "#09 Escaped Pangyo for Smart Farming",
    "cond": {
      "quitDayJobToFounder": true,
      "maxNetWorthMan": 90000
    },
    "karmaBonus": 85
  },
  {
    "id": "END_07_ETERNAL_MANAGER",
    "priority": 40,
    "tier": "NORMAL",
    "bgKey": "px_bg_tier2_pangyo",
    "npcKey": "boss",
    "nameKo": "#07 여의도 만년 차장님",
    "nameEn": "#07 Eternal Middle Manager",
    "cond": {
      "minNetWorthMan": 30000
    },
    "karmaBonus": 75
  },
  {
    "id": "END_06_FRIED_CHICKEN_SHOP",
    "priority": 10,
    "tier": "NORMAL",
    "bgKey": "px_bg_tier1_goshiwon",
    "npcKey": "rookie",
    "nameKo": "#06 기승전 치킨집 사장님",
    "nameEn": "#06 All Roads Lead to a Chicken Shop",
    "cond": {
      "fallback": true
    },
    "karmaBonus": 65
  }
];

export const ACHIEVEMENTS = [
  { id: 'ACH_FIRST_1EOK',     icon: '💵', nameKo: '첫 1억 달성',            nameEn: 'First 100M KRW',         check: s => s.peakNetWorth >= 10000 },
  { id: 'ACH_FIRST_10EOK',    icon: '🏆', nameKo: '10억 자산가 돌파',       nameEn: '1 Billion KRW Club',     check: s => s.peakNetWorth >= 100000 },
  { id: 'ACH_FIRST_100EOK',   icon: '👑', nameKo: '100억 파이어 달성',      nameEn: '10B KRW Centi-Club',     check: s => s.peakNetWorth >= 1000000 },
  { id: 'ACH_SIGNIEL',        icon: '🏙️', nameKo: '시그니엘 입성',          nameEn: 'Signiel Penthouse',      check: s => s.housingTier >= 6 },
  { id: 'ACH_CORP_CEO',       icon: '🏢', nameKo: '1인 법인 대표이사',      nameEn: 'Solo Corp Founder',      check: s => s.hasCorporation },
  { id: 'ACH_AI_MAX',         icon: '🤖', nameKo: 'AI 자동화 마스터 Lv.3',  nameEn: 'AI Automation Lv.3',     check: s => s.aiAutomationLv >= 3 },
  { id: 'ACH_COMBO_4X',       icon: '⚡', nameKo: 'Balatro 시너지 x4.0+',   nameEn: '4.0x Synergy Chain',     check: s => (s.lastSettlement?.chain?.finalMult || 1) >= 4.0 },
  { id: 'ACH_CRISIS_LTV',     icon: '🦁', nameKo: '고금리 침체기 영끌 생존', nameEn: 'Crisis High-LTV Survivor', check: s => !!s.heldCrisisHighLtv },
  { id: 'ACH_SIDE_3X',        icon: '🚀', nameKo: '월 부업수익 1,000만+',   nameEn: '10M+ Monthly Side Rev',  check: s => s.maxMonthlySideRevMan >= 1000 },
  { id: 'ACH_PTO_CHICKEN',    icon: '🍗', nameKo: '연차수당 500만+ 수령',   nameEn: 'PTO Cashout King',       check: s => s.totalPtoCashMan >= 500 },
  { id: 'ACH_ARC_MASTER',     icon: '📖', nameKo: '스토리 아크 3개 완주',   nameEn: '3 Story Arcs Cleared',   check: s => (s.completedArcs?.length || 0) >= 3 },
  { id: 'ACH_FULL_SURVIVE',   icon: '🎯', nameKo: '10년(120턴) 무사 완주',  nameEn: 'Survived All 120 Months', check: s => s.month > s.maxMonths }
];

export function evaluateAchievements(state) {
  return ACHIEVEMENTS.filter(a => {
    try { return a.check(state); } catch { return false; }
  });
}

export function evaluateEnding(state, forcedEndingId = null) {
  const sorted = [...ENDINGS].sort((a, b) => b.priority - a.priority);
  if (forcedEndingId) {
    const exact = sorted.find(e => e.id === forcedEndingId);
    if (exact) return exact;
  }
  const nw = calcNetWorth(state);
  const debtRatio = state.ownedHomeValueMan > 0 ? (state.debt / state.ownedHomeValueMan) : 0;
  const monthlyDiv = state.lastSettlement?.divIncome || 0;

  for (const end of sorted) {
    const c = end.cond || {};
    if (c.fallback) return end;
    if (c.burnoutCollapsed || c.marginCallBankrupt || c.cryptoWipedOut) continue;
    if (c.arcTrigger && !(state.achievedArcEndings || []).includes(c.arcTrigger)) continue;
    if (c.hardMode && !state.hardMode) continue;
    if (c.originId && state.originId !== c.originId) continue;
    if (c.minHousingTier !== undefined && state.housingTier < c.minHousingTier) continue;
    if (c.minNetWorthMan !== undefined && nw < c.minNetWorthMan) continue;
    if (c.maxNetWorthMan !== undefined && nw > c.maxNetWorthMan) continue;
    if (c.maxDebtMan !== undefined && state.debt > c.maxDebtMan) continue;
    if (c.maxDebtRatio !== undefined && debtRatio > c.maxDebtRatio) continue;
    if (c.minMonthlyPassiveDividendMan !== undefined && monthlyDiv < c.minMonthlyPassiveDividendMan) continue;
    if (c.minHp !== undefined && state.hp < c.minHp) continue;
    if (c.minMental !== undefined && state.mental < c.minMental) continue;
    if (c.quitDayJobToFounder && !state.isFounderQuit) continue;
    return end;
  }
  return sorted[sorted.length - 1];
}
