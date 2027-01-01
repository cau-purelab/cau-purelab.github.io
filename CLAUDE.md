# CLAUDE.md — PURE Homepage 작업 가이드

**PURE(Privacy, Unlearning, and Robust Engineering Lab)** 공식 홈페이지. 중앙대학교 노승민 교수 연구실.

- **Live**: https://pure.cau.ac.kr/ (커스텀 도메인) · **Repo**: https://github.com/cau-purelab/cau-purelab.github.io
  - 인증서 발급 완료(2026-09-16) + Enforce HTTPS 켜짐 → `http://`와 `https://cau-purelab.github.io/`가 모두 `https://pure.cau.ac.kr/`로 301.
  - 코드의 정본 URL은 `scripts/site.cjs`의 `SITE_URL`이 단일 출처이고 `src/constants.tsx`의 `LAB_URL`과 일치해야 한다(빌드가 검사하고, 불일치 시 실패).
  - 커스텀 도메인은 `public/CNAME`에도 기록해 둔다(워크플로 배포에서는 무시되지만 설정 유실 시 복구 근거).
- **Deployment**: GitHub Pages organization user site — main push 시 `.github/workflows/deploy.yml`이 자동 배포 (push = 즉시 라이브 반영)
  - 파이프라인: 설정 검증 → 데이터 검증 → `npm ci` → 타입체크 → `build:pages` → 배포 → 스모크 테스트(딥링크 200 확인)
  - PR에는 `.github/workflows/ci.yml`이 배포 없이 같은 게이트를 돌린다. 빌드 산출물 점검(플래너 페이지가 데이터와 같은지, 라우트별 HTML·canonical·404 noindex, 초기 번들 예산 130KB)은 `scripts/check-build.sh` 하나에 있고 ci.yml·deploy.yml·sync-scholar.yml이 모두 돈다(2026-11-29 전에는 PR에서만 돌아, main에 바로 푸시하는 실제 변경에는 한 번도 돌지 않았다).
  - 배포 스모크 테스트는 Pages가 알려 준 주소가 `site.cjs`의 `SITE_URL`과 다르면 실패한다(커스텀 도메인이 풀리면 github.io에서 모든 경로가 200이라 예전 검사는 통과했다). sync가 부른 배포(봇 실행)가 실패하면 `Deploy failed: …` 이슈가 열린다 — 봇 실행은 실패 메일을 받을 사람이 없다.
  - `build:pages`는 `BUILD_DATE`를 한 번 정해 두 vite 빌드와 사이트맵이 같은 날짜를 쓴다(sh의 `export`를 쓰므로 WSL·CI에서 돌린다).
- **Stack**: React 19 + TypeScript, Vite 6, Tailwind CSS 3, React Router 7, React Helmet Async, Lucide React

---

## 명령어

```bash
npm install --legacy-peer-deps           # React 19 peer-deps 이슈로 --legacy-peer-deps 필수 (.npmrc에 설정됨)
npm run dev                              # http://localhost:5173
npm run build                            # 일반 빌드 (dist/) — 배포 산출물 검증에는 쓰지 말 것
npm run build:pages                      # 배포용 빌드 (vite build + SSR 번들 → 라우트별 HTML·본문 프리렌더 + 404.html + sitemap.xml + robots.txt + feed.xml, CI가 사용)
npm run typecheck                        # tsc --noEmit (CI 게이트)
npm run validate                         # site.cjs 설정 정합성 + validate_data.cjs
node scripts/sync_scholar.cjs            # 논문 데이터 변경 감지 보고서 (Google Sites + Scholar 대조, 변경 없음)
node scripts/sync_scholar.cjs --apply    # 감지된 변경을 publications.json에 반영 + 날짜 상수 자동 갱신
node scripts/update_scholar_metrics.cjs  # citation/JCR 라벨 갱신
node scripts/validate_data.cjs           # publications.json 무결성 검증 (CI가 배포 전 실행)
node scripts/check_retractions.cjs       # 아카이브에 철회 논문이 섞였는지 Crossref 전수 조회 (보고만, 약 12분)
python scripts/patch_publications.py     # publications.json 일회성 수동 패치 (Python 환경 필요)
```

- 이틀마다(홀수일 00:17 UTC 예정 — 31일과 다음 달 1일은 연달아 돈다) `.github/workflows/sync-scholar.yml`이 sync를 자동 실행한다. 변경이 있으면 배포와 같은 게이트(설정·데이터 검증 → 타입체크 → `build:pages`)를 통과시킨 뒤 PR(`auto/scholar-sync` 브랜치)을 만들고 **스스로 squash 머지하고 `deploy.yml`을 호출**한다(2026-10-01부터 — 그 전에는 주 1회 PR을 사람이 머지했다).
  - 배포를 직접 부르는 이유: `GITHUB_TOKEN`으로 한 머지는 main push여도 `deploy.yml`을 깨우지 않는다. 같은 이유로 이 PR에는 `ci.yml`이 돌지 않아 게이트를 sync 워크플로 안에서 돌린다.
  - 사람이 볼 것은 머지된 PR의 본문(= sync 보고서)이다 — 이미영 교수 신규 논문, Sites 학회 투고 누락, 저자 표기 차이, 철회 표기처럼 자동 반영하지 않는 항목이 거기 적힌다.
  - 예전 규칙 "cron 주기를 올리지 말 것"은 citation만 바뀐 PR이 거의 매일 열려 검토가 무의미해진다는 이유였다. 자동 머지로 검토할 PR이 없어져 이틀 주기로 당겼다. main에 리뷰 필수 같은 보호 규칙을 걸면 이 머지가 막힌다.
- ⚠ **PR 생성 권한 문제는 해결됐다** — 2026-09-16 실행(run 35143140435)에서 기본 GITHUB_TOKEN으로 PR #4가 실제로 생성·머지됐다. 실패를 보면 `Allow GitHub Actions to create and approve pull requests` 토글부터 의심하지 말 것(단, 이 토글을 다시 끄면 같은 오류가 돌아온다).
- 남은 미해결 원인은 **Google Scholar 403/429** 하나다. 예약 실행 10회 중 수집이 성공한 것은 4회(40%)뿐이다.
- **차단돼도 그 회차를 통째로 잃지 않는다.** `sync_scholar.cjs`는 Google Sites 기반 작업(진행 중 논문 상태·신규 투고·제목 변경 탐지·constants 검사)을 먼저 끝내고 반영한 뒤, Scholar가 필요한 작업만 건너뛰며 **종료 코드 2**로 끝난다. 워크플로는 2를 실패가 아니라 부분 성공으로 보고 PR을 계속 만들고 머지한다(제목에 `(부분 — Scholar 미수집)` 표기). 따라서 차단된 회차에도 Sites 변경은 들어오고, 로컬 `--apply`는 Scholar가 필요한 작업까지 당겨오고 싶을 때만 쓴다.
- 종료 코드 규약: **0** 정상 · **2** 부분 성공(Sites 반영됨, Scholar 건너뜀 — 커밋·PR 계속) · **1** 치명적 실패(Sites 수집·파싱 실패 등, 반영 없음).
- 실패 이슈는 종료 코드 1이나 그 뒤 단계(검증·빌드·PR·머지·배포 호출)가 깨졌을 때만 열린다. 제목에 원인 구분이 붙고(`Scholar Sync failed: 수집 차단 (Scholar 403/429)`, `… 자동 머지 실패` 등 — 2026-10-01 전에는 `Weekly Scholar Sync failed: …`) 다시 성공하면 닫힌다. ⚠ **Scholar 차단만 일어난 회차는 초록 실행 + `::warning::`으로 끝나 이슈가 열리지 않는다** — 차단이 계속되는지 보려면 이슈가 아니라 실행 로그의 경고를 봐야 한다.
- 실행 로그를 볼 때 `gh run view <id> --log`는 이 워크플로에서 **빈 출력**을 준다. `gh api repos/cau-purelab/cau-purelab.github.io/actions/runs/<id>/logs > logs.zip`으로 받아 풀어 볼 것.

화면 테스트 스위트는 없다 — 변경 후 `npm run typecheck` + `npm run build:pages` 성공 + `npm run dev`로 해당 페이지 육안 확인이 기본 검증. `npm test`(`scripts/test_sync.cjs`)는 sync가 사람 확인 없이 데이터를 쓰는 판정(저자 게이트·학회/심사 중 구역 파서·프리프린트 차단)과 플래너 점검기의 빈 페이지 판정(`tools/conf-planner/test-check.cjs`)만 오프라인으로 검사하며 CI·배포·sync 검증 단계가 돌린다.

---

## 아키텍처

| 경로 | 컴포넌트 | 데이터 소스 |
|------|----------|------------|
| `/` | `Home.tsx` | constants.tsx (통계는 PUBLICATIONS/MEMBERS 길이에서 자동 계산) |
| `/research` | `Research.tsx` | constants.tsx `RESEARCH_AREAS` + `src/data/projects.ts`(Funded Projects, `#projects`) |
| `/people` | `People.tsx` | constants.tsx `MEMBERS` + publications.json (PI/Co-PI 논문 모달) |
| `/publications` | `Publications.tsx` | constants.tsx `PUBLICATIONS` (수동 선별 하이라이트) |
| `/scholar` | `ScholarPublications.tsx` | publications.json (전체 아카이브, 탭/검색/정렬/펀딩 필터) |
| `/news` | `News.tsx` | constants.tsx `NEWS` + `src/data/awards.ts`(Honors & Awards, `#awards`) |

- Home 외 라우트는 `React.lazy`로 분리 — publications.json(~340KB)은 People/Scholar 방문 시에만 로드됨. 이 구조를 깨지 말 것.
- **본문 프리렌더(SSG, 2026-11-06~)**: `build:pages`가 `vite build --ssr src/entry-server.tsx`(→ `dist-ssr/`, 비배포)를 만들고, `scripts/prerender.cjs`가 라우트마다 렌더한 HTML을 `dist/<route>.html`의 `#root`에 넣는다. `main.tsx`는 `#root`에 내용이 있으면 `hydrateRoot`, 비어 있으면(개발 서버·404.html) `createRoot`.
  - 라우터는 `App` 밖에서 감싼다(브라우저 `BrowserRouter` / 빌드 `StaticRouter`). 두 트리가 같아야 hydrate가 서버 DOM을 재사용한다.
  - **렌더 중에 브라우저마다 달라지는 값을 쓰지 말 것**(`window`·`localStorage`·현재 시각 등 — effect·핸들러 안은 괜찮다). 빌드 시점과 값이 달라지면 hydrate가 어긋나 React가 그 구역을 다시 그린다. 그래서 Footer 연도도 `__BUILD_DATE__`에서 뽑는다.
  - `/scholar?q=…`처럼 쿼리가 붙은 진입은 빌드본(쿼리 없음)과 화면이 달라 그 구역만 클라이언트에서 다시 그린다 — 의도된 동작.
  - React는 큰 Suspense 경계를 숨긴 조각 + 인라인 스크립트로 내보내므로 `progressiveChunkSize: Infinity`로 막아 두었다(빼면 JS 없는 크롤러에 본문이 hidden으로 보인다).
- **라우트별 title·description은 `src/data/seo-routes.json`이 단일 출처**(조회 함수는 `src/lib/seo.ts`): `SEO.tsx`(Helmet)·GA page_view와 `site.cjs`(정적 HTML·sitemap)가 같은 파일을 읽고, `prerender.cjs`가 렌더 결과와 대조해 다르면 빌드를 멈춘다. 페이지에서는 `<SEO />`(404는 `<SEO noindex />`)만 쓴다.

### 데이터 파일

**`src/constants.tsx`** (수동 관리): `MEMBERS`, `PUBLICATIONS`(주요 논문, `status` 필드로 "Submitted" 배지), `NEWS`, `RESEARCH_AREAS`, 랩 상수(`LAB_*`), `PI_NAME_VARIANTS`(저자 강조용 이름 변형), `PUBLICATIONS_UPDATED_AT`(Scholar 페이지 배지용 수동 날짜).

**`src/data/publications.json`** (스크립트+수동 혼합): 키는 교수 이름(`"Seungmin Rho"`, `"Mi Young Lee"`). 항목 형태 2종 —
- 출판: `{ title, url, bibtex, funding_tags, citations?, jcr?, jcr_source? }`
- 진행 중: `{ title, author, journal, status, funding_tags, year, is_progress: true }`

**`src/data/awards.ts`** (수동 관리): 수상 내역. Home 하이라이트(최근 3건)와 News `#awards`에 나온다. 화면이 날짜 내림차순으로 정렬한다. `people`의 이름이 `MEMBERS[].name`과 글자 단위로 같아야 멤버로 굵게 표시된다. **날짜·저자·영문 제목을 모르면 지어내지 말고 사용자에게 받는다** — CISC-W'26 우수논문상은 공식 영문 제목을 받지 못해 원제만 있다. 대회 원문 주소는 `link`(있을 때만 링크). News에서는 수상 섹션이 소식 타임라인 **다음**에 온다(사용자 지정 순서).

**`src/data/projects.ts`** (수동 관리): 진행 중 정부 과제. 출처는 노승민 교수 개인 홈페이지 Projects 페이지(https://seungminrho.vercel.app/projects) — 과제가 바뀌면 그 페이지와 대조해 고친다. 진행 중 여부·진행 막대·"Year N of M"은 `__BUILD_DATE__` 기준이라(hydrate 일치) 종료일이 지난 과제는 다음 빌드에서 저절로 빠진다(이틀마다 sync 배포가 있으니 사실상 자동). 연구비·과제번호·연구실 역할은 출처에 없어 적지 않았다. 설립(2024.03) 전에 끝난 교수 개인 과제 3건은 싣지 않았다. `fundingTags`는 publications.json 태그로 Scholar `?fund=` 필터 링크가 된다. `constants.tsx`의 `FUNDING_LEGEND`도 같은 출처로 일부 태그를 풀어 두었다.

**`docs/archive-cleanup-2026-09.md`**: 2026-09-17 아카이브 1회성 정리 기록 — 무엇을 지웠고 무엇을 판단 보류했는지. `validate_data.cjs`가 경고 끝에 붙이는 "확인 대기" 항목의 근거가 여기 있다. 철회 논문 처리 이력(표시만 → 2026-10-01 삭제)과 그 근거도 4절에 있다.

**`scripts/`**: `site.cjs`(정본 URL `SITE_URL` + 라우트 목록 `ROUTES`의 단일 출처. `constants.tsx`의 `LAB_URL`과 어긋나면 throw — CI가 배포 전에 잡는다), `create-pages-404.cjs`(라우트별 정적 HTML·404.html·sitemap.xml·robots.txt 생성), `prerender.cjs`(라우트별 HTML의 `#root`에 본문 렌더 — SSG), `create-rss.cjs`(NEWS → feed.xml), `validate_data.cjs`(publications.json 무결성), `sync_scholar.cjs`(통합 동기화 — Google Sites in-review 섹션과 Scholar 프로필을 json과 대조해 상태 변경/신규 논문/출판 전환을 감지·반영하고 constants.tsx 정합성도 검사), `update_scholar_metrics.cjs`(Scholar citation + Google Sites의 `[SCIE-Q1 Top N%]` 라벨 수집 — Clarivate 원자료 아님), `check_retractions.cjs`(게재 항목을 Crossref에서 찾아 철회 공지·`updated-by`가 있는지 전수 조회 — 보고만), `patch_publications.py`(수동 일회성 패치용), `lib.cjs`(공용 유틸: fetchText/normalize/titlesMatch, 철회 접두·삭제한 철회 레코드 목록 등).

**숨김 페이지 — 학회 투고 플래너(2026-11-24~)**: `https://pure.cau.ac.kr/conf-planner/`. 연구실 교수·학생끼리 **링크만 공유**하는 페이지라 사이트의 어떤 링크·내비·sitemap·robots·feed에도 넣지 않는다(`noindex,nofollow,noarchive`). 주소는 `/conf-planner/` 그대로라 짐작하면 열린다(2026-11-24 무작위 토큰 `-b8feafcb`를 뗌 — 이전 링크는 깨졌다). **비밀 페이지가 아니다** — 저장소가 공개라 주소를 아는 누구나 볼 수 있다. 경로를 바꾸면 이전 링크는 깨진다.
- 원본은 `tools/conf-planner/`(`public/` 밖 — `public/`에 두면 데이터 파일까지 그대로 배포된다). `data/base.json`(2026-11-05 원본) + `data/overrides.json`(공식 페이지로 정정한 마감·개최일·2단계 행, 항목별 근거 URL·확인일) + `data/checks.json`(공식 대조 이력) + `template.html`(화면) → `node tools/conf-planner/build.cjs`가 `public/conf-planner/index.html`을 만든다. 데이터가 바뀌면 **빌드 결과를 같이 커밋**해야 배포에 반영된다(잊으면 `scripts/check-build.sh`가 다시 빌드해 대조하고 배포를 멈춘다). 주소의 `#` 값(필터 상태)은 남이 만든 링크일 수 있어 `m`·`tab`은 모양이 맞을 때만 받는다 — 2026-11-29 전에는 `#m=`에 넣은 HTML이 그대로 실행됐다.
- **일정 값은 공식 페이지 원문으로만 고친다.** 검색 요약이나 에이전트 보고만 믿고 바꾸지 말 것(PODS 개최일이 검색 요약과 에이전트 보고 양쪽에서 한 번씩 틀렸다). 시간대가 페이지에 없으면 비워 둔다. 날짜표가 아니라 규칙으로 계산한 값(VLDB 월별 초록)은 edition 메모에 "규칙에서 계산"을 적는다.
- 남은 일수·지난 마감 숨김은 열 때마다 브라우저가 오늘 기준으로 다시 계산한다 — 한국 날짜 기준이되, AoE·UTC-12 마감은 AoE 기준 오늘로 센다(한국 시간 다음 날 20:59까지 열려 있다. 2026-11-29 전에는 21시간 일찍 '지남'이 됐다). 범위로 적은 예상 마감은 범위 끝 달까지 살아 있다. 마감 아래 '한국 시간 …'은 AoE·UTC-12(23:59로 봄)와 공식 페이지에 시각이 있는 경우(`time`, 예: VLDB 17:00 PT — 서머타임 반영)만 표시하고, 시각을 모르면 지어내지 않고 비운다(2026-11-29~). 캘린더 파일(.ics)도 같은 기준이다 — 시각을 아는 마감은 그 순간(UTC)에 잡는 일정이라 한국 캘린더에서 20:59처럼 보이고, 메모에 한국 시간과 공식 마감 시각을 적는다. 모르면 공식 날짜의 종일 일정 + '시각 미표기' 메모. 그래서 데이터는 오래돼도 D-day는 맞지만 **일정 자체는 공식 대조 시점 그대로**이므로 화면 상단의 "학회 정보 업데이트" 날짜와 "공식 확인/미게시/근거 못 찾음/대조하지 않은 일정" 건수가 사실을 말하게 둔다.
- **교수님 월간 자료(2026-12-06~)**: 교수님이 매달 주는 플래너 HTML(`.orca/drops/top_conferences_YYYY_MM.html`)은 **통째로 덮어쓰지 않는다** — 2026-12 자료는 10월판에서 이어져 11월에 추가한 29개 시리즈·프라이버시·보안 분류가 빠져 있었다. `node tools/conf-planner/compare-source.cjs <파일> [회차 id ...]`로 배포본과 비교해 후보를 뽑고(보고만), 후보마다 공식 페이지 원문을 읽은 뒤 맞는 값만 overrides·notifications에 넣는다. 교수님 값도 틀린 적이 있다(SIGCOMM '결과 7/18'은 논문 게재일, COLM 2027 개최일은 2026 값). 원본(`base.json`)에 없는 회차는 `data/added-editions.json`(base와 같은 rows·editions 형식)에 넣는다 — 교수님 12월 자료의 2028 예상 회차 14개를 2027-01-01에 이렇게 추가했다(checks·notifications 항목도 함께 필요).
- 주기 점검: `node tools/conf-planner/check-changes.cjs --days 60 --no-update`이(`--no-update`를 빼면 커밋되는 기준선 `data/page-baseline.json`이 고쳐져, 그걸 커밋하는 순간 새 날짜가 이슈 없이 흡수된다) 앞으로 60일 안 확정 마감의 공식 페이지에 기록한 날짜가 아직 적혀 있는지 보고한다(자동 반영 없음, JS로 그리는 페이지는 오탐 가능). 상세 절차는 `tools/conf-planner/README.md`.
- **주간 변경 감지(`.github/workflows/conf-planner-check.yml`, 월요일 09:41 KST, 2026-11-24~)**: 공식 페이지 266곳을 다시 읽어 ①기록한 마감·결과 발표 날짜가 사라졌는지(결과 발표일이 있는 회차는 마감이 지나도 발표일까지 계속 본다) ②지난 실행(기준선 `tools/conf-planner/data/page-baseline.json`)에 없던 **새 날짜**가 나타났는지(예상이던 회차에 CFP가 올라오거나 연장 공지가 붙은 경우)를 찾고, 있으면 `conf-planner` 라벨 이슈로 알린다. **값을 자동으로 고치거나 배포하지 않는다** — 틀린 날짜가 그대로 노출되는 것을 막으려는 설계다(에이전트·검색 요약이 공식 페이지와 다른 값을 낸 사례가 여러 번 있었다). 알림을 받으면 공식 페이지를 직접 읽고 `data/overrides.json`을 고친 뒤 `node tools/conf-planner/build.cjs` 결과와 함께 커밋한다.
  - 이 워크플로가 main에 직접 커밋하는 것은 기준선 파일뿐이고, `GITHUB_TOKEN` 푸시는 `deploy.yml`을 깨우지 않아 라이브는 바뀌지 않는다. 읽지 못한 페이지(403·타임아웃 — 보통 15~20곳)의 기준선은 그대로 두고 다음 주에 다시 시도한다. 200으로 답했는데 기준선에 있던 날짜가 하나도 없는 페이지도 읽기 실패로 본다(2027-01-01~ — 2026-12-28 실행이 이런 응답 59곳을 정상으로 읽어 "날짜 사라짐" 17건을 잘못 알리고 기준선을 비웠다). 차단이 이어지는 학회는 보고서의 "읽지 못한 페이지"에 계속 나온다.
  - 오탐: 날짜를 JS로 그리는 페이지는 못 읽고, 소식·행사 날짜가 늘어난 페이지는 "새 날짜"로 나올 수 있다. 연장 공지가 옛 날짜를 남겨 두면 ①은 놓치고 ②가 잡는다. 보고서는 확인 대상 목록일 뿐 정답이 아니다. 예상 회차는 기록한 주소만 읽으므로 CFP가 하위 페이지나 새 연도 사이트에 올라오면 못 잡는다(2026-12-06 재점검에서 ESORICS 2027 CFP·SIGMOD 2028 사이트를 이렇게 놓친 것을 찾았다) — 예상 마감이 석 달 안으로 들어오면 공식 사이트를 직접 찾아본다.
  - 수동 실행: Actions 탭 → Conf Planner Check → Run workflow, 또는 로컬에서 `node tools/conf-planner/check-changes.cjs --no-update`(기준선을 갱신하지 않음). 기준선이 없으면 첫 실행이 새로 만들고 보고는 하지 않는다.
- **결과 발표일(2026-11-26~)**: `data/notifications.json`(회차별 날짜·근거 URL·확인일)만 화면에 쓴다. 트래커가 준 값은 빌드가 모두 지우고 공식 페이지에서 읽은 값으로만 채운다. 값이 없으면 "미공지"(공식 페이지가 아직 안 올림) 또는 표시 없음(페이지를 읽지 못함)이다. 읽은 값 95건(날짜 93·문구 2), 미공지 161건, 읽지 못함 9건(2027-01-01 재점검 기준. 2026-11-29에 마감이 지나 결과를 기다리는 11개 회차를 공식 페이지로 채움 — 그 전에는 항목이 없어 '다음 결과 발표'에서 빠졌다). 빌드는 모든 행에 항목(date·text·state)이 있어야 통과하고, 결과일만 공식이고 마감이 예상으로 남은 회차가 있으면 멈춘다(LICS 2027 마감이 그렇게 빠져 있었다). 수정 후 최종 통보가 따로 있는 회차는 메모로 남겼다. 페이지 표가 **날짜가 라벨 앞에 오는 형식**(예: 날짜 | 라벨)이면 텍스트만 보고 한 칸씩 어긋나기 쉽다 — 에이전트가 ICME·OOPSLA에서 그렇게 읽을 뻔했고, 원본 HTML 구조로 다시 확인했다. 그래서 빌드가 결과일이 마감일보다 이르거나 날짜 형식·`state`가 틀린 항목을 만나면 멈춘다. 캘린더 결과 칩과 상단 "다음 결과 발표"는 마감이 지난 회차도 보여 준다(2026-11-29 수정 — 그 전에는 마감이 지나면 결과 발표일이 사라졌다).
  - 주의: 2026-11-24 경로 변경(`conf-planner-b8feafcb` → `conf-planner`) 뒤 `check-changes.cjs`가 옛 경로를 찾다 멈추던 것을 2026-11-29에 고쳤다(예약 실행이 돌기 전). 경로를 또 바꾸면 이 스크립트의 `HTML` 경로도 같이 고칠 것.
- **'출처와 변경사항' 탭(2026-11-29 리뉴얼)**: 상단 상태(마지막 공식 확인일·대조 건수·결과 발표일 건수)는 빌드가 데이터에서 계산한다(`meta.updated`는 가장 최근 확인일 — 예전에는 11-24로 고정돼 있었다). 변경 기록은 `data/changelog.json`에 손으로 추가한다. 원본 자료(11-05)의 옛 갱신 메모와 영문 출처 목록은 사실과 달라 뺐다. 이 탭은 필터 열을 숨기는데, 그때 본문이 230px 첫 칸에 끼던 레이아웃 문제도 함께 고쳤다(`.rail[hidden]+main`).
- **재투고 경로(상세 창, 2026-12-01~)**: B티어 이상 학회 154곳(2026-12-02~, 그 전에는 ML·비전·NLP 12곳)의 상세 창에 결과 발표일(없으면 마감) 뒤 다음 후보 마감을 보여 준다. ML·비전·NLP(ARR) 주요 학회는 `template.html`의 `NEXT` 흐름, 나머지는 `RGROUPS` 주제 묶음(19개)에서 같은 티어 중 가장 가까운 곳 + 티어와 상관없이 가장 빠른 곳이고, 결과 뒤 2주(결과일 추정이면 30일) 안 마감·초록이 결과 전인 촉박한 곳은 피한다(그런 곳뿐일 때만 보여 줌). 흐름도 상자에 티어(S·A·B)를 표시한다. 결과 발표일이 없으면 마감 + 그 학회의 공식 심사 기간(없으면 중앙값 84일)을 결과로 보고 그 뒤 마감만 고른다 — 마감 바로 뒤를 고르면 심사 중 중복 투고 경로가 된다(2026-12-02 점검에서 1단계 후보의 약 65%). 후보 아래에 같은 묶음에서 결과 대기 중 마감이라 내기 어려운 학회와 결과 직후(2주, 결과일 추정이면 30일)·초록 마감이 결과 전이라 애매한 학회를 함께 적는다. 후보는 흔한 흐름이라 공식 규정이 아니고, 날짜는 플래너 데이터에서 계산한다(참고한 게시물의 날짜 숫자는 쓰지 않는다). 그 위에 흐름도(SVG — 지금 회차 → 다음 후보 → 그다음 후보, 실선=공식·점선=예상)도 같은 데이터로 그린다 — 게시물 이미지를 복사해 넣지 않는다. 처음 배포한 연간 고리 그림(12-02)은 화살표가 헷갈린다는 피드백으로 바로 교체했다. 근거와 ARR 규칙 출처는 `tools/conf-planner/README.md`.
- 공개용 정리: 빌드가 내부 워크북 표식(`workbook_*`, 파일명, 전략 문구의 "워크북 포함")을 제거하고, 남아 있으면 빌드를 멈춘다.
- 대조 범위: 2026-11-24 기준 진행 중인 모든 일정(246개 사이클 항목)을 공식 페이지와 대조했다. 결과는 공식 확인 63 · 공식 미게시 147(아직 마감이 공고되지 않아 예상 유지) · 근거 못 찾음 36(공식 페이지가 닫혀 있거나 해당 회차 페이지를 읽지 못함 — 시리즈 페이지가 낡았거나 검색 요약뿐인 경우 포함, 보수적으로 "미게시 확인"으로 표시하지 않음). 예상 일정은 과거 주기에서 추정한 값이며 공식 날짜가 아니다.

---

## 작업 규칙

1. **이미지**: `public/assets/`는 Vite가 최적화하지 않고 그대로 배포됨. 추가 전 반드시 압축 — 인물 사진은 JPEG ≤800px, 래스터는 WebP ≤1600px, 파일당 200KB 이하 목표. MB급 원본 커밋 금지.
   - **연구 분야 일러스트는 사용자가 준 그림이다**(`privacy-preserving-ai.webp` 등, 파일명 = `RESEARCH_AREAS`의 `id`). 원본 PNG는 `design/illustration-source/`에 있고 커밋하지 않는다(장당 1MB+). 배포본은 원본을 16:9로 가운데 자른 뒤 1600×900 WebP(q90)로 변환한 것이고, 이 치수는 `Research.tsx`의 `<img width height>`와 같아야 한다.
   - **임의로 다시 그리지 말 것**: 직접 그린 SVG 3장은 네 번 연속 거절당한 끝에 사용자가 직접 그림을 제공해 교체됐다(2026-09-18). 그림을 바꿔야 하면 새로 그리지 말고 사용자에게 받는다. 예전에 거절당한 이유는 ①산업 설비처럼 보임 ②작품이 아니라 도해 ③표시 크기에서 안 읽힘이었다 — 언젠가 다시 만들 일이 있으면 이 셋을 먼저 본다.
   - **워터마크를 확인할 것**: 더 예전 일러스트 3장에는 이미지 생성기 워터마크(우하단 4각 sparkle)가 남은 채 배포돼 있었다. 지금 3장은 네 귀퉁이를 확대해 확인했고 워터마크가 없다. 이미지를 갈아끼울 때마다 같은 확인을 한다.
   - **표시 크기에서 눈으로 확인할 것**: Research 페이지에서 **568×320px**로 렌더된다(1600px의 0.355배). 원본만 보고 판단하면 화면에서 아무것도 안 보인다(2026-09-17에 그렇게 실패했다). 현재 `robust-ai-engineering.webp`의 파이프라인 라벨은 이 크기에서 8px 남짓이라 글자로는 읽히지 않는다 — 구도는 읽히지만 **글자에 의미를 싣지 말 것**.
   - **로고는 이미지가 아니라 컴포넌트**: `src/components/Logo.tsx`의 `LogoMark`·`LogoLockup`을 쓴다. 내비와 푸터가 같은 마크를 공유하고 페이지 폰트(Inter)를 상속한다. 마크는 글자가 없는 도형 3개(방패=경계, 노치=제거, 코어=보존된 모델)이고 16px에서도 같은 실루엣이다. `favicon-16.png`·`favicon-32.png`·`favicon.png`(512×512)와 `og-image.png`만 래스터로 유지하며, 이들은 마크와 같은 좌표를 쓰므로 한쪽만 고치면 어긋난다.
   - **출처 기록**: 배포하는 이미지의 출처·라이선스·가한 편집은 `CREDITS.md`에 적는다. 외부 이미지를 추가·교체하면 그 표를 반드시 함께 갱신할 것(CC BY 계열을 쓰면 푸터 표기도 필요하다).
2. **멤버 사진**: `public/assets/{이름}.jpg`. GitHub Pages는 경로 대소문자를 구분하므로 파일명과 `MEMBERS[].image` 경로가 글자 단위로 같아야 한다 — 실제로 `Mi young Lee.jpg`는 이름(`Mi Young Lee`)과 대소문자가 다르고 constants.tsx가 경로를 그대로 적어 맞추고 있다. 사진이 없으면 카드에 "No Image"가 나온다. 외부 아바타 서비스는 쓰지 말 것(예전의 ui-avatars.com 호출은 실명이 외부로 나가서 걷어냈고, 대신 만들어 둔 이니셜 아바타 함수는 쓰는 곳이 없어 2026-11-29에 지웠다).
   학생 사진은 354×472 JPEG(3:4 증명사진 비율)로 맞춘다 — Byeongcheon Lee·Sangmin Kim·Junyoung Lee·Hyungjun Park 사진이 이 크기다(Hyunok Kim만 658×846). 카드 사진 칸 자체는 3:4가 아니다: 640px 미만은 정사각, 그 이상은 폭 176px·높이 262px 이상(≈2:3)이고 `object-cover`가 남는 부분을 잘라 낸다. 수 MB짜리 원본(예: 4344×5792 PNG)이 오면 줄여서 넣고, 원본은 `design/photo-source/`에 두되 커밋하지 않는다(.gitignore).
3. **People 논문 모달**: `member.name`이 publications.json의 키와 정확히 일치해야 논문이 표시됨 (현재 `"Seungmin Rho"`, `"Mi Young Lee"`만 해당).
4. **publications.json 수정**: node 스크립트로 수행하고, 저장 후 ①`JSON.parse` 유효성 ②제목·bibtex 중복 여부 ③항목 수 변화를 검증할 것. UTF-8, 2-space indent 유지.
5. **patch_publications.py**: 패치 적용이 끝나면 4개 배열을 다시 비워둘 것 (재실행 시 오염 방지). `match`(제목 조각)는 논문 한 편에만 맞아야 한다 — 두 편 이상이나 0편이면 아무것도 고치지 않고 멈춘다(예전에는 'TRUST'처럼 짧은 조각이 여러 논문을 한꺼번에 고쳤다).
6. **논문 데이터 기준 소스**: Rho 교수 Google Sites(https://sites.google.com/view/seungminrho)가 진행 중 논문의 단일 기준 — `sync_scholar.cjs`가 자동 대조함.
   교수 개인 홈페이지(https://seungminrho.vercel.app/ — 2026-10-06부터 People 카드의 Website 링크)는 링크일 뿐 sync 기준 소스가 아니다. 교수님이 Google Sites 갱신을 멈추면 진행 중 논문 동기화도 함께 멈추므로, 그때는 기준 소스를 다시 정해야 한다.
   Sites에는 구역이 셋 있고 sync는 셋 다 읽는다: `[Conference] Publications`(학회 — 게재분과 `Submitted (AAAI-27 @ ...)` 형태의 투고분), `[Journal] Publications (in Press, Proofing, or in Review)`(심사 중), `[Journal] Publications (in Google Scholar)`(게재).
   학회 구역은 오랫동안 경계 표시로만 쓰이고 내용은 아무도 읽지 않았다 — 그 사이 투고 중 학회 논문 4편이 Sites에만 있고 사이트에는 없었다(2026-09-20 수동 추가).
   **`Preparation`(투고 준비 중) 처리(2027-01-01~)**: 이미 실린 논문이 Sites에서 `(Preparation, 월 연도)`로 바뀌면 상태를 따라가고(투고처가 비면 `Venue to be decided`, 화면 배지는 In Progress), 새 논문은 싣지 않고 경고로만 보고한다. 투고처가 빈 괄호 줄은 Preparation일 때만 항목으로 읽는다 — 그러지 않으면 학술지명이 줄바꿈된 논문의 저자 줄이 제목으로 실린다.
   학회 투고는 Sites가 날짜를 주지 않으므로 `status: "Submitted"`만 두고 시점을 지어내지 않는다(화면은 쉼표가 없으면 시점 칩을 생략한다). 단, **저자 표기는 자동 반영하지 않음**(Sites 쪽 오타가 잦음, 보고서 확인 후 수동 판단).
7. **Mi Young Lee 논문은 자동 추가 금지**: Scholar 프로필에 동명이인 의심 논문(1993~2016 직업의학·화학 분야)이 섞여 있어 sync는 보고만 함. 필요한 논문만 수동 추가.
   **본인 판별 기준은 이미영 교수 개인 홈페이지(https://sites.google.com/view/ntblue/publications)의 본인 목록이다**(부산대 영상정보공학과 → 세종대 → 중앙대). 2027-01-01에 지도교수 요청으로 Scholar 247행을 이 목록·Crossref·KCI와 대조해 76편을 넣었다(41→117편). 뺀 것: 직업의학·식품·화학·암반·수질 분야 동명이인, 국내 학술대회 발표, 국문·arXiv 중복, 본인 여부가 확정되지 않은 2006~2011년 애니메이션 논문 몇 편(KCI 저자는 부산대 이미영이라 본인일 가능성이 높음 — 확인되면 추가).
8. **날짜 배지**: `sync_scholar.cjs --apply`가 `PUBLICATIONS_UPDATED_AT`을 자동 갱신함. json을 수동 수정한 경우에만 직접 갱신. Footer의 "Site last updated"는 빌드 시 자동 주입(`__BUILD_DATE__`).
9. **커밋**: 주제별로 분리 커밋. main push는 곧바로 라이브 배포이므로 push 전 `npm run typecheck && npm run build:pages` 필수.
10. **라우트 추가/삭제 시**: `src/App.tsx`의 `<Route>`와 `scripts/site.cjs`의 `ROUTES`를 함께 고칠 것. 빠뜨리면 해당 딥링크가 다시 404가 된다.
11. **index.html의 SEO 태그**: `data-rh="true"`가 붙은 태그는 Helmet이 런타임에 교체하고, 빌드 시에는 `create-pages-404.cjs`가 라우트별 값으로 치환한다. 태그 구조를 바꾸면 그 스크립트의 치환 패턴도 함께 고칠 것(치환 실패 시 빌드가 멈춘다). index.html의 기본 title·description은 `seo-routes.json`의 `/` 값과 같게 둔다. `<div id="root"></div>`는 `prerender.cjs`가 정확히 이 문자열을 찾아 채우므로 모양을 바꾸지 말 것.
12. **철회 논문은 싣지 않는다**(2026-10-01, 연구실 요청): publications.json에서 지우고, 그 논문의 Scholar 레코드 ID를 `lib.cjs`의 `RETRACTED_REMOVED_RECORDS`에 적는다 — 적지 않으면 sync가 다시 넣을 수 있다. url이 Scholar 주소면 그 `citation_for_view=` 값을, DOI 등 다른 주소면 교수 Scholar 프로필에서 같은 논문 행을 찾아 그 행의 값을 적는다. `retracted: true` 표시로 남기던 방식은 폐기됐고, `validate_data.cjs`가 철회 흔적(제목·bibtex의 철회 접두와 'Retraction Note:' 같은 공지 제목, `retracted` 키, 지운 레코드)을 배포 전에 막는다.
    - **지우기 전에 Scholar 레코드가 정말 그 철회 논문인지 볼 것**: 'Smart health monitoring…'은 철회된 FGCS 논문(PI 없음)의 정보가 Rho 교수의 2024년 책 챕터 레코드에 잘못 붙어 있던 경우였다 — 지우지 않고 챕터로 바로잡았다.
    - **새 철회는 Scholar만 봐서는 못 잡는다**: 2026-10 전수 확인 때 프로필에 남은 철회 논문 2편 중 Scholar 제목에 접두가 붙은 것은 1편뿐이었다. sync는 철회 표기가 붙은 경우만 보고하므로, 가끔 `node scripts/check_retractions.cjs`(Crossref)로 확인한다.
13. **검색 등록·애널리틱스**: 네이버 서치어드바이저 등록, Search Console 사이트맵 제출·색인 요청, GA 추가 설정(보존 기간·내부 트래픽·Search Console 연결)은 **하지 않기로 했다**(2026-11-06, 연구실 결정). 검색 노출은 sitemap·robots·본문 프리렌더·한국어 메타만으로 크롤러가 스스로 찾아오는 것에 맡긴다. 다시 하게 되면 사용자에게 먼저 확인할 것.
    - **GA4(`G-G6810EMH75`, 2026-11-06~)**: `src/lib/analytics.ts`가 `LAB_URL` 호스트에서만 gtag.js를 불러온다(개발 서버·localhost는 집계 안 함). 자동 page_view는 끄고(`send_page_view: false`) `App.tsx`의 `PageViewTracker`가 **pathname이 바뀔 때만** `seo-routes.json` 제목으로 보낸다 — Scholar는 필터·검색어를 쿼리에 계속 써서 쿼리까지 보면 타자마다 조회가 쌓인다.
    - 그래서 GA 관리 화면의 향상된 측정 → 페이지 조회 → 고급 설정의 "브라우저 방문 기록 이벤트 기반 페이지 변경"은 **꺼져 있어야** 한다(2026-11-06 끔, 실시간 보고서로 이동당 1건 확인). 다시 켜지면 이동마다 2건씩 집계된다(`_ee` 플래그가 붙은 쪽이 GA 자동 이벤트).
    - gtag 스니펫을 index.html에 직접 붙이지 말 것(이중 로드). 푸터의 GA 사용 고지 문구도 이 구성과 짝이다.
14. **사이트 전체 디자인을 임의로 갈아엎지 말 것**(2026-11-06): 사용자가 "AI로 바이브코딩한 티"를 지워 달라고 해서 학술 편집형(Source Serif/Sans, 카드·알약 태그·아이콘·대문자 소제목 제거, 목록 조판)으로 전 페이지를 다시 짰으나, 미리보기를 본 뒤 "별로"라며 **현재 UI로 롤백**했다(커밋하지 않음). 디자인을 다시 손댈 일이 있으면 전면 교체 대신 한 페이지·한 요소씩 미리보기로 합의하며 진행한다. 미리보기는 `npm run dev`가 WSL의 `/mnt/c` 파일 감시 한도(EMFILE)로 죽으므로, `build:pages` 결과(`dist/`)를 정적 서버로 띄우고 Orca 탭은 `orca-ide tab create --url ...`로 연다(`cmd.exe start`는 Orca 밖의 Windows 브라우저를 연다).

---

## 데이터 최신화 워크플로우

```
1. node scripts/sync_scholar.cjs          # 변경 감지 보고서 확인 (Sites 상태 변경·신규 논문·출판 전환·constants 불일치)
2. node scripts/sync_scholar.cjs --apply  # 반영 (진행 중 상태/신규 출판/출판 전환 + 날짜 상수 자동 갱신)
3. node scripts/update_scholar_metrics.cjs  # citation/JCR 갱신
4. 보고서의 "constants.tsx 불일치"·"저자 표기 차이" 항목이 있으면 수동 반영
5. npm run build 확인 → git commit & push (자동 재배포)
```

---

## 알려진 한계

1. **스크레이핑 구조 의존** — `sync_scholar.cjs`·`update_scholar_metrics.cjs`는 Google Sites 텍스트 구조(제목/저자/`학술지 (상태, 날짜)` 3줄 패턴)와 Scholar HTML 클래스명에 의존. 페이지 구조가 바뀌면 파서 수정 필요.
2. **Google Scholar가 러너 IP를 자주 막는다** — 예약 실행 10회를 로그로 전수 확인한 결과 6회가 Scholar 차단으로 수집 단계에서 멈췄다(2026-07-20, 07-27, 08-10, 08-17, 08-24, 08-31). 통과율 40%이고, 같은 커밋을 1분 간격으로 돌렸을 때 하나는 403, 하나는 성공한 기록이 있다 — 코드가 아니라 러너 IP 운이다. **2026-09-20 이전에는** 차단되면 그 주의 Google Sites 변경까지 통째로 버려졌다. 지금은 재시도(최대 4회, 지수 백오프)와 부분 성공 보존이 들어가 Sites 변경은 반영되고 Scholar 의존 작업만 건너뛴다. 그래도 신규 출판 논문·citation 갱신은 차단된 회차에 들어오지 않으므로, 차단이 여러 번 이어지면 로컬에서 `--apply`를 돌려 당겨와야 한다(로컬 IP는 대체로 차단되지 않음). 2026-10-01부터 주 1회 → 이틀 주기로 바꿔, 회차마다 러너 IP가 새로 걸리는 만큼 수집 기회도 늘었다.
3. **Mi Young Lee 아카이브는 부분 수집** — Scholar 프로필 논문 중 일부만 게재한다(2027-01-01 기준 117편, 작업 규칙 7 참조). 나머지는 sync 보고서에만 나타남. Scholar 쪽 전체 편수는 프로필이 계속 바뀌므로 숫자를 문서에 박아 두지 말고 `node scripts/sync_scholar.cjs` 보고서에서 확인할 것.
4. **프리렌더는 빌드 시점 스냅숏** — 2026-11-06부터 라우트별 HTML에 본문이 들어간다(SSG). Scholar 페이지는 첫 50건만 HTML에 있고 나머지는 Load More로 나온다. 404.html은 본문 없이 빈 셸이다. 화면은 영어라 한국어 검색어는 메타·JSON-LD의 한국어 이름에 기대고 있다.

---

## 작업 이력

세부 내용은 `git log` 참조. 날짜별 요약:

| 날짜 | 요약 |
|------|------|
| 2026-05-07 | 프로젝트 구조 파악, Google Sites 대조로 데이터 불일치 6건 수정, `patch_publications.py`·`fetch_scholar.py` 작성 |
| 2026-06-04 | 2026년 논문 반영, `update_scholar_metrics.cjs` 추가 (citation/JCR 표시) |
| 2026-07-07 | SVIL → PURE 리브랜딩, Vercel → GitHub Pages 이전(조직 저장소 `cau-purelab.github.io`, base path `/`), ISIT 2026 뉴스 추가 |
| 2026-07-11 | Cross-Sector 논문 재투고 반영(→ Alexandria Eng. J.), 업데이트 날짜 배지 추가(Footer 빌드일 + Scholar 데이터일) |
| 2026-07-11 | 전면 감사 6커밋: 데이터 정합성(SHAP Submitted 배지, 스크립트 동기화)·UI 버그(Footer nav, 이미지 매핑)·성능(이미지 23MB→228KB, 번들 633→270KB)·SEO(robots/sitemap/canonical/JSON-LD)·접근성(aria-label, 모달 Escape)·데드코드 삭제 |
| 2026-07-11 | Scholar 아카이브 정밀 점검: bibtex 동일 중복 14건 제거(Rho 485→470), 제목-bibtex 불일치 2건 교정, MYL 논문 bibtex 보강, 연도 미상 "N/A" 표시 |
| 2026-07-12 | 남은 과제 3건 해결 — `sync_scholar.cjs` 신규(Sites/Scholar 자동 대조·출판 전환·constants 정합성 검사·날짜 상수 자동 갱신), `lib.cjs` 공용 유틸 추출, stub이던 `fetch_scholar.py` 삭제. 첫 --apply로 funding_tags 2건 교정(TRUST-SDT→ITRC-26 등), citation 501건 갱신 |
| 2026-07-12 | 2차 개선 — 404 NotFound 라우트 신설, 이미지 lazy loading, Major Publications에 DOI/Scholar 링크 5건, Scholar 페이지 연구 지표 카드(논문 수·인용수·h-index), sync에 빈 URL 보강 기능(MYL 15건 적용), 주간 자동 sync PR 워크플로우(`sync-scholar.yml`)와 배포 전 데이터 검증 게이트(`validate_data.cjs`) 추가 |
| 2026-07-12 | 3차 개선 — Scholar 페이지 연도 필터·Load More 페이지네이션(50건 단위), 뉴스 RSS 피드(`create-rss.cjs`, 빌드 시 feed.xml 생성), Home 히어로 Unsplash 외부 이미지 → 로컬 `hero.webp`(185KB) 교체, MIT LICENSE 추가 |
| 2026-09-17 | 감사 27개 문제군 + UI/UX 검토 반영(커밋 13건), 커스텀 도메인 HTTPS 전환, 라우트별 프리렌더, 아카이브 정리(470→426건), PR CI 신설, 의존성·데이터 PR 3건 머지 |
| 2026-09-17 | 브랜드 자산 재제작 — 연구 분야 일러스트 3장을 직접 그린 SVG로 교체(생성기 워터마크 제거), 내비·푸터로 갈라져 있던 두 마크를 `Logo.tsx` 하나로 통합, 파비콘 크기별 3종과 OG 카드 재생성 |
| 2026-09-17 | 빌드·배포 정비 — 라우트별 정적 HTML 생성(딥링크 404 해소)과 라우트별 SEO 메타 주입, `site.cjs`로 정본 URL·라우트 단일화(sitemap/robots/feed 빌드 생성), `public/CNAME` 추가, CI에 타입체크 게이트·설정 검증·배포 후 스모크 테스트 추가, 주간 sync 워크플로 pipefail + 실패 시 이슈 생성, Dependabot·.gitattributes·.gitignore 정비, 폰트 웨이트 범위 교정(Inter 300~900 / Playfair 400~800), 문서 최신화 |
| 2026-09-18 | 히어로 부제 한 줄 + "and" 앞 줄바꿈, PlatCon-26 뉴스 추가(뉴스 파서가 항목을 조용히 버리던 버그 수정), 연구 분야 일러스트 3장을 사용자 제공 그림으로 교체(SVG → WebP) |
| 2026-09-18 | 문서 모순 정리(HTTPS 한계 서술·site.cjs 주석·README 구조·아카이브 건수·사진 규칙), 데이터 정리(Glow 논문 투고/출판 중복 제거 427→426, 교차 탭 제목 표기 2건 통일, 학술지명 폴백 확장으로 빈칸 9→5건), 검증 경고 43→27건(설계상 다른 url 비교 제거 + 투고/출판 중복 검사 신설), 뉴스 문형 통일 |
| 2026-09-20 | Rho 실적 파이프라인 감사·수리 — 주간 sync 예약 실행 10회 실패를 로그로 전수 분류(Scholar 403 6회 / PR 권한 4회)하고, 이미 해결된 PR 권한을 1순위 원인으로 지목하던 문서·워크플로 주석을 사실에 맞게 교정. 실패 이슈 제목에 원인 구분을 넣어 원인 변화가 묻히지 않게 하고 성공 시 자동 종료, 단계 이름을 수집/검증/PR로 구분, cron 주기를 올리면 안 되는 이유를 주석으로 고정 |
| 2026-09-20 | 수집 복원력 — `fetchText`에 지수 백오프 재시도(403/429/5xx, 지터·Retry-After·대기 예산 60s) 추가. Scholar가 막혀도 Google Sites 수집분은 저장하고 종료 코드 2(부분 성공)로 구분해 PR이 계속 나가게 함. 제목이 바뀐 출판 전환을 토큰 유사도로 탐지(MSTCA 건 78% 겹침·저자 100%로 검출). 보고 모드와 `--apply`가 같은 게이트를 거치게 해 결과 불일치 해소. 연도 미상 보류 항목을 별도 버킷으로 분리. `workflow_dispatch`에 `dry_run`(기본 켬) 추가 |
| 2026-09-20 | Scholar 화면 — 펀딩 집계를 범위 적용 집합에서 세어 "태그에 3건인데 눌러도 빈 화면"을 없앰(칩 수 = 카드 수). 지표 카드에 `419 listed · 3 retracted excluded` 주석을 달아 415/418 혼란 해소. 게재처 미상 5건을 빈칸 대신 `Venue unknown`으로 표기. 진행 중 배지를 원본 표기(`Under Review`)로 되돌리고 검사 순서를 진행 단계 역순으로 정리 |
| 2026-09-20 | 데이터 교정 — 의료 딥페이크 논문이 Sites에서 제목·학술지·상태가 모두 바뀌어 게재 확정(CMC-Computers, Materials & Continua, Accepted Sept. 2026)된 것을 반영(7개월간 `Scientific Reports / Submitted, Feb. 2026`로 노출됐음). Scholar에 연도가 없어 영구히 걸러지던 ECCV-26 워크숍 논문 1건 추가(426→427). 인용수 갱신은 Scholar 429로 보류 |
| 2026-09-20 | Sites `[Conference] Publications` 구역을 sync가 읽게 함 — 지금까지 경계 표시로만 쓰여 투고 중 학회 논문 4편(SEAL/ICDM-26, ODACE/AAAI-27, LAPSE/EACL-27, VLM/WACV-27)이 사이트에 한 번도 나온 적이 없었다. 4편 수동 추가(427→431)하고, 학회 구역에 있으나 아카이브에 없는 논문을 보고하는 섹션을 신설. 아울러 in-review 구역 밖(학회·게재 구역)에 있는 진행 중 논문을 "Sites에서 사라짐"으로 오보하던 문제를 고침(거짓 경보 5건 → 0건) |
| 2026-09-19 | People 멤버 카드를 가로형(사진 왼쪽)·같은 크기로 통일(auto-fit 트랙이 인원 적은 섹션의 카드를 키우던 원인 제거), 연락처 행 왼쪽 정렬, Junyoung Lee 프로필(사진·연락처·관심 분야·링크) |
| 2026-09-20 | 보이스피싱 논문 DOI 부여 + KCI 대조로 저자 4→2명 교정(비슷한 제목의 PlatCon-24 발표와 섞여 있었다), 고속도로 교통량 논문(디지털산업학회지 2025) 아카이브 추가, 학회지 개명(→ 디지털산업학회지) 표기 통일. 두 논문 모두 아카이브에도 넣어 검색되게 함(Rho 431→433) |
| 2026-10-01 | 철회 논문 걷어냄(연구실 요청) — Retraction Watch DB·Crossref·Scholar 세 경로로 아카이브 475건을 전수 대조해 철회 논문이 표시돼 있던 4편뿐임을 확인. 3편 삭제(Rho 433→431, Lee 42→41), 1편('Smart health monitoring…')은 철회된 FGCS 논문 정보가 Rho 교수의 2024년 책 챕터 레코드에 잘못 붙은 것이라 챕터로 바로잡음. 화면의 Retracted 배지·제외 주석 제거. 재유입 방지(`RETRACTED_REMOVED_RECORDS` — sync 자동 추가 제외 + validate 배포 차단), 철회 패턴을 출판사 공지 제목('Retraction Note:' 등)까지 넓힘(지운 논문의 Springer 공지가 Rho 교수 저자로 Scholar에 올라오면 신규 논문으로 들어갈 뻔했다), sync에 철회 표기 감지 보고, Crossref 전수 조회 스크립트 `check_retractions.cjs` 신설 |
| 2026-10-01 | 박형준(Hyungjun Park) 프로필 — 사진(4344×5792 PNG 11MB → 354×472 JPEG 13.5KB, 원본은 `design/photo-source/`에 비커밋 보관), 이메일, 관심 분야(#Machine Unlearning) |
| 2026-10-01 | Scholar 동기화 자동 머지 + 이틀 주기 — 주 1회 PR을 사람이 머지하던 방식(9/28 PR #6이 머지되지 않은 채 쌓임)을 바꿔, 변경이 있으면 배포 게이트(설정·데이터 검증 → 타입체크 → `build:pages`)를 sync 워크플로 안에서 통과시킨 뒤 PR을 만들고 스스로 squash 머지, `deploy.yml`을 workflow_dispatch로 호출(GITHUB_TOKEN 머지는 push 트리거를 깨우지 않음). cron `0 0 * * 1` → `17 0 */2 * *`, 실패 이슈에 빌드·머지·배포 호출 단계 원인 구분 추가, 워크플로·이슈 이름에서 Weekly 제거 |
| 2026-11-06 | 검색 노출 — 라우트 본문 프리렌더(SSG: `entry-server.tsx` + `prerender.cjs`, 브라우저는 hydrate), 라우트 title·description을 `seo-routes.json`으로 단일화(이전에는 Helmet이 정적 메타보다 짧은 설명 "PURE lab at Chung-Ang University." 등으로 덮어써 JS 렌더링 크롤러가 다른 값을 봤다), 홈 제목·설명과 JSON-LD에 한국어 이름(중앙대학교 PURE 연구실·노승민·이미영·중앙대학교) 추가 |
| 2026-11-06 | GA4 연결(`G-G6810EMH75`) — 정식 도메인에서만 로드, 경로 변경 시 수동 page_view(제목은 seo-routes.json), 푸터 사용 고지. 로컬 빌드를 pure.cau.ac.kr로 띄워 수집 요청을 가로채 확인(실제 GA로는 미전송): 경로마다 1건 + GA 자동 이벤트 1건(`_ee`)이 함께 나가 GA 화면의 기록 이벤트 옵션을 꺼야 함 |
| 2026-11-06 | 수상·과제 강조 — 국내 연구실 14곳을 조사(대부분 수상은 뉴스에 한 줄, 과제는 미표기)한 뒤 News에 Honors & Awards 섹션(5건: CISC-W'26 우수논문상, CAU-Junior 우수상, 한국전자거래학회 2025 추계 아이디어 공모전 최우수상·우수논문상, DID 공모전 장려상), Research에 Funded Research Projects(진행 중 4건, 진행 막대·Scholar 펀딩 필터 링크), Home에 최근 수상 3건 + 과제 하이라이트. `FUNDING_LEGEND`의 ITRC-25/26·Convg_Security·SW_Copyright·KIAT-21을 교수 홈페이지 과제명으로 풀이 |
| 2026-11-24 | 숨김 페이지 '학회 투고 플래너'(`tools/conf-planner` → `public/conf-planner/`) — 월간 캘린더 + 런웨이 + 프라이버시·보안 학회 맵. 공식 페이지로 117건 대조(CODASPY 마감 연장, VLDB 초록 마감 누락, 개최일 오류 7건 등 정정), 변경 감지 스크립트, 데이터·화면 분리 |
| 2026-11-24 | 플래너 전수 대조 완료 — 남은 예상 일정 128건을 공식 페이지로 확인(새로 공고된 마감 CoNEXT 2·SC 1건, 개최일·개최지 정정 6건, 링크 오류 정정). 배너를 key-value로, 캘린더에 초록 마감 칩, RSS 2단계 심사 행 추가 |
| 2026-11-24 | 플래너 주간 변경 감지 — `conf-planner-check.yml`(월 09:41 KST)이 공식 페이지의 새 날짜·사라진 날짜를 기준선과 비교해 이슈로 알림(자동 반영·배포 없음). 첫 기준선 265곳, 연속 재실행 오탐 0건·인위적 변경은 검출 확인 |
| 2026-11-26 | 플래너에 결과 발표일 반영 — 목록·월간 캘린더(결과 칩)·상단 요약·상세 표·ICS(결과 발표 추가). 246개 회차를 공식 페이지로 대조해 53건 확정, 178건 미공지, 11건 미확인 |
| 2026-11-29 | 저장소 전체 감사 20건 반영 — 플래너 주소(`#m=`)로 스크립트가 실행되던 구멍 차단. Sites에서 빠진 진행 중 논문 1편 때문에 신규 투고 자동 추가가 통째로 막혀 2026-10~11 동안 5편이 사이트에 못 들어오던 문제 해결(제목이 비슷한 항목만 보류). sync: 출판 전환에 신규 추가와 같은 게이트(프리프린트·PI 저자·철회), 저자 게이트를 저자 단위 비교로(‘Rhodes’ 오탐), 같은 실행 중 중복 추가 방지와 쓰기 전 중복 검사, 학회 구역 파서가 이상한 줄에서 멈추지 않게, 지표 단계 실패가 동기화분을 버리지 않게, checkout 토큰 미보관. 배포: 빌드 산출물 점검을 모든 배포에, 플래너 데이터·커밋본 대조, 정본 도메인 스모크 테스트, 봇 배포 실패 이슈, 빌드 날짜 통일. 화면: Scholar 필터 변경 때 페이지 재생성, `#%` 주소의 빈 화면, 로케일별 숫자 표기의 하이드레이션 불일치, People 모달 링크. 플래너 주간 점검은 이슈를 기준선보다 먼저 만든다. 안 쓰는 코드 정리(이니셜 아바타 등) |
| 2026-11-29 | 2차 감사 20건 반영 — 플래너: 이번 달 예상 마감이 15일 뒤 목록에서 빠지던 버그, AoE 마감 조기 '지남', LICS 2027 공식 마감(1/14·1/21) 반영, 결과를 기다리는 11개 회차 결과일 추가, 확정 회차의 '(예상)' 표식 제거, ICS UID 통일·줄 접기, 주간 점검이 새 페이지와 큰 변경을 보고 없이 흡수하던 문제. sync: 이미 게재된 논문을 Sites 심사 중 구역 항목으로 다시 넣지 않음, 빈 Scholar 상세를 'PI 없음' 대신 수집 실패로. 배포 실패 이슈 자동 종료. 화면: 아카이브 연도·펀딩 정렬·요약 문구, 내비 활성 표시, 로고 id. 문서: 검색엔진 등록 절(하지 않기로 한 결정), 점검 명령 `--no-update` |
| 2026-11-29 | 남겨 둔 작은 항목 7건 — 국문 논문 저자 '노승민'·'이미영'도 PI로 굵게, bibtex 파서가 안쪽 괄호(`{IEEE}`)와 괄호 없는 값(`year = 2024`)을 읽음(아카이브 460건 결과는 그대로), sitemap lastmod(연구·구성원은 생략, 뉴스는 수상 월까지 반영), 인용 수 중복 레코드는 큰 값, sync가 제목 포함 관계로만 같다고 본 최근 행과 철회 보고의 부분 일치를 표시, `patch_publications.py`의 한글 정규화·제목 조각 한 편 일치 강제, 플래너 상단 30일 건수 문구 |
| 2026-12-01 | 플래너 상세 창에 '재투고 경로' — 연간 투고 흐름 게시물(ML·NLP·CV)을 참고해, 결과 발표일 뒤 다음 후보 마감(CVPR→ICCV, ICML→NeurIPS·AAAI 등)과 초록 마감이 결과보다 먼저 오는 경우를 플래너 데이터로 계산해 표시. ARR 학회에는 공식 CFP의 재제출 규칙. 이어서 흐름도(SVG) 추가 — 연간 고리 그림을 먼저 배포했다가 화살표가 헷갈린다는 피드백으로 왼쪽→오른쪽 나무형 흐름도로 교체 |
| 2026-12-02 | 재투고 경로를 B티어 이상 154곳으로 확대 — 주제가 비슷한 학회 19개 묶음(학회 하나는 한 묶음)에서 같은 티어 먼저·결과 발표 뒤 마감 가까운 순 2곳. 흐름도 상자에 티어 표시, '추적 범위'에 묶음 목록. 최종 점검: 결과일 미공지 회차의 후보가 심사 기간과 겹치던 문제(공식 심사 기간으로 결과일 추정), 시작 회차를 다음 투고 가능 회차로. 결과 대기 중 내기 어려운/애매한 학회 목록 추가. 학회별 점검: 묶음 규칙 179곳 중 66곳이 '애매'한 곳을 추천하던 것을 피하게 하고, 같은 급만 두 곳 고르다 8개월 넘게 먼 곳을 추천하던 7곳을 '같은 급 1 + 가장 빠른 1'로 바꿈. 화살표 머리 6px 고정 |
| 2026-12-06 | 교수님 12월 플래너 자료 반영 — 10월판 기반이라 덮어쓰지 않고 `compare-source.cjs`(신설)로 비교해 확정 정보만 공식 페이지로 확인해 넣음: MICCAI 2027(초록 2/11·논문 2/25 PST·결과 6/11·개최 9/27~10/1), SIGGRAPH 2027(제출 양식 1/21·논문 1/28 22:00 UTC·결과 4/5), FAST 2028(Spring 3/16·Fall 9/7 AoE, 결과 6/3·12/7), ECML-PKDD 2027 Journal Track(1/31 AoE까지 상시 접수 — 예상 2회차를 한 행으로). 교수님 값 중 SIGCOMM 결과 7/18(게재일)·COLM 2027(2026 값)·ECML 개최일(옛 값)·MobiCom Winter 제거는 공식 원문과 달라 따르지 않음. 빌드: `drop` 오버라이드, 이름 바뀐 사이클의 옛 대조 기록 제외, 메모 확인일 표식과 상세 창 '확인일'을 `checked`에서(전에는 [11/24]·11-23 고정이라 11/24·11/29 대조분 19곳의 확인일이 틀리게 보였다) |
| 2026-12-06 | 플래너 재점검 — 확정 마감·결과일 전부를 공식 페이지에 다시 대조하고(285곳), 주간 점검 이슈 #20의 새 날짜 47건과 2027-04까지의 예상 마감 35건의 공식 사이트를 직접 찾음. 정정: ACISP 2027 Round 1 연장(11/30→12/7), ECAI 2027 CFP 공개(4/14→초록 4/26·본문 4/30, 결과 7/15→7/16), ASE 2027 초록 3/4 신설, IROS 2027 개최 9/27~(공식 사이트 개설), OSDI 마감 시각(22:59 UTC). 예상→확정: ESORICS 2027(Winter 1/8·Spring 4/20), SIGMOD 2028(4라운드, 첫 마감 1/17, 2028-06 서울), PODC 2027(2/2·2/8). PODS 2027 Cycle 2 결과일을 다른 학회처럼 첫 통보(2/8)로. 이번 주 b57a88e가 상세 창 상태를 예상 단계로 되돌리던 회귀(주석이 코드를 삼킴) 수정, `compare-source.cjs`가 같은 이름 사이클(VLDB 월별)을 첫 행과 비교하던 오보 수정, 공식 주소가 있는데 '이전 회차 링크라 제거함. 공식 페이지 게시 전.'이 남던 16곳 정리 |
| 2026-12-06 | 플래너 기본 화면을 모든 필터 '전체'로(사용자 요청) — 전에는 범위가 '연구실 관심'(★)으로 시작해 처음 연 사람에게 일부 학회만 보였다. 범위를 고르지 않은 예전 링크도 '전체'로 열린다 |
| 2027-01-01 | 논문 목록 갱신(지도교수 요청) — 이교수님 Scholar 247행을 본인 홈페이지 목록·Crossref·KCI로 대조해 76편 추가(41→117). 노교수님 440→445편: 게재 2편 추가(머신 언러닝 법적 지위, Fine-Grained Breed), 게재 전환 2편(의료 딥페이크, SEAL), 채택 LAPSE(EACL-27)·HCI-27, 투고 RSS-27 2편, 투고처 변경(CVPR-27·IJCAI-27), 준비 중으로 되돌아간 4편. sync 파서가 Accepted·Preparation 표기를 읽게 함. 2027년 과제 태그 풀이 추가 |
| 2027-01-01 | 플래너 재점검 — 이슈 #20의 "날짜 사라짐" 17건은 점검기가 빈 200 응답을 정상으로 읽은 오보라 점검기를 고치고 기준선 59곳을 복원. 공식 페이지 재대조로 예상 15개 회차를 확정(CCS 1/11·1/15, KDD 1/18·1/25, CRYPTO 2/4·2/11 등), ICME 1/10 연장, TCHES 2027/3 2/15 연기·2027/4 취소, ICSE 2028 하루 당김, 결과일 20건 안팎 추가·정정, GLOBECOM 개최지 오류(아부다비 → 시드니) 정정, 2028 예상 회차 14개 추가. Dependabot PR #18·#19 머지 |
| 2026-10-06 | Rho 교수 개인 홈페이지(https://seungminrho.vercel.app/)를 People 카드 Website 링크와 JSON-LD Person `url`에 반영(카드 링크는 원래 Google Sites — Google Sites는 sync 기준 소스로만 남음), `create-pages-404.cjs` 허용 origin에 추가 |
