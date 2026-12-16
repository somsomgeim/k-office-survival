// K-Office Survival v2.0 — 6 Multi-Stage Boomerang Story Arcs (24 Nodes) + Opening Hook + Micro Events
// Generated & verified from Carbon Round 2 Master Spec (KO/EN bilingual, 6 Pixel Art NPCs)

export const OPENING_HOOK = {
  "id": "OPENING_TURN_1",
  "triggerTurn": 1,
  "npcKey": "boss",
  "bgKey": "px_bg_tier1_goshiwon",
  "titleKo": "입사 첫날 오후 5시 58분의 세례",
  "titleEn": "Baptism at 5:58 PM on Day One",
  "bodyKo": "팀장이 파티션 너머로 고개를 내민다. \"신입, 오늘 환영회 겸 삼겹살에 소주 한잔해야지? 아, 그리고 내일 아침 임원 보고 장표 초안은 오늘 밤에 살짝 봐두고.\"",
  "bodyEn": "Your manager leans over the cubicle. \"Welcome aboard! K-BBQ and soju tonight, right? Oh, and lightly draft tomorrow's executive deck before bed.\"",
  "choices": [
    {
      "labelKo": "고기 굽기 장인 빙의 + 새벽 2시 장표 완성 (첫 배수 콤보 발동!)",
      "labelEn": "Master the K-BBQ grill + finish deck at 2 AM (Trigger 1st Mult Combo!)",
      "req": null,
      "effects": {
        "kpi": 18,
        "politics": 15,
        "hp": -12,
        "mental": -8,
        "cashMan": 15,
        "instantMultPreview": 1.35
      }
    },
    {
      "labelKo": "\"오늘 선약이 있어서요!\" 6시 정각 칼퇴 후 주식창 켜기",
      "labelEn": "\"Prior plans tonight!\" Clock out at 6:00 PM & open stock ticker",
      "req": null,
      "effects": {
        "hp": 6,
        "mental": 10,
        "politics": -10,
        "spec": 8,
        "unlockTickerTutorial": true
      }
    }
  ]
};

export const STORY_ARCS = [
  {
    "id": "ARC1_S1",
    "arcId": "ARC_STARTUP_SO",
    "stage": 1,
    "npcKey": "mz",
    "titleKo": "[스톡옵션 1막] 판교 동기의 은밀한 스카우트",
    "titleEn": "[Stock Option Act 1] Secret Pitch from Pangyo",
    "bodyKo": "후드티 차림의 판교 동기가 커피를 밀어 넣는다. \"형, 우리 AI 에이전트 스타트업 시리즈A 막 닫았어. 연봉은 15% 깎이는데 행사가 5천 원짜리 스톡옵션 2만 주 챙겨줄게. 탑승해!\"",
    "bodyEn": "Your hoodie-wearing Pangyo friend slides over an espresso. \"We just closed Series A. It's a 15% pay cut, but you get 20,000 stock options at a $4 strike. Hop in!\"",
    "choices": [
      {
        "labelKo": "인생은 한 방! 연봉 삭감 감수하고 스톡옵션 2만 주 계약",
        "labelEn": "YOLO! Take the 15% pay cut for 20,000 stock options",
        "req": {
          "minSpec": 35
        },
        "effects": {
          "salaryMult": 0.85,
          "stockOptions": 20000,
          "mental": 8,
          "politics": -5
        },
        "nextStage": "ARC1_S2",
        "delayMonths": 5,
        "endingTrigger": null
      },
      {
        "labelKo": "스톡옵션은 종이쪼가리! 연봉 동결+스톡옵션 8천 주로 안전 협상",
        "labelEn": "Options are lottery tickets! Negotiate flat pay + 8,000 options",
        "req": {
          "minPolitics": 40
        },
        "effects": {
          "salaryMult": 1.0,
          "stockOptions": 8000,
          "spec": 5
        },
        "nextStage": "ARC1_S2",
        "delayMonths": 5,
        "endingTrigger": null
      },
      {
        "labelKo": "거절하고 현 직장에서 조용히 내 사이드 프로젝트나 판다",
        "labelEn": "Decline and quietly grind my own side project at my current job",
        "req": null,
        "effects": {
          "spec": 10,
          "hp": 5
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC1_S2",
    "arcId": "ARC_STARTUP_SO",
    "stage": 2,
    "npcKey": "tax",
    "titleKo": "[스톡옵션 2막] 런웨이 3개월 남음, 브릿지 크런치",
    "titleEn": "[Stock Option Act 2] 3 Months Runway Left",
    "bodyKo": "창백해진 스타트업 대표가 전사 타운홀을 열었다. \"VC 후속 투자가 지연됐습니다. 4개월만 급여 30% 유예하고 데모 데이에 올인합시다. 남는 분께 SO 1만 주 더 드립니다!\"",
    "bodyEn": "The pale CEO calls an all-hands. \"Bridge funding is delayed. Defer 30% salary for 4 months to crush Demo Day, and I'll grant 10,000 extra options!\"",
    "choices": [
      {
        "labelKo": "침낭 깔고 데모 데이 올인! (추가 SO +1만 주, 체력 갈아 넣기)",
        "labelEn": "Bring a sleeping bag for Demo Day! (+10,000 SO, heavy crunch)",
        "req": null,
        "effects": {
          "cashMan": -600,
          "stockOptions": 10000,
          "hp": -26,
          "mental": -18,
          "spec": 15
        },
        "nextStage": "ARC1_S3",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "냄새가 이상하다... 기베스팅 물량만 챙겨 조용히 이직 준비",
        "labelEn": "Smells fishy... Keep vested shares only and prep resume",
        "req": null,
        "effects": {
          "stockOptions": -5000,
          "hp": 8,
          "spec": 8
        },
        "nextStage": "ARC1_S3",
        "delayMonths": 4,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC1_S3",
    "arcId": "ARC_STARTUP_SO",
    "stage": 3,
    "npcKey": "mz",
    "titleKo": "[스톡옵션 3막] 실리콘밸리 M&A 실사와 수상한 법인 지갑",
    "titleEn": "[Stock Option Act 3] Big Tech Due Diligence & Shady Wallet",
    "bodyKo": "빅테크 인수 실사단이 떴는데, 새벽 서버 로그를 보던 중 대표가 법인 자금 일부를 해외 코인 지갑으로 뺀 정황을 포착했다!",
    "bodyEn": "Big Tech M&A auditors arrived, but late-night logs show the CEO routed company funds to an offshore crypto wallet!",
    "choices": [
      {
        "labelKo": "이사회와 리드 VC에 즉시 내부 제보해 대표 해임 & M&A 정상화",
        "labelEn": "Whistleblow to Lead VC to oust CEO and save the M&A deal",
        "req": {
          "minPolitics": 45
        },
        "effects": {
          "politics": 20,
          "mental": -10,
          "arcFlag": "SO_CLEAN_MA"
        },
        "nextStage": "ARC1_S4",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "모른 척 눈감고 내 핵심 AI 모듈 특허만 내 명의로 방어",
        "labelEn": "Stay quiet and quietly ring-fence my core code IP",
        "req": {
          "minSpec": 60
        },
        "effects": {
          "spec": 12,
          "arcFlag": "SO_RISKY_HOLD"
        },
        "nextStage": "ARC1_S4",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "장외 비상장 거래소에서 보유 물량 절반을 지금 당장 던진다!",
        "labelEn": "Dump half my options on the secondary OTC market right now!",
        "req": null,
        "effects": {
          "cashMan": 14000,
          "stockOptions": -10000,
          "arcFlag": "SO_HALF_SOLD"
        },
        "nextStage": "ARC1_S4",
        "delayMonths": 4,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC1_S4",
    "arcId": "ARC_STARTUP_SO",
    "stage": 4,
    "npcKey": "exec",
    "titleKo": "[스톡옵션 최종막] 운명의 엑싯 데이: 잭팟인가 휴지조각인가",
    "titleEn": "[Stock Option Finale] Judgment Day: Unicorn Exit or Rug-Pull",
    "bodyKo": "경제신문 1면에 회사 이름이 박혔다. 당신이 3막에서 내린 판단이 통장 잔고의 0 개수를 결정한다.",
    "bodyEn": "Your startup hits the front page of the financial press. Your Act 3 decision now dictates the zeros in your bank account.",
    "choices": [
      {
        "labelKo": "[VC 제보/특허 방어 성공] 빅테크 인수 타결! 스톡옵션 전량 주당 15만 원 현금화",
        "labelEn": "[Clean M&A Closed] Exercise & cash out all options at $115/share!",
        "req": {
          "anyArcFlag": [
            "SO_CLEAN_MA",
            "SO_RISKY_HOLD"
          ]
        },
        "effects": {
          "exerciseAllSOPriceMan": 15,
          "mental": 35,
          "prestige": 80
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": "END_14_UNICORN_COFOUNDER"
      },
      {
        "labelKo": "[장외 선매도 생존] 대표 횡령 기소로 상장 무산! 그나마 먼저 판 현금으로 가슴을 쓸어내린다",
        "labelEn": "[OTC Escape] Deal collapsed on fraud charges, glad you cashed out half early!",
        "req": null,
        "effects": {
          "stockOptionsReset": true,
          "mental": -12,
          "spec": 10
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC2_S1",
    "arcId": "ARC_REAL_ESTATE_LEVERAGE",
    "stage": 1,
    "npcKey": "mentor",
    "titleKo": "[영끌 1막] 마용성 급매물과 공인중개사의 속삭임",
    "titleEn": "[Leverage Act 1] Distressed Seoul Condo & The Broker's Whisper",
    "bodyKo": "금테 안경 중개사가 도면을 펼친다. \"지금 마포 24평 호가 1억 빠진 급매 딱 하나 나왔어요. 오늘 계약금 안 쏘면 내일 바로 날아갑니다. 변동금리 풀영끌 가시죠!\"",
    "bodyEn": "The veteran broker taps the map. \"Mapo 2-bed distressed listing, $80K below market. Sign today with max floating-rate leverage or it's gone tomorrow!\"",
    "choices": [
      {
        "labelKo": "야수의 심장! LTV 70% 변동금리 풀영끌로 마용성 등기 친다",
        "labelEn": "Max Leverage! Buy with 70% LTV floating-rate mortgage",
        "req": {
          "minCashMan": 25000
        },
        "effects": {
          "cashMan": -25000,
          "debtMan": 95000,
          "setHousingTier": 4,
          "rateType": "FLOATING",
          "mental": 15
        },
        "nextStage": "ARC2_S2",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "금리 0.6%p 비싸도 30년 고정금리 보금자리로 안전하게 매수",
        "labelEn": "Pay +0.6%p premium for a 30-year fixed-rate mortgage",
        "req": {
          "minCashMan": 35000
        },
        "effects": {
          "cashMan": -35000,
          "debtMan": 85000,
          "setHousingTier": 4,
          "rateType": "FIXED",
          "mental": 10
        },
        "nextStage": "ARC2_S2",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "지금은 꼭지 냄새가 난다. 현금 쥐고 S&P500에 파킹!",
        "labelEn": "Smells like a market top. Hold cash & park in S&P500!",
        "req": null,
        "effects": {
          "spec": 5,
          "mental": 5
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC2_S2",
    "arcId": "ARC_REAL_ESTATE_LEVERAGE",
    "stage": 2,
    "npcKey": "tax",
    "titleKo": "[영끌 2막] 한국은행 빅스텝! 월 원리금 480만 원 고지서",
    "titleEn": "[Leverage Act 2] Central Bank Big-Step! Mortgage Payment Shock",
    "bodyKo": "기준금리가 연속 인상되며 주담대 금리가 6.8%를 찍었다. 월급날 통장에 돈이 스치자마자 이자로 증발한다.",
    "bodyEn": "Rates spiked to 6.8%. Your entire monthly paycheck evaporates into mortgage interest the second it lands.",
    "choices": [
      {
        "labelKo": "[고정금리 선택자 특권] 남들 곡소리 날 때 연 4.1% 고정금리로 평온하게 커피 마시기",
        "labelEn": "[Fixed-Rate Shield] Sip coffee peacefully at 4.1% locked rate",
        "req": {
          "rateType": "FIXED"
        },
        "effects": {
          "mental": 18,
          "hp": 6
        },
        "nextStage": "ARC2_S3",
        "delayMonths": 5,
        "endingTrigger": null
      },
      {
        "labelKo": "외식·취미 전면 중단! 편의점 도시락 먹으며 원리금 생으로 버티기",
        "labelEn": "Zero dining out! Survive on convenience store bento to pay interest",
        "req": null,
        "effects": {
          "cashMan": -1800,
          "hp": -18,
          "mental": -22
        },
        "nextStage": "ARC2_S3",
        "delayMonths": 5,
        "endingTrigger": null
      },
      {
        "labelKo": "제2금융권 마이너스 통장 뚫어서 이자 돌려막기 가동",
        "labelEn": "Open a high-interest secondary credit line to roll over payments",
        "req": null,
        "effects": {
          "debtMan": 8000,
          "cashMan": 6000,
          "mental": -15,
          "arcFlag": "SUBPRIME_LOAN"
        },
        "nextStage": "ARC2_S3",
        "delayMonths": 5,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC2_S3",
    "arcId": "ARC_REAL_ESTATE_LEVERAGE",
    "stage": 3,
    "npcKey": "mentor",
    "titleKo": "[영끌 3막] 실거래가 -2.8억 폭락과 공포의 경매장",
    "titleEn": "[Leverage Act 3] Flash Crash & Panic Selling Across the Complex",
    "bodyKo": "앞동 영끌족 매물이 경매로 넘어가며 단지 호가가 2.8억 추락했다. 은행에서 DSR 재심사 안내 문자가 날아왔다.",
    "bodyEn": "Foreclosures hit your building and prices plunge $210K. Your bank texts a margin & DSR warning.",
    "choices": [
      {
        "labelKo": "절대 안 판다! 부업·야근 풀가동해 현금 수혈하며 바닥 끝까지 존버",
        "labelEn": "Diamond hands! Grind overtime & side hustles to service debt",
        "req": {
          "minCashMan": 2000
        },
        "effects": {
          "cashMan": -2000,
          "hp": -15,
          "mental": -15,
          "arcFlag": "HELD_BOTTOM"
        },
        "nextStage": "ARC2_S4",
        "delayMonths": 6,
        "endingTrigger": null
      },
      {
        "labelKo": "멘탈 붕괴... -2.2억 손절매 던지고 전세 원룸으로 후퇴",
        "labelEn": "Capitulate! Sell at a $170K loss and retreat to a studio rental",
        "req": null,
        "effects": {
          "debtMan": -85000,
          "cashMan": 8000,
          "setHousingTier": 2,
          "mental": -20
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC2_S4",
    "arcId": "ARC_REAL_ESTATE_LEVERAGE",
    "stage": 4,
    "npcKey": "mentor",
    "titleKo": "[영끌 최종막] 금리 피벗 & 한강벨트 재건축 안전진단 통과!",
    "titleEn": "[Leverage Finale] Rate Pivot & Redevelopment Greenlight!",
    "bodyKo": "고통의 터널 끝, 금리 인하 사이클과 동시에 단지 재건축 호재가 터지며 신고가를 경신했다! 단, 2금융 돌려막기 연체자는 그 직전에 경매 집행관이 찾아온다.",
    "bodyEn": "Rate cuts arrive alongside a redevelopment approval, sending prices to all-time highs—unless subprime debt crushed you first.",
    "choices": [
      {
        "labelKo": "[존버 승리] 시세 +7.5억 폭등! 갈아타기로 반포 한강뷰 대장주 입성 교두보 확보",
        "labelEn": "[ Diamond Hands Victory ] Property surges +$580K in equity!",
        "req": {
          "notArcFlag": "SUBPRIME_DEFAULT"
        },
        "effects": {
          "propertyEquityGainMan": 75000,
          "mental": 35,
          "prestige": 65
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      },
      {
        "labelKo": "[2금융 이자 연체 폭발] 반등 한 달 전 법원 경매 낙찰... 모든 보증금 증발",
        "labelEn": "[Foreclosure Bust] Wiped out by subprime default one month before the rally",
        "req": {
          "arcFlag": "SUBPRIME_LOAN",
          "maxCashMan": 0
        },
        "effects": {
          "cashMan": -999999,
          "mental": -50
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": "END_02_FORECLOSURE_BUST"
      }
    ]
  },
  {
    "id": "ARC3_S1",
    "arcId": "ARC_OFFICE_FACTION_WAR",
    "stage": 1,
    "npcKey": "boss",
    "titleKo": "[라인전쟁 1막] 공채 성골 상무 vs 실리콘밸리 영입 본부장",
    "titleEn": "[Faction War Act 1] Old-Guard VP vs. Silicon Valley EVP",
    "bodyKo": "사내 권력이 두 동강 났다. 공채 원로 박 상무와 외부 영입 최 본부장이 각각 당신을 자기 핵심 TF로 호출한다.",
    "bodyEn": "Corporate power splits in two. Old-guard VP Park and ex-Big Tech EVP Choi both demand your loyalty on their flagship task force.",
    "choices": [
      {
        "labelKo": "데이터와 실력으로 승부하는 외부 영입 최 본부장 라인 탑승",
        "labelEn": "Align with data-driven EVP Choi's innovation faction",
        "req": {
          "minSpec": 40
        },
        "effects": {
          "kpi": 20,
          "spec": 10,
          "arcFlag": "FACTION_NEW"
        },
        "nextStage": "ARC3_S2",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "한국 회사는 결국 의리와 술자리! 공채 성골 박 상무 라인 탑승",
        "labelEn": "In Korea, loyalty rules! Join Old-Guard VP Park's inner circle",
        "req": {
          "minPolitics": 40
        },
        "effects": {
          "politics": 22,
          "hp": -10,
          "arcFlag": "FACTION_OLD"
        },
        "nextStage": "ARC3_S2",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "어느 줄도 안 선다! 오직 내 KPI 숫자로만 말하는 중립 외길",
        "labelEn": "Stay strictly neutral and let my raw KPIs speak",
        "req": null,
        "effects": {
          "kpi": 12,
          "politics": -12,
          "arcFlag": "FACTION_NEUTRAL"
        },
        "nextStage": "ARC3_S2",
        "delayMonths": 4,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC3_S2",
    "arcId": "ARC_OFFICE_FACTION_WAR",
    "stage": 2,
    "npcKey": "boss",
    "titleKo": "[라인전쟁 2막] 반대파 프로젝트의 치명적 결함 발견",
    "titleEn": "[Faction War Act 2] Fatal Flaw in Rival Faction's Launch",
    "bodyKo": "반대 라인이 사운을 걸고 준비한 신사업 결제 모듈에서 치명적 정산 오차 버그를 당신만 발견했다. 주간 임원회의까지 2시간 남았다.",
    "bodyEn": "You spot a critical billing bug in the rival faction's flagship launch 2 hours before the board review.",
    "choices": [
      {
        "labelKo": "임원회의 생방송에서 정밀 저격 리포트를 터뜨려 상대 라인 숙청!",
        "labelEn": "Drop a live bombshell report in the board meeting to crush rivals!",
        "req": null,
        "effects": {
          "kpi": 25,
          "politics": 15,
          "mental": -10,
          "arcFlag": "RUTHLESS_STRIKE"
        },
        "nextStage": "ARC3_S3",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "반대파 실무 팀장에게 조용히 패치 코드를 넘겨 '은밀한 빚'을 만들어 둔다",
        "labelEn": "Privately hand them the hotfix to bank a secret political favor",
        "req": {
          "minSpec": 50
        },
        "effects": {
          "politics": 20,
          "spec": 8,
          "arcFlag": "SECRET_HEDGE"
        },
        "nextStage": "ARC3_S3",
        "delayMonths": 4,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC3_S3",
    "arcId": "ARC_OFFICE_FACTION_WAR",
    "stage": 3,
    "npcKey": "tax",
    "titleKo": "[라인전쟁 3막] 회장실 경영진단팀 투입 & 피의 숙청",
    "titleEn": "[Faction War Act 3] Chairman's Audit & Executive Purge",
    "bodyKo": "그룹 감사팀이 두 본부의 예산을 전수 조사한다. 내 직속 보스가 내일 잘릴 위기에 처해 내게 총알받이 서명을 요구한다!",
    "bodyEn": "Group auditors freeze budgets. Your cornered boss begs you to co-sign a backdated expense memo as a shield!",
    "choices": [
      {
        "labelKo": "절대 서명 거절! 감사팀에 객관적 업무 로그만 제출해 내 목숨부터 지킨다",
        "labelEn": "Refuse to sign! Submit clean logs to auditors to protect yourself",
        "req": null,
        "effects": {
          "politics": 10,
          "mental": -8,
          "arcFlag": "CLEAN_HANDS"
        },
        "nextStage": "ARC3_S4",
        "delayMonths": 3,
        "endingTrigger": null
      },
      {
        "labelKo": "보스의 약점을 역이용해 차기 본부장 직행 딜을 걸고 방어 논리를 짜준다",
        "labelEn": "Leverage your boss's crisis—craft a legal defense in exchange for VP track",
        "req": {
          "minPolitics": 70
        },
        "effects": {
          "politics": 25,
          "kpi": 20,
          "arcFlag": "KINGMAKER"
        },
        "nextStage": "ARC3_S4",
        "delayMonths": 3,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC3_S4",
    "arcId": "ARC_OFFICE_FACTION_WAR",
    "stage": 4,
    "npcKey": "exec",
    "titleKo": "[라인전쟁 최종막] 정기 임원 인사 공고일",
    "titleEn": "[Faction War Finale] Annual Executive Promotion Bulletin",
    "bodyKo": "사내 인트라넷 인사 발령 게시판이 열렸다. 전 직원의 메신저가 동시에 불타오른다.",
    "bodyEn": "The annual executive appointment notice hits the intranet. Every Slack channel explodes.",
    "choices": [
      {
        "labelKo": "[킹메이커/양다리 승리] 최연소 등기임원(상무) 전격 발탁! 연봉 2배 + 법인차량!",
        "labelEn": "[Executive Crown] Appointed youngest Corporate VP! 2x Salary + Exec Perks!",
        "req": {
          "anyArcFlag": [
            "KINGMAKER",
            "SECRET_HEDGE"
          ],
          "minPolitics": 65
        },
        "effects": {
          "salaryMult": 2.0,
          "cashMan": 12000,
          "prestige": 100,
          "mental": 25
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": "END_13_YOUNGEST_EXEC"
      },
      {
        "labelKo": "[줄 잘못 선 대가] 해남 물류창고 TF 좌천... 사표 던지고 내 사업 차린다!",
        "labelEn": "[Exiled to Countryside] Quit on the spot and launch my own corporation!",
        "req": null,
        "effects": {
          "politics": -30,
          "mental": 10,
          "unlockCorpDiscount": true
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC4_S1",
    "arcId": "ARC_SIDE_HUSTLE_BUSTED",
    "stage": 1,
    "npcKey": "tax",
    "titleKo": "[겸업적발 1막] 국민건강보험공단 '보수외소득' 통지서 경보!",
    "titleEn": "[Side Hustle Act 1] NHIS Extra-Income Tax Alert!",
    "bodyKo": "부업 순익이 연 2,000만 원을 돌파했다! 이대로 두면 건보료 부과 내역이나 연말정산 간소화 서류 때문에 인사팀이 눈치챌 수 있다.",
    "bodyEn": "Your side hustle topped $15K net profit! Health insurance surcharges are surging—HR might notice.",
    "choices": [
      {
        "labelKo": "세무사 자문 받아 합법적 1인 미디어/SW 사업자 비용처리 & 분리과세 정비",
        "labelEn": "Hire a CPA(-150만) to structure legal business expenses cleanly",
        "req": {
          "minCashMan": 150
        },
        "effects": {
          "cashMan": -150,
          "taxRisk": -15,
          "spec": 6,
          "arcFlag": "SIDE_LEGAL_PREP"
        },
        "nextStage": "ARC4_S2",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "설마 인사팀이 알겠어? 비용 0원으로 그냥 개인 계좌로 계속 받는다",
        "labelEn": "HR won't check! Keep routing everything to my personal account",
        "req": null,
        "effects": {
          "taxRisk": 20,
          "arcFlag": "SIDE_EXPOSED"
        },
        "nextStage": "ARC4_S2",
        "delayMonths": 4,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC4_S2",
    "arcId": "ARC_SIDE_HUSTLE_BUSTED",
    "stage": 2,
    "npcKey": "mz",
    "titleKo": "[겸업적발 2막] 옆자리 동기의 한마디: \"이 앱 만든 사람 형 맞죠?\"",
    "titleEn": "[Side Hustle Act 2] Coworker Spots Your Viral Side App!",
    "bodyKo": "옆자리 동기가 스마트폰 화면을 들이민다. \"코드 네이밍 습관이랑 UI 보니까 100% 형인데? 요즘 월 천 번다며, 나만 알고 있을게... 치킨이나 쏴?\"",
    "bodyEn": "Your coworker flashes your viral app. \"I recognize your UI style! Rumor says it makes $8K/mo. My lips are sealed... for a cut?\"",
    "choices": [
      {
        "labelKo": "동기를 주말 유급 QA 파트너(월 100만)로 포섭해 완벽한 공범으로 만든다!",
        "labelEn": "Recruit him as a paid weekend QA contractor—turn snitch into accomplice!",
        "req": {
          "minCashMan": 300
        },
        "effects": {
          "cashMan": -300,
          "sideIncomeMult": 1.25,
          "politics": 12,
          "arcFlag": "ALLY_SECURED"
        },
        "nextStage": "ARC4_S3",
        "delayMonths": 3,
        "endingTrigger": null
      },
      {
        "labelKo": "\"에이 내가 그럴 시간이 어딨어~\" 철저히 오리발 내밀고 계정 명의 세탁",
        "labelEn": "\"Me? Never!\" Deny everything and scrub your developer handle",
        "req": null,
        "effects": {
          "mental": -12,
          "arcFlag": "SNITCH_RISK"
        },
        "nextStage": "ARC4_S3",
        "delayMonths": 3,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC4_S3",
    "arcId": "ARC_SIDE_HUSTLE_BUSTED",
    "stage": 3,
    "npcKey": "boss",
    "titleKo": "[겸업적발 3막] 블라인드 익명 밀고 & 인사위원회 소환장",
    "titleEn": "[Side Hustle Act 3] Anonymous Tip & HR Disciplinary Summons",
    "bodyKo": "누군가 사내 익명 게시판에 '근무시간에 개인 사업 돌리는 직원'이라며 저격글을 올렸다. 감사팀이 노트북 포렌식을 요구한다!",
    "bodyEn": "An anonymous post accuses you of running a side business on company hours. HR demands your work laptop!",
    "choices": [
      {
        "labelKo": "[사내 장비 접속 0건 증명] 100% 개인 장비·퇴근 후 커밋 타임스탬프 + 본업 S등급 고과로 역관광!",
        "labelEn": "[Zero Company IP Used] Prove 100% off-hours git timestamps + top KPIs!",
        "req": {
          "minKpi": 100
        },
        "effects": {
          "politics": 15,
          "mental": 10,
          "arcFlag": "HR_CLEARED"
        },
        "nextStage": "ARC4_S4",
        "delayMonths": 3,
        "endingTrigger": null
      },
      {
        "labelKo": "더럽고 치사해서 내가 나간다! 사직서 던지고 전업 법인 대표로 즉시 독립!",
        "labelEn": "I make 3x my salary anyway! Drop resignation & go full-time Founder!",
        "req": null,
        "effects": {
          "quitDayJobToFounder": true,
          "apMaxBonus": 2,
          "mental": 25
        },
        "nextStage": "ARC4_S4",
        "delayMonths": 3,
        "endingTrigger": null
      },
      {
        "labelKo": "변명 실패... 사내 메신저로 외주 파일 보낸 흔적 적발되어 징계 해고",
        "labelEn": "Caught sending freelance files on company Slack... Summary Dismissal",
        "req": {
          "maxKpi": 60
        },
        "effects": {
          "mental": -35,
          "reputation": -50
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": "END_03_HR_FIRED"
      }
    ]
  },
  {
    "id": "ARC4_S4",
    "arcId": "ARC_SIDE_HUSTLE_BUSTED",
    "stage": 4,
    "npcKey": "exec",
    "titleKo": "[겸업적발 최종막] 사내벤처 스핀오프 투자 vs 글로벌 SaaS 엑싯",
    "titleEn": "[Side Hustle Finale] Corporate Spin-Off Investment vs Solo SaaS Exit",
    "bodyKo": "징계 소동으로 오히려 대표이사 귀에 당신의 프로덕트 트래픽이 들어갔다. 회사가 5억 전략 투자를 제안하거나, 해외 바이어가 인수를 타진한다!",
    "bodyEn": "The HR drama put your traffic numbers right on the CEO's desk—triggering a bidding war for your side SaaS!",
    "choices": [
      {
        "labelKo": "해외 PE에 내 마이크로 SaaS를 순현금 18억에 매각(Exit)하고 자유의 몸이 된다!",
        "labelEn": "Sell my Micro-SaaS to a global buyer for $1.4M all-cash!",
        "req": null,
        "effects": {
          "cashMan": 180000,
          "mental": 40,
          "prestige": 90
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": "END_16_SOLO_SAAS_EXIT"
      },
      {
        "labelKo": "매각 거절! 사내 지분 투자 받고 월 캐시카우 패시브 인컴 2.5배 확장!",
        "labelEn": "Keep 80% equity, take strategic backing & scale passive MRR 2.5x!",
        "req": null,
        "effects": {
          "sideIncomeMult": 2.5,
          "cashMan": 25000,
          "prestige": 50
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC5_S1",
    "arcId": "ARC_MARRIAGE_FIRE_DILEMMA",
    "stage": 1,
    "npcKey": "rookie",
    "titleKo": "[인생 1막] 청첩장의 계절: 결혼 합가 vs 1인 비혼 파이어족",
    "titleEn": "[Life Act 1] Wedding Season: Dual-Income Marriage vs Solo FIRE",
    "bodyKo": "오래 만난 연인이 진지하게 미래를 묻는다. \"우리 스몰웨딩 하고 돈 합쳐서 집 살까, 아니면 각자 갈 길 갈까?\"",
    "bodyEn": "Your long-time partner asks seriously: \"Do we team up for a smart wedding and combine assets, or walk separate solo FIRE paths?\"",
    "choices": [
      {
        "labelKo": "허례허식 뺀 실속 스몰웨딩 + 맞벌이 자산 통합! (종부세·청약·맞벌이 시너지 개방)",
        "labelEn": "Smart small wedding + combine dual incomes! (Unlocks Joint Tax & Cashflow)",
        "req": {
          "minCashMan": 3000
        },
        "effects": {
          "cashMan": -1500,
          "partnerCashManAdd": 12000,
          "monthlySpouseNetMan": 320,
          "married": true,
          "mental": 20
        },
        "nextStage": "ARC5_S2",
        "delayMonths": 6,
        "endingTrigger": null
      },
      {
        "labelKo": "양가 체면 살리는 호텔 웨딩 & 몰디브 신혼여행 풀코스 (-9,000만)",
        "labelEn": "Luxury hotel wedding & Maldives honeymoon (-$70K, +High Prestige)",
        "req": {
          "minCashMan": 9000
        },
        "effects": {
          "cashMan": -9000,
          "partnerCashManAdd": 12000,
          "monthlySpouseNetMan": 320,
          "married": true,
          "prestige": 45,
          "politics": 18
        },
        "nextStage": "ARC5_S2",
        "delayMonths": 6,
        "endingTrigger": null
      },
      {
        "labelKo": "눈물의 이별... 나는 홀로 40세 조기 은퇴(Solo FIRE)의 길을 간다",
        "labelEn": "Bittersweet breakup... Commit 100% to lean Solo FIRE",
        "req": null,
        "effects": {
          "mental": -18,
          "livingCostMult": 0.72,
          "spec": 10
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC5_S2",
    "arcId": "ARC_MARRIAGE_FIRE_DILEMMA",
    "stage": 2,
    "npcKey": "mentor",
    "titleKo": "[인생 2막] 신혼부부 특공 청약 당첨 vs 맞벌이 재테크 주도권",
    "titleEn": "[Life Act 2] Newlywed Housing Lottery & Joint Portfolio Strategy",
    "bodyKo": "배우자가 신혼부부 특별공급 분양 공고와 부부 공동명의 절세 플랜을 가져왔다.",
    "bodyEn": "Your spouse brings a newlywed housing lottery prospectus and a joint-title tax reduction plan.",
    "choices": [
      {
        "labelKo": "부부 공동명의 전환 + 신혼특공 분양권 청약 돌격 (종부세 공제 18억 상향!)",
        "labelEn": "Switch to Joint Title (Doubles property tax shield) & enter lottery!",
        "req": {
          "minCashMan": 5000
        },
        "effects": {
          "jointTitleTaxShield": true,
          "cashMan": 16000,
          "mental": 15
        },
        "nextStage": "ARC5_S3",
        "delayMonths": 6,
        "endingTrigger": null
      },
      {
        "labelKo": "청약 대신 부부 월급 70%를 미국 배당성장 ETF에 매달 적립!",
        "labelEn": "Skip lottery and funnel 70% of dual income into US Dividend ETFs!",
        "req": null,
        "effects": {
          "sp500AddMan": 8000,
          "mental": 10
        },
        "nextStage": "ARC5_S3",
        "delayMonths": 6,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC5_S3",
    "arcId": "ARC_MARRIAGE_FIRE_DILEMMA",
    "stage": 3,
    "npcKey": "rookie",
    "titleKo": "[인생 3막] 두 줄의 임신테스트기와 경력·육아 최대 분기점",
    "titleEn": "[Life Act 3] Positive Pregnancy Test & The Career-Childcare Crossroads",
    "bodyKo": "축복과 함께 현실 계산기가 돌아간다. 맞벌이를 유지하려면 시터 비용이 매달 280만 원이고, 육아휴직을 쓰면 승진 심사가 밀린다.",
    "bodyEn": "A baby arrives! Full-time nanny costs $2,100/mo, while taking parental leave freezes your promotion track.",
    "choices": [
      {
        "labelKo": "부부 동반 육아휴직 6개월 사용! (승진 동결 대신 정부지원금 + 가족 멘탈 풀충전)",
        "labelEn": "Take 6-month joint parental leave! (Max family happiness & subsidies)",
        "req": null,
        "effects": {
          "hp": 30,
          "mental": 35,
          "kpi": -20,
          "arcFlag": "HAPPY_FAMILY"
        },
        "nextStage": "ARC5_S4",
        "delayMonths": 8,
        "endingTrigger": null
      },
      {
        "labelKo": "입주 시터 고용(월 -280만)하고 부부 모두 커리어·사업 풀가속 유지!",
        "labelEn": "Hire a professional nanny (-280만/mo) and keep both careers at full throttle!",
        "req": {
          "minCashMan": 4000
        },
        "effects": {
          "monthlyExtraCostMan": 280,
          "kpi": 15,
          "spec": 10,
          "arcFlag": "DUAL_CAREER_FAMILY"
        },
        "nextStage": "ARC5_S4",
        "delayMonths": 8,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC5_S4",
    "arcId": "ARC_MARRIAGE_FIRE_DILEMMA",
    "stage": 4,
    "npcKey": "exec",
    "titleKo": "[인생 최종막] 아이 초등학교 입학 & 대치·반포 학군지 입성 판정",
    "titleEn": "[Life Finale] Elementary School Entry & Prime School District Verdict",
    "bodyKo": "어느덧 아이가 초등학교에 들어갈 나이다. 가정의 평화와 자산 두 마리 토끼를 모두 잡았는가?",
    "bodyEn": "Your child reaches school age. Did you secure both family harmony and financial freedom?",
    "choices": [
      {
        "labelKo": "[반포/한강뷰 이상 + 멘탈 60+] 자산·육아·화목 트리플 크라운 달성! (카르마 배율 x1.6)",
        "labelEn": "[Housing Tier 5+ & Mental 60+] Achieve Triple-Crown Family Victory!",
        "req": {
          "minHousingTier": 5,
          "minMental": 60
        },
        "effects": {
          "karmaMultBonus": 1.6,
          "mental": 40,
          "prestige": 120
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": "END_18_TRIPLE_CROWN_FAMILY"
      },
      {
        "labelKo": "소박하지만 빚 없는 우리 집 식탁에서 세 가족이 웃으며 치킨을 뜯는다",
        "labelEn": "Enjoy fried chicken peacefully with a debt-free, loving family",
        "req": null,
        "effects": {
          "mental": 25,
          "hp": 15
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC6_S1",
    "arcId": "ARC_NTS_TAX_AUDIT",
    "stage": 1,
    "npcKey": "tax",
    "titleKo": "[국세청 1막] 법인·자산 20억 돌파! 두 명의 세무사",
    "titleEn": "[Tax Audit Act 1] $1.5M Net Worth Milestone & Two Very Different CPAs",
    "bodyKo": "자산과 사업 규모가 커지자 두 세무사가 찾아왔다. 원칙주의 출신 정 세무사 vs '절세 마술'을 약속하는 브로커 강 실장.",
    "bodyEn": "Your wealth attracts two advisors: by-the-book ex-NTS CPA Jung vs aggressive loophole broker Kang.",
    "choices": [
      {
        "labelKo": "기장료 월 60만 원 내고 국세청 출신 정 세무사에게 100% 정석 세무 위임",
        "labelEn": "Pay 60만/mo for strict, audit-proof accounting with CPA Jung",
        "req": null,
        "effects": {
          "monthlyExtraCostMan": 60,
          "taxRisk": -30,
          "arcFlag": "CPA_CLEAN"
        },
        "nextStage": "ARC6_S2",
        "delayMonths": 5,
        "endingTrigger": null
      },
      {
        "labelKo": "브로커 강 실장과 손잡고 가공 경비·가족 자문료로 세금 70% 압축!",
        "labelEn": "Use Broker Kang's aggressive write-offs to slash taxes by 70%!",
        "req": null,
        "effects": {
          "cashMan": 6500,
          "taxRisk": 40,
          "arcFlag": "CPA_SHADY"
        },
        "nextStage": "ARC6_S2",
        "delayMonths": 5,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC6_S2",
    "arcId": "ARC_NTS_TAX_AUDIT",
    "stage": 2,
    "npcKey": "mentor",
    "titleKo": "[국세청 2막] 연두색 번호판 법인 슈퍼카 리스의 유혹",
    "titleEn": "[Tax Audit Act 2] Temptation of the Lime-Plate Corporate Supercar",
    "bodyKo": "수입차 딜러가 속삭인다. \"대표님, 포르쉐 법인 리스로 뽑으시면 매년 수천만 원 비용 처리되고 하차감 끝장납니다!\"",
    "bodyEn": "A luxury dealer whispers: \"Lease a Porsche under your corporation—write off everything and flex on your peers!\"",
    "choices": [
      {
        "labelKo": "운행일지 100% 기록하는 업무용 하이브리드 세단만 깔끔하게 운용",
        "labelEn": "Lease a modest hybrid sedan with 100% compliant mileage logs",
        "req": null,
        "effects": {
          "taxRisk": -10,
          "prestige": 15,
          "mental": 8
        },
        "nextStage": "ARC6_S3",
        "delayMonths": 4,
        "endingTrigger": null
      },
      {
        "labelKo": "인생 뭐 있나! 법인 명의 슈퍼카 출고 + 골프 회원권 법인카드 결제!",
        "labelEn": "Lease the corporate supercar + charge country club dues to the firm!",
        "req": null,
        "effects": {
          "cashMan": 3500,
          "prestige": 70,
          "mental": 25,
          "taxRisk": 45
        },
        "nextStage": "ARC6_S3",
        "delayMonths": 4,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC6_S3",
    "arcId": "ARC_NTS_TAX_AUDIT",
    "stage": 3,
    "npcKey": "tax",
    "titleKo": "[국세청 3막] 서울지방국세청 조사4국 비정기 세무조사 착수!",
    "titleEn": "[Tax Audit Act 3] NTS Investigation Bureau 4 Surprise Raid!",
    "bodyKo": "서류가방을 든 조사관 3명이 들이닥쳤다. \"최근 5개년 자금 출처 및 법인카드 사적 유용 내역 전수 소명하십시오.\"",
    "bodyEn": "Three NTS Bureau 4 investigators arrive unannounced. \"Provide full 5-year source-of-funds and corporate card proofs.\"",
    "choices": [
      {
        "labelKo": "[정석 기장 완료자] 클라우드 증빙 원장 1초 제출로 무결점 방어!",
        "labelEn": "[Audit-Proof Ledger] Submit clean CPA cloud ledgers in 1 second!",
        "req": {
          "arcFlag": "CPA_CLEAN",
          "maxTaxRisk": 35
        },
        "effects": {
          "mental": 15,
          "arcFlag": "AUDIT_PASSED"
        },
        "nextStage": "ARC6_S4",
        "delayMonths": 3,
        "endingTrigger": null
      },
      {
        "labelKo": "대형 로펌 조세팀 긴급 선임(-1.2억) + 누락 세액 자진 수정신고로 형사 고발 방어",
        "labelEn": "Retain Big-Law tax defense (-1.2억) & file voluntary amended returns",
        "req": {
          "minCashMan": 12000
        },
        "effects": {
          "cashMan": -12000,
          "taxRisk": -40,
          "mental": -20,
          "arcFlag": "AUDIT_SETTLED"
        },
        "nextStage": "ARC6_S4",
        "delayMonths": 3,
        "endingTrigger": null
      },
      {
        "labelKo": "현금 부족으로 로펌 선임 실패... 가공 경비 전액 부인 + 가산세 40% 직격탄!",
        "labelEn": "Cannot afford legal defense... Hit with 40% fraud penalty & asset freeze!",
        "req": null,
        "effects": {
          "arcFlag": "AUDIT_CRUSHED",
          "mental": -40
        },
        "nextStage": "ARC6_S4",
        "delayMonths": 3,
        "endingTrigger": null
      }
    ]
  },
  {
    "id": "ARC6_S4",
    "arcId": "ARC_NTS_TAX_AUDIT",
    "stage": 4,
    "npcKey": "tax",
    "titleKo": "[국세청 최종막] 납세자의 날 표창장 vs 국세 체납 포토라인",
    "titleEn": "[Tax Audit Finale] Exemplary Taxpayer Award vs Tax Evasion Ruin",
    "bodyKo": "세무조사 최종 결과 통지서가 등기로 도착했다.",
    "bodyEn": "The final National Tax Service assessment notice arrives by registered mail.",
    "choices": [
      {
        "labelKo": "[모범납세자 선정] 3년간 세무조사 유예 + 제1금융 대출금리 -1.0%p 우대 + 공항 VIP 패스!",
        "labelEn": "[Exemplary Taxpayer] 3-yr audit immunity + -1.0%p bank rate discount!",
        "req": {
          "arcFlag": "AUDIT_PASSED"
        },
        "effects": {
          "loanRateDiscountPct": 1.0,
          "prestige": 80,
          "mental": 25
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      },
      {
        "labelKo": "[수정신고 합의] 추징금 2.5억 납부하고 뼈아픈 교훈과 함께 사업 정상화",
        "labelEn": "[Amended Settlement] Pay 2.5억 back-taxes and resume clean operations",
        "req": {
          "arcFlag": "AUDIT_SETTLED"
        },
        "effects": {
          "cashMan": -25000,
          "taxRisk": 0
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": null
      },
      {
        "labelKo": "[고액체납 파산] 전 계좌 압류 및 출국금지... 국세청 포토라인 엔딩",
        "labelEn": "[Tax Fraud Ruin] All accounts seized & travel ban imposed",
        "req": {
          "arcFlag": "AUDIT_CRUSHED"
        },
        "effects": {
          "cashMan": -999999
        },
        "nextStage": null,
        "delayMonths": 0,
        "endingTrigger": "END_04_NTS_PHOTOLINE"
      }
    ]
  }
];

export const STORY_ARCS_MAP = Object.fromEntries(STORY_ARCS.map(n => [n.id, n]));

export const MICRO_EVENTS = [
  {
    id: 'MICRO_CHICKEN_BONUS',
    npcKey: 'mz',
    titleKo: '갑작스런 팀 프로젝트 대박 & 치킨 회식',
    titleEn: 'Surprise Team Win & Bonus Payout',
    bodyKo: '판교 동기가 슬랙 DM을 보낸다. "형, 우리 분기 배포 전환율 18% 뛰어서 임원님이 특별 격려금 쏜대요! 대신 오늘 2차까지 달릴래요, 아니면 현금만 챙길래요?"',
    bodyEn: 'Your Pangyo coworker pings Slack: "Our release jumped conversion +18%! Execs dropped a spot bonus. Celebrate till 2 AM or pocket the cash?"',
    choices: [
      { labelKo: '현금 격려금 +120만 챙기고 칼퇴해서 체력 회복', labelEn: 'Pocket +120 cash & head home to recharge', effects: { cashMan: 120, hp: 10, mental: 8 } },
      { labelKo: '임원 자리까지 참석해 눈도장 쾅! (정치 +12, KPI +12, 체력 -10)', labelEn: 'Join the exec table! (Politics +12, KPI +12, HP -10)', effects: { cashMan: 80, politics: 12, kpi: 12, hp: -10 } }
    ]
  },
  {
    id: 'MICRO_STOCK_TIP',
    npcKey: 'mentor',
    titleKo: '여의도 멘토의 주말 티타임 브리핑',
    titleEn: 'Weekend Tea Briefing from Yeouido Mentor',
    bodyKo: '카멜 코트 차림의 투자 멘토가 차트를 보여준다. "지금 시장 변동성이 커졌네. 현금흐름이 탄탄한 자만 폭락장에서 웃지. 유료 리포트 구독료 150만이면 이번 분기 포지션을 다듬어 주겠네."',
    bodyEn: 'Your investment mentor taps his tablet. "Volatility is spiking. Only strong cashflow wins in a crash. Want my quarterly allocation review?"',
    choices: [
      { labelKo: '멘토 코칭 수락 (-150만, 실무/투자 스펙 +12, 멘탈 +10)', labelEn: 'Take mentorship (-150 cash, Skill +12, Mental +10)', req: { minCashMan: 150 }, effects: { cashMan: -150, spec: 12, mental: 10 } },
      { labelKo: '감사합니다, 저는 S&P500 적립식 우직하게 갑니다 (멘탈 +6)', labelEn: 'Thanks—I will stick to disciplined index DCA (Mental +6)', effects: { mental: 6, spec: 3 } }
    ]
  },
  {
    id: 'MICRO_AI_AGENT_TREND',
    npcKey: 'mz',
    titleKo: '판교에 불어닥친 AI 에이전트 열풍',
    titleEn: 'AI Agent Wave Sweeps Pangyo',
    bodyKo: '옆 팀 주니어가 혼자 AI 에이전트로 사내 보고서를 10분 만에 끝냈다. 팀장이 당신을 쳐다본다.',
    bodyEn: 'A junior engineer just automated the weekly report with an AI agent in 10 minutes. Your manager stares at you.',
    choices: [
      { labelKo: '주말 반납하고 최신 AI 워크플로우 마스터 (스펙 +14, 체력 -12)', labelEn: 'Give up weekend to master AI workflows (Skill +14, HP -12)', effects: { spec: 14, kpi: 10, hp: -12 } },
      { labelKo: '부업 콘텐츠 주제로 바로 써먹는다! (현금 +180만, 스펙 +5)', labelEn: 'Turn it into viral side-hustle content! (+180 cash, Skill +5)', effects: { cashMan: 180, spec: 5 } }
    ]
  },
  {
    id: 'MICRO_HEALTH_CHECKUP',
    npcKey: 'boss',
    titleKo: '연례 직장인 건강검진 결과표 도착',
    titleEn: 'Annual Corporate Health Checkup Results',
    bodyKo: '검진표에 "간 수치 경계·수면 부족" 도장이 찍혀 나왔다. 팀장은 "야, 다들 그렇게 사는 거야"라며 커피를 건넨다.',
    bodyEn: 'Your checkup flags elevated fatigue markers. Your boss laughs: "Everyone in Seoul runs on iced Americano."',
    choices: [
      { labelKo: '프리미엄 영양제·정밀 케어 (-120만, 체력 +30, 멘탈 +18)', labelEn: 'Invest in full health recovery (-120 cash, HP +30, Mental +18)', req: { minCashMan: 120 }, effects: { cashMan: -120, hp: 30, mental: 18 } },
      { labelKo: '아아 한 잔 더 때리고 버틴다 (현금 절약, 체력 -8)', labelEn: 'Order another iced Americano and push through (HP -8)', effects: { hp: -8, kpi: 8 } }
    ]
  },
  {
    id: 'MICRO_SUBSCRIPTION_LOTTERY',
    npcKey: 'mentor',
    titleKo: '서울 핵심지 로또 청약 특별공급 공고!',
    titleEn: 'Prime Seoul Housing Lottery Announcement!',
    bodyKo: '시세 대비 2억 이상 저렴한 서울 알짜 단지 청약이 떴다! 경쟁률은 180:1이지만 청약 가점과 무주택 기간이 쌓였다면 도전해 볼 만하다.',
    bodyEn: 'A prime Seoul condo lottery opened $180K below market! Competition is fierce, but your years of eligibility could pay off.',
    choices: [
      { labelKo: '청약 통장 풀가동 신청! (당첨 시 현금 +3,500만 안전마진 / 미당첨 시 멘탈 -4)', labelEn: 'Enter the housing lottery! (Win: +3,500 equity boost)', effects: { cashMan: 900, mental: 8 } },
      { labelKo: '청약 가점 더 아껴서 강남·반포 노린다 (멘탈 +5)', labelEn: 'Save eligibility points for Gangnam/Banpo (Mental +5)', effects: { mental: 5 } }
    ]
  }
];

export function pickArcEntry(state, rng = Math.random) {
  const started = new Set(state.startedArcs || []);
  // Organic, fair story-arc pacing across the 120-month run!
  if (!started.has('ARC_STARTUP_SO') && state.month >= 8 && state.spec >= 32 && rng() < 0.35) {
    return STORY_ARCS_MAP['ARC1_S1'];
  }
  if (!started.has('ARC_OFFICE_FACTION_WAR') && !state.isFounderQuit && state.month >= 16 && (state.kpi >= 60 || state.politics >= 28) && rng() < 0.35) {
    return STORY_ARCS_MAP['ARC3_S1'];
  }
  if (!started.has('ARC_SIDE_HUSTLE_BUSTED') && !state.isFounderQuit && state.maxMonthlySideRevMan >= 140 && rng() < 0.45) {
    return STORY_ARCS_MAP['ARC4_S1'];
  }
  if (!started.has('ARC_REAL_ESTATE_LEVERAGE') && state.month >= 22 && state.housingTier < 4 && state.cash >= 18000 && rng() < 0.4) {
    return STORY_ARCS_MAP['ARC2_S1'];
  }
  if (!started.has('ARC_MARRIAGE_VS_FIRE') && state.month >= 30 && rng() < 0.35) {
    return STORY_ARCS_MAP['ARC5_S1'];
  }
  if (!started.has('ARC_NTS_TAX_AUDIT') && (state.hasCorporation || state.peakNetWorth >= 120000) && state.month >= 40 && rng() < 0.4) {
    return STORY_ARCS_MAP['ARC6_S1'];
  }
  return null;
}
