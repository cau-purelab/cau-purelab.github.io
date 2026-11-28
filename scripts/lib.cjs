// scripts 공용 유틸 — sync_scholar.cjs / update_scholar_metrics.cjs에서 사용
const PROFILES = {
  'Seungmin Rho': 'k5aAQxUAAAAJ',
  'Mi Young Lee': 'bxWgGnoAAAAJ',
};

const SITES_URL = 'https://sites.google.com/view/seungminrho/home';

// PI 이름 표기 변형 — Scholar 상세의 Authors 필드에 하나도 없으면 타인/동명이인 논문으로 본다.
// (src/constants.tsx의 PI_NAME_VARIANTS와 같은 목적. 스크립트에서 tsx를 import할 수 없어 여기 둔다.
//  'M. Lee'처럼 과도하게 일반적인 표기는 오탐이 많아 제외한다.)
const PI_NAME_VARIANTS = {
  'Seungmin Rho': ['Seungmin Rho', 'Rho, Seungmin', 'S Rho', 'S. Rho', 'SM Rho', 'S.M. Rho'],
  'Mi Young Lee': ['Mi Young Lee', 'Lee, Mi Young', 'Mi-Young Lee', 'Miyoung Lee', 'MY Lee', 'M.Y. Lee', 'M. Y. Lee'],
};

// 논문이 아닌 Scholar 레코드(환영사·위원회 명단·특집호 서문 등) 제목 패턴
// 주의: 2026-09-17 실행에서 'CUTE 2010 Organization'·'Future Information Technology (24 Papers)' 계열이
// 통과해 PR에 섞였다. 학회 조직 명단과 논문집 묶음 레코드를 추가로 막는다.
const FRONT_MATTER_TITLE =
  /^welcome to|welcome message|program committee|organizing committee|^message from|reviewers?$|committees?(\s*\(|$)|guest editorial|special (issue|section)|^preface|^foreword|\borganization$|\(\d+\s*papers?\)|^(front|back)\s*matter|table of contents|author index|^proceedings of/i;

// 철회 논문·철회 공지 제목 패턴. Scholar는 원 논문 제목에 'RETRACTED ARTICLE:' 같은 접두를 붙이고, 출판사는 공지를
// 'Retraction Note: X' / 'Retraction notice to “X” […]' / 'Notice of Retraction: X' 같은 별도 레코드로 낸다.
// 공지도 원 논문 저자 이름으로 나와 Scholar 프로필에 올라오므로(지운 Intrusion 논문의 Springer 공지는 Rho 교수가 저자다)
// 'retracted'로 시작하는 것만 보던 예전 패턴으로는 공지가 신규 논문으로 자동 추가될 수 있었다.
// 'Retraction in science…', 'Withdrawn from…' 같은 보통 제목은 피하려고 그 낱말 뒤에 구두점·따옴표를 요구한다.
const RETRACTED_TITLE =
  /^\s*\[?\s*(?:retracted(?:\s+article)?\b|retraction(?:\s+(?:note|notice))?(?:\s+(?:to|of|for))?\s*[:\]“‘"']|(?:notice|statement)\s+of\s+retraction\b|withdrawn\s*[:\]])/i;
// 위 패턴의 머리를 떼어 낸다 — 남는 것이 원 논문 제목이다(공지는 뒤에 서지 사항이 붙기도 해 대조는 titlesMatch로 한다)
const RETRACTED_PREFIX =
  /^\s*\[?\s*(?:retracted(?:\s+article)?|retraction(?:\s+(?:note|notice))?(?:\s+(?:to|of|for))?|(?:notice|statement)\s+of\s+retraction|withdrawn)\s*\]?\s*[:\-–—]?\s*/i;

// 철회 논문은 아카이브에 싣지 않는다(2026-10-01 연구실 요청 — docs/archive-cleanup-2026-09.md 4절).
// 아래 논문들은 지웠지만 Scholar 프로필에 남아 있으면 sync가 돌 때마다 신규 후보로 다시 잡는다. 지금 이들을 막는 것은
// 철회 접두(프로필에 남은 Rho 2편 중 접두가 붙은 것은 1편뿐이다), 연도 하한(MIN_AUTO_ADD_YEAR), 자동 추가 대상 제한이라
// 그 설정이 바뀌면 되살아난다. 그래서 Scholar 레코드 ID(citation_for_view 값)로 지목해 영구히 뺀다.
// 아카이브 url이 DOI 주소인 논문을 지울 때는 교수 Scholar 프로필에서 같은 논문 행을 찾아 그 행의 ID를 적는다.
// 제목으로 막지 않는 이유: 넷째 철회 논문 'Smart health monitoring and management system: toward…'(FGCS, Din·Paul)는
// 아카이브 항목이 실은 같은 제목으로 시작하는 2024년 책 챕터(Rho 교수 공저)의 Scholar 레코드였다 — bibtex만 잘못
// 붙어 있어 그 정보를 걷어내고 챕터로 바로잡았다. 제목 포함 판정은 이 멀쩡한 챕터까지 막는다.
const RETRACTED_REMOVED_RECORDS = new Set([
  'k5aAQxUAAAAJ:jE2MZjpN3IcC', // Intrusion detection based on machine learning in the IoT — J. Supercomputing, 2024 철회
  'k5aAQxUAAAAJ:SnGPuo6Feq8C', // A Rapid AI-Based CAD System for COVID-19 Classification — Behavioural Neurology, 2023 철회
  // Vision Sensor-Based Real-Time Fire Detection — Comput. Intell. Neurosci., 2023 철회.
  // 2026-10-01 현재 Lee 프로필에서 레코드가 사라졌지만(상세 주소가 404) 다시 나타날 수 있어 함께 막는다.
  'bxWgGnoAAAAJ:NJ774b8OgUMC',
]);

// 프리프린트·국내 학술발표 등 정식 출판물로 볼 수 없는 레코드
const PREPRINT_VENUE = /arxiv|preprint|학술발표|학술대회/i;

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';

function decodeHtml(value) {
  return String(value || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\u00a0/g, ' ');
}

function stripTags(value) {
  return String(value || '').replace(/<[^>]*>/g, '');
}

function normalize(value) {
  return decodeHtml(stripTags(value))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '')
    .trim();
}

// 정규화 제목끼리 동일하거나, 40자 이상일 때 한쪽이 다른 쪽을 포함하면 같은 논문으로 간주.
// 이 판정만 자동 반영(출판 전환·URL 보강·중복 제외)에 쓰이므로 느슨하게 만들지 않는다.
// 제목이 손질된 경우는 아래 renameCandidate가 따로 보고만 한다.
function titlesMatch(normA, normB) {
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  const minLength = Math.min(normA.length, normB.length);
  return minLength >= 40 && (normA.includes(normB) || normB.includes(normA));
}

// ──────────────────────────────────────────────
// 제목 변경 탐지 — 투고 제목이 손질된 채 출판된 논문 찾기
// ──────────────────────────────────────────────
// 예: "MSTCA Framework: Advancing Medical Deepfake Detection with Multiscale Spatial Transformers
//      and Convolutional Attention" (Scientific Reports, Submitted)
//   → "Medical Deepfake Detection with Multiscale Spatial Transformers and Cross-Attention"
//      (CMC, Accepted)
// titlesMatch로는 잡히지 않아 "Sites에서 사라졌으나 Scholar에도 없음" 경고만 반복됐다.

// 복수형 s를 떼어 "transformers/transformer"를 같은 토큰으로 본다.
const stemToken = token =>
  token.length >= 4 && token.endsWith('s') && !token.endsWith('ss') ? token.slice(0, -1) : token;

// 어느 논문 제목에나 흔해 식별에 도움이 안 되는 단어 — 겹쳐도 같은 논문이라는 근거가 못 된다.
// 목록도 stemToken을 거쳐 저장한다. 그러지 않으면 'analysis'가 'analysi'로 잘려 불용어를 빠져나간다.
const TITLE_STOPWORDS = new Set(
  [
    'a', 'an', 'the', 'and', 'or', 'of', 'for', 'in', 'on', 'with', 'to', 'via', 'using', 'by',
    'from', 'into', 'at', 'as', 'is', 'are', 'be', 'it', 'its', 'their', 'this', 'that', 'through',
    'toward', 'over', 'under', 'between', 'across', 'against', 'novel', 'new', 'approach',
    'framework', 'method', 'methods', 'model', 'models', 'study', 'studies', 'analysis', 'based',
    'use', 'system', 'systems',
  ].map(stemToken)
);

// 제목을 내용어 집합으로 자른다.
function titleTokens(value) {
  const tokens = decodeHtml(stripTags(value || ''))
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(stemToken)
    .filter(token => token.length >= 2 && !TITLE_STOPWORDS.has(token));
  return [...new Set(tokens)];
}

// dice = 전체 겹침 정도, containment = 짧은 제목이 긴 제목에 얼마나 들어 있는지.
// 제목이 줄어드는 방향의 수정(부제 삭제 등)은 dice가 낮아도 containment가 높게 나온다.
function titleSimilarity(a, b) {
  const tokensA = titleTokens(a);
  const tokensB = titleTokens(b);
  const min = Math.min(tokensA.length, tokensB.length);
  if (!min) return { shared: 0, min: 0, dice: 0, containment: 0 };
  const setB = new Set(tokensB);
  const shared = tokensA.filter(token => setB.has(token)).length;
  return {
    shared,
    min,
    dice: (2 * shared) / (tokensA.length + tokensB.length),
    containment: shared / min,
  };
}

// "Fizza Bukhari" / "F Bukhari" / "M.Y. Lee" → "bukhari|f" 처럼 성+이름 첫 글자로 맞춘다.
// Scholar는 이름을 축약하므로 전체 표기로는 절대 안 맞고, 성만 보면 동명 저자가 뭉친다.
function authorKeys(value) {
  const keys = String(value || '')
    .split(/[,;，；]|\band\b/i)
    .map(part => part.replace(/[^\p{L}\s.'-]/gu, ' ').trim())
    .filter(Boolean)
    .map(part => {
      const words = part.split(/[\s.]+/).filter(Boolean);
      if (!words.length) return null;
      const surname = normalize(words[words.length - 1]);
      const initial = normalize(words[0]).slice(0, 1);
      return surname.length >= 2 && initial ? `${surname}|${initial}` : null;
    })
    .filter(Boolean);
  return [...new Set(keys)];
}

// 저자 집합이 얼마나 겹치는지. 한쪽 저자를 모르면 신호 없음(null)이다 — 불일치로 단정하지 않는다.
function authorSimilarity(a, b) {
  const keysA = authorKeys(a);
  const keysB = authorKeys(b);
  if (!keysA.length || !keysB.length) return null;
  const setB = new Set(keysB);
  const shared = keysA.filter(key => setB.has(key)).length;
  return { shared, ratio: shared / Math.min(keysA.length, keysB.length) };
}

// 후보 문턱. 주의: 이 값들만으로는 오탐이 걸러지지 않는다 — 아카이브 전수 쌍에 문턱만 적용하면
// 같은 팀의 확장판·후속 논문(예: "… part I" ↔ "… part II")이 high로 올라온다.
// 실제 안전장치는 호출부의 세 겹 필터다: ① Sites in-review에서 사라진 항목만 대상으로 삼고
// ② 이미 json에 별도 논문으로 등재된 제목은 후보에서 빼며 ③ 결과를 자동 반영하지 않고 보고만 한다.
// 문턱은 사람이 훑을 후보 수를 줄이는 역할이지 정확성의 근거가 아니다.
const RENAME_MIN_TOKENS = 4; // 양쪽 모두 내용어 4개 이상일 때만 비교한다
const RENAME_MIN_SHARED = 4; // 겹치는 내용어가 4개 미만이면 우연일 수 있다
const RENAME_MIN_CONTAINMENT = 0.7; // 짧은 쪽 제목의 70% 이상이 긴 쪽에 들어 있을 것
const RENAME_MIN_DICE = 0.55; // 한쪽이 통째로 들어가도 나머지가 너무 다르면 다른 논문이다

/**
 * 두 항목이 "제목만 바뀐 같은 논문"일 가능성을 판정한다. titlesMatch가 실패한 쌍만 넘긴다.
 * 인자: { title, author?, year? }
 * 반환: 후보가 아니면 null, 맞으면 { title, authors, yearClose, confidence }.
 * confidence가 high여도 자동 반영하지 않는다 — 호출부는 보고만 하고 사람이 제목을 맞춘다.
 */
function renameCandidate(a, b) {
  const title = titleSimilarity(a.title, b.title);
  if (title.min < RENAME_MIN_TOKENS || title.shared < RENAME_MIN_SHARED) return null;
  if (title.containment < RENAME_MIN_CONTAINMENT || title.dice < RENAME_MIN_DICE) return null;

  const authors = authorSimilarity(a.author, b.author);
  const yearA = Number((String(a.year || '').match(/(?:19|20)\d{2}/) || [])[0]);
  const yearB = Number((String(b.year || '').match(/(?:19|20)\d{2}/) || [])[0]);
  const yearClose = yearA && yearB ? Math.abs(yearA - yearB) <= 1 : null;

  // 저자가 실제로 겹치는지가 가장 강한 신호다. 제목만 비슷하면 낮은 확신으로 남긴다.
  const strongAuthors = Boolean(authors && authors.shared >= 2 && authors.ratio >= 0.6);
  const confidence =
    strongAuthors && yearClose !== false && title.dice >= 0.7
      ? 'high'
      : strongAuthors || title.dice >= 0.85
        ? 'medium'
        : 'low';
  return { title, authors, yearClose, confidence };
}

// 논문이 아닌 레코드(front matter) 또는 철회 논문이면 true — sync 자동 추가에서 제외한다
function isJunkTitle(title) {
  const value = String(title || '').trim();
  if (!value) return true;
  return FRONT_MATTER_TITLE.test(value) || RETRACTED_TITLE.test(value);
}

// Scholar 상세의 Authors 필드에 해당 교수의 이름 변형이 있는지 검사 (타인 논문 자동 유입 차단)
function hasPiAuthor(authorsText, piName) {
  const variants = PI_NAME_VARIANTS[piName];
  if (!variants) return true; // 등록되지 않은 프로필에는 게이트를 적용하지 않음
  // 저자를 한 명씩 통째로 비교한다. 이어 붙인 문자열에서 찾으면 'Charles Rhodes'도 'S Rho'로 걸린다.
  // 'Rho, Seungmin'처럼 쉼표가 성과 이름을 가르는 표기는 이웃한 두 조각을 붙여서도 본다.
  const parts = String(authorsText || '').split(/[,;，；]|\band\b/i).map(normalize).filter(Boolean);
  if (!parts.length) return false; // Authors 부재 → 검증 불가이므로 추가하지 않음
  const names = new Set([...parts, ...parts.slice(1).map((part, i) => parts[i] + part)]);
  return variants.some(variant => names.has(normalize(variant)));
}

// 학술지명 비교 — 표기 차이(권/호/구두점)를 무시하고 한쪽이 다른 쪽을 포함하면 같은 학술지로 본다
function venuesMatch(a, b) {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return true; // 한쪽을 모르면 불일치로 단정하지 않음
  if (na === nb) return true;
  // 짧은 약칭이 우연히 포함되는 것을 막되, "Array" 같은 5자 학술지명은 비교 가능하게 둔다
  const minLength = Math.min(na.length, nb.length);
  return minLength >= 5 && (na.includes(nb) || nb.includes(na));
}

// Scholar 주소(json의 url 또는 프로필 행의 href)에서 'user:record' 형태의 레코드 ID를 꺼낸다
function scholarRecordId(url) {
  const match = String(url || '').match(/[?&]citation_for_view=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

// Scholar 상세 링크에서 user / citation_for_view 만 남겨 재조립한다.
// (프로필 페이지 href에는 cstart·pagesize 같은 페이징 파라미터가 섞여 들어온다)
function scholarCitationUrl(href) {
  if (!href) return null;
  const raw = String(href);
  const citation = (raw.match(/[?&]citation_for_view=([^&]+)/) || [])[1];
  if (!citation) return `https://scholar.google.com${raw}`;
  const user = (raw.match(/[?&]user=([^&]+)/) || [])[1];
  const params = ['view_op=view_citation'];
  if (user) params.push(`user=${decodeURIComponent(user)}`);
  params.push(`citation_for_view=${decodeURIComponent(citation)}`);
  return `https://scholar.google.com/citations?${params.join('&')}`;
}

function compactTextFromHtml(html) {
  return decodeHtml(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?\s*>/gi, '\n')
      .replace(/<\/p>|<\/li>|<\/h\d>/gi, '\n')
      .replace(/<[^>]+>/g, '')
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .replace(/\s+\n/g, '\n');
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ──────────────────────────────────────────────
// 네트워크 — 재시도/백오프
// ──────────────────────────────────────────────
// Google Scholar는 요청 IP에 따라 403(봇 차단)을 돌려준다. 주간 예약 실행 10회 중 6회가 403으로
// 죽었고 같은 커밋을 1분 뒤 다시 돌리면 성공했다 — 러너 IP 운이므로 재시도할 가치가 있는 실패다.
// 404처럼 다시 눌러도 결과가 같은 실패는 재시도하지 않는다.
const RETRYABLE_STATUS = new Set([403, 408, 425, 429, 500, 502, 503, 504]);
const FETCH_ATTEMPTS = 5; // 최초 1회 + 재시도 4회
const FETCH_BASE_DELAY_MS = 1500; // 1.5s → 3s → 6s → 12s (지터 ±25%)
const FETCH_MAX_DELAY_MS = 15000;
const FETCH_WAIT_BUDGET_MS = 60000; // URL 하나에 쓰는 총 대기 상한 — 워크플로를 끌지 않게
const FETCH_TIMEOUT_MS = 30000; // 응답 없는 연결에 매달리지 않는다

class FetchError extends Error {
  constructor(message, { url, status = null, attempts = 1 }) {
    super(message);
    this.name = 'FetchError';
    this.url = url;
    this.status = status; // HTTP 상태. 네트워크 오류·타임아웃이면 null
    this.attempts = attempts;
  }
}

// Retry-After는 초 단위 정수 또는 HTTP-date로 온다. 해석되지 않으면 null.
function parseRetryAfter(value) {
  if (!value) return null;
  const seconds = Number(String(value).trim());
  if (Number.isFinite(seconds) && seconds >= 0) return Math.round(seconds * 1000);
  const at = Date.parse(value);
  if (Number.isFinite(at)) return Math.max(0, at - Date.now());
  return null;
}

// 지수 백오프 + 지터. 지터가 없으면 재시도가 같은 간격으로 몰려 차단이 그대로 재현된다.
function backoffDelay(attempt) {
  const base = Math.min(FETCH_BASE_DELAY_MS * 2 ** (attempt - 1), FETCH_MAX_DELAY_MS);
  return Math.round(base * (0.75 + Math.random() * 0.5));
}

/**
 * 재시도·백오프가 붙은 GET. 기존 호출부는 `fetchText(url)` 그대로 쓰면 된다.
 * 재시도 로그는 stderr로 나가므로 워크플로 로그에서 실패 원인이 보인다.
 * 끝내 실패하면 status를 담은 FetchError를 던진다(호출부가 치명/비치명을 구분할 수 있게).
 */
async function fetchText(url, { attempts = FETCH_ATTEMPTS, label = url } = {}) {
  const maxAttempts = Math.max(1, attempts); // 0 이하가 들어와 한 번도 시도하지 않는 일은 막는다
  let waited = 0;
  let failure = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let retryAfterMs = null;

    try {
      const response = await fetch(url, {
        headers: { 'user-agent': USER_AGENT },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (response.ok) return await response.text();
      failure = new FetchError(`HTTP ${response.status} — ${label}`, {
        url,
        status: response.status,
        attempts: attempt,
      });
      retryAfterMs = parseRetryAfter(response.headers.get('retry-after'));
    } catch (error) {
      failure = new FetchError(`네트워크 오류 (${error.message}) — ${label}`, { url, status: null, attempts: attempt });
    }

    const retryable = failure.status === null || RETRYABLE_STATUS.has(failure.status);
    if (!retryable || attempt === maxAttempts) break;

    const backoff = backoffDelay(attempt);
    const delay = Math.max(retryAfterMs ?? 0, backoff);
    if (waited + delay > FETCH_WAIT_BUDGET_MS) {
      console.warn(`  ↻ 재시도 중단 — 대기 예산 ${Math.round(FETCH_WAIT_BUDGET_MS / 1000)}s 초과: ${failure.message}`);
      break;
    }
    waited += delay;
    // 둘 중 큰 값이 실제 대기다 — 서버가 준 값이 백오프보다 짧으면 백오프가 이긴다.
    const via = retryAfterMs !== null && retryAfterMs > backoff ? 'Retry-After' : '백오프';
    console.warn(
      `  ↻ 재시도 ${attempt}/${maxAttempts - 1} — ${failure.message} · ${(delay / 1000).toFixed(1)}s 대기(${via})`
    );
    await sleep(delay);
  }

  throw failure;
}

// Scholar 프로필의 논문 행 전부(100행씩 최대 1000행). sync_scholar.cjs와 update_scholar_metrics.cjs가 함께 쓴다.
async function fetchScholarRows(userId, name) {
  const rows = [];
  for (let cstart = 0; cstart < 1000; cstart += 100) {
    const url = `https://scholar.google.com/citations?user=${userId}&hl=en&cstart=${cstart}&pagesize=100&sortby=pubdate`;
    const html = await fetchText(url, { label: `Scholar ${name} (cstart=${cstart})` });
    const matches = [...html.matchAll(/<tr[^>]*class="gsc_a_tr"[\s\S]*?<\/tr>/g)].map(m => m[0]);
    if (matches.length === 0) {
      // 첫 페이지가 0행이면 프로필이 빈 게 아니라 차단 페이지(HTTP 200 + 캡차)나 HTML 구조 변경이다.
      // 여기서 그냥 break하면 "Scholar에 아무것도 없음"이 정상처럼 보여 조용한 성공이 된다.
      if (cstart === 0) throw new Error(`Scholar 프로필에서 행을 하나도 파싱하지 못함 (차단 페이지 또는 HTML 구조 변경): ${name}`);
      break; // 2페이지 이후의 0행은 목록 끝
    }

    for (const row of matches) {
      const anchor = (row.match(/<a[^>]*class="gsc_a_at"[^>]*>/) || [''])[0];
      const href = (anchor.match(/href="([^"]+)"/) || [])[1];
      const title = decodeHtml(stripTags((row.match(/class="gsc_a_at">([\s\S]*?)<\/a>/) || [])[1] || '')).trim();
      const year = (row.match(/class="gsc_a_y"[^>]*>[\s\S]*?(\d{4})/) || [])[1] || '';
      // 행의 첫 gs_gray는 저자 목록(축약형) — 제목 변경 후보 판정의 저자 신호로 쓴다.
      const author = decodeHtml(stripTags((row.match(/class="gs_gray">([\s\S]*?)<\/div>/) || [])[1] || '')).trim();
      const citationText = decodeHtml(stripTags((row.match(/<td class="gsc_a_c">([\s\S]*?)<\/td>/) || [])[1] || '')).trim().replace(/,/g, '');
      const citations = Number(citationText) || 0;
      if (title) rows.push({ title, year, author, href: href ? decodeHtml(href) : null, citations });
    }
    await sleep(400);
  }
  // 행은 찾았는데 제목을 하나도 못 뽑았다면 앵커 구조가 바뀐 것이다. 여기서 빈 배열을 돌려주면
  // "신규 논문 0건"이 정상처럼 보인다 — 위의 0행 가드와 같은 이유로 실패로 처리한다.
  if (!rows.length) throw new Error(`Scholar 행에서 제목을 하나도 뽑지 못함 (앵커 HTML 구조 변경 확인 필요): ${name}`);
  return rows;
}

module.exports = {
  PROFILES,
  SITES_URL,
  FRONT_MATTER_TITLE,
  RETRACTED_TITLE,
  RETRACTED_PREFIX,
  RETRACTED_REMOVED_RECORDS,
  PREPRINT_VENUE,
  decodeHtml,
  stripTags,
  normalize,
  titlesMatch,
  renameCandidate,
  isJunkTitle,
  hasPiAuthor,
  venuesMatch,
  scholarRecordId,
  scholarCitationUrl,
  compactTextFromHtml,
  FetchError,
  fetchText,
  fetchScholarRows,
  sleep,
};
