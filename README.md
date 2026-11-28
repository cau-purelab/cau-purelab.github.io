# PURE(Privacy, Unlearning, and Robust Engineering Lab) Website

중앙대학교 **PURE(Privacy, Unlearning, and Robust Engineering Lab)**의 공식 홈페이지 프로젝트입니다.
노승민 교수님 지도하에 **Privacy-Preserving AI, Machine Unlearning, Robust AI Engineering** 분야를 연구하는 연구실의 정보를 제공합니다.

🔗 **Live Site:** https://pure.cau.ac.kr/ (GitHub Pages 커스텀 도메인)

> **도메인 현황 (2026-09-17 전환 완료)**
> - 커스텀 도메인 `pure.cau.ac.kr`의 Let's Encrypt 인증서가 발급되었고(2026-09-16, 만료 2026-12-16),
>   **Enforce HTTPS가 켜져 있어 `http://`는 `https://`로 301 이동한다.**
> - 코드의 정본 URL 4곳(`scripts/site.cjs`의 `SITE_URL`, `src/constants.tsx`의 `LAB_URL`,
>   `package.json`의 `homepage`, `index.html`의 canonical/og/JSON-LD)은 모두 `https://pure.cau.ac.kr`로 전환했다.
> - `https://cau-purelab.github.io/`는 커스텀 도메인으로 301 이동한다(GitHub Pages 기본 동작).
> - 커스텀 도메인은 `public/CNAME`에도 기록해 둔다 — 설정이 유실되면 이 파일이 복구 근거다.
> - 장애 점검: `curl -sIv https://pure.cau.ac.kr/` (인증서 subject가 `CN=pure.cau.ac.kr`이면 정상)

---

## 🛠 Tech Stack (기술 스택)

- **Framework**: React 19 (TypeScript)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Routing**: React Router v7
- **SEO**: React Helmet Async
- **Icons**: Lucide React
- **Deployment**: GitHub Pages

---

## 📂 Project Structure (폴더 구조)

```bash
├── public/
│   ├── assets/          # 배포되는 정적 이미지 (Vite가 최적화하지 않고 그대로 복사)
│   │   ├── *.jpg            # 구성원 프로필 사진 (파일명 = MEMBERS의 name)
│   │   ├── hero.webp        # Home 히어로 배경 (1400×933)
│   │   ├── privacy-preserving-ai.webp    # 연구 분야 일러스트 3장 (각 1600×900,
│   │   ├── machine-unlearning.webp       #   파일명 = RESEARCH_AREAS의 id)
│   │   ├── robust-ai-engineering.webp    #
│   │   ├── favicon-16.png / favicon-32.png / favicon.png  # 파비콘 3종 (16·32·512px)
│   │   └── og-image.png     # Open Graph 대표 이미지 (1200×630)
│   ├── CNAME            # 커스텀 도메인 (설정 유실 시 복구 근거)
│   └── .nojekyll        # GitHub Pages의 Jekyll 처리 비활성화
├── src/
│   ├── components/      # 재사용 가능한 UI 컴포넌트
│   │   ├── Navbar.tsx       # 상단 네비게이션
│   │   ├── Footer.tsx       # 하단 정보 (빌드일 표시)
│   │   ├── Logo.tsx         # 브랜드 마크/락업 (LogoMark·LogoLockup — 내비와 푸터가 공유)
│   │   ├── PageHeader.tsx   # 페이지 공용 헤더 (eyebrow/h1/설명/액션)
│   │   ├── AwardItem.tsx    # 수상 항목 (News용 전체형 / Home용 요약형)
│   │   ├── ProjectCard.tsx  # 과제 카드 (Research용 전체형 / Home용 요약형)
│   │   └── SEO.tsx          # 메타태그 및 Open Graph 설정
│   ├── pages/           # 각 라우트별 페이지
│   │   ├── Home.tsx         # 메인 (통계, 최근 수상·진행 과제, 최신 뉴스 4건, 채용 공고)
│   │   ├── Research.tsx     # 연구 분야 소개 + 진행 중 과제(#projects)
│   │   ├── People.tsx       # 구성원 소개 (직급별 분류)
│   │   ├── Publications.tsx # 주요 논문 하이라이트
│   │   ├── ScholarPublications.tsx # 전체 논문 아카이브, citation/JCR 표시
│   │   ├── News.tsx         # 수상 내역(#awards) + 전체 뉴스 아카이브 (연도별 그룹화)
│   │   └── NotFound.tsx     # 404 페이지 (noindex로 내보내 soft-404 색인 방지)
│   ├── lib/
│   │   ├── bibtex.ts        # BibTeX 파싱·저자 표기 유틸 (논문을 그리는 세 페이지가 공유)
│   │   ├── clipboard.ts     # 클립보드 복사 (비보안 오리진·구형 브라우저용 폴백 포함)
│   │   ├── seo.ts           # 경로 → title·description 조회 (SEO 컴포넌트·GA page_view 공용)
│   │   └── analytics.ts     # Google Analytics 4 — 정식 도메인에서만 로드, 경로 변경 시 page_view
│   ├── data/
│   │   ├── publications.json # 교수별 전체 논문, 진행 중 논문, citation/JCR 지표
│   │   ├── seo-routes.json   # 라우트별 <title>·description의 단일 출처 (SEO 컴포넌트·정적 HTML·sitemap이 공유)
│   │   ├── awards.ts         # 수상 내역 (Home 하이라이트, News #awards)
│   │   └── projects.ts       # 진행 중 정부 과제 (Home 하이라이트, Research #projects)
│   ├── constants.tsx    # ⚡ 핵심 데이터 파일 (멤버, 논문, 뉴스 등 데이터 관리)
│   ├── types.ts         # TypeScript 인터페이스 정의
│   ├── App.tsx          # 라우팅 설정 (라우터는 main.tsx·entry-server.tsx가 감쌈)
│   ├── main.tsx         # 브라우저 진입점 (HelmetProvider + BrowserRouter, 프리렌더된 본문은 hydrate)
│   ├── entry-server.tsx # 빌드 시 프리렌더 진입점 (StaticRouter, 브라우저 번들에는 안 들어감)
│   ├── index.css        # Tailwind 지시문 + 전역 스타일 (내비 높이, 히어로 애니메이션, 동작 줄이기)
│   └── vite-env.d.ts    # Vite 클라이언트 타입 + __BUILD_DATE__ 선언
├── scripts/
│   ├── site.cjs                   # 정본 URL(SITE_URL) + 라우트 목록의 단일 출처, 설정 정합성 검사
│   ├── create-pages-404.cjs       # 라우트별 정적 HTML(메타) + 404.html + sitemap.xml + robots.txt 생성
│   ├── prerender.cjs              # 라우트별 HTML의 #root에 React로 렌더한 본문을 채움 (SSG)
│   ├── create-rss.cjs             # NEWS 배열 → dist/feed.xml (RSS 2.0)
│   ├── validate_data.cjs          # publications.json 무결성 검증 (배포 전 CI 게이트)
│   ├── sync_scholar.cjs           # Google Sites/Scholar 대조 → 논문 데이터 동기화 (이틀마다 워크플로가 실행)
│   ├── update_scholar_metrics.cjs # Google Scholar citation 및 공개 JCR 라벨 갱신
│   ├── check_retractions.cjs      # 아카이브에 철회 논문이 섞였는지 Crossref 전수 조회 (보고만)
│   ├── lib.cjs                    # 스크립트 공용 유틸 (fetchText/normalize/titlesMatch/fetchScholarRows 등)
│   ├── test_sync.cjs              # sync 판정 규칙 오프라인 테스트 (npm test — CI·배포·sync가 실행)
│   ├── check-build.sh             # 빌드 산출물 점검 (플래너 대조·라우트 HTML·canonical·번들 예산 — CI·배포·sync가 실행)
│   └── patch_publications.py      # 논문 데이터 일회성 수정/보강 (Python)
├── .github/
│   ├── workflows/
│   │   ├── deploy.yml             # main push → 검증·타입체크·빌드·배포·스모크 테스트
│   │   ├── ci.yml                 # PR 검증 (배포 없이 같은 게이트 + 산출물·번들 예산 점검)
│   │   ├── sync-scholar.yml       # 이틀마다 논문 데이터 동기화 → 검증 통과 시 PR 자동 머지·배포
│   │   └── conf-planner-check.yml # 주 1회 학회 공식 페이지 변경 감지 → 이슈 (숨김 플래너용, 자동 반영 없음)
│   └── dependabot.yml             # 의존성·액션 버전 자동 갱신 PR 설정 (npm major는 제외)
├── tools/
│   └── conf-planner/              # 숨김 페이지 '학회 투고 플래너' 원본 (data/*.json + template.html → build.cjs → public/conf-planner/)
├── docs/
│   └── archive-cleanup-2026-09.md # 논문 아카이브 1회성 정리 기록 (제거·보류 판단 근거)
├── CLAUDE.md            # 작업 가이드 (규칙, 아키텍처, 알려진 한계, 작업 이력)
├── CREDITS.md           # 배포 이미지의 출처·라이선스 기록 — 이미지 추가 시 함께 갱신
├── LICENSE              # MIT
├── index.html           # SPA 진입 HTML. SEO 메타·JSON-LD의 원본이며 빌드가 라우트별 값으로 치환한다
├── package.json         # 스크립트 7개 (dev / build / build:pages / preview / typecheck / validate / test)
├── vite.config.ts       # __BUILD_DATE__ 주입(build:pages가 정한 BUILD_DATE), SSR 번들 설정
├── tsconfig.json        # TypeScript 설정 (tsconfig.node.json은 빌드 도구용)
├── postcss.config.js    # Tailwind·autoprefixer 파이프라인
├── tailwind.config.js   # 스타일링 설정
├── .npmrc               # legacy-peer-deps=true — React 19 peer-deps 충돌 회피
└── .gitattributes       # 저장소에는 LF로만 저장, 바이너리 자산은 변환 금지
```

---

## 📝 Features (주요 기능)

1.  **Home (`/`)**
    *   연구실 소개 및 Hero 섹션
    *   실시간 연구 실적 통계 (Publications, Researchers 수 자동 계산)
    *   최신 뉴스 (최근 4건) 및 채용 공고(Join Us) 섹션

2.  **Research (`/research`)**
    *   주요 연구 분야 소개 (Privacy-Preserving AI, Machine Unlearning, Robust AI Engineering)
    *   연구 분야별 설명 및 관련 리소스 링크 제공

3.  **People (`/people`)**
    *   직급별 멤버 분류 (PI, Co-PI, PhD, Master, Undergraduate)
    *   이메일, 웹사이트, GitHub 링크를 텍스트 형태로 깔끔하게 제공
    *   PI/Co-PI 카드의 Publications 모달에서 논문, BibTeX, citation, JCR 라벨 표시

4.  **Publications (`/publications`)**
    *   `src/constants.tsx`의 `PUBLICATIONS` 배열 기반 주요 논문 하이라이트
    *   연구실 멤버 저자 강조 표시
    *   전체 아카이브(`/scholar`)로 이동하는 링크 제공

5.  **Scholar (`/scholar`)**
    *   `src/data/publications.json` 기반 전체 논문 아카이브
    *   교수별 탭(Seungmin Rho / Mi Young Lee)
    *   펀딩 태그 필터, 검색, 연도/제목/펀딩 정렬
    *   Google Scholar citation 수와 공개 Google Sites JCR 라벨 표시
    *   BibTeX 인용구 보기 및 원클릭 복사 기능
    *   진행 중 논문은 `is_progress: true`로 구분

6.  **News (`/news`)**
    *   연구실의 모든 소식을 연도별로 정리하여 제공

7.  **SEO & Sharing**
    *   Open Graph 적용: 카카오톡, 슬랙 등 링크 공유 시 연구실 미리보기 카드(이미지/설명) 표시
    *   빌드 시 `scripts/create-pages-404.cjs`가 라우트별 정적 HTML(`research.html`, `people.html` …)을 만든다.
        GitHub Pages가 확장자 없는 경로를 이 파일로 200 서빙하므로 딥링크가 404가 되지 않고,
        JS를 실행하지 않는 크롤러·링크 미리보기 스크래퍼도 페이지별 title/description/og 태그를 본다.
    *   이어서 `scripts/prerender.cjs`가 각 라우트를 React로 렌더해(`src/entry-server.tsx`) 본문을 `#root`에 넣는다.
        JS를 거의 실행하지 않는 네이버 Yeti도 본문을 읽고, 브라우저는 그 DOM을 hydrate해 그대로 쓴다.
        렌더된 title·description이 `src/data/seo-routes.json`과 다르면 빌드가 멈춘다.
    *   제목·설명은 `src/data/seo-routes.json` 한 곳에서 고친다. 홈 제목과 설명, JSON-LD의 `alternateName`에
        한국어 이름(중앙대학교 PURE 연구실·노승민·이미영)을 넣어 한국어 검색어로도 찾히게 했다.
    *   `sitemap.xml`·`robots.txt`·`feed.xml`도 같은 빌드 단계에서 `scripts/site.cjs`의 `SITE_URL` 기준으로 생성된다
        (public/ 에 정적 파일로 두지 않는다 — 도메인이 코드 여러 곳에 흩어지는 것을 막기 위함).

---

## ⚙️ Data Management (데이터 수정 방법)

이 프로젝트는 별도의 백엔드 없이 정적 데이터 파일을 직접 관리합니다.

*   **멤버 추가/수정**: `MEMBERS` 배열 수정. (이미지는 `public/assets`에 넣고 경로 지정)
*   **주요 논문 업데이트**: `src/constants.tsx`의 `PUBLICATIONS` 배열에 객체 추가.
*   **전체 Scholar 아카이브 업데이트**: `src/data/publications.json`의 교수별 배열 수정.
*   **진행 중 논문**: `{ title, author, journal, status, funding_tags, year, is_progress: true }` 형태로 추가.
*   **성과 지표 업데이트**: `node scripts/update_scholar_metrics.cjs` 실행.
    *   `citations`: Google Scholar 프로필의 citation 수
    *   `jcr`: 공개 Google Sites에 표시된 `SCIE/SSCI ... Top ...%` 라벨
    *   `jcr_source`: JCR 라벨을 가져온 공개 페이지 URL
*   **뉴스 업데이트**: `NEWS` 배열에 소식 추가. **화면은 배열 순서를 그대로 쓰므로 최신 항목을 배열 맨 위에 넣을 것**
    (정렬해 주는 코드는 RSS 생성 스크립트뿐이다).
*   **연구 분야 수정**: `RESEARCH_AREAS` 배열 수정.

---

## 🚀 Getting Started (설치 및 실행)

로컬 환경에서 프로젝트를 실행하려면 다음 순서를 따르세요.

1.  **저장소 클론**
    ```bash
    git clone https://github.com/cau-purelab/cau-purelab.github.io.git
    cd cau-purelab.github.io
    ```

2.  **패키지 설치**
    (React 19 호환성을 위해 `--legacy-peer-deps` 옵션 사용 권장)
    ```bash
    npm install --legacy-peer-deps
    ```

3.  **개발 서버 실행**
    ```bash
    npm run dev
    ```
    브라우저에서 `http://localhost:5173` 접속

4.  **빌드 (배포용)**
    ```bash
    npm run build:pages   # vite build + 라우트별 HTML/404/sitemap/robots/feed 생성 (CI와 동일)
    ```
    `npm run build`는 vite 빌드만 하므로 배포 산출물 검증에는 `build:pages`를 쓸 것.

5.  **커밋 전 검증**
    ```bash
    npm run typecheck   # tsc --noEmit (CI 게이트와 동일)
    npm run validate    # 정본 URL 정합성 + publications.json 무결성
    ```

    > Windows와 WSL은 `node_modules`를 공유할 수 없다(네이티브 rollup 바이너리가 다름).
    > 환경을 바꿔 작업할 때는 `rm -rf node_modules && npm ci --legacy-peer-deps`.

6.  **Scholar 성과 지표 갱신**
    ```bash
    node scripts/update_scholar_metrics.cjs
    ```
    Google Scholar citation 수와 공개 Google Sites JCR 라벨을 `src/data/publications.json`에 반영합니다.

---

## ☁️ Deployment (배포)

이 프로젝트는 **GitHub Pages** organization site로 배포됩니다.

1.  GitHub의 `main` 브랜치에 코드를 푸시(Push)합니다. **main push = 즉시 라이브 반영**입니다.
2.  **Settings > Pages > Build and deployment > Source**가 `GitHub Actions`여야 합니다.
3.  `.github/workflows/deploy.yml`이 다음 순서로 실행됩니다.
    `site.cjs 설정 검증` → `validate_data.cjs` → `npm ci` → `npm run typecheck` → `npm run build:pages`
    → Pages 배포 → **스모크 테스트**(홈·딥링크 5개·feed.xml·sitemap.xml·robots.txt가 200인지 확인)
4.  스모크 테스트가 실패하면 워크플로가 빨간불이 됩니다 — 딥링크 404 회귀를 여기서 잡습니다.
5.  `deploy.yml`은 main push에만 반응하므로, **PR 검증은 `.github/workflows/ci.yml`**이 맡습니다.
    배포 없이 같은 게이트(설정·데이터 검증 → 타입체크 → `build:pages`)를 돌리고,
    추가로 빌드 산출물(라우트별 HTML·canonical 구분·404 noindex)과 초기 번들 예산(gzip 130KB)을 확인합니다.

### 필요한 저장소 설정 (코드로 못 고치는 것)

*   **Settings → Actions → General → Workflow permissions**
    → `Allow GitHub Actions to create and approve pull requests` **켜기**. — ✅ 켜져 있음(확인됨).
    2026-09-16 실행에서 기본 GITHUB_TOKEN으로 PR #4가 생성·머지된 것으로 확인했습니다.
    다시 끄면 Scholar 동기화(`sync-scholar.yml`)가 PR 생성 단계에서 실패하고
    데이터는 `auto/scholar-sync` 브랜치에만 쌓입니다.
*   자동 머지는 GitHub의 "Allow auto-merge" 설정이나 브랜치 보호 규칙을 쓰지 않습니다 — 동기화 워크플로가
    `gh pr merge`로 직접 머지합니다. 나중에 main에 리뷰 필수 같은 보호 규칙을 걸면 이 머지가 막히니 함께 조정하세요.
*   **Settings → Pages → Custom domain**: `pure.cau.ac.kr` (인증서 발급 후 `Enforce HTTPS` 체크)

### Scholar 동기화 (`sync-scholar.yml`)

홀수일 00:17 UTC(09:17 KST) 예정, 즉 대략 이틀마다 Google Sites/Scholar를 대조합니다(31일과 다음 달 1일은 연달아 돕니다).
변경이 있으면 배포와 같은 게이트(설정·데이터 검증 → 타입체크 → `build:pages`)를 먼저 통과시킨 뒤
`auto/scholar-sync` 브랜치로 PR을 열고, **곧바로 스스로 squash 머지하고 배포 워크플로를 호출합니다**(2026-10-01부터 — 그 전에는 주 1회 PR을 사람이 머지했습니다).
PR은 기록으로 남고 본문이 그 실행의 sync 보고서입니다. 수동 확인이 필요한 항목(이미영 교수 신규 논문, 학회 투고 누락, 철회 표기 등)은 여기에 적힙니다.
GitHub의 예약 실행은 정시를 보장하지 않고 밀립니다(실측 지연 1시간 24분~12시간 40분).
수동 실행(`workflow_dispatch`)은 기본이 `dry_run`이라 보고만 하고 데이터·PR을 건드리지 않습니다.

*   배포를 워크플로가 직접 부르는 이유: `GITHUB_TOKEN`으로 한 머지는 main push여도 `deploy.yml`을 깨우지 않습니다.
    같은 이유로 이 워크플로가 만든 PR에는 `ci.yml`도 돌지 않아서, 게이트를 동기화 워크플로 안에서 돌립니다.

*   **남은 실패 원인은 Google Scholar 차단 하나입니다.** 예약 실행 10회 중 6회가 차단으로 수집 단계에서 멈췄습니다(통과율 40%).
    **차단돼도 그 회차를 통째로 잃지는 않습니다** — Google Sites 기반 변경은 반영되고 Scholar가 필요한 작업만 건너뛰며
    종료 코드 2(부분 성공)로 끝나, 워크플로가 `(부분 — Scholar 미수집)` 표기를 단 PR을 계속 만들고 머지합니다.
    종료 코드는 0 정상 · 2 부분 성공 · 1 치명적 실패입니다.
    차단이 여러 번 이어져 신규 논문·citation이 밀리면 로컬에서 당겨오세요.
    ```bash
    node scripts/sync_scholar.cjs --apply && node scripts/update_scholar_metrics.cjs
    ```
*   예전에는 "cron 주기를 올리지 마세요"였습니다 — `update_scholar_metrics.cjs`가 매번 `publications.json`을 다시 써서
    citation 숫자만 바뀐 PR이 거의 매일 열리고 검토가 무의미해진다는 이유였습니다. 자동 머지로 사람이 검토할 PR이 없어져 이틀 주기로 당겼습니다.
*   종료 코드 1이나 그 뒤 단계가 깨지면 워크플로가 이슈를 자동 생성합니다. 제목에 원인 구분이 붙고
    (수집 차단 / 데이터 검증 실패 / 빌드 검증 실패 / PR 생성 실패 / 자동 머지 실패 / 배포 호출 실패 등),
    같은 원인이면 코멘트만 쌓이며, 다시 성공하면 닫힙니다.
    ⚠ **Scholar 차단만 일어난 회차는 부분 성공(코드 2)이라 초록 실행으로 끝나고 이슈가 열리지 않습니다.**
    차단이 이어지는지 보려면 실행 로그의 `::warning::`을 확인하세요.
*   실행 로그는 `gh run view <id> --log`로는 비어 보입니다.
    `gh api repos/cau-purelab/cau-purelab.github.io/actions/runs/<id>/logs > logs.zip`으로 받으세요.

### 도메인 전환 이력 (2026-09-17 완료)

1.  인증서 발급 확인 — `curl -sIv https://pure.cau.ac.kr/` 의 subject가 `CN=pure.cau.ac.kr`. ✅
2.  Settings → Pages → **Enforce HTTPS** 켬. ✅
3.  도메인 문자열 4곳을 `https://pure.cau.ac.kr`로 교체. ✅
    (`scripts/site.cjs`의 `SITE_URL`, `src/constants.tsx`의 `LAB_URL`, `package.json`의 `homepage`,
    `index.html`의 canonical / og:url / og:image / twitter:image / JSON-LD `url`·`logo`)
    **한 곳만 바꾸면 빌드가 실패한다** — `scripts/site.cjs`가 `LAB_URL`과 대조하고,
    `create-pages-404.cjs`가 index.html의 잔여 도메인을 검사한다.
4.  `npm run build:pages`로 `dist/sitemap.xml`·`feed.xml`·라우트 HTML의 URL이 모두 바뀐 것을 확인. ✅
5.  배포 후 Google Search Console에 sitemap 재제출 — **하지 않기로 함** (아래 "검색엔진 등록" 참고).

### 검색엔진 등록 (하지 않기로 함, 2026-11-06)

연구실 결정으로 네이버 서치어드바이저 등록, Search Console 사이트맵 제출·색인 요청은 하지 않는다(CLAUDE.md 작업 규칙 13).
검색 노출은 sitemap·robots·본문 프리렌더·한국어 메타에 맡긴다.

*   Google 소유 확인은 이미 되어 있다: `index.html`의 `google-site-verification` 메타 태그와 `public/googled74444b38c6d2830.html`.
*   네이버를 나중에 등록하게 되면 `index.html`의 `naver-site-verification` 주석에 발급받은 토큰을 넣고 주석을 해제한다. 다시 하기 전에 연구실에 먼저 확인할 것.

---

## 📞 Contact

*   **Principal Investigator**: Prof. Seungmin Rho
*   **Email**: purelab.cau@gmail.com
*   **Location**: Room B105-1, Bldg. 310, Chung-Ang University, Seoul, Korea
