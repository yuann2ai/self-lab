# 자아 아키텍처 스캐너 (Self-Architecture Scanner)

타고난 **하드웨어(명리 원국)** 와 지금 구동 중인 **OS(인지·행동 패턴)** 를 축별로 비교하고,
그 차이에서 병목·소통 패치·파트너 스펙·3년 타임라인을 만드는 웹 서비스입니다.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # 만세력 엔진 + 파이프라인 테스트
```

## 구조

| 경로 | 역할 |
| --- | --- |
| `lib/saju/astro.ts` | VSOP87 축약 태양 황경, 절기 시각, 균시차 (절기 오차 ≈ 1분 이내) |
| `lib/saju/pillars.ts` | 사주 4주, 진태양시·경도 보정, 야자시/통자시, 대운 |
| `lib/saju/lunar.ts` | 한국 음력 ↔ 양력 (합삭·중기로 직접 계산, 한국 기준 자오선) |
| `lib/saju/time.ts` | IANA 시간대 → UTC (한국 서머타임·UTC+8:30 시기 자동 반영) |
| `lib/saju/analysis.ts` | 오행·십성·간이 억부·용신, 합충, 세운 타임라인 |
| `lib/cognition/` | 12개 시나리오 문항 → 5축 벡터 + 손절 패턴 |
| `lib/synthesis/crossmap.ts` | 원국 → "기본값" 벡터, 기본값 vs 구동값 갭 분석 |
| `lib/synthesis/report.ts` | 규칙 기반 리포트 (아키타입, 병목, 패치, 커리어, 파트너) |
| `lib/synthesis/synergy.ts` | 2인 상호보완율 (오행 40%, 역할 40%, 관계 신호 20%) |
| `lib/synthesis/team.ts` | 3~10인 팀 토폴로지: 역할 최적 배정, 쌍별 시너지, 팀 리스크, 다음 영입 스펙 |
| `lib/synthesis/teamcode.ts`, `app/t/[code]` | 팀 압축 코드(SAT1-, 10명 약 470자)와 팀 공유 페이지·OG 카드 |
| `lib/synthesis/sharecode.ts` | 공유 코드: 생년월일 없이 파생 지표만 담음 |
| `app/api/narrate` | 선택 기능: OpenAI 호환 게이트웨이로 AI 코멘트 생성 |
| `app/s/[code]` | 시너지 초대 페이지 + 동적 OG 이미지 (공유 링크는 `/s/<코드>`) |
| `app/opengraph-image.tsx`, `lib/og.tsx` | 사이트 기본 OG 이미지, OG 공용 레이아웃·폰트 로더 |

## OG 이미지

- 공유 링크가 `/s/<코드>` 경로라서 카카오톡·슬랙·X 크롤러가 초대 카드를 읽을 수 있습니다 (`#` 해시는 크롤러가 보지 못함).
- 배포 시 `SITE_URL`(예: `https://scanner.example.com`)을 설정해야 `og:image` 가 절대 URL로 나갑니다. Vercel 에서는 자동 감지됩니다.
- 한글 폰트는 `assets/fonts/` 의 Noto Sans KR 정적 서브셋입니다 (SIL OFL). 다시 만들려면
  `pip install fonttools` 후 `python scripts/build-og-fonts.py <NotoSansKR[wght].ttf>`.
- 공유 코드에는 생년월일시가 없으므로 초대 링크 경로로 서버에 전달돼도 출생 정보는 노출되지 않습니다.

## 설계 원칙

- **서버 없이 완결**: 계산은 모두 브라우저에서 이뤄지고 출생 정보는 localStorage 에만 저장됩니다. 서버는 OG 이미지 생성 때 파생 지표(공유 코드)만 받습니다. DB는 아직 없습니다.
- **결정적 리포트**: LLM 없이도 리포트 전체가 생성되고, LLM은 코멘트를 덧붙이는 용도로만 씁니다.
- **검증**: 만세력은 `lunar-javascript` 와 무작위 1,500건을, 음력 변환은 KASI 만세력 기반 `korean-lunar-calendar` 와 1901–2049년 1,842개 달 전체를 대조합니다 (둘 다 개발 의존성으로만 사용).
- **음력 입력 범위**: 검증된 1901–2049년만 받습니다. 한국 음력은 날짜 경계를 UTC+9(1912년 이전 UTC+8) 고정 자오선으로 잡으며, 중국 음력과 다른 달이 있습니다(예: 2017년 한국 윤5월, 중국 闰六月).
- **정직한 표기**: 명리 기반 수치는 전통 해석 규칙을 휴리스틱으로 옮긴 참고 모델임을 UI에 명시합니다.

## 아직 안 한 것

- 결제, 서버 저장 및 짧은 공유 링크
