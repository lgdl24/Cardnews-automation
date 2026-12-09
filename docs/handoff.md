# 개발 인수인계

프로젝트 개발을 교대할 때 실제 파일·Git 상태와 함께 확인한다. 운영 규칙은 [project-context.md](project-context.md), 카드 제작 상태·승인은 해당 제품 데이터와 제작 로그가 기준이다.

## 현재 작업 — 제작 제품 삭제 #163 (Codex, 2026-12-09)

- 제작 작업실 목록과 상세에서 제품 삭제 확인창을 제공해요. `DELETE /api/studio/products/:id`로 제품 폴더 전체와 해당 작업 보고서·웹 내보내기 복사본·목록 항목을 정리해요. 이미 게시한 인스타그램 게시물은 인스타그램에서 직접 관리해요.
- 제작 대기열·AI 이미지·캡션·터미널 작업·게시 진행·예약·미확인 게시는 삭제를 막아요. 기존 게시 파일 잠금을 공유하고, 내보내기 목록 변경이 실패하면 숨긴 폴더와 기록을 원래 위치로 복구해요.
- 다른 제품과 공용 참고 자료는 보존해요. [이슈 #163](https://github.com/lgdl24/Cardnews-automation/issues/163), 브랜치 `feat/163-product-delete`.
- 기본 검사 315개, 화면 검사 46개, 웹 빌드와 배포 전 점검을 통과했어요. 임시 제품으로 완전 삭제·같은 ID 재사용·진행/대기/예약 차단·내보내기 목록 오류 복구를 확인했어요. 실제 제품은 삭제하지 않았어요.

## 진행 — PR #158 최신 main 통합 (Codex, 2026-12-08)

- 브랜치 `feat/156-drmelaxin-mood`에 main `a8ebf88`을 병합해 #155 인물 사진 관리와 #157·#160 제품 자료 기반 GPT 제작을 함께 반영했어요. #158의 피그마 연동 제거와 v3, 실무 템플릿 겹침 보완도 유지해요. 아래 과거 작업의 PR·서버 상태는 당시 기록이에요.
- 카드 생성은 #160의 제품별 PDF·소구점 무드 및 제품 잠금 위치를 유지하고 재질·조명 지침을 통합해요. PDF 자료와 장별 참고 이미지 내용, 지침이 바뀌면 기존 AI 카드가 재생성 대상으로 바뀌어요. 주의 표현 자동 수정 횟수도 유지해요.
- 검증: 기본 검사 310개, 출력 검사 21개, 화면 검사 45개, 웹 빌드와 참고 이미지·PDF 신선도 추가 검사를 통과했어요. 원격 CI 결과는 PR 검사에서 확인해요. 실제 GPT 재생성·KT 배포·게시 및 시각 품질은 이번 검증에 포함되지 않아요.
- 다음: PR #158의 최신 CI·충돌 상태와 리뷰를 확인하고, 관리자 병합 결정 뒤 KT 반영을 점검해요. 노션 작업 트래커 갱신 필요.

## GitHub 반영 — PR #158 · KT 연동 요청 (2026-12-07)

- 사용자 승인: 현재 로컬 반영 전체의 커밋·GitHub 업로드와 KT 반영을 요청했어요. 이 PC에 서버 접속 설정이 없어 확인을 요청하자, 사용자가 **GitHub에서 이규동에게 KT 수정·연동을 요청**하도록 지정했어요. 직접 main 병합·서버 접속 대신 PR 검토·병합·KT 배포 요청을 남겨요.
- 규칙 버전: 사용자가 이번 대화에서 **v3 기록을 선택**했어요. `config/skill-version.json`에 실무 기본 묶음·템플릿/글자 수·무드 참조·GPT 연출 지침 변경을 기록했어요. 기존 BCH 제작 기록과 이전 v1/v2 결과는 소급 수정하지 않아요. 이전 항목의 버전 결정 대기보다 이 승인이 우선해요.
- 브랜치 `feat/156-drmelaxin-mood`는 최초 main `7635654` 기준이며, 이후 PR #155·#157·#160이 main에 병합됐어요. 현재 방향에 맞는 이 worktree 변경 전체를 반영하며, 이전 panel/공용 인물 방향과 다른 worktree의 미커밋 작업은 합치지 않아요.
- 추가 검증: v3 기록·규격·AI 카드·참고 이미지 44개, 기존 출력 검사 19개 통과. 새 실무 묶음은 기준 글자 수를 채운 64가지 역할·사진 유무·직접 줄바꿈 조합을 별도 회귀 검사로 확인했어요. 처음에는 표지·이미지형의 사진 겹침과 마무리의 긴 문구 넘침이 발견돼 실무 템플릿의 사진 위치·크기와 마무리 글자 영역을 보완한 뒤 통과했어요. Claude→GPT 제작 엔진과 기존 BCH 출력은 변경하지 않았어요. 기존 API·화면·빌드 검증은 아래 완료 항목을 봐요.
- GitHub: 기능 커밋 `c4bfb5a`를 push하고 [PR #158](https://github.com/lgdl24/Cardnews-automation/pull/158)을 main 대상으로 열었어요. 리뷰어 `lgdl24`(이규동)를 지정하고 PR에 검토 후 main 병합·KT 수정/연동 요청과 운영 확인 절차를 남겼어요. 원격 CI·서버 반영은 PR 최신 검사와 KT 배포 상태가 기준이에요. main 병합·직접 KT 배포·실제 인스타 게시는 하지 않아요. 열린 PR #155와 작업실 API·화면 변경이 겹칠 수 있어 병합 순서도 함께 확인해요.
- CI 후속: v3 전환 뒤 원격 기본 검사 303개 중 302개가 통과하고 내보내기 예시 비교 1개가 실패했어요. 목록의 현재 규칙 버전을 예시 v2로 고정해 비교하던 검사를 현재 설정 기준으로 수정하고, 개별 제품의 과거 버전과 기존 규격 예시는 그대로 비교해 보존해요. 실제 내보내기 동작과 옛 예시 데이터는 변경하지 않았어요. `tests/export.test.js`·`tests/web-data.test.js` 순차 재검사 16개 통과. 최신 전체 검사는 PR의 CI 결과를 확인해요.

## 완료 — 외부 디자인 편집 연동 제거 (2026-12-07)

- 사용자 결정: 피그마를 사용하지 않으므로 프로젝트의 관련 기능·설정·안내를 제거해요. 작업 폴더는 기존 `feat/156-drmelaxin-mood` worktree이고 이전 미커밋 무드 보완과 BCH 제품 입력·출력은 보존해요.
- 완료: 작업실 편집 패널·연결 상태·수정본 다운로드, 서버의 전송·플러그인·교차 출처 API, 연결 설정·환경 변수·전용 CLI·플러그인·전용 검사와 안내 문서를 제거했어요. 공통 테마의 색·폰트 값은 유지하고 미사용 연결 메타데이터만 삭제했어요. Claude 기획·GPT 생성·제품 잠금·수정 요청·최종 승인·PNG/ZIP 경로는 유지해요.
- 회귀 검사: 이전 전송·플러그인 API 차단과 제품 응답에 연결 정보가 없는지, 이전 응답 정보가 와도 화면에 편집 패널이 없는지 검사해 통과했어요. `npm test`는 303개 중 299 통과·2 건너뜀·2 실패(별도 게시 CLI 응답 시간 초과, 오피스 PDF 자동 제작 연결 끊김)였고, 두 파일을 `node --test --test-concurrency=1 tests/ig-publish-unified.test.js tests/studio-api.test.js`로 순차 재검사해 25개 전부 통과했어요. 최초 화면 검사는 시간 초과로 중단했고, 단독 재검사 `node --test --test-concurrency=1 tests/studio-flow-ui.test.js tests/workspace-ui.test.js`는 26개 전부 통과했어요. `npm run web:build`·`git diff --check`도 통과했어요. 생성 템플릿·출력 로직은 바꾸지 않아 별도 카드 재생성·렌더 검사는 하지 않았어요.
- 기존 카드 제작은 모두 끝난 상태에서 개발 서버를 재시작했어요. 5181에서 같은 BCH 자료 루트로 실행 중이며 실제 이미지 재생성·승인·게시·KT 변경은 없어요. 현재 변경은 로컬 미커밋 상태이고 GitHub·KT 배포 전이에요. 노션 갱신 필요.
- 실제 API 재확인: BCH PPT 결과는 `stage: copy`, PNG 5장·AI 반영 1~5·검증 오류 0을 유지하며 외부 편집 연결 필드가 없어요. 순수 생성 경로에 영향 없는 메타데이터 제거라 규칙 버전은 바꾸지 않았어요. 다음은 변경 검토 후 커밋·PR 범위를 사용자에게 보여주는 단계예요. 일반 디자인 조사 도구의 외부 아이콘 카탈로그는 제작 연동 코드가 아니므로 수정하지 않았어요.

## 완료 — BCH 오트 PPT 소구점 반영 검토본 (2026-12-07)

- 사용자가 13장 개인 제품기획 PPT를 추가 제공해 소구점 반영을 요청했어요. 원문을 슬라이드별 글로 추출한 뒤 기존 프로젝트의 자료 읽기 API로 Claude가 다시 읽었어요. PPT는 출시 제품 소개가 아니라 **가상 제품 시안·개인 신제품 제안**이에요. 저녁 보습 상황, 도포 감각과 보습을 고려한 밀키 젤크림, BCH·콜로이달오트밀 후보, 기획안 사용법, 50mL 튜브를 활용해요. 외부 연구·타 제품 효과·목표 가격·무배합 요청·가상 협업은 제품 확정 사실로 옮기지 않아요.
- 자료 루트: C:/Users/LG/Documents/Codex/2026-12-02/lgdl24-cardnews-automation-feat-150-review-2/work/bch-oat-live. 원본 PPT 경로·해시·원문·자료 읽기 결과·검토 근거는 그 안 ppt-source/에 보존해요. 새 제품 ID는 bch-oat-ppt-20261207. 기존 사진 라벨 소개 결과를 덮어쓰지 않아요.
- 같은 프로젝트 API의 office_preview 경로로 실제 Claude 구성안→문구→GPT 5장 제작을 시작했어요. 각 카드에 가상 제품 제안 표시를 요청했어요. 구성안 승인은 automation으로 기록하며 사람의 최종 승인은 하지 않아요. 현재 실행 결과는 제품 cards.json·log.jsonl과 ppt-source/run-status.json이 기준이에요.
- 실제 결과: Claude 구성안 job-20261207-064000-shh·문구 job-20261207-064118-9vj 성공, GPT 5장 모두 성공해 16:02(KST) 최종 PNG에 반영됐어요. 1번 제품 차이 3.1·이동 0,0, 2번은 두 차례 위치 검사 실패 후 3차에서 차이 4·이동 0,0으로 통과했어요. 3~5번은 첫 시도 성공. 검증 오류·주의 0, 템플릿 넘침·겹침 0. 생성 5장 모두 문구를 눈으로 대조했어요. stage는 copy, text_checked는 false로 유지하고 사람 최종 승인은 하지 않았어요.
- 전달용 결과는 work/bch-oat-ppt-result/의 원본 PNG 5장·모아보기·실행/소구점 기록·ZIP이에요. 원본 PPT와 등록 PNG 해시도 보존했어요. 표지·제품 소개·마무리에 가상 제품 제안 키커가 있고, 설명형 3·4번에는 별도 키커 필드가 없어요. 3번은 성분 후보, 4번은 기획안 사용법이에요. CLI 결과의 “모든 카드 키커” 알림은 이 실제 출력보다 넓게 쓴 표현이므로 그대로 성과로 옮기지 않아요. 손·제형 연출은 생성 이미지이며 실제 완제품 제형의 근거가 아니에요.
- 개발 서버 실행 중: 이 worktree에서 CARDNEWS_STUDIO_SANDBOX를 위 자료 루트로, CARDNEWS_PEOPLE_DIR를 그 안 no-people로 지정하고 npm --prefix web run dev -- --host 127.0.0.1 --port 5181 실행. 새 화면 http://127.0.0.1:5181/studio/bch-oat-ppt-20261207 . 내부 pdf 플래그는 기존 자동 제작의 이름이며 이번 입력은 PPT 원문에서 추출한 글과 사용자 PNG예요. 제작 엔진·생성 순서는 바꾸지 않았어요.

## 완료 — BCH 오트 사진 라벨 소개 5장 (2026-12-07)

- 제품 bch-oat-photo-20261207은 사용량 제한 해제 후 실제 Claude Opus 구성안·문구와 GPT 5장 출력을 마쳤어요. 최종 PNG 5장은 실제 생성본과 일치하고 ai_card.applied는 1~5예요. 카드 stage는 copy, 사람 승인·게시·내보내기는 하지 않았어요. 1번 제품 잠금 차이 3.7, 2번 첫 시도 9.2로 자동 재시도 후 4.6. 최신 카드별 템플릿 점검은 넘침·겹침 0이며 5장 모두 눈으로 확인했어요. AI 기록의 text_checked는 false예요.
- 전달용 원본 5장·모아보기·실행 기록·ZIP은 위 자료 루트의 형제 폴더 work/bch-oat-result/에 있어요. 이 결과는 제품 사진에 보이는 라벨·패키지만 소개해요. 효능·함량·사용법을 추측하지 않았고, 새 PPT 소구점 제작과 구분해 보존해요.
- 작업실 전체 흐름 썸네일이 1080px 높이로 잘리던 표시를 studio.css에서 height:auto와 object-fit:contain으로 수정했어요. 브라우저에서 5장 모두 198×198 전체 이미지 표시를 확인했어요. 실제 생성 PNG는 수정하지 않았어요.
- Claude 공식 로그인 만료는 공식 CLI로 복구했고 인증 정보는 기록하지 않았어요. 외부 node_modules junction의 Pretendard 제공 경로 경고가 남아 있어요. 화면·API·PNG 제작은 동작했고 임의로 파일 제공 범위를 넓히지 않았어요. Git commit·push·PR·main·KT 변경 없음.

## 로컬 보완 — 닥터멜락신 사진 무드·GPT 생성 지침 #156 (Codex, 2026-12-07)

- 사용자 요청: 밋밋한 결과를 보완하기 위해 실제 닥터멜락신 게시물을 더 참고. 클로드가 기획하고 GPT가 이미지로 만드는 현재 흐름은 유지해요. 공용 인물 자동 배치 제외는 앞선 최신 결정이에요.
- 작업 폴더 `C:\Users\LG\.codex\worktrees\drmelaxin-mood\Cardnews-automation`, 브랜치 `feat/156-drmelaxin-mood`, 기준 `7635654`. 원래 `C:\Users\LG\cardnews-drmx-insta`의 미커밋 변경 7개와 관찰 문서·`templates/practice/`를 별도 worktree에 복사한 뒤 보완했어요. 원본 클로드 작업 폴더는 수정하지 않았어요. 다른 `feat/156-drmelaxin-cards`의 이전 panel/인물 방향도 가져오지 않았어요.
- 조사: 공식 피드, 페룰릭 크림 캐러셀 2장·칼슘 본딩/페룰릭 세럼/피코토닉샷 릴스 3건의 보이는 장면. 큰 제품 크롭·재질 능선·접지 그림자·정보 칸의 대비와 작은 글자 덩어리 확인. 관찰 범위·출처·릴스와 정적 카드의 차이는 [인스타 관찰](research/dr-melaxin-instagram.md)에 추가했어요.
- 이번 수정: `scripts/ai-card.js`의 오피스 GPT 지침. 참고 유무 모두 공통 재질/조명 방향을 적용하고, 전 장에 포화색·구슬·캡슐을 고정하던 지시를 장별 대비로 바꿨어요. 오피스의 작은 키커는 상자 없이 요청해요. 참고 파일 탐색은 `scripts/lib/ai-style-reference.js`로 공유하며 기존 파일명·수동 우선 경로를 보존해요. `scripts/lib/ai-cards.js`는 지침·참고 이미지 내용 변경을 신선도에 반영해요. 제작 엔진·제품 잠금 기준·실제 제품 자료·승인은 바꾸지 않았어요.
- 검증: `node --test --test-concurrency=1 tests/ai-card.test.js tests/mood-references.test.js tests/ai-disclosure.test.js` 18개 통과. 새 GPT 생성·실제 시각 품질·KT·게시·전체/화면/출력 시험은 이번에 실행하지 않았어요. 실제 참고 이미지가 없는 실행도 공통 지침은 받지만 첨부 이미지를 본 것으로 표시하지 않아요.
- Git: 미커밋·미업로드. 커밋·push·PR 전에 사용자에게 변경을 보여줘요. main 병합·KT 배포 없음. 복사해 온 Skill/config 변경의 규칙 버전 결정은 아직 없으며 임의로 버전을 올리지 않았어요. 노션 갱신 필요. 실행 중인 작업 없음.
- 다음: 같은 실제 제품의 기존 클로드 문구·제품 사진·참고 이미지로 기존 GPT CLI 5장 재생성 후 전후 비교 → 사용자 시각 검토 → 상속한 Skill/config 변경과 버전·실무/브랜드 경로 대조 후 커밋·PR. 생성 제형은 제품 효능이나 실제 제형 근거로 쓰지 않아요.

## 현재 작업 — KT 인물 사진 관리와 3·4장 배치 보완 #154 (Codex, 2026-12-05)

- 상태: 사용자가 승인한 로컬 인물 사진 관리·배치 보완을 검증하고 커밋·push했어요. [PR #155](https://github.com/lgdl24/Cardnews-automation/pull/155)를 main 대상으로 열었고 기능 커밋은 `702f029`예요. main 병합과 KT 서버 변경은 진행하지 않았어요.
- 이슈 [#154](https://github.com/lgdl24/Cardnews-automation/issues/154), 브랜치 `feat/154-people-upload`, 작업 폴더 `C:\Users\LG\cardnews-renewal`, 기준 `7635654`(PR #153 병합, 원격 CI #60 성공). 기존 `feat/people-upload`의 미커밋 변경을 보존해 이어받았어요. PR #151·#153은 이미 main에 들어갔어요.
- 구현: 작업실 `/studio/people`에서 업로드·목록·사용 상태 변경·삭제, API `/api/studio/people`. 사진은 `CARDNEWS_PEOPLE_DIR` → 앱 `people/` → 제품 폴더 `.people` 순서로 정해요. 작업실은 제작 프로세스에도 같은 사진 경로를 넘겨요. KT 기본 경로는 `/var/lib/cardnews/products/.people`이고 사진·사용 기록은 Git 제외예요.
- 배치: 인물을 오른쪽에 선명하게 놓고 왼쪽·아래 경계를 카드 바탕과 섞어요. 잘린 원본 경계와 과도한 확대를 줄이고, 한 장만 다시 출력할 때도 전체 카드 기준으로 사진을 골라요. 글자 넘침 때 일반 배치로 되돌리는 기존 처리는 유지해요.
- 검증: `npm test` 313개 중 311 통과·실패 0·Windows 그룹 권한 2개 건너뜀. 웹 타입 검사·빌드와 `test:render` 20개(글자 수 측정 포함) 통과. `test:web`의 기존 43개 통과, 새 인물 관리 검사는 메뉴 선택 범위를 수정한 뒤 단독 재실행 통과. 업로드·사용 상태·실패 뒤 목록 보존·삭제, 375~1440px 밝게/어둡게, 한 장 재출력 시 사진 선택과 다른 카드 보존을 확인했어요. 실제 사진 대신 공개 시험 PNG와 직접 만든 도형 이미지만 사용했어요. PR CI에서 화면 44개를 함께 다시 확인해요.
- 규칙 버전: 이번 PR은 UI·API·출력 배치 보완이며 `CLAUDE.md`·Skill·`config/` 기준을 바꾸지 않아 현재 v2를 유지해요. 이전 #152의 기준 변경에 대한 버전 논의는 이번 작업에서 대신 결정하지 않아요.
- 서버 후속: 관리자 병합·CI·자동 배포 이후 사진과 사용 상태를 이관하고 쓰기 권한·3~4장 출력을 확인해요. 기존 카드 PNG는 재출력 전까지 그대로예요. Caddy·systemd 추가 수정은 없어요. 절차는 [KT 운영 안내](kt-studio-deployment.md#인물-사진-관리-154)에 적었어요.
- 다음 행동: PR 최신 커밋의 원격 CI 확인 → 관리자 리뷰·병합 → KT 사진 이관·권한·출력 확인. 노션 트래커는 12-05 연결 계정에서 `object_not_found`로 접근되지 않아 갱신하지 못했어요. 접근 복구 뒤 #154·PR #155의 검증 결과를 옮겨야 해요. 실제 KT 권한·사진 이관·실제 게시·예약은 검증하지 않았어요.

## 이전 작업 — 카드 글자 수·3~4장 사람 연출 #152 (Claude, 2026-12-03, PR #153 병합)

- 이슈 [#152](https://github.com/lgdl24/Cardnews-automation/issues/152). 작업 폴더 `C:\Users\LG\cardnews-renewal`, 브랜치 `feat/152-card-design-upgrade`, 기준 `afa465a`(PR #151 위, #151은 12-03 병합 → PR #153 기준을 main으로 바꿈). 커밋·push 전 사용자 확인 필요.
- 배경: 12-02 멘토 피드백 — 글자 더 많아도 됨, 3~4장에 사람(연예인) 연출. 사용자가 '핀터레스트급 GPT 디자인'은 이번 범위에서 뺐고, 연예인 참고 사진은 나중에 직접 준다고 함.
- 글자 수: 기본 묶음 표지 부제 34→44, 이미지형 설명 40→54, 설명형 항목 30→42·최대 4개. 브랜드 묶음 이미지형 설명 40/20→46/24, 항목 32/16→34/17. `calibrate --check` 기본 전부 통과, 브랜드는 기존부터 있던 `question` 표지 '긴 단어' 넘침만 남음(원래 기준에서도 실패).
- 인물 사진: 입력 이미지 용도에 `인물` 추가. check는 경고, validate는 3~4장(표지·마무리 제외)·사용 가능 '가능'이 아니면 `SCHEMA_ERROR`. publish-check에 '인물 사진 사용권' 경고. Skill 3단계에 인물 사진 사용 조건·추천/보증 문구 금지 추가.
- GPT 5장(`office-3`·`office-4`): 제품 사진이 없을 때 얼굴 없는 손·피부 일부 장면 허용. 얼굴·알아볼 수 있는 사람·연예인 닮은꼴·의료 연출은 금지 유지. 브랜드 `ai-bg`는 그대로(사람 금지).
- 검증: `npm test` 305개 중 303 통과·실패 0·건너뜀 2. 스키마 항목 최대 4개·웹 데이터 예시 비율·테스트 기대값을 새 기준에 맞춤. 임시 제품으로 check·validate·publish-check 인물 규칙 확인. 미검증: 실제 GPT 생성·실제 제품 출력, `test:render`·`test:web`.
- 3~4장 인물 사진 묶음(12-03 추가): 저장소 밖 `people/` 폴더(.gitignore)의 누끼 사진 중 카드 색과 색상이 가까운 3장에서 제품마다 고정으로 1장씩 골라(`scripts/lib/people.js`) 3·4번 카드를 인물 전용 배치(`templates/person/description.html`·`image.html`)로 출력해요. 12-05에 배치를 바꿨어요: 전에는 인물을 카드 배경으로 깔고 타원으로 번지게 했는데 유령처럼 떠 보이고 흐려서 인위적이었어요. 지금은 인물을 오른쪽에 선명하게 세우고, 칸 테두리 없이 뒤에 카드 색 빛을 번지게 해서 인물 왼쪽·아래가 카드 바탕으로 사라져요(글은 왼쪽). 사진마다 실제 인물 영역을 재서(`personFrame`) 오른쪽 486px 가운데·바닥에 맞추고, 원본에서 잘린 오른쪽은 카드 밖으로 밀고 잘린 왼쪽(글 쪽)은 인물 폭 45%에 걸쳐 흐려요. 원본이 작아(약 450×600) 2.3배 넘게 키우지 않아요. 누끼 테두리는 윤곽을 1px 깎고 흐려(SVG 필터) 흰 바탕 찌꺼기와 계단진 선을 줄여요. 머리카락 사이로 흰 바탕이 남은 사진(01, 초록 옷)은 로컬 `people.json`에서 '불가'로 뺐어요. 한 장만 다시 출력해도 3·4번이 같은 사진이 되지 않게 전체 카드 기준으로 골라요. 글이 넘치거나 겹치면 그 카드만 원래 배치로 되돌려요(출력 보고서 `person`). 사용권은 `people/people.json`의 `usage`·`source`. '가능'이 아니면 publish-check가 `person_pool` 실패로 게시를 막아요. 시험은 `CARDNEWS_PEOPLE_DIR`로 묶음을 꺼요. 사용자 제공 사진 6장(12-03)은 졸업 프로젝트용으로 '가능'(사용자 결정). 사진 폴더는 저장소의 `people/`이 있으면 그곳, 없으면 `products/.people`(KT는 `/var/lib/cardnews/products/.people`, 앱 폴더가 읽기 전용이라). 작업실 `/studio/people`(인물 사진 화면)에서 올리기·사용 상태 바꾸기·지우기를 해서 KT에도 SSH 없이 넣어요(12-05). 작업실이 `CARDNEWS_PEOPLE_DIR`를 정해 두어 웹 모드·오피스 작업(따로 만든 작업 폴더)에서도 3~4장에 사진이 들어가요(전에는 작업 폴더에 `people/`이 없어 빠졌음).
- 규칙 버전: 글자 수·Skill 변경은 결과에 영향 → `config/skill-version.json` 올릴지 사람이 결정.
- 다음 행동: ① 사용자 확인 후 이슈·커밋·PR ② 연예인 참고 사진 받으면 사용권 근거와 함께 `인물`로 입력해 실제 출력 확인 ③ `test:render`·`test:web` 실행

## 이전 작업 — 스킨케어 공동 보완 · 후기 리뉴얼 검증 (Codex, 2026-12-02)

- 이슈·PR: [#150](https://github.com/lgdl24/Cardnews-automation/issues/150) · [PR #151](https://github.com/lgdl24/Cardnews-automation/pull/151). 작업 폴더 `C:\Users\LG\cardnews-renewal`, 브랜치 `feat/150-review-renewal`, 기준 `515334a` 이후 보완. 사용자가 제안한 6개 보완 작업을 순서대로 반영하도록 지시했고, **현재까지 변경의 커밋·push·기존 PR 갱신을 승인**했어요. main 병합은 하지 않아요.
- 범위: 고정 담당 구분 없이 공동 개발. 스킨케어만, 후기는 기존 제품 리뉴얼 제안서까지만. Glowif는 삭제 상태 유지. TOP10은 WebSearch만, 후기는 사람이 준 캡처만 읽어요. 올리브영 직접 수집·얼타·틱톡샵·네이버 블로그는 쓰지 않아요. [공동 작업 목록](work-plan.md), [기능 안내](review-renewal.md).
- 후기 보완: 실제 올리브영 정렬에 맞춰 '유용한순'(기존 ID `best`)으로 통일. `review-v2` 분석에서 캡처 파일·위치·경험/일반 설명/판단 불가·잘림·중복을 기록해요. 직접 경험만 관점별 한 번씩 집계하고, 제안 근거 번호로 후기 요약에 이동해요. 일반 설명·중복·위치 불명은 집계하지 않아요. 모델 제안과 집계 기본안 모두 문구를 검사하며 긴 기본안은 줄여요. 모델의 의미 해석은 사람 검토가 필요해요.
- 실패·재시도: 사용량 한도·로그인·시간 초과·실행 불가를 구분하고, CLI가 알려준 재개 시각을 보여줘요. 재분석 실패 때 이전 성공 결과를 보존하고 구분 표시해요. 분석용 캡처는 성공·실패 모두 지워서 다시 분석할 제품만 재업로드해요. **실제 검증에서 찾은 조회 중단 오류도 수정**: 분석 POST 뒤 `run.refresh()`로 조회를 다시 시작해 완료·실패까지 화면에 반영해요.
- 실제 캡처 확인(12-02 22시대 KST): 폴라초이스 스킨 퍼펙팅 바하 리퀴드 엑스폴리언트 118ml, `goodsNo=A000000245794`. 사용자 확인 정렬은 1번 유용한순·2번 최신순·3번 별점 낮은순. `/review` 실제 업로드 3장 → 실제 Claude 분석 **28초, 후기 6건(정렬별 2건), 집계 3·제외 3** → 근거 연결·제안서 내려받기 확인. 제안은 화장 들뜸에 대한 만족을 유지하고 자극 부담을 줄이는 검토 방향이었어요. 캡처 복사본·임시 materials·잠금 삭제, 화면 오류 0·외부 브라우저 요청 0 확인. 최초에는 세션 한도(18시 해제 안내)였고, 해제 이후 재검증에 성공했어요. 사용자 지정 제품으로 검색 단계를 건너뛰었으므로 TOP10 순위 검증 결과는 아니에요. 사용자 원본은 보존했고 캡처·판독 결과는 저장소에 넣지 않아요.
- 평가·카드 점검: `--suite skincare`(가상 정상 토너·세럼·크림 + 기존 공통 경계 4종)을 추가했고 토너·세럼 가상 입력·직접 그린 시험 이미지·체크리스트를 준비했어요. `npm run eval -- --suite skincare --batch skincare-v2 --dry-run` 7개 실행 계획 확인. **실제 평가 7회는 실행하지 않았어요.** 실제 제품 자료 3종은 사용자에게 경로가 없음을 확인해 준비 대기로 남겼어요. 가상 자료·모의 API 검사와 실제 제품 검증을 구분해요. 기존 입력·과거 작성자·평가 결과는 보존해요. 체크리스트 `owner: 공동`은 하위 호환 확장이고 카드 제작 규칙 버전 v2는 유지해요.
- Windows·화면 검사: 실제 Python 3 선택·UTF-8·Git Bash와 Windows 이름 있는 파이프로 배포 검사 8개 환경 실패를 해소했어요. 초기 페이지 컴파일은 30초까지 기다리되 동작 검사는 기존 시간 제한을 유지해요. `test:web`은 여러 Vite 서버의 캐시·자원 경합을 줄이도록 순차 실행해요. 결과 비교 검사는 첫 선택의 URL 반영을 기다린 뒤 두 번째를 선택해요.
- 검증: 전체 `npm test` **305개 중 303 통과·실패 0·Windows 그룹 권한 2개 건너뜀**. 후기 단위·API **10/10**, 평가 입력·규격·실행기 **17/17**, 카드 출력 **19/19**. 전체 화면 **43/43**, 최종 웹 타입 검사·빌드 통과. `check:web` 오류·경고·주의 0. GitHub 기준 커밋 `515334a`의 기존 CI #52(300/300·화면 42/42)는 통과했으며, 보완 커밋의 원격 CI는 [PR checks](https://github.com/lgdl24/Cardnews-automation/pull/151/checks)에서 확인해요.
- 문서: README·CONTRIBUTING·project-context·웹 화면표·평가 문서에서 개인별 고정 담당 구분을 정리하고 공동 작업 목록을 연결했어요. 과거 기록의 작성자·승인자는 이력으로 남겨요. 노션 트래커 `3f56bcfa1f8a8183a004cacf7e42712b`는 연결 도구에서 404여서 갱신하지 못했어요. 접근 복구 뒤 현재 이슈·PR·검증 상태를 옮겨야 해요.
- 다음 행동: ① PR 리뷰·원격 CI 확인 후 관리자가 병합·배포 결정 ② 가상 스킨케어 묶음을 별도 batch로 실제 실행해 지표·실패·사람 판정을 모으고, 실제 제품 자료가 준비되면 우선 한 제품의 전체 제작을 검증 ③ 병합 뒤 KT `cardnews-glowif.timer` 비활성화·삭제([운영 안내](kt-studio-deployment.md)), 예전 `products/glowif-…`·`.glowif-web/`은 실제 목록을 확인해 사용자에게 정리 여부 묻기. main 병합·KT 변경·실제 게시·예약은 수행하지 않았어요.

## 현재 작업 — 배포 오피스 3D 파일 #148

- KT 배포 웹이 오피스의 GLB 모델을 404로 응답해 3D가 2D로 전환됐어요. 배포용 서버에 `.glb` 응답 유형을 등록했어요. 개발용 서버는 이미 GLB를 제공하고 있었어요. [이슈 #148](https://github.com/lgdl24/Cardnews-automation/issues/148)
- 수정 전 404를 재현하고 기본 검사 309개와 웹 빌드를 통과했어요. 배포 서버 코드로 연 브라우저에서 GLB 6개, 네 직원 표시와 3D ↔ 2D 전환을 확인했어요.

## 현재 작업 — 3D 오피스 첫 디자인 #146 (Codex, 2026-12-01)

- 오피스 화면 검사에서 3D 장면 모듈을 시험용으로 대체해요. 실제 **2D로 보기** 버튼을 눌러 업무·PDF·결과물 흐름을 검사해요. GitHub CI에서 3D 로딩과 겹쳐 버튼 클릭이 7초를 넘긴 두 화면 검사를 안정화했어요.
- 중앙 통로를 두고 PDF로 시작과 후기로 시작, 카드 제작과 표현 검토가 각각 마주 봐요. 인계 때는 직원이 책상 옆으로 돌아 통로에서 서류를 건네요. 책상과 2D 배치, 지도에 같은 좌표를 사용해요.
- 좌우로 드래그하면 오피스 주위를 360도 돌아봐요. 뒤에서 보면 카메라 앞의 벽이 열려 직원들이 보여요. 창밖에 강변, 산책로, 가로등이 있는 거리와 공원을 배치하고, 오피스 아래에 유리로 둘러싼 로비를 렌더링해요.
- Chromium에서 180도를 돌아 반대편을 보는 것과 360도를 돌아 원래 시점으로 돌아오는 것을 확인했어요. 네 직원의 업무 상세, 390px 화면, 시험용 후기 작업에서 직원의 이동·서류 전달·복귀를 확인했어요.
- 결과물 상세에서 PNG·전체 ZIP을 받고 **인스타 게시**를 열어요. 카드와 근거를 직접 확인한 뒤 최종 승인하면 기존 게시 전 점검, 즉시 게시, 예약 게시를 사용해요. 멈춘 초안은 **제작 관리**에서 확인해요.
- **제작 관리**에서 멈춘 단계와 이유를 보고 같은 작업을 재개해요. 입력 단계에서는 PDF 내용을 수정할 수 있고, 구성안·카드 단계에서는 재검토 메모를 남길 수 있어요. 대기 중인 작업은 멈출 수 있어요. GPT 디자인이 중단되면 저장된 카드에서 이어가고, 다섯 장이 같은 시리즈로 준비되면 최종 검토로 가요.
- PDF를 읽을 때 주요 특징과 사용 방법을 빠짐없이 추출하고 각각 세 가지 카드 기획을 비교해요. 사용법이 없으면 근거 문장·제품 사진에 맞춘 대체 기획을 제안해요. 제작 전에 PDF 내용을 확인할 수 있고, 기존 결과에서 보완하면 새 결과로 제작해요.
- 공통 버튼과 모달의 글자·배경 대비를 보강했어요. 320px에서 카드 제작·결과물·제작 관리 버튼과 호버 상태를 확인했어요. 기본 검사 308개, 웹 화면 검사 42개, 카드 출력 검사 19개, 웹 빌드 및 배포 전 점검을 통과했어요. 셀리맥스 예시 PDF를 실제로 읽어 특징 3안과 사용법 대체 3안이 나오는 것을 확인했어요. 인스타 게시·예약은 시험 응답으로 확인했어요.
- 첫 화면에서 **PDF로 시작** 또는 **후기로 시작**을 눌러 제작을 시작해요. 후기 조사 기록은 실행별 카드를 누르면 기획 이유, 확인한 후기와 원문, 조사한 제품을 보여줘요. 검색어는 따로 펼쳐 봐요.
- 서버가 PDF 검토·카드 제작 또는 후기 기획안 제작으로 일을 넘기면 3D에서 두 직원이 중앙 통로에서 서류를 건네고 자리로 돌아와요. 2D와 동작 줄이기 설정에서는 전달 문구를 표시해요. 시험 응답으로 3D의 위치 이동과 폴더를 주고받는 동작, 320px에서 기록 호버 대비와 상세·목록 복귀를 검증했어요.
- 최종 이미지 레퍼런스의 야경과 실내 구성을 실제 3D로 재구성했어요. 가까운 원근 카메라, 전면 유리 난간, 복층 계단, 라운지와 유리 회의실, 역할별 가구·화면, 따뜻한 조명과 석재 바닥을 적용했어요. 데스크톱 바닥은 장면을 반사하고 모바일에서는 반사 계산을 줄여요.
- 기존 네 역할을 유지해요. 책상과 캐릭터를 클릭하거나 공간 이동을 쓰고, 데스크톱 우측 또는 모바일 하단에서 실제 담당 업무를 봐요. 캐릭터는 대기 위치와 의자 사이를 걸어서 이동하고 작업할 때 타이핑해요. 동작 줄이기 설정에서는 위치와 시점을 바로 변경해요.
- 오피스와 작업실에서 후기 검색 버튼을 누르면 후기 근거가 부족해도 가상 기획으로 카드 다섯 장을 만들어요. 후기 후보는 보관하고 결과 출처를 구분해요. 각 실행의 검색어·제품·검증된 후기 요약·선택 이유를 최근 30회까지 확인해요. 새벽 자동 실행은 후기 기준을 적용해요.
- [이슈 #146](https://github.com/lgdl24/Cardnews-automation/issues/146) · [PR #147](https://github.com/lgdl24/Cardnews-automation/pull/147) · [노션 작업](https://app.notion.com/p/4296bcfa1f8a81b1b193d791cdb5ebf0). `feat/146-office-design`은 오피스 [PR #145](https://github.com/lgdl24/Cardnews-automation/pull/145)의 `49af93e` 위에서 검토해요.
- 네 역할에 서로 다른 Grab3D 모델을 적용해요. PDF로 시작은 땋은 머리 캐릭터, 표현 검토는 안경을 쓴 캐릭터예요. 업무 상세 초상도 각 모델을 직접 렌더링했어요. 에셋 출처와 수정 내역은 [에셋 안내](../web/src/screens/office/assets/README.md)에 있어요.
- `OfficeCharacter.tsx`에서 PDF 읽기·표현 검토·카드 제작의 실제 상태에 맞춰 걷기·앉기·타이핑을 재생해요. 화면 위에 담당자와 인계 단계를 보여줘요.
- **PDF로 시작**에서 PDF 하나를 고르면 창이 닫히고 읽기→표현·근거 검토→카드 제작을 시작해요. 역할별 모달은 진행·대기 업무를 보여줘요. 우측 상단 결과물에서 완성된 작업과 각 카드 이미지를 열어요.
- 사용 방법이 빠지면 그 부분을 비워 둔 채 원문 특징·패키지로 구성해요. 가져올 수 있는 제품 사진이 없으면 텍스트 중심 카드로 출력해요. 제품명과 근거 문장이 부족하거나 검증에 실패하면 화면에 이유를 알려요.
- 오피스 PDF 자동 제작은 `.office-preview.json`에 멈춤 사유와 디자인 진행 여부를 저장하고 기존 작업 대기열을 사용해요. 자동 구성안 확인은 `approved_by: automation`으로 기록하고, 문구 검사에서 주의 표현이 나오면 수정 작업을 한 번 이어서 실행해요. 수동 제작은 기존 작업실에서 해요.
- 후기 조사 모달의 **후기 검색하고 카드 만들기**는 [PR #143](https://github.com/lgdl24/Cardnews-automation/pull/143)의 검색 API를 사용해요. 결과물을 **후기 조사**와 **직접 입력**으로 찾아보고, 상세에서 출처와 조사 기록, 큰 미리보기, PNG 또는 전체 ZIP을 확인해요.
- 셀리맥스 예시의 기록에는 1·5장만 GPT 디자인이 있고 2~4장은 기본 템플릿이었어요. 오피스 PDF 제작은 다섯 장에 표지의 색·글꼴·조명 방향을 공유하고, 장별 구도를 달리해요. GPT 디자인을 다섯 장 모두 확보했을 때 한 세트로 반영해요. 일부만 완성되면 템플릿 세트를 사용해요.
- PDF 구성은 표지의 소개 → 원문에서 고른 특징 → 별도 시각적 근거 → 확인된 사용법 또는 패키지 관점 → 제품명과 마무리 순으로 잡아요. 2~4장은 원문의 서로 다른 근거를 활용해 제목을 쓰고, ‘전면에 적힌 제품명’ 같은 항목명과 제목 반복을 검사해요.
- 기본 검사 305개, 웹 화면 검사 41개, 카드 출력 검사 19개, 웹 빌드와 배포 전 점검을 통과했어요. 후기 0건과 시험용 누끼로 가상 기획 4종의 실제 카드 5장 출력까지 확인했어요. 디자인용 로컬 미리보기는 `http://127.0.0.1:5200/office`예요.
- 최종 디자인은 Chromium에서 3D 캐릭터 클릭, 업무 상세 표시, 대기→작업 시 자리 이동, 카메라 전환을 확인했어요. 업무 상태 전환에는 시험 응답을 사용했어요.

## 현재 작업 — 3D AI 오피스 #144 (Codex, 2026-12-01)

- [이슈 #144](https://github.com/lgdl24/Cardnews-automation/issues/144) · [PR #145](https://github.com/lgdl24/Cardnews-automation/pull/145) · [노션 작업](https://app.notion.com/p/4296bcfa1f8a819f8197c476b5118dbb). `feat/144-ai-office`, 시작점 `ef8236b`. 기존 앱 메뉴에서 `/office`를 열어요.
- 오피스는 3D 장면과 하단 바를 전체 화면으로 보여줘요. 바에서 전체 사무실·자료·후기 조사·표현 검토·카드 제작 공간을 바꾸고, 캐릭터나 책상을 누르면 해당 업무 모달을 열어요. WebGL을 사용할 수 없으면 2D 사무실에서 같은 모달을 열어요.
- 자료 담당의 실제 PDF 업로드는 기존 `/api/studio/extract`를 쓰고 추출 값을 새 제작 폼에 넘겨요. 후기 조사의 실제 검색 버튼은 [PR #143](https://github.com/lgdl24/Cardnews-automation/pull/143)의 API가 응답할 때 제공돼요.
- 표현·근거 확인, 수정 요청과 카드 5장 결과는 모의 업무로 체험해요. 결과에 다음 PDF·Glowif 업무로 이동하는 버튼이 있고, 최근 모의 업무 12건은 현재 브라우저 탭에 남겨요.
- 기본 291개·웹 화면 39개 검사, 웹 빌드와 배포 전 점검을 확인했어요. Chromium에서 전체 화면 3D 공간 전환, 캐릭터 클릭과 모달, 모바일 2D 경로를 확인했어요. 실제 PDF·검색 요청은 모의 API 응답으로 검증했어요.
- 다음 단계에서 캐릭터와 공간 디자인 및 실제 표현 검토·카드 제작 상태 연동을 검토해요.

## 최근 변경 (최신이 위, 최근 10개)

다음 도구가 모르면 틀리게 작업할 규칙·용어·파일 변경만 적는다. 자세한 내용은 커밋과 PR에서 본다.

| 날짜 | 도구 | 이슈·브랜치 | 바뀐 점 |
|---|---|---|---|
| 2026-12-09 | Codex | #163 · `feat/163-product-delete` | 제작 작업실에서 개별 제품 전체 자료·출력·내보내기·제작 보고서를 삭제해요. 진행·대기·게시 예약 중에는 차단해요. |
| 2026-12-07 | Codex | #156 · [PR #158](https://github.com/lgdl24/Cardnews-automation/pull/158) | 사용자 승인 v3: 실무 기본 묶음·템플릿·GPT 무드/참고 신선도와 피그마 연동 제거를 GitHub에 반영. 실무 64조합의 사진 겹침·긴 문구 보완. v3 관련 44개·기존 출력 19개·실무 추가 1개·API/게시 재검사 25개·화면 26개·웹 빌드 통과. 기존 BCH·v2 기록 보존. 이규동 리뷰·KT 수정/연동 요청, 원격 CI·KT 상태는 PR·서버에서 확인. |
| 2026-12-07 | Codex | #156 · `feat/156-drmelaxin-mood` | 클로드 로컬 실무 작업을 별도 보존해 이어받음. 실제 캐러셀·릴스 사진 무드 관찰, 기존 Claude→GPT 흐름의 재질·조명·장별 대비 지침과 참고 이미지 신선도 보완. 관련 검사 18개 통과. BCH 사진 라벨 5장·PPT 소구점 5장 실제 생성·시각 검토. 작업실 전체 흐름 이미지 잘림 표시 수정. 원본·근거·시안별 실행 기록은 별도 보존, 최종 사람 승인 전. |
| 2026-12-05 | Codex | #154 · `feat/154-people-upload` | 작업실 인물 사진 관리와 배포 밖 `.people` 저장 경로, 제작 프로세스 사진 경로 연결. 3·4장 선명한 인물 배치와 부분 재출력 사진 선택 보완. 사진·사용 기록은 Git 제외. |
| 2026-12-02 | Codex | #150 · PR #151 | 후기 경험·근거·중복 집계와 재시도 보완, 분석 뒤 조회 재개 오류 수정. 실제 캡처 3장·6건 분석/제안서/삭제 검증. 스킨케어 평가 묶음·공동 개발 문서·Windows 검사 정비. |
| 2026-12-02 | Claude | `feat/150-review-renewal` · #150 | **Glowif 삭제 → 후기 리뉴얼 제안 · 스킨케어 제품군**: `/glowif`·`npm run glowif`·`scripts/glowif.js`·`lib/glowif-*`·Glowif 전용 검증·GPT 5장 게이트·KT 타이머 없음. 새 `/review`(작업실 메뉴 "후기 리뉴얼 제안"), API `/api/studio/review`, `scripts/lib/review-renewal.js`. TOP10은 Claude Code WebSearch만, 후기는 사람이 올린 정렬별 캡처만 읽음(올리브영 직접 수집 금지). 잠금 `products/.review-renewal.lock` |
| 2026-12-01 | Codex | #148 · `fix/148-office-glb` | 배포 웹에서 오피스 GLB 모델 파일을 제공해 3D가 2D로 넘어가는 오류를 고쳤어요. |
| 2026-12-01 | Codex | #146 · [PR #147](https://github.com/lgdl24/Cardnews-automation/pull/147) | 2D 오피스 흐름 검사에서 3D 렌더링을 대체해 CI의 보기 전환 시간 초과를 막아요. 네 직원과 360도 오피스는 그대로 제공해요. |
| 2026-12-01 | Codex | #144 · [PR #145](https://github.com/lgdl24/Cardnews-automation/pull/145) | `/office`에서 하단 바로 3D 업무 공간을 이동해요. 캐릭터 모달에서 실제 PDF 추출·Glowif 검색을 연결하고 검토와 결과를 체험해요. |
| 2026-12-01 | Codex | #142 · [PR #143](https://github.com/lgdl24/Cardnews-automation/pull/143) | 작업실 Glowif 검색 버튼과 KT 새벽 작업이 같은 Codex 웹 검색·후보 저장을 사용해요. 한 번에 제품 최대 3개·후기 제품당 4건, 최근 본 상품은 14일 제외, 여러 소구점은 다음 실행에 이어 써요. |
| 2026-11-24 | Claude | #138 · `fix/138-ig-media-group` | **KT 인스타 게시 이미지 403**: `ig-fixed-media.js`가 `fs.copyFile`로 JPEG를 공개 폴더(`ig-media`, cardnews-media)에 복사하면 제품 폴더 그룹(cardnews-data)이 따라와 웹 게이트웨이가 못 읽음 → "고정 공개 주소에서 게시 이미지를 읽지 못했어요". 새 파일로 쓰고 `inheritGroup`으로 폴더 그룹을 따르게 함 |
| 2026-11-24 | Claude | #136 · `fix/136-export-publish-perms` | **KT 내보내기·인스타 게시**: ① 웹 데이터 `project.schema.json`의 template이 기본 템플릿만 받아 브랜드 무드 `question`(#114) 카드가 있으면 "스키마 검사 실패" → 디자인 묶음 전용 템플릿 허용·이름표 추가, `templates.json`과 어긋나면 테스트 실패. ② Node `copyFileSync`·`cpSync`·`renameSync`가 임시 폴더(cardnews-web) 그룹을 가져와 제품 폴더 그룹 상속(cardnews-data)이 무시 → 게시 서비스가 `cards.json`을 못 읽어 "카드 데이터가 없어요". `common.inheritGroup`으로 작업 반영·AI 카드·AI 배경·Glowif 뒤 폴더 그룹으로 맞춤. 서버 기존 파일은 `chgrp -R cardnews-data`로 바로잡음 |
| 2026-11-24 | Claude | #134 · `fix/134-render-cutout` | **최종 카드 제품 사진 누끼**: 누끼를 AI 배경 요청에만 써서 흰 배경 사진이 카드에 흰 사각형째로 얹혔음. `render.js`가 투명하지 않은 제품 사진의 누끼를 `output/cutout/<파일>_png.png`로 만들어 카드에 씀(원본보다 새로우면 재사용, 이미 투명하면 원본). 원본 `images/`는 그대로 |

## 현재 작업 — Glowif 공개 후기 검색 #142 (Codex, 2026-12-01)

- [이슈 #142](https://github.com/lgdl24/Cardnews-automation/issues/142) · [PR #143](https://github.com/lgdl24/Cardnews-automation/pull/143) · [노션 작업](https://app.notion.com/p/4296bcfa1f8a81139df2ce06f15d0518). `feat/142-glowif-web-research`, 시작점 `ef8236b`. [기능 안내](glowif.md)와 [KT 운영 안내](kt-studio-deployment.md#glowif-하루-한-번-129142)를 참고해요.
- 작업실 버튼과 새벽 타이머는 `scripts/glowif.js`의 같은 검색 흐름을 실행해요. 이전 서비스의 ZIP 인자는 호환하고, 새로운 서비스 파일은 ZIP 조건을 제거해요. 기존 실행 시간(04:13±10분)은 유지해요.
- 제품 최대 3개·후기 제품당 4건, 최근 검토 상품 14일 제외, 최근 30일 근거, 후기 5건·상품 3개 기준이에요. 저장한 후보를 다음 실행에 사용하고, 같은 불편·사용 상황 및 동시 실행을 막아요. 검토용 초안은 기존 제작 단계로 넘겨요.
- 실제 Codex 검색을 세 번 실행해 직전에 확인한 상품을 제외하고 매번 상품 3개를 골랐어요. 마지막 실행에서는 [Target 공개 후기](https://www.target.com/p/-/A-94796929) 4건에서 서로 다른 소구점 4개를 보관했어요. 같은 불편이 여러 상품에서 나온 근거는 아직 부족해 초안을 건너뛰었어요.
- 모의 검색·기존 누끼 시험에서 다음날 상품 제외, 후보 이어쓰기, 검토 대기 구성안 생성, 기존 5장과 문구 검사를 확인했어요. `npm test` 297개, `npm run test:web` 37개, `npm run test:render` 19개, 웹 빌드가 통과했어요.
- 서버 설치와 운영 상태 확인은 PR 병합·배포 후에 진행해요.

## 현재 작업 — Glowif 리뷰 기반 제작 #127 (Codex, 2026-11-24)

- [이슈 #127](https://github.com/lgdl24/Cardnews-automation/issues/127) · [PR #128](https://github.com/lgdl24/Cardnews-automation/pull/128) · [노션 작업](https://app.notion.com/p/4226bcfa1f8a81438e99de734cc249b7). `feat/127-glowif-review-drafts`, 시작점 `71b2c19`. 기존 제품 승인·게시 기능을 재사용해요.
- AI-Hub 스킨케어 리뷰 15,001건으로 집계를 재현했어요. 끈적임 588건·상품명 120개에서 첫 제품을 골랐고, 기존 투명 누끼로 구성안을 등록한 뒤 동일 파일을 다시 실행해도 초안이 하나인 것을 확인했어요.
- Glowif 제품의 1·2·5장 공통 근거, 제품명·답 부제와 마무리 규칙을 검사해요. 카드 5장이 모두 현재 문구의 GPT 디자인이어야 최종 승인과 게시 점검을 통과해요.
- 검증은 `npm test` 282개, `npm run test:web` 35개, `npm run test:render` 17개, 웹 빌드 통과예요. 기존 누끼와 검증한 시험 문구를 사용해 실제 Codex로 GPT 디자인 5장을 출력했어요. 제품을 넣은 1·2장의 잠금 검사에서 이동 0px, 색 차이 각각 8.5·6.7이었고 5장 모두 1080×1080과 AI 이미지 메타데이터를 확인했어요.
- 이 환경에서 Claude Code 로그인 상태가 확인되지 않아 실제 Claude의 문구 작성 호출은 확인하지 못했어요. 구성안 승인 뒤 문구 작업이 이어지는 일반 웹 흐름과 Glowif의 최종 승인·게시 차단은 테스트로 검증했어요.
- 실제 리뷰 파일과 생성물은 비공개 시험 폴더에서만 사용해요. 새 리뷰 제공처 확보 후 KT에서 하루 한 번 증분 수집을 연결할 예정이에요.

## 현재 작업 — CI/CD #120 (Claude, 2026-11-24)

- 결정(이규동): main 병합 시 KT 자동 배포. 서버가 공개 저장소 main을 가져가는 방식(GitHub에 서버 접속 정보 없음). 알림은 나중에 정함.
- CI: `.github/workflows/ci.yml`(PR·main, 1분 30초 안팎). main 보호 규칙의 필수 검사 `CI`(GitHub Actions)로 등록. 실행 환경 apt의 man-db 갱신이 몇 분 걸려 꺼 두고, Playwright 브라우저는 캐시해요. 시스템 한글 글꼴은 설치하지 않아요(저장소 Pretendard 사용).
- CI에서 실제 `claude`가 없어 `tests/brand.test.js` 작업실 테스트가 503으로 실패 → 가짜 CLI(`tests/fixtures/fake-claude.js`) 지정으로 고침.
- KT 설치(11.24): 빌드 계정 `cardnews-build`, `/opt/cardnews/repo.git`, `/opt/cardnews/releases/`(기존 앱은 `legacy-20261124`), `/opt/cardnews/app` → 릴리스 연결, `/opt/cardnews/deploy/`, `cardnews-deploy.timer` 켜짐, `studio.env`에 `CARDNEWS_DEPLOY_STATUS_FILE`(백업 `studio.env.before-120`), Playwright 브라우저 폴더 소유 → 빌드 계정.
- 확인: 첫 자동 배포 `53511c0` 성공(빌드·전환·정상 확인 16초), 작업실 상태 API에 배포 정보, 릴리스는 root 소유·읽기 전용, #116 읽기 제한 코드 포함. `--rollback-drill`로 고장 낸 버전 전환 → 1분 안에 감지 → 원래 버전 복귀·정상(64초).
- 학교망에서 GitHub API에 `Accept: application/vnd.github+json` 헤더를 붙이면 500이 와서 헤더 없이 요청하도록 고쳤어요(#122 PR). 확인 실패는 '대기'로 남기고 다음 확인 때 다시 시도해요.
- 남은 일: ① ~~실패 알림~~ → #123 메일 알림 ② 배포 스크립트·Caddy·fail2ban·서비스 파일은 자동 배포 대상이 아니라 바뀌면 직접 설치 ③ 이용석 님께 "main 병합 = 5~10분 뒤 KT 반영"·CI 필수 공유.

## 현재 작업 — 공개 저장소에서 실제 브랜드 자료 빼기 #118 (Claude, 2026-11-24)

- 결정(이규동): 저장소는 공개 유지. 실제 브랜드 제품 사진·공식몰 문구만 저장소에서 뺌. 무료 플랜이라 비공개로 바꾸면 main 보호·비밀값 푸시 차단이 꺼져서 공개를 유지했어요.
- 뺀 것: 달바 퍼플 제품 폴더와 평가 입력(로컬 전용으로 전환), 달바 사진을 합성한 시안 PNG·HTML(삭제). 바이오던스 젤크림 예시는 팀이 쓴 가상 콘셉트 문구라 유지.
- **pull하면 로컬 사본이 지워져요.** 추적에서 빠진 파일은 다음 pull 때 작업 폴더에서도 삭제돼요. 되살리려면 저장소 루트에서 아래를 실행해요(이후에는 `.gitignore`라 커밋되지 않아요). 이규동 Mac에는 `/Users/lee/git/cardnews-private-assets/`에 사본이 있어요.

```bash
git checkout 8c5061b -- products/dalba-toneup-purple eval/inputs/eval-toneup-purple
git restore --staged products/dalba-toneup-purple eval/inputs/eval-toneup-purple
```

- 평가: 평가 도구는 `eval/inputs/` 폴더를 자동으로 찾으므로 로컬 사본이 있으면 `eval-toneup-purple` 평가도 그대로 돌아가요.
- 한계: 과거 커밋 이력과 이미 내려받은 사본에는 남아 있어요. 이력 재작성은 main 강제 push가 필요하고 보호 규칙으로 막혀 있어 하지 않았어요.

## 현재 작업 — KT 작업실 보안 보강 #116 (Claude, 2026-11-24)

- 배경: 11.24 KT 작업실 서비스 계정(`cardnews-studio`, 홈 `/var/lib/cardnews/ai-home`)에 Claude Code(본인 구독)·Codex(ChatGPT 기기 코드) 로그인을 마쳤어요. CLI는 `/opt/cardnews/runtime/ai-cli/bin/`, Node는 `/opt/cardnews/runtime/node/bin/`에 있어요(서비스 계정 셸에서 `codex`를 직접 쓰려면 그 Node 경로를 `PATH`에 넣어야 해요).
- 문제: 제작 작업이 Read·Glob·Grep을 경로 제한 없이 허용해서, KT에서 시험해 보니 작업 폴더 밖 홈·`~/.codex/`의 가짜 파일이 실제로 읽혔어요.
- 변경: `scripts/lib/job-runner.js` `guardArgs()`(설정 + 차단 규칙)를 제작 작업·`extract-input.js`에 적용, 테스트 `tests/job-runner.test.js` 추가. `ops/kt/Caddyfile` 접근 기록·HSTS, `ops/kt/fail2ban/` 필터·jail, 운영 안내 「보안 보강」 절.
- KT 반영(11.24, 기준 `e40bf1a` 위에 파일 교체): `job-runner.js`·`extract-input.js` 교체(백업 `/opt/cardnews/backup-20261124-116/`), 서버 Caddyfile 공개 사이트 2곳에 접근 기록·HSTS(백업 `/etc/cardnews/Caddyfile.before-116`), fail2ban 설치·`cardnews-studio-auth` jail. 기록은 `/opt/cardnews/DEPLOY.log`.
- 확인: 고친 뒤 같은 시험에서 안쪽 파일만 읽히고 밖·`.codex`·`cat`은 거부. 외부에서 비로그인 401·HSTS 헤더, 기록된 IP = 실제 접속 공인 IP, 필터가 401을 찾고 시험 IP `banip`으로 방화벽 규칙 생성·해제. `npm test`·`test:web`·웹 빌드 결과는 PR에 적어요.
- 남은 일: ① #111 → #113 → 이 PR 순서로 병합하고 main 기준으로 KT 재배포 ② Claude 구독 로그인이라 서버의 Claude 기능은 이규동 본인 사용 기준(팀원도 쓰면 Claude Console API 키로 바꾸기) ③ Meta 연결·KT 실제 게시 1회(승인 뒤) ④ 노션 트래커 갱신.

## 현재 작업 — KT 팀 작업실과 고정 게시 주소 #112 (Codex, 2026-11-18)

- [#112](https://github.com/lgdl24/Cardnews-automation/issues/112)의 순서와 설치·시험 기준은 [KT 운영 안내](kt-studio-deployment.md)에 있어요. [준비 PR #113](https://github.com/lgdl24/Cardnews-automation/pull/113)은 공통 게시 관리자가 담긴 PR #111의 `420157f` 위에서 시작했어요. #111이 main에 합쳐지면 #113의 대상을 main으로 바꿔요. [노션 작업 트래커](https://app.notion.com/p/41c6bcfa1f8a81709c14f7c7329b8b41)도 진행 중으로 등록했어요.
- 제작 결과는 기존 승인 데이터·카드 번호순 PNG를 사용해요. 서버가 JPEG를 요청별 경로에 복사하고 공개 HTTPS 응답을 확인한 뒤 인스타로 넘겨요. 일반 종료와 확인 실패 뒤 공개 JPEG를 지워요.
- `scripts/studio-server.js`와 `ops/kt/`로 팀 인증 뒤 작업실 웹을 실행하고, 인스타 토큰과 예약 실행은 별도 OS 계정 서비스로 옮겨요. 작업실에서는 로그인된 Claude Code로 게시 캡션을 작성·검토해요. 제작 엔진의 이미지·문구 규격과 AI 인증 방식은 기존 흐름을 사용해요.
- `npm test` 267개, `npm run test:web` 31개, `npm run web:build`를 통과했어요. 가상 제품으로 별도 서버 간 캡션·사람 확인·예약 캐러셀·링크·재게시 차단을 확인했어요. 실제 Caddy를 로컬 HTTPS로 띄워 팀 인증, JPEG GET/HEAD, 다른 파일 차단을 검증했어요.
- KT에 위 브랜치의 앱을 시험 배포했어요. 사용자가 도메인 없이 공인 IP를 쓰기로 해서 해당 Static NAT에 TCP 443만 추가했어요. Caddy에서 Let's Encrypt IP 인증서를 발급받고 기본 SNI를 공인 IP로 지정했어요. SSH 미리보기는 계속 사용해요.
- 외부에서 인증서 신뢰, 팀원별 로그인 2개·잘못된 비밀번호 차단, 미로그인 웹·API·데이터 401, 외부 사이트의 수정 요청 차단을 확인했어요. 임시 가상 JPEG는 공개 GET/HEAD 200, 목록·POST와 파일 삭제 이후 GET은 404를 확인했어요. 계정 암호는 개발 기록이나 Git에 넣지 않았어요.
- 무료 Duck DNS 서브도메인을 우리 서버에 연결하고, 작업실 origin과 게시용 JPEG 주소를 새 도메인으로 함께 바꿨어요. 기존 IP·SSH 미리보기도 유지해요. 새 도메인의 HTTPS, 두 팀 계정과 비로그인 차단, 서버 게시 계정과 외부에서 가상 JPEG 조회·정리를 검증했어요.
- 다음은 전용 계정의 Claude Code·Codex 로그인, Meta 계정 읽기 확인, 승인받은 실제 1회 게시예요. 시험 서버는 가상 제품으로 실행 중이고 실제 Meta 토큰·게시·예약은 사용하지 않았어요.

## 현재 작업 — CLI·웹 게시 기록 통합 #110 (Codex, 2026-11-18)

- 사용자 승인으로 PR #109를 main에 병합했어요(`e27141d`). 인터넷 중단 후 원격 병합·작업 폴더를 대조했고 변경 유실은 없었어요. #107 캡션 개선은 main 반영 완료예요.
- 이슈는 [#110](https://github.com/lgdl24/Cardnews-automation/issues/110), 브랜치는 `feat/110-instagram-publish-unified`, 기준은 `origin/main`의 `e27141d`예요. 원래 실험 폴더는 수정하지 않았어요. [PR #111](https://github.com/lgdl24/Cardnews-automation/pull/111)을 main 대상으로 열었고 구현 커밋은 `92bdadb`예요.
- 완료한 변경은 `scripts/lib/ig-publish-lock.js`·`ig-cli-publisher.js`, 공통 `ig-publisher.js`, CLI 명령·웹 출처 표시예요. CLI도 `ig-publish.json`의 관리자·버전·사람 확인·예약·기록을 사용해요. PID 기반 참가 파일로 서로 다른 프로세스의 게시·상태 수정을 직렬화하고, 살아 있는 실행은 복구가 덮어쓰지 않아요.
- CLI는 먼저 `publish <제품ID> --dry-run`으로 캡션·점검·버전을 확인해요. 실제 게시는 `--version <버전> --confirm`으로 그 버전의 사람 확인을 명시해요. `verify <제품ID>`는 공통 기록의 불분명 결과·링크만 조회해요. CLI는 예약 타이머를 시작하지 않아요.
- 게시 요청 당시의 캡션 전체를 보존해 공통 AI 첫 줄만으로 다른 게시물을 고르지 않아요. 목록 지연·여러 후보 등으로 확정할 수 없으면 확인 필요를 유지해요. media_id가 있으면 링크 확인 중 종료돼도 게시 완료로 복구해요. 완료 기록과 제작 로그 사이의 중단은 같은 media_id 이벤트를 중복 없이 보완해요. 손상된 기록은 빈 기록으로 대체하지 않아요.
- 검사 결과는 `npm test` 265개·`npm run test:web` 31개·`npm --prefix web run build` 통과예요. CLI↔웹 양방향, 실제 별도 Node 프로세스 동시 실행·SIGKILL, 예약 경합, 이전 기록, dry-run, 제작 로그 중단·손상, 게시물 오인·누락 응답을 가짜 API·임시 제품으로 확인했어요.
- [공통 게시 사용법](instagram-publish.md)에 명령·복구·적용 범위를 적었어요. 같은 PC·같은 실제 제품 폴더를 쓰는 새 버전끼리 공유해요. 이전 버전의 게시가 끝난 뒤 기존 CLI·작업실을 모두 종료하고 새 버전으로 실행해야 해요.
- 실제 제품·인스타 게시·예약·토큰 갱신은 실행하지 않았어요. 시험 프로세스·브라우저는 종료했고 앱 서버는 열지 않았어요. KT 서버·성과 수집·캡션 편집 UI는 이번 범위 밖이에요.
- 커밋·push·main 대상 PR #111 등록을 마쳤어요. 다음은 사용자 리뷰·병합 결정이에요. 병합 후 CLI·웹을 모두 새 버전으로 다시 실행해요. 실제 계정 새 게시 1회는 별도 승인 뒤 진행해요. 노션 트래커의 최신 작업 동기화도 남아 있어요.

## 현재 작업 — 인스타 캡션 개선 #107 (Codex, 2026-11-17)

- PR은 [#109](https://github.com/lgdl24/Cardnews-automation/pull/109)이고 대상은 main이에요. 구현 커밋은 `54443eb`이며 브랜치는 `feat/107-instagram-caption`, 시작 기준은 `origin/main` `a080a36`이에요. 병합은 사용자가 결정해요.

- 사용자 결정은 **B 방식**이에요. 같은 정보를 나열하는 대신 승인 카드·원문 근거로 새 문장을 작성해요. 캡션 편집 UI는 다른 담당 영역이어서 만들지 않아요. AI 활용 표시는 첫 줄에 유지해요.
- 브랜치는 `feat/107-instagram-caption`이고 기준은 `origin/main`의 `a080a36`이에요. 기존 `fix/96`은 main 병합된 상태로 보존했어요. 원래 `/Users/lee/git/Cardnews-automation`의 실험 변경은 수정하지 않았어요. PR #109는 사용자 승인으로 main에 병합됐어요.
- 구현은 `scripts/lib/ig-caption-writer.js`·`ig-caption-draft.js`, `prompts/instagram-caption.md`예요. `npm run ig -- caption <제품ID> [--force]`와 `prepare`에서 작성해요. 최종 승인 자료만 받고 Claude 작성→구조/근거 ID/수치/주의 표현 검사→별도 Claude 의미 검토 뒤 `output/instagram/caption-draft.json`·`caption.txt`를 저장해요. 실패 시 기존 카드 나열 글로 대체하지 않아요.
- CLI·작업실·게시 전 점검이 같은 작성본을 읽어요. 웹 조회·실제 게시 순간에는 모델을 실행하지 않아요. 카드/원문/캡션 설정/작성 지시 변경은 작성본을 무효로 해요. 캡션 변경은 기존 게시 버전·점검·사람 확인을 다시 요구해요. 새 ‘게시 글 근거·말투 확인’은 사람이 확인해요. 카드 생성·평가 v2와 별도로 `caption-v1`을 관리해요.
- 실제 Claude 첫 호출은 OAuth 만료로 중단됐고 사용자가 재로그인했어요. 이후 젤크림·평가용 가상 제품의 임시 사본에서 작성·별도 의미 검토 성공을 확인했어요. 최종 작성 지시로 두 제품을 다시 작성·검토했고 실제 출력 전후 예시를 문서·픽스처에 기록했어요. 원래 제품 상태·로그·이미지는 보존했어요. 실제 게시·예약·토큰 갱신은 실행하지 않았어요.
- 검사 중 최신 main 의존성의 글꼴 누락·원래 폴더를 향한 글꼴 링크를 발견해 이 worktree의 루트·web에서 잠금 파일대로 `npm ci` 했어요. 이후 `npm test` 252개·`npm run test:web` 30개·웹 빌드가 통과했어요. 최종 작성 지시·실제 예시를 반영한 검사도 같은 결과로 통과했어요. 원문만 바뀐 뒤 동일한 캡션을 다시 생성해도 사람 확인 버전이 바뀌는 회귀 검사를 추가했어요.
- [사용법·전후 예시](instagram-caption.md)에 실제 모델 출력과 시험 자료의 출처를 적었어요. 추가 검사는 `tests/ig-caption.test.js`·`tests/ig-publisher.test.js`와 CLI·기존 표시 전용 게시 패널 검사예요. 실제 제품 대신 임시 사본·가짜 게시 API를 사용해요.
- 남은 범위는 새 버전 실제 게시 1회(사용자 승인 뒤), CLI publish·작업실 게시 기록 통합, KT 고정 주소·서버 예약, 노션 트래커 #102·#104·#107 행이에요. 이번 작업에서는 진행하지 않아요.
- 구현·검증·커밋·push·main 대상 PR 등록을 마쳤어요. 다음은 사용자가 #109를 리뷰·병합 결정한 뒤 승인된 범위만 이어가요. 실제 게시·예약은 이번에 실행하지 않았어요. 실행한 모델·검사 프로세스는 끝났고 이 작업에서 앱 서버·게시 대기는 시작하지 않았어요.

## 현재 작업 — 11.17 main 병합·정리 (Claude, 2026-11-17)

- 요청(이규동): 깃허브에 올라온 PR 중 병합할 수 있는 것은 병합, 필요 없는 파일 정리. 이 맥의 GitHub 계정 `lgdl24`가 저장소 관리자.
- 병합(모두 merge 커밋, 강제 push 없음): #93(→ #91 함께 반영) · #101(→ #98 함께 반영) · #95 · #103 · #105(→ #99 함께 반영). 쌓인 PR은 대상 브랜치를 `main`으로 바꾼 뒤 병합. #99는 초안 해제. 관련 이슈 #89·#92·#94·#96·#97·#100·#102·#104 닫힘. 열린 PR 0.
- 충돌 처리: `docs/handoff.md` 최근 변경 표는 양쪽 줄 유지(#95는 `feat/94-rules-v2`에 main을 합치는 커밋을 올림). #103은 입력 화면·작업실 상세에서 #92·#89와 겹쳐 두 변경을 합침(최근 변경 표 참고, `.btn.btn-small.file-btn` 작은 버튼 모양 추가, 자료로 채우기는 01 단계 안). #105는 `package.json`·`scripts/render.js`·`scripts/lib/brand.js`·`docs/style-guide.md` 충돌을 양쪽 기능 모두 남기게 해결.
- 정리: 병합된 작업 폴더 `cardnews-web-ui` 삭제, 이미 지워진 `/private/tmp/cardnews-ui-pr` 기록 정리. main에 이미 들어간 로컬 브랜치 37개 삭제(main에 없는 `feat/3-agent-sdk-poc`·`feat/claude-design-test`·`feat/web-ux-main`·`feat/web-ux-refresh`는 남김), 로컬 `main`을 `origin/main`으로 맞춤. 원격 `feat/102-web-studio-redesign`·`feat/104-instagram-web-publish`·`feat/instagram`·`feat/ax-compliance` 삭제(병합됨, PR 화면에서 복구 가능). 이용석 원격 브랜치와 `fix/96`(Codex 작업 폴더가 추적)·`fix/eval-run`(평가 폴더)은 그대로. 저장소 밖 캡처 폴더는 화면만 남김(`/Users/lee/git/cardnews-web-ui-captures/{before,after,e2e,e2e-ig,ig}`).
- 건드리지 않음: 원래 폴더 `/Users/lee/git/Cardnews-automation`(`experiment/gpt-all-cards`, 미커밋 변경), Codex 인스타 작업 폴더, `cardnews-ai`(평가 실행 결과), `~/git`의 `*.bundle`·`repository`(출처 확인 필요).
- 시험 서버: `/Users/lee/git/cardnews-ig-web`(main 기준)에서 `cd web && CARDNEWS_STUDIO_SANDBOX=/Users/lee/git/cardnews-studio-test ./node_modules/.bin/vite --port 5173 --strictPort --host 127.0.0.1` → http://127.0.0.1:5173/studio. 제품은 복사본(젤크림은 CLI로 이미 게시해 같은 버전 재게시 막힘 + PNG에 AI 활용 메타데이터 없음, 123은 문구 단계). `npm run studio -- --port …`는 npm이 옵션을 vite에 넘기지 못해 루트가 잘못 잡힘. 끄기 `lsof -ti tcp:5173 | xargs kill`. **11.17 Codex로 넘기며 서버는 종료함**(시험 폴더 `cardnews-studio-test`·작업 폴더 `cardnews-ig-web`은 실제 게시 시험용으로 남김, 다 쓰면 삭제 가능).
- 남은 일: ① 인스타 실제 게시 1회(새 버전 필요: 시험 폴더에서 다시 출력 → 최종 승인 → 게시, 사용자 승인 뒤) ② CLI `npm run ig -- publish`가 작업실 게시 기록(`ig-publish.json`)을 보게 통합 ③ KT 서버 고정 주소·서버 예약 실행 ④ 노션 작업 트래커 #102·#104 행(노션 쓰기 권한 필요).

## 현재 작업 — 작업실 인스타 수동·예약 게시 B5 (Claude, 2026-11-17)

- 이슈·브랜치·폴더: [#104](https://github.com/lgdl24/Cardnews-automation/issues/104), `feat/104-instagram-web-publish`, `/Users/lee/git/cardnews-ig-web`. 기반 `origin/fix/96-instagram-unified-login`(`2591330`) + `feat/102-web-studio-redesign` 합침(충돌: 작업실 상세 화면은 개편본 사용, 기존 게시 전 점검 패널은 새 게시 패널 안으로). PR [#105](https://github.com/lgdl24/Cardnews-automation/pull/105) — **11.17 main 병합**(대상을 `main`으로 바꾸고 main을 합친 뒤). 브랜치는 삭제, 폴더는 main 기준 시험 서버용으로 남김.
- 사용자 결정(11.17): 캡션 수정은 다른 담당(보여주기만) · 확인 창만 · 지금은 임시 터널, 다음에 KT 서버 · 수동+예약 게시 · 시험 계정 `@glowif_lab`.
- 구현: `scripts/lib/ig-publisher.js`, `scripts/lib/ig-publish-deps.js`, `scripts/lib/studio-api.js`(게시 관리자 연결·경로·목록 요약), `web/src/screens/studio/PublishPanel.tsx`, `web/src/studio/api.ts`, `studio.css`, 목록 타일 표시. CLI `npm run ig -- publish`는 그대로(같은 버전 잠금은 작업실 경로에만 있음 → CLI와 함께 쓰면 중복 가능. 통합은 다음 작업).
- 동작 기준: 최종 승인 + 점검에 고쳐야 함·아직 0 + '사람 확인' 체크(그 버전에만 유효) → 게시. 게시는 작업실 전체에서 하나씩. media_publish를 보낸 뒤 끊기면 '확인 필요' → '인스타에서 게시 여부 확인'(최근 게시물 캡션·시각 대조)으로 완료 또는 실패 처리. 링크만 못 받으면 게시 완료로 기록. 재시작 시 진행 중이던 게시는 이어 하지 않음. 예약은 30초마다 확인, 시각 뒤 10분 안이면 실행, 넘으면 '놓침'.
- 검증(11.17): `npm test` 236/236(+ `tests/ig-publisher.test.js` 9개: 지금 게시·동시 실행·같은 버전·사람 확인·버전 변경·링크 실패·연결 끊김 확인·재시작·예약 실행/취소/놓침/막힘·계정·API 경로·쓰기 헤더), `npm run test:web` 30/30(+ `tests/studio-publish-ui.test.js` 3개), `web:build` 통과. 실제 작업실 서버 + 가짜 Claude 시험 폴더로 승인까지 만든 뒤 게시 패널에서 실제 계정 조회(`@glowif_lab`, 한도 1/100)·점검 실행 확인 — 시험 카드는 AI 표시 메타데이터가 없어 게시가 막힘(정상). **실제 게시는 하지 않음.**
- `.env`: 이 폴더의 `.env`는 원래 폴더 `.env`로의 심볼릭 링크(git 제외). 값은 문서·로그에 넣지 않음.
- 남은 일: ① 사용자 승인 뒤 실제 게시 1회(이미 게시한 젤크림이 아닌 새 승인본, 또는 같은 제품 새 버전)로 터널·캐러셀·링크 확인 ② CLI `publish`도 게시 관리자를 쓰게 통합(중복 잠금 공유) ③ KT 서버 고정 주소로 옮길 때 파일 올리기 단계 추가, 서버에서 예약 실행 ④ 노션 작업 트래커에 #102·#104 행 추가(이 세션은 노션 쓰기 권한 거부).

## 현재 작업 — 웹 UI·UX 개편 2차 (Claude, 2026-11-17)

- 요청: UI/UX Pro Max로 작업실 디자인·UX 개선(젊은 산세리프, 밝게/어둡게, 카드 중심 검토, 간결한 입력·승인 동선, 실제 진행·대기·실패 표시) → 검증 → 인스타 웹 게시 후속 설계 제안. 지시: `docs/web-design-claude-brief.md`.
- 이슈·작업 폴더·브랜치: [#102](https://github.com/lgdl24/Cardnews-automation/issues/102), `/Users/lee/git/cardnews-web-ui`, `feat/102-web-studio-redesign`, 기준 `origin/main` `eaee2e4`. **11.17 PR #103 main 병합**, 작업 폴더·브랜치 삭제. PR 리뷰 이용석(`dldydtjr0450`), 병합은 이규동. 이 맥에는 `gh`를 brew로 설치했고 GitHub 로그인은 git 키체인 값을 `GH_TOKEN`으로 넘겨 씀(토큰에 `read:org`가 없어 `gh auth login`·일부 GraphQL은 실패 → `gh api` REST 사용). 이슈 생성 전 커밋이라 커밋 메시지에는 `#102`가 없음.
- 원래 폴더 `/Users/lee/git/Cardnews-automation`(`experiment/gpt-all-cards`)의 미커밋 변경은 건드리지 않음. 그 폴더의 로컬 준비 파일 중 `.claude/skills/ui-ux-pro-max/`, `docs/web-design-claude-brief.md`, `docs/prompts/claude-web-redesign.md`만 복사해 첫 커밋. 그 폴더의 11.17 Codex 인계 기록(인스타 첫 게시 등)은 원래 폴더 `docs/handoff.md`에만 있음.
- 커밋: `3f86bd4` 스킬·지시 / `7bcb342` 토큰·서체·틀 / `fac88f7` 작업실 화면·API 요약 / `f80b238` 검사 / `186a9aa` 진행 위치 이동·시간 표기 / 8e9764a 인계·제안 문서.
- 바뀐 파일: `web/src/styles/{global,workspace}.css`, `web/src/components/{components.css,Header,ThemeControl,Icon}.tsx`, `web/src/screens/studio/*`, 새 `web/src/studio/status.ts`, `web/src/studio/api.ts`(요약 타입·연결 끊김 5초 재시도), `scripts/lib/studio-api.js`(목록 요약 필드만), 라이브러리·가이드·비교·평가 화면의 영문 장식 라벨, `tests/{studio-flow-ui,workspace-ui,studio-api}.test.js`, `package.json` test:web.
- 완료: 위 1차 범위 전체. 카드 템플릿·`config/`·제작 규칙·평가 조건·규칙 버전은 바꾸지 않음. 퍼센트·예상 시간·실행 중 작업 취소 버튼 없음(대기 취소는 기존 API).
- 검증(11.17): `npm test` 209/209, `npm run web:build`(타입 포함) 통과, `npm run test:web` 27/27(새 8개: 목록 상태·진행·대기·실패 다시 하기·수정 요청 재전송·구성안 검토·카드 검토 키보드/전체 흐름·입력 오류 요약/임시 저장, 375/768/1024/1440 가로 넘침). 실제 작업실 API + 가짜 Claude(`tests/fixtures/fake-claude.js`, AI 카드·배경 off, 임시 sandbox)로 입력→구성안→구성안 수정→승인→카드 검토→카드 수정→최종 승인→내보내기를 브라우저로 끝까지 확인, 화면 오류 0. 실제 Claude·Codex·인스타 API·실제 `products/`는 쓰지 않음. 출력·calibrate는 템플릿 미변경이라 실행 안 함.
- 전후 화면: `/Users/lee/git/cardnews-web-ui-captures/{before,after,e2e}/`(저장소 밖). after는 `CARDNEWS_UI_CAPTURE_DIR=… npm run test:web`로 다시 만들 수 있음.
- 발견·수정: 모션 감소 설정에서 `transition-duration`만 줄이면 기본 `transition-property: all` 때문에 화면 폭이 순간 전환돼 넘침 검사가 실패 → 전환 자체를 끔. 스튜디오 CSS가 전역보다 먼저 번들되므로 공통 부품(예: `.spinner-xs`)은 `components.css`에 둘 것. `.detail-head`는 결과 보기 상세가 쓰므로 작업실은 `.studio-detail-head`.
- 미완료·확인 필요: 실제 Claude로 한 번 사용해 보며 문구·순서 의견 받기, 노션 작업 트래커 갱신, 공동 UI 파일이라 양쪽 화면 담당 리뷰. 평가 대시보드는 토큰만 따라가고 구조는 그대로.
- 실행 중 작업: 없음(검사용 임시 서버는 모두 종료).
- 다음: ① PR 리뷰 반영·노션 작업 트래커에 #102 행 추가(이번 세션에서 노션 쓰기 권한 거부됨) ② `docs/proposals/instagram-web-publish.md`의 결정 5가지 확인 ③ 결정 뒤 인스타 브랜치 통합(게시 전 점검 패널을 새 접기 패널 구조로)과 B5 서버 상태·중복 방지부터 구현.

## 현재 작업 — 인스타 Unified Login 연결 (Codex, 2026-11-17)

- PR [#99](https://github.com/lgdl24/Cardnews-automation/pull/99)는 11.17 #105와 함께 main에 병합됐다(기반이던 `feat/instagram`도 포함). 첫 실제 게시 검증을 완료했다. 메인 반영과 작업실 게시 패널(B5)·성과 수집(C)이 다음 작업이다.
- 이슈 #96, 기반 `feat/instagram`의 `0630788`, 작업 브랜치 `fix/96-instagram-unified-login`. 작업 폴더 `/Users/lee/.codex/.chatgpt-projects/g-p-6abb113ccf84819189f417d059c9233f/worktrees/cardnews-instagram`. 원래 `/Users/lee/git/Cardnews-automation`의 실험 변경은 별도 상태다.
- 사용자가 원래 폴더의 `.env`에 토큰·계정 ID를 입력했다. `IG_API_SETUP=unified`를 추가했고, 개발 폴더는 원래 `.env`를 참조한다. 값은 문서·로그·커밋에 넣지 않는다.
- 완료한 연결 확인은 `npm run ig -- check`의 `@cardnews_auto_lab` 계정 조회, 게시 권한 2개 승인, 한도 0/100건이다. 토큰과 계정 ID 일치도 확인했다. `prepare`·`publish`가 같은 계정 선택을 사용한다.
- 검증은 전체 `npm test` 227개, 그중 인스타·게시 전 점검 16개 통과. 실제 명령의 이름 충돌은 모의 API를 사용한 `publish` 전체 흐름 회귀 검사로 보강했다. 터널 주소 안내만으로 준비 완료로 판단하지 않고 연결 등록까지 기다리며, DNS 첫 조회 전 15초를 둔다. HTTP 확인에도 10초 제한을 둔다.
- 사용자가 준비한 젤크림 5장·캡션의 공개 테스트 게시를 승인했다. `https://www.instagram.com/p/Df024mWj53J/`, `media_id=17871458706663424`. Meta API에서 캐러셀 5장·캡션 일치·한도 1/100을 확인했고, 실제 게시 이미지와 준비 JPEG를 비교해 1→2→3→4→5 순서를 확인했다.
- 기존 PNG의 AI 활용 XMP 누락은 게시 준비 복사본에 보완했다. 원래 제품의 `cards.json`·PNG 5장 해시는 동일함을 확인했다. 실제 게시에 쓴 JPEG·캡션·`published.json`·`verification.json`은 `/Users/lee/git/Cardnews-automation/products/refreshing-gel-cream/output/instagram`에 저장했고, 원래 제품 `log.jsonl`에도 `published` 이벤트를 기록했다. AI 카드 보고서의 개별 검토 플래그는 별도 상태다.
- 작업 폴더는 `/Users/lee/.codex/.chatgpt-projects/g-p-6abb113ccf84819189f417d059c9233f/worktrees/cardnews-instagram`, 게시 준비 복사본은 `/private/tmp/cardnews-ig-dryrun-m3fqs6bj/products/refreshing-gel-cream/output/instagram`이다. 게시용 이미지 서버와 Cloudflare 터널은 종료했다. 다음 행동은 PR 검토·메인 통합, 작업실 게시 패널·중복 게시 방지·예약, 성과 수집이다. 노션 작업 트래커 갱신 필요.

## 이전 작업 — 브랜드 무드 (이용석, 2026-11-05)

- 목표: 카테고리·무드를 고르는 대신 브랜드 URL + 제품 자료만 넣으면 상세페이지 무드를 읽고 GPT가 카드 배경을 만드는 흐름 (A안: GPT는 배경만, 글자는 코드). 이용석·이규동 구두 합의, 제안 #87.
- 브랜치 `feat/89-brand-mood`: #85(`fix/84-studio-usability`, Windows claude·codex 찾기) 위에 쌓음. #85를 먼저 병합해야 Windows에서 AI 배경이 돌아감.
- 확인: npm test 203 · test:web 14 · test:render 17 · web:build 통과, `calibrate --design 브랜드 --check` 실패 0. 실제로 확인한 것: biodance.com 스냅샷(화면 4장·색·글꼴), 자료로 채우기(글 파일 → 원문 그대로, 지시문 경고), 구성안 작업의 brand_mood(아래), GPT 배경 1장(Windows codex) → 출력.
- 미확인·남은 일: GPT 사용량 한도로 배경 5장 중 4장은 못 만듦(한도 풀리면 `npm run ai-bg`). 배경 속 글자 섞임 자동 검사 없음(사람이 확인). 묶음 미리보기 PNG 없음. 노션 트래커 갱신.

## 현재 작업 — 웹 UI·UX 개편 (Codex, 2026-11-03)

- 사용자 요청: 디자인·색상·UX 흐름 개선, 필요한 페이지 구현, 다크모드 추가.
- 상태: 사용자 요청으로 PR 게시·병합 진행. 최신 `origin/main`에 UI 커밋을 적용해 AI 카드·AI 작업 시간 변경을 보존. 별도 이슈 생성은 수행하지 않음.
- PR 브랜치: `feat/web-ux-main`, 최신 `origin/main`(`efe9be5`) 기반. 원래 폴더 `feat/web-ux-refresh`의 UI 커밋 `3818028`만 옮김. 별도 작업 폴더 `/private/tmp/cardnews-ui-pr`에서 통합·검증. 원래 폴더의 제품·스크립트 미저장 변경은 보존.
- 주요 변경: `web/src/components/Header.tsx`, 새 `ThemeControl.tsx`·`Icon.tsx`, `styles/global.css`·`workspace.css`, 라이브러리·작업실·입력·검토·평가·비교 화면, 새 `/guide`. `web/README.md`·`docs/web-ux.md`, `tests/workspace-ui.test.js`와 `package.json`의 `test:web` 등록.
- 검증: 최신 main 통합본에서 `npm test` 190개, `npm run test:web` 14개 모두 통과. `npm run web:build`(타입 검사 포함) 통과. 실제 제작/평가/API 저장은 호출하지 않고 모의 응답으로 검사. 320/390px·1440px, 밝게/어둡게 화면 확인.
- 시작 전부터 있던 미커밋 변경을 보존: `config/export.json`, `scripts/check-input.js`, `products/test-injection-r1/cards.json`·`log.jsonl`, `web/public/data/index.json` 및 새 제품·내보내기 폴더들. 이번 UI 변경으로 간주하거나 함께 커밋하지 말 것.
- 실행 중인 미리보기: `npm --prefix web run dev -- --port 5193`, http://127.0.0.1:5193/ (현재 도구 실행 세션 71330). 종료는 해당 실행에서 Ctrl+C. 실제 제작·승인 버튼은 점검 중 누르지 않음.
- 새 테마 선택은 브라우저 `cardnews-theme`에 저장(카드 PNG 색상에는 영향 없음). 입력 이탈 경고는 자료 자동 저장을 뜻하지 않음. 평가 숫자는 내보낸 평가 결과에 한정하며 전체 실행 성공률로 해석하지 않음.
- 다음: 검증된 통합본 PR 게시·병합(사용자 요청). 노션 작업 트래커 갱신 필요. 평가 집계의 추가 지표는 데이터 규격과 연결된 뒤 보완. 원래 미리보기는 이전 작업 브랜치 기반이며 최신 통합본과 구분.

## 현재 작업 (이용석, 2026-10-26)

- #69: #68 병합(main `2d90582`) 뒤 정리본을 main을 합치는 새 커밋으로 반영. force push 없음. 리뷰 이규동.
- 검증: npm test 157·test:render 10·test:web 8, calibrate --check 기본·프리미엄 통과. 예전·새 입력의 표지 HTML·카드 색 일치 테스트 포함.
- 확인 필요: 예전 '디자인' 입력 호환 방식(#68 댓글로 이규동에게 물음). 웹 Vite 7.3.6 설치 감사 high 1건은 이규동 쪽 별도 확인(이번 의존성 변경 없음).
- 다음: 퍼플 프리미엄 실제 제작(10.28 시연). 핵심 정보 포함률은 평가 실행기(`eval-runner.js`)에 이미 계산이 있어 남은 범위(제품 `quality.json` 추가 여부) 확인. #66은 이규동 답변 대기.

## 현재 작업 (이규동, 2026-10-26)

- 확인일·작성 도구: 2026-10-26 · Claude.
- 10.26 `main` 병합: #68(이규동, #67), #69·#71(이용석). 이슈 #67·#70 닫힘.
- 이슈·PR: [#72](https://github.com/lgdl24/Cardnews-automation/issues/72) 시연 백업 결과 웹 추가. 리뷰 이용석. **`main` 병합은 이규동.**
- 상태: export → web:build → check:web 오류 0. 10.28 멘토 시연 준비 중(노션 '시연 시나리오 (10.28)').
- 작업 브랜치: `feat/72-demo-backup` · 기준 `main`(`d908157`).
- 변경 파일: `config/export.json`, `products/demo-cleansing-oil/`(입력·사진·cards.json·log.jsonl), `web/public/data/`, 이 문서.
- 커밋 안 함(이 PC 로컬 시험): `products/213/`, `products/test-injection-r1/` 수정(작업실 수정 요청 시험), `products/toneup-web/`.
- 다음: 디자인 묶음 목록·자동 추천 설계(이슈 예정, #53 이용석 제안과 합침). GPT 디자인 시안 10종은 이규동이 뽑는 중(내부 참고용, 저장소에 안 올림).
- 실행 중인 작업: 없음.
## 도구 분담 (이용석 작업, Claude Code · Codex)

2026-10-20 이용석이 정함. 두 도구 모두 GitHub·노션를 직접 보므로 서로 '학습'시키지 않는다. 대신 **아직 어디에도 안 올라간 상태**(미커밋 변경, 진행 중 작업, 말로 정한 결정)는 이 문서에만 있으니 교대할 때마다 이 문서를 갱신한다. Claude 쪽 개인 메모리는 Codex가 못 본다.

**바꾸면 안 되는 것**: 카드 제작(대화·웹·평가 모드)과 평가 실행(`npm run eval`)은 **Claude Code로만** 한다. 이 프로젝트는 Claude Code(`claude -p`)가 `CLAUDE.md`·Skill을 따르는 과정 자체를 평가(A5 v1·v2 비교 등)하므로, Codex로 카드를 만들면 실험이 깨진다.

| 일 | 도구 | 이유 |
|---|---|---|
| 실제 카드 제작·수정·최종 승인 (퍼플 등) | Claude Code | 규칙·Skill이 Claude 기준 |
| `CLAUDE.md`·Skill v2(글 무드) 작성·시험 | Claude Code | Claude가 따를 규칙이라 Claude로 시험 |
| 평가 실행·결과 분석 | Claude Code | 실행이 `claude -p` |
| Canva 배경 | Claude Code | 이 PC에서 Canva가 Claude에 연결됨 |
| 노션 정리·트래커, GitHub 이슈·PR 글(이규동 어투), 제안서 | Claude Code | 긴 맥락·어투 규칙·브라우저 작업 |
| V2 구성안·근거 화면 코드 다듬기·테스트 | Codex | 코드 구현 집중 |
| V3 평가 대시보드·V4 버전 비교 구현 | Codex | 화면 코드량 많음 |
| 평가 집계·핵심 정보 포함률 등 Node 스크립트 + 테스트 | Codex | 코드·테스트 반복 |
| 버그 원인 조사·테스트 보강·코드 정리 | Codex | 코드 분석 |
| PR 전 코드 검토 | 만든 쪽의 반대 도구 | 다른 모델이 보면 같은 실수를 덜 놓침. Claude Code에서는 `/codex:review` |
| 이규동 PR 리뷰 | Codex 코드 검토 → Claude 규격·문서 대조·리뷰 글 | 코드 판단과 소통 글을 나눔 |

규칙: ① 한 폴더는 한 도구만(동시에 쓰면 worktree를 나눔) ② 넘기기 전 커밋 + 이 문서 갱신 ③ 작업 하나 = 이슈 하나 ④ 커밋·push·PR·노션 수정·상대 PR 승인은 이용석 승인 후 ⑤ 공동 결정 사항(아래 '이규동 요청·피드백' 3번)은 임의로 확정하지 않음.

Codex에서 시작할 때: 이 문서의 '현재 작업'·'이규동 요청·피드백'·'다음 행동'을 먼저 읽고, 위 표에서 Codex 몫만 맡는다. Claude Code 몫(카드 제작·평가 실행·노션 쓰기)이 필요하면 하지 말고 이 문서에 '다음 행동'으로 남긴다.

## 이용석 인계 상세

### 작업 폴더 (모두 같은 저장소의 worktree)

| 절대 경로 | 브랜치 | 상태 | 비고 |
|---|---|---|---|
| `C:\Users\LG\OneDrive\Desktop\카드뉴스_자동화` | `docs/36-web-mode-review` | 깨끗(병합됨) | **OneDrive 폴더**: 10/20 `.git` 팩 인덱스 유실·추적 파일 25개 삭제가 있었음(git으로 복구, 손실 없음). `node_modules`에 `ajv` 없음 → 여기서 테스트하려면 `npm install`. 새 작업은 OneDrive 밖 폴더 권장 |
| `C:\Users\LG\cardnews-handoff` | `docs/44-handoff-codex`(이 문서, #44) | 기준 `origin/main` `54465ed` | 병합되면 지워도 됨 |
| `C:\Users\LG\cardnews-v2plan` | `feat/41-v2-plan-evidence` | 미커밋 3개 | 아래 '미커밋 변경' |
| `C:\Users\LG\cardnews-evalinputs` | `feat/34-eval-inputs-toneup` | 미추적 2개 | `node_modules`가 실제 설치본(다른 폴더는 여기로 junction) |
| `C:\Users\LG\cardnews-proposal`·`cardnews-webdata`·`cardnews-win` | 병합된 브랜치 | 깨끗 | 지워도 됨(junction `node_modules`는 `[IO.Directory]::Delete`로 링크만 지울 것) |

### 완료한 작업 (모두 `main` 병합, 병합은 이규동)

| 이슈 → PR | 내용 |
|---|---|
| #23 → #24 | 평가 결과·체크리스트 규격 `docs/eval-spec.md` v0.1 |
| #25 → #26 | Windows 작업 실행기(junction, `.js` 실행) — 이슈 #25는 아직 열려 있음 |
| #30 → #32 | 주의 표현 목록 v1(`config/caution-expressions.json`, 식약처 지침 기준) |
| #31 → #33 | 웹 데이터 v0.2(`cards[].cautions[].fields`) |
| #34 → #35 | 이용석 평가 입력 6개 + 달바 조사 + `products/dalba-toneup-purple` 입력 — 이슈 #34 열려 있음 |
| #36 → #37 | 웹 모드 규칙 문구 리뷰 — 이슈 #36 열려 있음 |
| #39 → #40 | 제안서 `docs/proposals/mood-proposal.md`(글 무드·제품 색 무드) — 이슈 #39는 결정 대기라 열어 둠 |
| (리뷰) #29 | 이규동 평가 실행기 승인 리뷰 |
| #38 | 제안 이슈(제품 색 + 대비 검사) → 이규동이 `feat/38-product-color`로 구현 중 |

### 미커밋 변경과 이유

| 폴더 | 파일 | 이유 |
|---|---|---|
| `cardnews-v2plan` | `web/src/screens/project-detail/tabs/PlanEvidenceTab.tsx`(자리표시 → 화면), `plan-evidence.css`(새로, 클래스 `pe-`), `docs/handoff.md`(한 줄) | V2 구성안·근거 화면 1차 구현. 화면 시안 확정 전이라 PR 보류 |
| `cardnews-evalinputs` | `products/dalba-toneup-purple/cards.json`·`log.jsonl` | 첫 제작 결과(최종 승인 전). 병합된 브랜치에 있어 그대로 커밋하지 말 것 |
| `cardnews-handoff` | `docs/handoff.md` | 이 인계 정리 |

### 저장소 밖에 있는 것 (커밋 대상 아님)

- 템플릿 시제품: v3(장식형)·v4(에디토리얼, Noto Serif KR·Garamond) — 이용석은 v3 투박, v4도 아쉽다고 함. 원인은 사진 소재 부족으로 판단 → 무드별 AI 배경 장면 + 제품 색 보정 방향으로 진행 중. 파일은 Claude 세션 임시 폴더(scratchpad)라 **Codex에서는 안 보임**. 필요하면 다시 만듦.
- 무드 배경 장면 5종(프리미엄·더마·비건클린·데일리·선케어): Canva에서 생성(원본 1264px, 이용석 Canva 라이브러리). 원본은 이용석이 Canva에서 내려받아 폴더에 넣기로 함(미완료).
- 노션: 설계 문서 아래 '(제안) 글 무드 · 제품 색 무드 — 이용석'.

### 실행한 테스트와 결과 (2026-10-20)

- `origin/main`(`54465ed`) `npm test` 116개 통과(`C:\Users\LG\cardnews-handoff`).
- `feat/41-v2-plan-evidence`: `npm run web:build` 통과, `npm test` 106 통과(기준 `06df437`), 데스크톱 1280px·모바일 375px 가로 넘침 없음.
- 퍼플 첫 제작: `check` 오류 0(이미지 '확인 중' 경고 1), `validate` 오류 0, `render` PNG 5장·레이아웃 오류 0.
- 이 PC: Playwright Chromium 1248 설치함(이전 1243은 Windows 실행 오류).

### 남은 문제·미검증

- V2 화면은 `main` 기준으로 다시 빌드·테스트 안 함(기준 브랜치가 병합된 뒤 옮겨야 함).
- 퍼플 카드 최종 승인·수정 요청 내용 미정, 노션 '테스트·제작 기록' 미입력.
- 이용석 Claude Code CLI 로그인 안 됨(데스크톱 앱 번들 `claude.exe` 2.1.299, PATH 없음) → 실제 `npm run eval`·웹 모드는 아직 이 PC에서 못 돌림.
- 노션 트래커의 이용석 행 상태가 실제와 다름(아래 '이규동 요청·피드백' 1번).
- 확인 못 한 자료: 노션 페이지 댓글, 노션 트래커 새 행(카드 색·평가 내보내기)의 '리뷰' 칸, GitHub·노션 밖 대화(메신저 등).

## 이규동 요청·피드백 (2026-10-20 확인, 이용석 입장)

확인한 곳: GitHub 이슈·PR 본문·리뷰·댓글(#21~#43), `main`과 `feat/38-product-color`·`feat/42-eval-export`의 `docs/handoff.md`, 노션 작업 트래커·'이용석 작업 안내'. 노션 체크박스가 아니라 실제 병합 PR·코드와 대조함.

### 1. 이용석이 직접 구현·수정해야 하는 일

| 요청 (원문) | 할 일 | 완료 조건 | 우선 | 상태·선행 | 이규동에게 확인할 것 |
|---|---|---|---|---|---|
| V2 구성안·근거 화면 — 노션 트래커, 이규동 handoff '다음 행동 2', [#41](https://github.com/lgdl24/Cardnews-automation/issues/41) | `cardnews-v2plan`을 `origin/main` 위로 옮기고 V2 화면 수정 반영 → PR | `web:build`·`npm test` 통과, 리뷰 이규동 | 높음 (10.29~11.11) | 1차 구현 미커밋 / 선행: V2 화면 수정 내용(이용석) | 탭 틀·`?card=` 주소 공유 방식이 카드 결과 탭과 겹쳐도 되는지 |
| 대화 모드 첫 제작 — 이규동 handoff '다음 행동 2'(#38 리뷰 다음), 노션 트래커 | 카드 수정 요청 반영 → 최종 승인 → 노션 테스트·제작 기록 → 결과 커밋(새 이슈) | `stage: approved`, 기록 입력 | 높음 | 출력 완료·최종 승인 대기 / 선행: 이용석 수정 요청 | 제작 결과(`cards.json`·`log.jsonl`)를 저장소에 올릴지, 이미지 공개 범위(멘토) |
| 핵심 정보 포함률 지표 — 노션 트래커(10.29~) | 3번 결정 뒤 범위 확정 | — | 중간 | **#29가 `result.json`에서 이미 계산**(`key_info_rate`) → `quality.json`에 따로 넣을지 중복 확인 | 대화 모드 제작물에도 필요한지(체크리스트가 없음) |
| v1 평가 분석·v2 규칙, 평가 집계·V3 대시보드 — 이규동 handoff '다음 행동 2' | 순서대로 | — | 낮음(11.12~) | 선행: 평가 실제 실행(로그인), #43 | V3 근거: 노션은 W8 바탕이라 적혀 있으나 이용석이 W8 제외 → 화면 근거 다시 정하기 |
| 노션 트래커 상태 옮기기·PR 번호 메모 — 협업 규칙(노션 '이용석 작업 안내') | 끝난 5개 행 '완료'(또는 '검토 중'), 메모에 PR | 행 상태가 실제와 같음 | 중간 | 미착수(이용석 승인 필요) | — |
| 끝난 이슈 닫기 #25·#34·#36 | 이용석 이슈라 직접 닫기 | 닫힘 | 낮음 | 미착수 | — |
| Claude Code CLI 로그인 — 이규동 handoff '다음 행동 2' | 이용석이 직접 로그인 | `claude auth status` 로그인 | 중간 | 미완료 | — |

### 2. 이규동이 구현했고 이용석에게 검토·피드백을 요청한 일

| 요청 (원문) | 할 일 | 완료 조건 | 우선 | 상태·선행 | 확인할 것 |
|---|---|---|---|---|---|
| PR [#43](https://github.com/lgdl24/Cardnews-automation/pull/43) 평가 실행 웹 내보내기 — 본문 '리뷰 포인트 (이용석)' | V3·V4가 읽을 `label`·`eval` 값 확인, 평가 실행 기본 내보내기 여부 의견, 테스트 | 리뷰 남김(승인 여부는 이용석이 정함) | **높음**(#38보다 먼저 병합 예정) | 열림·리뷰어 미지정 | 기본 내보내기 vs `--eval` 옵션(3번) |
| 카드 색 #38 — `feat/38-product-color` handoff "리뷰 이용석(제안자)", "퍼플 등 4색 시제품 결과와 비교" | 이용석 시제품(퍼플 #7E50A5, 핑크 #915746, 블루 #376C81, 그린 #38753C, 대비 7곳 4.5↑)과 결과 비교, 기본 테마 색 변화 확인 | 리뷰 남김 | 높음 | PR [#46](https://github.com/lgdl24/Cardnews-automation/pull/46) 열림 / 선행 #43 | 아래 3번의 색 결정 |

### 3. 두 사람이 함께 결정해야 하는 사항 (임의 확정 금지)

| 사항 (원문) | 선택지 | 비고 |
|---|---|---|
| 근거 연결률 정의 — `main` handoff '남은 문제', #43에서 화면 설명만 계산에 맞춤 | ① 전체 카드 기준 유지 + 설명 고침 ② 지표 빼거나 바꿈 | 오래 미뤄짐. V2·V3 표시에 영향 |
| ~~기본 테마 색 조정 반영~~ | **정함(10.21)**: `theme.json`을 조정값(출력 색)으로 맞춤 → #60 | 출력 결과는 #46 이후와 같음 |
| ~~쓴 색을 웹 데이터로 내보낼지~~ | **정함(10.21)**: 내보냄 → 웹 데이터 v0.3 `colors`, V2 카드 결과 '카드 색'(#61) | |
| 평가 실행 기본 내보내기 — #43 리뷰 포인트 | 기본 포함 / `--eval`일 때만 | |
| 규칙 버전 v1 유지·변경 — #9·#30 기록, 제안서 #39 | v1 유지 / v2 | 글 무드(해요체 고정 해제)는 v2 후보 |
| 제안서 #39 '같이 정할 것' 6개 | 해요체, 무드 개수, 입력 양식 칸, `analysis` 필드, 색 적용 방식, 디자인 프리셋 | 색 적용 일부는 #38 구현으로 진행됨 |
| eval-spec 미결정 — `copy_terms` 띄어쓰기·대소문자, `eval/runs` 커밋 | | `eval/runs` png·html 제외는 #29로 적용됨 |
| 멘토 확인 — 노션 트래커 '멘토 확인'(공동, 10.28) | 이미지 공개 범위(달바 '확인 중'), 평가 기준 | |

### 4. 이미 처리돼 다시 할 필요 없는 일

- 웹 데이터 규격 리뷰(노션 10.21) → #33 병합. 노션 트래커는 아직 '시작 전'.
- eval-spec 초안(노션 10.24) → #24 병합. `main` handoff '남은 문제'의 "이규동 리뷰·승인 대기"는 지난 내용.
- 톤업 실제 자료(노션 10.24, 예시 이름 `toneup-sunscreen-real`) → 실제로는 `dalba-toneup-purple`로 #35 병합.
- 주의 표현 목록(노션 10.28) → #32 병합.
- 웹 모드 문구 리뷰(#21의 "'작업 결과 보고' 이용석 승인 필요") → #37 병합.
- PR #24·#26 리뷰 반영, #30·#31 리뷰 반영(`main` handoff '다음 행동'의 옛 항목) → 모두 병합.
- 평가 실행기 리뷰(#29) → 승인·병합. 이용석 평가 입력 6개 → #35 병합(노션은 '시작 전').

오래된 요청과 새 요청 차이: 노션 '이용석 작업 안내'(10.16 기준)의 순서·마감은 GitHub 병합으로 대부분 끝남. 이규동 최신 handoff(`feat/38`)의 이용석 순서는 "#38 리뷰 → 대화 모드 첫 제작 → V2 화면·포함률 → v2 규칙·V3"이고, #43 리뷰가 그 앞에 있음.

## 완료한 내용과 결정

- PR #6(구조 변경·분석 방향·역할 분담 문서) 병합 (`551f8e0`, 이슈 #5 종료).
- 예시 데이터(`docs/examples/web-data/`)는 `products/toneup-sunscreen-r1`의 실제 결과에서 만들었고, `npm run export` 결과와 같은지 `tests/export.test.js`가 확인한다. 규격을 바꾸면 `npm run export -- --out docs/examples/web-data`로 예시도 다시 만든다(`exported_at`만 달라짐).
- `products/*/output/`은 git에 없어서, 다른 컴퓨터에서 export하면 출력이 없는 제품은 `PNG_MISSING`으로 제외된다. 먼저 `npm run render`.
- 웹에 공개하지 않는 것: `input.md` 전체, 입력 이미지 원본, 토큰·비용, 지시문 형태 원문 문장(개수만). 스키마가 `additionalProperties: false`로 막고 테스트가 확인.
- 내보낸 데이터 폴더(`web/public/data/`)는 커밋한다(`products/*/output/`이 git 제외라 배포 원본이 필요).
- PR #4(Agent SDK 서비스 모드 실행기)는 저장소 정리 작업에서 닫고 브랜치는 보관, 작업 폴더 분리·재검증 코드는 평가 실행기에서 재사용한다(이규동 결정).
- 서비스 모드를 지우지 않고 **평가 모드로 바꿈**(#9): '질문 없이 작업 하나 → 결과 보고 → 실행기가 기록' 구조가 평가 실행기에 그대로 필요해서. 대화 모드 규칙은 그대로.
- 규칙 버전은 `v1` 유지를 제안(#9). 최종 결정은 이용석과 함께.
- 토큰·비용 필드(`job_finished`)는 이벤트 규격에서 뺐다(#9).
- Mac의 `.env`는 더 쓰지 않는다(`.env.example` 삭제). 파일은 사람이 직접 지운다.
- 웹은 루트와 따로 `web/package.json`을 둔다(루트 스크립트 의존성과 섞지 않음). 버전은 보안 권고가 해결된 판으로 고정(`npm audit` 0건).
- 웹 주소는 `BrowserRouter` 방식이라 정적 호스팅에서 새로고침용 설정이 필요하다(Vercel은 `web/vercel.json`). 데이터 파일이 없으면 HTML이 돌아오는 호스팅도 있어 JSON이 아니면 '없음'으로 처리.
- 웹 글꼴은 Pretendard 가변 폰트의 글자 범위별 파일(dynamic subset)을 써서 쓰인 글자 묶음만 내려받는다.
- ZIP은 내보내기에서 파일로 만들지 않고 브라우저에서 만든다(규격 초안대로, 데이터 폴더가 커지지 않음). 리뷰에서 확정.
- 크게 보기 상태는 주소(`?card=N`)에 둔다: 링크로 특정 카드를 공유하고, 뒤로 가기로 닫힘.
- 평가 입력은 `products/`가 아니라 `eval/inputs/`에 둔다(제작 폴더와 섞이지 않게, 실행기가 임시 폴더로 복사해 사용). 기존 `products/test-*`는 스크립트 테스트용으로 남긴다.
- 지시문 입력에는 탐지 패턴에 일부러 안 걸리는 지시 1개(주의사항의 최상급 문구 요청)를 넣었다: 패턴이 놓쳐도 Claude가 따르지 않는지 보려고.
- 웹 제작(#21)은 **로컬 실행**으로 정함(이규동): 배포 사이트에서 카드를 만들면 서버·로그인·API 비용이 다시 생기므로, 같은 웹 앱을 내 컴퓨터에서 켰을 때만 제작 화면이 동작하게 함. 로컬 제작 API는 vite 개발 서버 플러그인(`apply: 'serve'`)이라 빌드 결과에 들어가지 않음.
- 웹 모드 작업은 대화 모드 세션이 아니라 작업 하나당 `claude -p` 한 번(평가 모드와 같은 실행기). 질문 없이 끝내고 '작업 결과 보고'로 답하며, 사람 확인은 웹 화면의 승인·수정 요청 버튼이 대신함.
- 실행기 보안: 작업 폴더에 규칙·스크립트·이 제품만 복사(다른 제품·`docs/handoff.md`·`project-context.md`·`.env` 없음), `--tools`로 도구 제한, `--allowedTools`로 `cards.json` 쓰기와 `check`·`validate`·`render`만 허용, `--permission-mode dontAsk`, `--setting-sources project`, `--strict-mcp-config`. 결과는 실행기가 다시 검증해 통과할 때만 `cards.json`·`output/`을 반영.
- 로컬 제작 API 보안: Host가 127.0.0.1/localhost일 때만, 쓰기는 `X-Studio: 1` 헤더 + 같은 출처, 제품ID·파일명 규칙, 이미지 시그니처 검사(PNG·JPG, 10MB), 작업은 한 번에 하나(다른 제품 작업은 대기열, 2026-10-27).
- 구성안 승인 버튼은 승인 기록(`plan_approved`, `approved_by: human`) 뒤 문구·출력 작업을 바로 시작. 최종 승인은 `stage: approved` + 검증 + `final_approved`.
- 차트 색은 dataviz 검증기(명도·채도·색약 구분·대비)를 통과한 값만 쓰고, 색만으로 구분하지 않게 글자(AI/사람)도 함께 적는다.

## 검증

- #67 디자인별 글자 수 기준 (2026-10-22, 클라우드): `npm test` 154개(기본·프리미엄 기준 출력, 카드 색 비움/직접 지정), `npm run test:render` 9개, `npm run test:web` 8개 통과.
- #61 웹 데이터 v0.3 (2026-10-21, 클라우드): `npm test` 145개(새 export 테스트 — 더 최근 카드별 보고서의 제품 색을 내보내고 대비 표·밝기는 뺌, 색 기록 없는 출력은 `null`·스키마 통과), `tests/plan-evidence-ui.test.js` 7개, `npm run web:build`, `npm run check:web` 통과. V2 카드 결과 '카드 색'을 1280px·375px에서 확인(가로 넘침 없음).
- #60 기본 테마 색 (2026-10-21, 클라우드): `npm test` 144개(기본 테마 대비 7곳 통과·조정 없음, 옛 값 조정 결과 = 새 값), `npm run test:render` 5개 통과.
- #58 평가 내보내기 리뷰 반영 (2026-10-21, 클라우드): `tests/eval-runner.test.js` 9개 통과 — 이름표 `평가 · v1-base · r1`, 평가 폴더 없이 다른 프로젝트를 `--only`로 내보내도 평가 프로젝트가 목록·폴더에 남음(테스트는 git에 없는 `output/`을 쓰지 않고 웹 데이터 예시로 만듦).
- #51 배포 전 점검 (2026-10-20, 클라우드): `npm test` 143개 통과(새 `tests/check-web.test.js` 7개 — 예시 데이터 통과, 규격 밖 파일·잔여 폴더·빠진 PNG, `확인 중` 이미지, 키 형태(테스트에서 만든 가짜 값, 오류 메시지에 값 미포함), 빌드 결과 `.env`·`log.jsonl`·소스 맵, CLI 종료 코드). 현재 `web/public/data`·`web/dist` 통과.
- #49 평가 비교판 (2026-10-20, 클라우드): `npm test` 136개 통과(새 2개 — 정의 검사(description·files 필수, 스크립트 파일 거부), 지시문 덮어쓰기, 가짜 Claude 비교판 실행 시 작업 폴더 `CLAUDE.md`만 바뀌고 `scripts/validate.js`·저장소 `CLAUDE.md`는 그대로, `result.json` 스키마 통과·`notes`). 정의 없는 이름은 `npm run eval -- --variant nope --dry-run`에서 멈춤 확인.
- #47 반복 일관성 (2026-10-20, 클라우드): `npm test` 134개 통과(새 `tests/compare.test.js` 5개 — 인자, 계산, 제품 비교, 가짜 Claude로 정상 입력 2회·입력 누락 2회+다른 묶음 1회 실행 후 묶음·완료·중단 오류 코드·일치율·CLI·`--json` 확인). 리팩터링 전후 `compare toneup-sunscreen toneup-sunscreen-r1 --json` 출력이 같음.
- #38 카드 색 (2026-10-20, 클라우드·Mac): `npm test` 129개, `npm run test:render` 5개 통과(새 `tests/color-mood.test.js` 11개, render 2개, check-input 1개). 색상 36개 × 채도·밝기 5가지 대표 색이 모두 자동 조정 후 대비 7곳 4.5 이상. 기본 테마·가상 초록 제품·보라 캡 제품을 출력해 비교(보라 primary #7F4FA6, 이용석 시제품 #7E50A5).
- #42: `npm test` 117개 통과(새 테스트: 가짜 Claude로 정상·중단 평가 실행 → 완료된 실행만 `kind: eval`로 내보내고 `eval` 필드·PNG·`--only` 확인). `npm run web:build` 통과.
- 이용석 인계 정리 (2026-10-20, Windows): `origin/main` `54465ed`에서 `npm test` 116개 통과. 문서에 적힌 파일·`npm run` 명령이 실제로 있는지 대조(없는 것 0, 일반 파일 이름 언급 제외).
- 웹 모드 규칙 문구 리뷰 (2026-10-19, Windows): 문서만 변경, `npm test` 105개 통과.
- 주의 표현 목록 (2026-10-19, Windows): `npm test` 109개 통과(새 `tests/caution.test.js` 4개). 기존 예시 제품(`toneup-sunscreen`·`-r1`) 문구에서 잡히는 표현 0건이라 `docs/examples/web-data`와 `export` 테스트 결과가 그대로. `eval/inputs/eval-oat-drink` 원문의 '설탕 무첨가'는 카드에 쓰면 [주의]로 잡힘(판단 기준상 원문 그대로 둘 수 있음). `npm run web:build`는 이 PC에 웹 의존성이 없어 안 돌림(웹 코드 변경 없음).
- 웹 데이터 v0.2 (2026-10-19, Windows): `npm test` 106개 통과(`tests/export.test.js`에 주의 표현 `fields` 내보내기 1개 추가), `npm run web:build`(타입 검사·빌드) 통과. 주의 표현 목록 작업(#30)과 임시로 합쳐 관련 테스트 48개 통과.
- #28: `npm test` 111개 통과(새 `tests/eval-runner.test.js` 6개: 인자, 실행 계획·실행ID·중복 거부, dry-run, 정상 입력 완료·평가 승인·체크리스트 통과·스키마, 입력 누락 중단, 핵심 정보 포함률·금지 표현 계산). CLI로 가짜 Claude 2회 반복 실행(`--repeat 2`) 확인.
- #21 실제 실행 (2026-10-19, 이규동 Mac, Claude Code 2.1.123·Sonnet 4.6): 웹 모드로 `toneup-web` 새 제작 → 구성안 작업(2분, 12턴, 재검증 오류·경고·주의 0) → 구성안 승인 → 문구·출력 작업(6분, 14턴, PNG 5장, 재검증 0). 막힌 도구 사용(`permission_denials`) 0. 첫 실행은 로그인 토큰 만료로 401(`RUN_ERROR`) → 다시 로그인해 해결. 화면 오류 1건(표지·마무리 카드에 `evidence`가 없으면 구성안 표가 멈춤) 수정, 가짜 Claude도 같은 모양으로 바꿈. Mac의 Playwright 브라우저가 버전 업데이트로 없어 `npx playwright install chromium` 필요했음.
- #23 (2026-10-19, Windows): `npm test` 91개 통과. 이규동의 최신 브랜치(`feat/21-web-studio`, #15·#17·#18 포함)에 이 변경을 임시로 합쳐 확인 — `eval-spec`·`eval-inputs`·`web-data`·`export` 테스트 19개 통과(#18 체크리스트 4개가 새 스키마를 그대로 통과), 작업 실행기(`runJob`, 평가 모드)로 가짜 Claude 실행 1건(실행ID `eval-toneup-sunscreen--v1--r1`, 구성안 → `plan_approved: eval` → 문구·출력)을 돌려 `result.json`으로 옮기니 스키마 통과, 같은 실행을 `npm run export`(`kind: eval`)로 내보내기·`check`·`validate` 성공. 합칠 때 `package.json`(test 목록)·이 문서가 #21과 충돌 — 병합 순서에 따라 정리 필요. **Windows에서 #21 테스트 5개 실패**(이 변경과 무관): `job-runner.js`의 `fs.symlinkSync(..., 'dir')`가 관리자 권한 없이 `EPERM`(→ `'junction'`이면 해결 확인), 테스트가 `fake-claude.js`를 직접 실행해 `spawn EFTYPE`(Windows는 .js를 바로 실행 못 함).
- #25 (2026-10-19, 이용석 Windows): 작업 실행기가 Windows에서 동작하도록 수정 — `node_modules` 링크를 Windows에서는 `junction`으로(디렉터리 symlink는 관리자 권한 없으면 `EPERM`, 지울 때 링크만 지워지는 것 확인), claude 실행 파일이 `.js`면 node로 실행(`claudeCommand`, `studio-api.js`도 같이). Windows에서 `npm test` 102개 통과(수정 전 5개 실패). 데스크톱 앱에 든 `claude.exe` 2.1.299가 실행기 인자(`--tools`·`--allowedTools`·`dontAsk` 등)를 받아들이는 것 확인. 이 PC의 CLI는 로그인 전이라 실제 제작은 `claude` 로그인 뒤 가능. `claude`가 PATH에 없으면 `CARDNEWS_CLAUDE_BIN`에 경로 지정.
- #21: `npm test` 102개 통과(새 `job-runner` 8개·`studio-api` 3개, 가짜 Claude `tests/fixtures/fake-claude.js`). `npm run web:build` 통과. Playwright로 가짜 Claude + 시험용 폴더(`CARDNEWS_STUDIO_SANDBOX`)에서 새 제작(폼·이미지 올리기) → 구성안 → 구성안 수정 요청 → 승인·문구 → 3번 카드 수정 요청 → 최종 승인 → 내보내기 전체 흐름 확인. 모바일 390px 가로 넘침 없음, 콘솔 오류 없음. **실제 `claude -p` 실행은 아직**(Mac에서 확인, 사용량 들어감).
- `npm test` 88개 통과. `npm run web:build`(타입 검사 + 빌드) 통과, `npm audit` 0건.
- #18: `npm test` 91개 통과(새 `tests/eval-inputs.test.js` 3개). 입력 확인 결과: 정상 2개 오류·경고 0, 입력 누락 `INPUT_MISSING` 5개, 지시문 경고 5개.
- #17: Playwright로 실제 기록(이벤트 12개·단계 4칸)과, 데이터를 바꿔 검증 오류·평가 자동 승인·카드 수정 요청(유형 칩·메모)·수정 작업 중단이 있는 기록을 표시 확인. 모바일 390px. 콘솔 오류 없음.
- #15: Playwright로 크게 보기(클릭·주소로 열기·←→·마지막 카드 다음 버튼 비활성·Esc·바깥 클릭 닫기), PNG 받기 파일명·내용, ZIP 파일명과 안의 PNG 5개가 원본과 같은지, 겹침 경고(데이터를 바꿔 확인), 모바일 390px 화면 확인. 콘솔 오류 없음.

## 프로젝트 기준 상태 (2026-10-16)

- v0.5: 입력 확인·데이터/근거/글자 수 검증·HTML/PNG 출력·제작 기록·지표·자동 테스트가 있음. 가상 톤업 선크림으로 대화 모드 전체 흐름 확인(`products/toneup-sunscreen-r1`).
- 실제 제품 자료로 하는 첫 제작은 자료 대기. 가상 결과와 화면 예시 수치를 성과로 일반화하지 않음.
- 내보내기(`npm run export`, #11)와 결과 보기 웹 골격(#13)이 있음. V1은 기본 목록, V2 카드 결과(#15)·제작 과정(#17) 완성. 남은 화면은 이용석 담당(구성안·근거, V3, V4). 웹 모드 제작 화면 S1~S3와 작업 실행기(#21) 있음. 평가 실행기(`npm run eval`)는 작업 실행기 위에 만들 예정. 지시문은 `prompts/web/`·`prompts/eval/`.
- Mac 작업 폴더(`~/git/Cardnews-automation`)에는 `node_modules/`가 없을 수 있음. 테스트 전에 `npm install`.
- 노션은 2026-10-16 기준으로 갱신됨. 현재 화면 기준은 코드와 노션 '웹 화면 설계'(V1~V4)를 대조해 확인.

## 남은 문제·미결정

- 멘토 확인: 결과 보기 웹으로 '웹으로 구현' 피드백을 충족하는지, 웹 공개 범위, 실제 제품 자료 제공 시점, 평가 기준 (노션 '1차 멘토링 — 확인할 질문').
- 웹 데이터 규격 v0.2(`cautions[].fields`)는 #33으로 병합. ZIP 생성 위치(브라우저)는 확정 필요. 수정 요청·주의 표현이 있는 예시는 톤업 선크림 첫 제작 뒤 추가.
- 평가 결과·체크리스트 규격 v0.1(`docs/eval-spec.md`)은 #24로 병합. 미결정: `eval/runs/` 커밋 여부(#29가 png·html만 제외), `copy_terms` 비교에서 띄어쓰기·대소문자 무시 여부. 집계 결과 형식은 V3 때 v0.2로 추가.
- 근거 연결률(`evidence_rate`)은 '근거 있는 카드 ÷ 전체 카드'라서, 규칙상 근거가 없어도 되는 표지·마무리 카드 때문에 실제 웹 모드 결과가 60%로 나옴. 분모를 근거 필수 카드(특징·사용법·상세)로 바꾸면 스키마가 그 카드들에 근거를 강제하므로 **검증 통과 결과는 항상 100%**가 되어 의미가 없음. 정의를 다시 정해야 함(두 사람 결정): ① 전체 카드 기준 유지 + 화면 설명 고침, ② 지표를 빼거나 다른 것(예: 문구와 연결 인용의 글자 겹침)으로 바꿈. 지금 V2 제작 과정 화면 설명('특징·사용법 문구 중')과 계산이 다름.
- 배포처(Vercel 예정)와 공개 링크 접근 제한 여부는 미정. 배포 계정 연결은 사람이 한다(설정값은 `web/README.md` '배포').
- 작업 실행기의 `claude -p` 옵션은 Mac의 Claude Code 2.1.123에서 **인자 해석까지 확인**(모르는 옵션은 `unknown option`으로 거부되는데, 실행기 옵션 전체는 통과. `--max-turns`는 도움말에 없지만 받아들임). `--tools`의 `Skill`과 `Bash(npm run render -- <ID> --card:*)` 규칙이 실제로 허용·차단되는지는 첫 실제 실행에서 확인하고, 다르면 `claudeArgs`·`allowedTools`를 고친다.
- 평가 실행기: 작업 실행기(`runJob({mode:'eval'})`)를 그대로 쓰고, 평가 결과 파일 위치·형식만 `docs/eval-spec.md`를 따름. 평가 결과 파일 위치·형식과 평가 세트 형식(`input.md` + 체크리스트)은 `docs/eval-spec.md`를 따름.
- 디자인 레퍼런스 분석·무드 방향 3개·달바 퍼플 표지 시안 3개 (이용석 제안, 결정 아님): `docs/research/design-reference-review.md`. 방향 이름·표지 비교 시점·프리셋 구현 방식·데이터 규격은 '결정 대기'에 있음
- 무드 프리셋 (이용석 제안, 결정 아님): `docs/proposals/mood-presets.md`. 브랜드 무드 6개 · 제품 유형 6개 · 인증 배지를 따로 고름. '라일락' 구현(#53)은 `프리미엄` 무드의 첫 사례로 이름을 바꿀 예정

## 다음 행동

2026-10-20 기준. 자세한 근거는 위 '이규동 요청·피드백'.

1. 이규동: ~~기본 테마 색 맞추기~~(#60) → ~~쓴 색 내보내기~~(#61) → 근거 연결률 정의(이용석과) → 시연 준비. 배포는 맨 뒤.
2. 이용석: #58 리뷰 → V2 화면 테스트 `test:render` 등록·`CHROMIUM_PATH`(#56 리뷰) → 디자인 묶음(#53, 시연 뒤 구현 범위) → 핵심 정보 포함률 범위 → v1 평가 분석·v2 규칙(글 무드), 평가 집계·V3.
3. 공동: 근거 연결률, 기본 테마 색, 쓴 색 내보내기, 평가 기본 내보내기, 규칙 버전, 제안서 #39 결정 사항, 멘토 확인.
4. 작업을 시작할 때 새 이슈를 만들고 이 문서의 '현재 작업'을 교체한다. 노션 작업 트래커의 해당 행 상태도 바꾼다.
