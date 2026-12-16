// K-Office Survival v2.0 — 24 Balatro-Style Synergy Relics (Hard-Capped + Soft-Cap Engine)
// 100% aligned with Carbon Round 2 Master Spec

export const RELICS = [
  {
    "id": "REL_01_CAFFEINE_VEIN",
    "rarity": "COMMON",
    "tag": "CAREER",
    "icon": "☕",
    "nameKo": "카페인 혈관",
    "nameEn": "Espresso Bloodstream",
    "descKo": "매월 첫 [야근 크런치] AP 소모 0 & 체력 피해 -50%. 단, 3개월 연속 야근 미실행 시 금단현상(멘탈 -10).",
    "descEn": "First [Crunch OT] each month costs 0 AP & -50% HP loss. Skipping OT for 3 months causes -10 Mental.",
    "effectType": "ACTION_MODIFIER",
    "params": {
      "freeCrunchPerMonth": 1,
      "crunchHpLossMult": 0.5,
      "idlePenaltyMonths": 3,
      "idleMentalLoss": 10,
      "maxCap": 1
    }
  },
  {
    "id": "REL_02_PANGYO_COPILOT",
    "rarity": "RARE",
    "tag": "TECH",
    "icon": "🤖",
    "nameKo": "판교 AI 코파일럿",
    "nameEn": "Pangyo AI Copilot",
    "descKo": "AI 자동화 레벨 1당 본업 KPI와 부업 매출 배수 x1.28 증폭 (최대 Lv.3 = x2.19 하드캡).",
    "descEn": "Multiplies KPI gain & Side Hustle revenue by x1.28 per AI Automation Lv (Capped at Lv.3 = x2.19).",
    "effectType": "CHAIN_MULT",
    "params": {
      "perAiLvMult": 1.28,
      "maxAiLvCounted": 3,
      "maxCap": 2.19
    }
  },
  {
    "id": "REL_03_OFFICE_RADAR",
    "rarity": "UNCOMMON",
    "tag": "POLITICS",
    "icon": "🦊",
    "nameKo": "눈치 100단 처세술",
    "nameEn": "100-IQ Office Radar",
    "descKo": "사내정치 70 이상일 때 본업 AP를 안 써도 매월 KPI +10 자동 획득 및 구조조정 면역.",
    "descEn": "When Politics >= 70, gain +10 KPI passively every month with 0 AP and immunity to layoffs.",
    "effectType": "PASSIVE_SHIELD",
    "params": {
      "reqPolitics": 70,
      "autoMonthlyKpi": 10,
      "layoffImmune": true,
      "maxCap": 10
    }
  },
  {
    "id": "REL_04_LEVERAGE_GOD",
    "rarity": "RARE",
    "tag": "REAL_ESTATE",
    "icon": "🏗️",
    "nameKo": "영끌의 신",
    "nameEn": "God of Max Leverage",
    "descKo": "주담대 LTV 한도 +10%p. 총부채 1억당 자산 상승분 배수 +0.15x 추가 (최대 x2.20 상한, CRISIS 시 이자 x1.35).",
    "descEn": "+10%p max LTV. +0.15x asset gain mult per 1억 debt (Hard capped at x2.20; x1.35 interest during CRISIS).",
    "effectType": "CHAIN_MULT",
    "params": {
      "ltvBonus": 0.1,
      "multPer10kManDebt": 0.15,
      "crisisInterestPenalty": 1.35,
      "maxCap": 2.2
    }
  },
  {
    "id": "REL_05_DIVIDEND_SNOWBALL",
    "rarity": "RARE",
    "tag": "FINANCE",
    "icon": "❄️",
    "nameKo": "배당 눈덩이",
    "nameEn": "Dividend Snowball",
    "descKo": "배당주 보유 개월마다 배당·금융 수익 배수 +0.03x 누적 (최대 40개월 누적 = x2.20 하드캡).",
    "descEn": "Each month holding dividend stocks adds +0.03x to investment cashflow (Hard capped at 40 mos = x2.20).",
    "effectType": "SCALING_MULT",
    "params": {
      "addMultPerMonth": 0.03,
      "maxStacks": 40,
      "maxCap": 2.2
    }
  },
  {
    "id": "REL_06_OT_CRUSHER",
    "rarity": "UNCOMMON",
    "tag": "CAREER",
    "icon": "⚖️",
    "nameKo": "포괄임금 분쇄기",
    "nameEn": "Blanket-Wage Crusher",
    "descKo": "야근 크런치 실행 시 현금 수당 x2.2 지급, 매년 12월 미사용 연차 정산금 x1.8 증폭.",
    "descEn": "Crunch OT pays x2.2 overtime cash; December unused leave payout multiplied by x1.8.",
    "effectType": "INCOME_BOOST",
    "params": {
      "otPayMult": 2.2,
      "leavePayoutMult": 1.8,
      "maxCap": 2.2
    }
  },
  {
    "id": "REL_07_SMALLTALK_ALLERGY",
    "rarity": "UNCOMMON",
    "tag": "SYNERGY_CURSE",
    "icon": "🎧",
    "nameKo": "스몰토크 알레르기",
    "nameEn": "Small-Talk Allergy",
    "descKo": "[사내 라인타기] 영구 봉인. 대신 스펙 성장 속도 x1.8, 인디 SaaS/블로그 매출 x1.55 증폭.",
    "descEn": "Locks [Office Politics]. In exchange, Spec gain x1.8 and Indie SaaS/Blog revenue x1.55.",
    "effectType": "CHAIN_MULT",
    "params": {
      "lockAction": "ACT_LINE_POLITICS",
      "specGainMult": 1.8,
      "techSideMult": 1.55,
      "maxCap": 1.55
    }
  },
  {
    "id": "REL_08_CONTRARIAN_HEART",
    "rarity": "EPIC",
    "tag": "FINANCE",
    "icon": "🦁",
    "nameKo": "역발상 야수의 심장",
    "nameEn": "Contrarian Lionheart",
    "descKo": "금리 CRISIS(폭락장) 국면에서 매수한 주식·부동산의 매입 수수료 면제 및 향후 매도 차익 x1.75 (최대 차익 보너스 5억 캡).",
    "descEn": "Assets bought during CRISIS gain 0% fee and x1.75 capital gain on exit (Bonus capped at 50,000만).",
    "effectType": "MARKET_TIMING",
    "params": {
      "reqRegime": "CRISIS",
      "capitalGainMult": 1.75,
      "maxBonusManCap": 50000
    }
  },
  {
    "id": "REL_09_CORP_CARD_MAGE",
    "rarity": "RARE",
    "tag": "TAX",
    "icon": "💳",
    "nameKo": "법인카드 마술사",
    "nameEn": "Corporate Card Savant",
    "descKo": "법인 설립 상태일 때 매월 생활비 55% 절감(월 최대 350만 한도) 및 세금 과표 차감. 세무리스크 +1/월.",
    "descEn": "With an active Corp, cuts monthly living cost by 55% (Max 350만/mo saved). +1 Tax Risk/mo.",
    "effectType": "COST_REDUCTION",
    "params": {
      "reqCorp": true,
      "livingCostCut": 0.55,
      "maxMonthlySaveMan": 350,
      "taxRiskPerMonth": 1
    }
  },
  {
    "id": "REL_10_GOSHIWON_GRIT",
    "rarity": "COMMON",
    "tag": "SCALING",
    "icon": "🍜",
    "nameKo": "고시원의 독기",
    "nameEn": "Goshiwon Grit",
    "descKo": "고시원·반지하에 거주한 1개월당 영구적으로 근로·부업 수익 +2.5% 적립 (최대 24개월 = +60% [x1.60] 하드캡, 이사 후에도 유지).",
    "descEn": "+2.5% permanent labor/side income per month lived in Tier 0-1 housing (Hard capped at 24 mos = x1.60).",
    "effectType": "SCALING_MULT",
    "params": {
      "addMultPerLowTierMonth": 0.025,
      "maxMonthsCounted": 24,
      "maxCap": 1.6
    }
  },
  {
    "id": "REL_11_LOTTERY_MASTER",
    "rarity": "UNCOMMON",
    "tag": "REAL_ESTATE",
    "icon": "🏢",
    "nameKo": "청약 무주택 장인",
    "nameEn": "Housing Subscription Master",
    "descKo": "무주택 유지 1년당 청약 당첨률 +10%p(최대 80%). 당첨 시 시세 대비 25% 할인 취득(1회 한정).",
    "descEn": "+10%p housing lottery odds per home-free year (Cap 80%). Winning grants 25% instant equity discount (1x).",
    "effectType": "ONE_SHOT_DISCOUNT",
    "params": {
      "oddsPerYear": 0.1,
      "maxOdds": 0.8,
      "priceDiscount": 0.25,
      "maxUses": 1
    }
  },
  {
    "id": "REL_12_TAX_ALCHEMIST",
    "rarity": "COMMON",
    "tag": "TAX",
    "icon": "🧾",
    "nameKo": "연말정산 연금술사",
    "nameEn": "Year-End Tax Alchemist",
    "descKo": "매년 2월 연말정산 환급액 x2.5 증폭(연 최대 450만 한도) 및 추가 징수 폭탄 100% 방어.",
    "descEn": "Multiplies Feb tax refund by x2.5 (Capped at 450만/yr) and nullifies year-end tax shortfalls.",
    "effectType": "ANNUAL_BONUS",
    "params": {
      "refundMult": 2.5,
      "nullifyShortfall": true,
      "maxAnnualBonusMan": 450
    }
  },
  {
    "id": "REL_13_BURNOUT_SURFER",
    "rarity": "EPIC",
    "tag": "HIGH_RISK",
    "icon": "🔥",
    "nameKo": "번아웃 서퍼",
    "nameEn": "Burnout Surfer",
    "descKo": "체력 또는 멘탈이 25 이하일 때 월말 정산 시 본업·부업 총수익 배수 x1.95 발동 (응급실 위험 감수!).",
    "descEn": "If HP or Mental <= 25 at month-end, multiply work & side revenue by x1.95.",
    "effectType": "CHAIN_MULT",
    "params": {
      "maxThreshold": 25,
      "dangerMult": 1.95,
      "maxCap": 1.95
    }
  },
  {
    "id": "REL_14_HEADHUNTER_VIP",
    "rarity": "UNCOMMON",
    "tag": "CAREER",
    "icon": "🤝",
    "nameKo": "헤드헌터의 VIP",
    "nameEn": "Headhunter's VIP",
    "descKo": "이직 쿨타임 6개월→3개월 단축. 이직 성공 시 새 연봉의 15%를 사이닝 보너스 현금으로 즉시 수령(회당 최대 3,000만).",
    "descEn": "Halves job-hop cooldown to 3 mos. Receive 15% signing bonus on job switch (Capped at 3,000만/hop).",
    "effectType": "EVENT_REWARD",
    "params": {
      "jobHopCooldown": 3,
      "signingBonusPct": 0.15,
      "maxBonusMan": 3000
    }
  },
  {
    "id": "REL_15_ALPHA_SIGNAL",
    "rarity": "UNCOMMON",
    "tag": "FINANCE",
    "icon": "📡",
    "nameKo": "여의도 선행 시그널",
    "nameEn": "Yeouido Macro Radar",
    "descKo": "상단 거시 금리 선행 뉴스 정확도가 70%→100%로 고정되며, 분기 전환 2개월 전 다음 금리를 확정 표기.",
    "descEn": "Upgrades macro news forecast accuracy to 100%, revealing exact rate shifts 2 months early.",
    "effectType": "INFO_UNLOCK",
    "params": {
      "forecastAccuracy": 1.0,
      "leadMonths": 2,
      "maxCap": 1
    }
  },
  {
    "id": "REL_16_RENT_LORD",
    "rarity": "EPIC",
    "tag": "REAL_ESTATE",
    "icon": "🔑",
    "nameKo": "월세 제국의 군주",
    "nameEn": "Lord of Monthly Rent",
    "descKo": "부동산 Tier 3 이상 보유 시 종부세 40% 감면 및 매월 전체 정산 배수에 x1.35 고정 승수 추가.",
    "descEn": "When owning Tier 3+ property, cuts holding tax by 40% and adds x1.35 to monthly settlement mult.",
    "effectType": "CHAIN_MULT",
    "params": {
      "minHousingTier": 3,
      "holdingTaxCut": 0.4,
      "chainMult": 1.35,
      "maxCap": 1.35
    }
  },
  {
    "id": "REL_17_SLACK_GHOST",
    "rarity": "RARE",
    "tag": "SIDE_EMPIRE",
    "icon": "👻",
    "nameKo": "사내 메신저 고스트",
    "nameEn": "Slack Status Ghost",
    "descKo": "항상 초록불 온라인 위장! 본업 재직 중 매월 부업 전용 보너스 +1 AP 지급 및 겸업 의심도 상승 0.",
    "descEn": "Always green on Slack! Grants +1 dedicated Side-Hustle AP/mo while employed & freezes HR suspicion.",
    "effectType": "AP_GRANT",
    "params": {
      "bonusSideAp": 1,
      "freezeHrSuspicion": true,
      "maxCap": 1
    }
  },
  {
    "id": "REL_18_KIMCHI_PREMIUM",
    "rarity": "RARE",
    "tag": "FINANCE",
    "icon": "🌶️",
    "nameKo": "김치 프리미엄 서퍼",
    "nameEn": "Kimchi Premium Arbitrage",
    "descKo": "코인 자산이 수익 난 달에 평가이익의 20%를 즉시 현금 배당으로 추출(월 최대 2,500만 캡). 손실 달엔 손실폭 x1.15.",
    "descEn": "Skims 20% of monthly crypto gains straight into cash (Cap 2,500만/mo). Monthly crypto losses x1.15.",
    "effectType": "VOLATILITY_SKIM",
    "params": {
      "skimGainPct": 0.2,
      "lossAmplifier": 1.15,
      "maxMonthlySkimMan": 2500
    }
  },
  {
    "id": "REL_19_GITHUB_STAR",
    "rarity": "RARE",
    "tag": "SIDE_EMPIRE",
    "icon": "⭐",
    "nameKo": "전설의 오픈소스 스타",
    "nameEn": "10K GitHub Stars",
    "descKo": "[기술블로그]와 [인디 SaaS] 동시 운영 시 두 부업 매출 합계 x1.65 시너지 및 모든 IT 이직 서류 프리패스.",
    "descEn": "Running both [Tech Blog] & [Indie SaaS] multiplies their combined revenue by x1.65 + 100% IT job offer pass.",
    "effectType": "CHAIN_MULT",
    "params": {
      "reqSides": [
        "SIDE_BLOG",
        "SIDE_INDIE_SAAS"
      ],
      "comboSideMult": 1.65,
      "maxCap": 1.65
    }
  },
  {
    "id": "REL_20_DAWN_GYM",
    "rarity": "COMMON",
    "tag": "WELLNESS",
    "icon": "🏋️",
    "nameKo": "새벽 6시 헬스장",
    "nameEn": "6 AM Squat Club",
    "descKo": "매월 PT/헬스비 -15만 자동 차감. 대신 최대 체력 상한 100→125 확장 및 매월 말 체력 +9, 멘탈 +5 회복.",
    "descEn": "-15만/mo gym fee. Expands Max HP to 125 and restores +9 HP & +5 Mental every month.",
    "effectType": "STAT_REGEN",
    "params": {
      "monthlyCostMan": 15,
      "maxHpBonus": 25,
      "hpRegen": 9,
      "mentalRegen": 5,
      "maxCap": 125
    }
  },
  {
    "id": "REL_21_DINKS_ENGINE",
    "rarity": "EPIC",
    "tag": "LIFE",
    "icon": "💍",
    "nameKo": "파워 맞벌이 엔진",
    "nameEn": "Power Dual-Income Engine",
    "descKo": "결혼 상태일 때 배우자 월 현금흐름 x1.4 증폭 및 전체 가계 저축·배당 배수 x1.30 적용.",
    "descEn": "When married, boosts spouse cashflow by x1.4 and applies x1.30 mult to household monthly surplus.",
    "effectType": "CHAIN_MULT",
    "params": {
      "reqMarried": true,
      "spousePayMult": 1.4,
      "surplusMult": 1.3,
      "maxCap": 1.3
    }
  },
  {
    "id": "REL_22_SO_JACKPOT_TICKET",
    "rarity": "RARE",
    "tag": "FINANCE",
    "icon": "🎟️",
    "nameKo": "언락된 베스팅 계약서",
    "nameEn": "Accelerated Vesting Clause",
    "descKo": "비상장 스톡옵션 행사/M&A 정산 시 차익 배수 x1.60 적용(최대 추가 차익 15억 한도) 및 퇴사 시 소멸 방지.",
    "descEn": "Protects unvested options on job exit & boosts M&A payout by x1.60 (Bonus capped at 150,000만).",
    "effectType": "EXIT_BOOST",
    "params": {
      "soExitMult": 1.6,
      "preventForfeit": true,
      "maxExtraManCap": 150000
    }
  },
  {
    "id": "REL_23_MINIMAL_FIRE",
    "rarity": "UNCOMMON",
    "tag": "FIRE",
    "icon": "🧘",
    "nameKo": "미니멀리스트 파이어족",
    "nameEn": "Minimalist FIRE Monk",
    "descKo": "비어 있는 유물 슬롯 1칸당 생활비 -18% 감면(최대 -54%) 및 S&P500 월 복리 수익률 x1.22 증폭(최대 x1.66).",
    "descEn": "Per empty relic slot: -18% living cost (Max -54%) and +0.22x S&P500 return mult (Cap x1.66).",
    "effectType": "EMPTY_SLOT_SCALING",
    "params": {
      "costCutPerEmpty": 0.18,
      "maxCostCut": 0.54,
      "sp500MultPerEmpty": 0.22,
      "maxCap": 1.66
    }
  },
  {
    "id": "REL_24_GOLDEN_PARACHUTE",
    "rarity": "LEGENDARY",
    "tag": "SAFETY_NET",
    "icon": "🪂",
    "nameKo": "황금 낙하산",
    "nameEn": "Golden Parachute",
    "descKo": "해고·번아웃 응급실·마진콜 위기 시 1회 자동 소모되어 위기 완전 무효화 + 현 연봉 100% 위로금 수령(최대 1.5억).",
    "descEn": "Consumed on Fired/Burnout/Margin-Call to nullify Game Over + grant 100% annual salary payout (Cap 15,000만).",
    "effectType": "REVIVE_SHIELD",
    "params": {
      "charges": 1,
      "severanceAnnualMult": 1.0,
      "maxPayoutMan": 15000,
      "restoreHpMental": 70
    }
  }
];

export const RELIC_MAP = Object.fromEntries(RELICS.map(r => [r.id, r]));

// Global soft-cap prevents mid/late-game trillion overflow while rewarding combos!
export function applyGlobalMultSoftCap(rawMult, hardMode = false) {
  const softStart = 8.0;
  const ceiling = hardMode ? 14.0 : 10.5;
  if (rawMult <= softStart) return Number(rawMult.toFixed(2));
  const softened = softStart + 2.0 * Math.log(1 + (rawMult - softStart));
  return Number(Math.min(ceiling, softened).toFixed(2));
}

// Evaluates equipped relics left-to-right (Balatro Joker Chain!) returning per-relic animations & final multiplier
export function evaluateRelicChain(state, ctx) {
  const triggers = [];
  let rawMult = 1.0;
  let bonusCashMan = 0;

  for (const id of state.relics) {
    const r = RELIC_MAP[id];
    if (!r) continue;
    let m = 1.0;
    let cashAdd = 0;
    let badge = '';

    if (id === 'REL_02_PANGYO_COPILOT' && state.aiAutomationLv > 0) {
      const lv = Math.min(3, state.aiAutomationLv);
      m = Math.min(2.19, Number(Math.pow(1.28, lv).toFixed(2)));
      badge = `x${m}`;
    } else if (id === 'REL_04_LEVERAGE_GOD' && state.debt >= 10000) {
      const units = Math.floor(state.debt / 10000);
      m = Math.min(2.2, Number((1 + units * 0.15).toFixed(2)));
      badge = `x${m}`;
    } else if (id === 'REL_05_DIVIDEND_SNOWBALL' && state.consecutiveDivMonths > 0) {
      const stacks = Math.min(40, state.consecutiveDivMonths);
      m = Math.min(2.2, Number((1 + stacks * 0.03).toFixed(2)));
      badge = `x${m}`;
    } else if (id === 'REL_07_SMALLTALK_ALLERGY' && (state.sides?.SIDE_INDIE_SAAS?.level > 0 || state.sides?.SIDE_BLOG?.level > 0)) {
      m = 1.55;
      badge = 'x1.55';
    } else if (id === 'REL_10_GOSHIWON_GRIT' && state.monthsInGoshiwon > 0) {
      const mos = Math.min(24, state.monthsInGoshiwon);
      m = Math.min(1.60, Number((1 + mos * 0.025).toFixed(2)));
      badge = `x${m}`;
    } else if (id === 'REL_13_BURNOUT_SURFER' && (state.hp <= 25 || state.mental <= 25)) {
      m = 1.95;
      badge = '🔥x1.95';
    } else if (id === 'REL_16_RENT_LORD' && state.housingTier >= 3) {
      m = 1.35;
      badge = 'x1.35';
    } else if (id === 'REL_18_KIMCHI_PREMIUM' && ctx.cryptoMonthlyDelta > 50) {
      cashAdd = Math.min(2500, Math.round(ctx.cryptoMonthlyDelta * 0.20));
      badge = `+${cashAdd}만`;
    } else if (id === 'REL_19_GITHUB_STAR' && state.sides?.SIDE_BLOG?.level > 0 && state.sides?.SIDE_INDIE_SAAS?.level > 0) {
      m = 1.65;
      badge = '⭐x1.65';
    } else if (id === 'REL_21_DINKS_ENGINE' && state.isMarried) {
      m = 1.30;
      badge = '💍x1.30';
    }

    if (m > 1.0 || cashAdd > 0) {
      rawMult *= m;
      bonusCashMan += cashAdd;
      triggers.push({
        id: r.id,
        icon: r.icon,
        nameKo: r.nameKo,
        nameEn: r.nameEn,
        mult: m,
        cashAdd,
        badge
      });
    }
  }

  const finalMult = applyGlobalMultSoftCap(rawMult, state.hardMode);
  return {
    triggers,
    rawMult: Number(rawMult.toFixed(2)),
    finalMult,
    wasSoftCapped: rawMult > finalMult + 0.01,
    bonusCashMan
  };
}
