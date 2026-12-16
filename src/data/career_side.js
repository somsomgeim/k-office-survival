// K-Office Survival v2.0 — Career Ranks, AP Actions & 6 Side-Hustle Empires

export const CAREER_RANKS = [
  { level: 0, titleKo: '수습 사원',      titleEn: 'Probation Rookie',  baseSalaryMan: 3400,  minKpi: 0,    minSpec: 0,  minPolitics: 0  },
  { level: 1, titleKo: '사원 2년차',     titleEn: 'Junior Staff',      baseSalaryMan: 4200,  minKpi: 80,   minSpec: 10, minPolitics: 5  },
  { level: 2, titleKo: '대리',           titleEn: 'Assistant Manager', baseSalaryMan: 5400,  minKpi: 180,  minSpec: 25, minPolitics: 15 },
  { level: 3, titleKo: '과장',           titleEn: 'Manager',           baseSalaryMan: 7200,  minKpi: 310,  minSpec: 42, minPolitics: 30 },
  { level: 4, titleKo: '차장 · 리드',    titleEn: 'Senior Lead',       baseSalaryMan: 9400,  minKpi: 470,  minSpec: 60, minPolitics: 48 },
  { level: 5, titleKo: '팀장 · 부장',    titleEn: 'Team Director',     baseSalaryMan: 12500, minKpi: 660,  minSpec: 75, minPolitics: 68 },
  { level: 6, titleKo: '상무 · 등기임원', titleEn: 'VP / Executive',    baseSalaryMan: 19000, minKpi: 900,  minSpec: 88, minPolitics: 88 },
  { level: 7, titleKo: '1인 법인 대표이사', titleEn: 'Solo Corp CEO',   baseSalaryMan: 0,     minKpi: 0,    minSpec: 0,  minPolitics: 0, isFounder: true }
];

export const CAREER_ACTIONS = [
  {
    id: 'ACT_DEEP_WORK',
    ap: 1,
    costMan: 0,
    icon: '💻',
    nameKo: '본업 딥워크',
    nameEn: 'Deep Work Sprint',
    descKo: '고과(KPI) +14, 실무스펙 +3, 체력 -9. 연말 S등급 성과급(300%) 핵심 루트.',
    descEn: 'KPI +14, Skill +3, HP -9. Core path to Year-End S-Rank 300% Bonus.'
  },
  {
    id: 'ACT_CRUNCH_OT',
    ap: 1,
    costMan: 0,
    icon: '🔥',
    nameKo: '야근 크런치',
    nameEn: 'Overtime Crunch',
    descKo: '고과 +22, 즉시 야근수당 수령, 체력 -20, 멘탈 -13. (카페인 혈관 유물 시 첫 1회 AP 0!)',
    descEn: 'KPI +22, instant OT pay, HP -20, Mental -13. (0 AP once with Caffeine Veins relic!)'
  },
  {
    id: 'ACT_LINE_POLITICS',
    ap: 1,
    costMan: 15,
    icon: '🍻',
    nameKo: '사내 정치 · 라인타기',
    nameEn: 'Office Politics',
    descKo: '회식비 -15만. 정치력 +14, 상사 호감도 +18, 멘탈 -7. 임원 라인전 핵심 스탯.',
    descEn: 'Cost -150K. Politics +14, Boss Favor +18, Mental -7. Key to Executive War arc.'
  },
  {
    id: 'ACT_AI_AUTOMATE',
    ap: 2,
    costMan: 30,
    icon: '🤖',
    nameKo: 'AI 업무 자동화 구축',
    nameEn: 'AI Workflow Automation',
    descKo: '스펙 25+ 필요(최대 Lv.3). 본업 효율 영구 +25%, 부업 매출 ×1.25, 겸업방어 +25%.',
    descEn: 'Req Skill 25+ (Max Lv.3). Permanent work efficiency +25%, Side rev x1.25, stealth +25%.'
  },
  {
    id: 'ACT_HEADHUNTER',
    ap: 1,
    costMan: 0,
    icon: '🎯',
    nameKo: '헤드헌터 이직 면접',
    nameEn: 'Headhunter Interview',
    descKo: '쿨타임 6개월(유물 시 3개월). 연봉 +8%~+32% 점프 또는 스타트업 스톡옵션 오퍼 드로우!',
    descEn: '6-mo cooldown. Draw 2 job offers: +8%~32% salary jump or Startup Stock Option track!'
  },
  {
    id: 'ACT_THERAPY_LEAVE',
    ap: 1,
    costMan: 20,
    icon: '☕',
    nameKo: '연차 휴식 · 멘탈 케어',
    nameEn: 'PTO & Burnout Recovery',
    descKo: '체력 +28, 멘탈 +30, 번아웃 경보 해제! (연차 남으면 연말에 현금 수당으로 환급됨)',
    descEn: 'HP +28, Mental +30, clears Burnout Warning! (Unused PTO pays cash bonus every Dec.)'
  }
];

export const SIDE_HUSTLES = [
  {
    id: 'SIDE_BLOG',
    icon: '✍️',
    nameKo: '기술 블로그 · 애드센스',
    nameEn: 'Tech Blog & AdSense',
    unlockCash: 0,
    unlockSpec: 0,
    apCost: 1,
    investCostMan: 10,
    autoLevel: 6,
    autoHireCostMan: 0,
    autoUpkeepMan: 0,
    baseMonthlyPerLv: 10,
    growthExp: 1.16,
    exposurePerWork: 1,
    descKo: '안전한 시작 부업. Lv.6 달성 시 AP 0 자동 패시브(월 180만+)로 진화.',
    descEn: 'Safe starter hustle. Auto-passive (0 AP) once Level 6 is reached.'
  },
  {
    id: 'SIDE_YOUTUBE',
    icon: '🎬',
    nameKo: '얼굴 비공개 숏폼 · 유튜브',
    nameEn: 'Faceless Shorts & YouTube',
    unlockCash: 100,
    unlockSpec: 12,
    apCost: 1,
    investCostMan: 45,
    autoLevel: 5,
    autoHireCostMan: 180,
    autoUpkeepMan: 65,
    baseMonthlyPerLv: 22,
    growthExp: 1.24,
    exposurePerWork: 4,
    descKo: '고성장 미디어 파이프. Lv.5에서 편집자 고용 시 AP 0 자동화! (겸업 노출 주의)',
    descEn: 'High-growth media pipe. Hire editor at Lv.5 for 0 AP passive income.'
  },
  {
    id: 'SIDE_SMARTSTORE',
    icon: '📦',
    nameKo: '스마트스토어 · 브랜드 커머스',
    nameEn: 'SmartStore E-Commerce',
    unlockCash: 500,
    unlockSpec: 20,
    apCost: 1,
    investCostMan: 150,
    autoLevel: 5,
    autoHireCostMan: 450,
    autoUpkeepMan: 120,
    baseMonthlyPerLv: 38,
    growthExp: 1.22,
    exposurePerWork: 5,
    descKo: '현금 회전 빠른 커머스. Lv.5에서 3PL 풀필먼트 계약 시 AP 0 자동 운영.',
    descEn: 'Fast cash-flow commerce. Sign 3PL fulfillment at Lv.5 for 0 AP automation.'
  },
  {
    id: 'SIDE_INDIE_SAAS',
    icon: '⚡',
    nameKo: '1인 AI 마이크로 SaaS',
    nameEn: 'Solo AI Micro-SaaS',
    unlockCash: 400,
    unlockSpec: 48,
    apCost: 2,
    investCostMan: 120,
    autoLevel: 4,
    autoHireCostMan: 300,
    autoUpkeepMan: 70,
    baseMonthlyPerLv: 68,
    growthExp: 1.32,
    exposurePerWork: 6,
    descKo: '구독 MRR 복리 폭발! AI 자동화 Lv.2+ 시 무인화 가능. 글로벌 엑싯 엔딩 직결.',
    descEn: 'Compounding subscription MRR! Auto-runs with AI Automation Lv.2+. Global Exit path.'
  },
  {
    id: 'SIDE_CORP_AGENCY',
    icon: '🏢',
    nameKo: '1인 법인 B2B 에이전시',
    nameEn: '1-Person Corp B2B Agency',
    unlockCash: 2000,
    unlockSpec: 65,
    requiresCorp: true,
    apCost: 2,
    investCostMan: 300,
    autoLevel: 4,
    autoHireCostMan: 900,
    autoUpkeepMan: 340,
    baseMonthlyPerLv: 145,
    growthExp: 1.26,
    exposurePerWork: 12,
    descKo: '법인 설립 후 해금. 건당 수천만 원 B2B 수주! PM 채용 시 완전 자동화.',
    descEn: 'Unlocked after Corp formation. High-ticket B2B contracts; hire PM to automate.'
  },
  {
    id: 'SIDE_ANGEL_VC',
    icon: '🦄',
    nameKo: '초기 스타트업 엔젤투자 신디케이트',
    nameEn: 'Angel VC Syndicate',
    unlockCash: 50000,
    unlockSpec: 55,
    apCost: 1,
    investCostMan: 4000,
    autoLevel: 1,
    autoHireCostMan: 0,
    autoUpkeepMan: 0,
    baseMonthlyPerLv: 115,
    growthExp: 1.35,
    exposurePerWork: 2,
    descKo: '순자산 5억+ 해금. 4,000만씩 지분 투자 → 배당/세컨더리/10배 엑싯 트리거!',
    descEn: 'Unlocks at 500M KRW net worth. Passive VC deal flow with 10x exit spikes!'
  }
];
