# 결과 보기 웹 + 로컬 제작 화면

로컬 Claude Code로 만든 카드뉴스 결과와 제작 과정을 보여주는 **정적 사이트**입니다. 배포된 사이트에는 서버·로그인·입력 기능이 없고, 내보낸 웹 데이터(`public/data/`)만 읽습니다.

같은 앱을 내 컴퓨터에서 `npm run studio`(= 개발 서버)로 켜면 **로컬 제작 화면**(`/studio`, 웹 모드)이 함께 열립니다. 로컬 제작 API(`/api/studio`, `scripts/lib/studio-api.js`)가 입력을 저장하고 이 컴퓨터의 `claude -p`로 작업을 실행합니다. 빌드 결과(`dist/`)만 올린 공개 정적 사이트에는 API가 없습니다. KT 팀 작업실은 인증과 서버 API를 별도로 제공하며 [운영 안내](../docs/kt-studio-deployment.md)를 따릅니다.

- 화면 설계: 노션 [웹 화면 설계](https://app.notion.com/p/3f56bcfa1f8a81b7870fce97265e2ef3) (V1~V4)
- 데이터 규격: [`docs/web-data-spec.md`](../docs/web-data-spec.md), 스키마 `schemas/web-data/`
- 기술: React 19 · TypeScript · Vite 7 · React Router 7, 글꼴 Pretendard

## 실행

저장소 루트에서:

```bash
npm run web:install      # 처음 한 번 (web/node_modules)
npm run export           # 제작 결과 → web/public/data/ (데이터를 바꿨을 때)
npm run web:dev          # 개발 서버 http://127.0.0.1:5173 (= npm run studio, 제작 화면 포함)
npm run web:build        # 타입 검사 + 빌드 → web/dist/
```

`web/` 안에서는 `npm run dev`·`npm run build`·`npm run typecheck`도 됩니다.

## 화면과 코드 위치

고정 담당 구분 없이 공동 개발합니다. 작업 순서는 [공동 작업 목록](../docs/work-plan.md)을 따릅니다.

| 주소 | 화면 | 코드 |
|---|---|---|
| `/` | V1 프로젝트 목록 | `src/screens/project-list/` |
| `/projects/:id` | V2 프로젝트 상세 (탭 틀) | `src/screens/project-detail/ProjectDetailPage.tsx` |
| `/projects/:id` (첫 탭) | V2 카드 결과 | `src/screens/project-detail/tabs/CardResultTab.tsx` |
| `/projects/:id/plan` | V2 구성안·근거 | `src/screens/project-detail/tabs/PlanEvidenceTab.tsx` |
| `/projects/:id/timeline` | V2 제작 과정 | `src/screens/project-detail/tabs/TimelineTab.tsx` |
| `/eval` | V3 평가 대시보드 | `src/screens/eval-dashboard/` |
| `/compare?a=<id>&b=<id>` | V4 버전 비교 (권장) | `src/screens/version-compare/` |
| `/studio` | S1 작업실: 제품 목록·Claude Code 상태 (로컬만) | `src/screens/studio/StudioHomePage.tsx` |
| `/studio/new` · `/studio/:id/edit` | S2 새 제작·입력 고치기 (로컬만) | `src/screens/studio/ProductFormPage.tsx` |
| `/studio/:id` | S3 제작 진행: 작업 진행·구성안 확인·카드 확인·승인·수정 요청·내보내기·인스타 게시/예약 (작업실) | `src/screens/studio/StudioProductPage.tsx` |
| `/review` | 후기 리뉴얼 제안·캡처 분석 | `src/screens/review/` |
| `/office` | AI 오피스·업무 상태 | `src/screens/office/` |

V2 카드 결과(#15)는 크게 보기(`?card=3`으로 공유, ←·→·Esc), PNG 개별·ZIP 묶음 다운로드(브라우저에서 만듦, `src/lib/zip.ts`), 이미지 출처 표, 글자-이미지 겹침 경고까지 있습니다. V2 제작 과정(#17)은 요약 숫자, 단계별 시간 막대(AI 처리/사람 검토), 품질 지표, 작업별 결과, 제작 기록 타임라인(검증 오류·승인 주체·수정 요청 유형·메모)을 보여줍니다.

S1~S3(#21)은 `src/studio/api.ts`로 로컬 제작 API를 부릅니다. 쓰기 요청에는 `X-Studio: 1` 헤더가 붙고, 서버는 `127.0.0.1`·같은 출처 요청만 받습니다. 작업이 도는 동안 2초마다 상태를 다시 불러옵니다.

## UI·UX와 화면 테마 (2026-11-03)

- 공통 사이드 내비게이션: 로컬 제작 작업실 / 콘텐츠 라이브러리 / 평가 대시보드 / 결과 비교. 모바일은 가로 메뉴이며 이용 가이드(`/guide`)도 포함합니다.
- 화면 테마는 상단 선택에서 **시스템·밝게·어둡게**를 고릅니다. `cardnews-theme` 로컬 설정을 저장하고 시스템 선택 시 운영체제 변경도 반영합니다. 저장소 접근이 제한되면 현재 세션에서 동작합니다. 카드 PNG 자체의 색은 바뀌지 않습니다.
- 라이브러리: 제품명·브랜드 검색, 제작/평가 필터와 정렬. 작업실: 대표 카드·상태 배지·이어서 할 일, 검색, 검토 필요/진행·대기/실패/구성안 전/승인 완료 필터와 개수. 조건을 주소에 저장해 새로고침 후에도 유지합니다.
- 입력 폼: 섹션 바로가기, 저장 이후 흐름 안내, 이미지 종류·10MB·중복 이름 확인, 필수 선택 칸 기본값 일치. 작성 중 페이지 이탈·새로고침 경고. 임시 자료 자동 저장 기능은 아닙니다.
- 검토: 현재 단계와 다음 행동 안내, 카드 한 장 선택 → 큰 미리보기와 문구·카드별 원문 근거. 수정 요청 실패 시 선택·메모를 보존합니다.
- 평가는 **내보낸 평가 프로젝트만** 요약합니다. 전체 실행 성공률·핵심 정보 포함률·안전성 등 공개 데이터에 없는 지표는 표시하지 않습니다.
- 비교는 주소의 `a`·`b`로 결과를 선택하고 지표·같은 번호 카드를 나란히 보여줍니다. 같은 평가 입력·반복이면서 버전이 다를 때만 버전 비교 조건 안내를 표시하고, 나머지는 자유 비교임을 알립니다.
- 자세한 흐름·검증 범위: [`docs/web-ux.md`](../docs/web-ux.md). UI 회귀 검사는 루트에서 `npm run test:web`.


## 폴더

```
web/
├── public/data/        # npm run export 결과 (커밋함, 직접 고치지 않음)
├── src/
│   ├── App.tsx         # 화면 이동 (주소 ↔ 화면)
│   ├── data/           # [공통] 웹 데이터 타입·불러오기·표시 형식
│   ├── components/     # [공통] 헤더·하단·배지·지표 카드·탭·상태 표시
│   ├── styles/         # [공통] 색상·글꼴·페이지 틀
│   ├── lib/            # [공통] 내려받기·ZIP 만들기
│   ├── studio/         # 로컬 제작 API 호출·타입 (S1~S3)
│   └── screens/        # 화면별 폴더 (담당자가 자기 폴더만 고침)
├── vite.config.ts      # 개발 서버에만 로컬 제작 API를 붙임 (CARDNEWS_STUDIO=0이면 끔)
└── vercel.json         # 정적 배포 설정 (주소 새로고침 시 index.html)
```

- **[공통] 파일**(`data/`, `components/`, `styles/`, `lib/`, `App.tsx`)을 바꿀 때는 PR에 적고 두 사람이 함께 리뷰합니다. 화면 폴더는 담당자가 고치고 상대가 리뷰합니다.
- 화면 전용 스타일은 화면 폴더의 `.css`에 둡니다. 색상은 `styles/global.css`의 변수(`--color-*`, `--stage-*`)를 씁니다.
- 탭 화면은 `useProjectContext()`로 `project`(project.json)와 `labels`(index.json의 이름표)를 받습니다. `timeline.json`은 `useTimeline(id)`로 따로 불러옵니다.
- 화면에 보이는 이름(단계·역할·템플릿·수정 유형·단계 이름)은 코드에 적지 않고 `labels`에서 꺼냅니다(`label(labels.roles, card.role)`).

## 데이터 타입

`src/data/types.ts`는 `schemas/web-data/*.schema.json`과 같은 모양입니다. 스키마를 바꾸면 이 파일도 같은 PR에서 고칩니다.

## 배포

정적 사이트라 `web/`을 빌드한 `dist/`만 올리면 됩니다. 배포처는 아직 정하지 않았습니다(Vercel 예정).

- Vercel: 프로젝트 Root Directory `web`, Build Command `npm run build`, Output Directory `dist`. `vercel.json`이 `/projects/...` 같은 주소를 새로고침해도 화면이 열리게 합니다.
- 데이터는 커밋된 `web/public/data/`로 배포되므로, 새 결과를 보이려면 `npm run export` → `npm run web:build` → **`npm run check:web`** → 커밋 → 배포 순서입니다.
- `npm run check:web`(배포 전 점검)은 오류가 있으면 종료 코드 1이에요. 웹 데이터 규격에 없는 파일·목록에 없는 프로젝트 폴더·빠진 PNG(`DEPLOY_FILE`), 스키마(`SCHEMA_ERROR`), 비밀 값 형태(`SECRET`, 값은 출력 안 함), 카드에 쓴 이미지의 사용 가능 여부가 '가능'이 아님(`IMAGE_RIGHTS`), 빌드 결과의 `.env`·`input.md`·`log.jsonl` 등을 봐요. 소스 맵은 경고만.


## 인스타 게시 (로컬 작업실만, #104)

최종 승인한 제품의 상세 화면에서 인스타에 지금 게시하거나 예약해요. 저장소 `.env`의 `IG_ACCESS_TOKEN`·`IG_USER_ID`·`IG_API_SETUP`이 필요하고, 토큰은 로컬 서버에서만 쓰여 화면·응답에 나오지 않아요. 이미지 공개 주소는 기본으로 게시하는 동안만 `cloudflared` 임시 터널을 열고(`brew install cloudflared`), `.env`에 `IG_PUBLIC_BASE_URL`을 두면 그 고정 주소를 써요. 예약은 작업실 서버가 시각에 실행하므로 그 시각에 컴퓨터와 `npm run studio`가 켜져 있어야 해요(`CARDNEWS_IG_SCHEDULE=off`로 예약 확인 끔). 배포된 정적 사이트에는 게시 기능이 없어요.
