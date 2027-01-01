#!/usr/bin/env node
// 주간 변경 감지 — 공식 페이지에서 "사람이 다시 확인해야 할 변화"만 골라 보고한다. 값을 자동으로 고치지 않는다.
//
// 1) 기록한 날짜가 사라졌는가: 앞으로 N일 안 확정 마감·결과 발표일이 공식 페이지에 아직 적혀 있는지.
// 2) 새 날짜가 나타났는가: 공식 페이지마다 지난 실행의 날짜 목록(기준선)과 비교해 새로 생긴 날짜를 찾는다.
//    예상이던 회차에 CFP가 올라오거나, 연장 공지가 붙으면 여기서 잡힌다.
//
// 사용: node check-changes.cjs [--days 60] [--out check-report.md] [--baseline data/page-baseline.json] [--no-update]
// 출력: 마지막 줄 `FINDINGS=<건수>`. 기준선이 없으면 새로 만들고 보고는 하지 않는다(첫 실행).
//
// 한계(보고서도 같은 말을 한다): 날짜를 JS로 그리는 페이지는 날짜가 안 보여 오탐/미탐이 난다.
//   연장 공지가 옛 날짜를 그대로 남겨 두면 1)은 놓친다 — 그 경우 2)의 "새 날짜"로 잡힌다.
//   페이지에 소식·행사 날짜가 많으면 2)가 시끄러울 수 있다. 보고서는 확인 대상 목록일 뿐 정답이 아니다.
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DAYS = +opt('--days', 60);
const OUT = opt('--out', path.join(__dirname, 'check-report.md'));
const BASELINE = opt('--baseline', path.join(__dirname, 'data', 'page-baseline.json'));
const UPDATE = !args.includes('--no-update');
const TIMEOUT_MS = 15000, CONCURRENCY = 6, MAX_NEW = 10, RESTRUCTURED = 40;

const HTML = path.join(__dirname, '..', '..', 'public', 'conf-planner', 'index.html');
if (!fs.existsSync(HTML)) { console.error(`${HTML} 이 없다. 먼저 node build.cjs`); process.exit(1); }
const html = fs.readFileSync(HTML, 'utf8');
const D = JSON.parse(html.match(/const DATA = (\{[\s\S]*?\});\n\(function/)[1]);
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
const thisYear = +today.slice(0, 4);
const utc = d => { const [y, m, dd] = d.split('-').map(Number); return Date.UTC(y, m - 1, dd); };
const diff = d => Math.round((utc(d) - utc(today)) / 864e5);

// ---- 날짜 표기 다루기
const MON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const MN = 'january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec';
const monthNo = s => { s = s.toLowerCase(); const i = MON.findIndex(m => m === s || m.startsWith(s.slice(0, 3))); return i + 1; };
const pad = n => String(n).padStart(2, '0');
function forms(iso) { // 같은 날짜의 흔한 표기들 (기록 날짜가 페이지에 있는지 볼 때)
  const [y, m, d] = iso.split('-').map(Number), M = MON[m - 1], S = M.slice(0, 3);
  return [`${M} ${d}`, `${M} ${pad(d)}`, `${d} ${M}`, `${pad(d)} ${M}`, `${S} ${d}`, `${S}. ${d}`, `${d} ${S}`, `${pad(d)} ${S}`,
    `${y}-${pad(m)}-${pad(d)}`, `${pad(m)}/${pad(d)}/${y}`, `${d}/${m}/${y}`, `${y}/${pad(m)}/${pad(d)}`, `${y}.${pad(m)}.${pad(d)}`];
}
// 날짜 표기가 페이지에 있는가 — 앞뒤에 숫자가 붙은 경우('14 dec' 안의 '4 dec')는 다른 날짜다
const onPage = (text, form) => new RegExp(`(?<![0-9])${form.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?![0-9])`).test(text);
const strip = t => t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&#8211;|&ndash;/g, '-').replace(/\s+/g, ' ').toLowerCase();
// 페이지 텍스트에서 날짜 토큰을 뽑는다. 연도가 있으면 YYYY-MM-DD, 없으면 MM-DD.
function dateTokens(text) {
  const out = new Set();
  const add = (y, m, d) => {
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return;
    if (y && (y < thisYear || y > thisYear + 2)) return; // 지난 해/먼 미래는 무시
    out.add(y ? `${y}-${pad(m)}-${pad(d)}` : `${pad(m)}-${pad(d)}`);
  };
  for (const m of text.matchAll(new RegExp(`\\b(${MN})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*,?\\s*(20\\d\\d))?\\b`, 'g'))) add(+m[3] || 0, monthNo(m[1]), +m[2]);
  for (const m of text.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MN})\\.?(?:\\s*,?\\s*(20\\d\\d))?\\b`, 'g'))) add(+m[3] || 0, monthNo(m[2]), +m[1]);
  for (const m of text.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)) add(+m[1], +m[2], +m[3]);
  return out;
}

// 200으로 답했지만 지난번에 있던 날짜가 하나도 안 보이면 차단·빈 화면이다 — 읽기 실패로 다룬다.
// 2026-12-28 실행이 이런 응답 59곳을 정상으로 보고 기준선을 비웠다. 지난 해 날짜는 dateTokens가 버리므로 비교에서 뺀다.
const wentBlank = (tokens, prevTokens = []) => !tokens.size && prevTokens.some(t => t.length === 5 || +t.slice(0, 4) >= thisYear);

async function get(url) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, { signal: ctl.signal, redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (compatible; lab-deadline-check)' } });
    return r.ok ? { ok: true, text: strip(await r.text()) } : { ok: false, why: 'HTTP ' + r.status };
  } catch (e) { return { ok: false, why: e.name === 'AbortError' ? 'timeout' : String(e.cause?.code || e.message) }; }
  finally { clearTimeout(t); }
}

// ---- 점검 대상: 진행 중인 행과 그 공식 페이지. 결과 발표일은 마감 뒤에 미뤄지기도 해서 발표일이 지날 때까지 본다.
// 범위로 적은 예상('2026-10 ~ 2026-12')은 끝 달까지 본다 — 화면(template.html의 isPast)과 같은 규칙
const estEnd = r => ((r.dlText || '').match(/~\s*(\d{4}-\d{2})/) || [])[1] || r.month;
const live = D.rows.filter(r => (r.exact ? diff(r.dl) >= 0 : estEnd(r) >= today.slice(0, 7)) || (r.notif && diff(r.notif) >= 0));
const dlSoon = r => r.exact && diff(r.dl) >= 0 && diff(r.dl) <= DAYS;
const notifSoon = r => r.notif && diff(r.notif) >= 0 && diff(r.notif) <= DAYS;
const pagesOf = r => { const e = D.editions[r.eid] || {}; return [r.chk && r.chk.url, r.notifSrc && r.notifSrc.url, e.cfp, e.url, ...(e.src || [])].filter(u => u && /^https?:/.test(u)); };
const urlRows = new Map();
for (const r of live) {
  for (const u of pagesOf(r)) {
    if (!urlRows.has(u)) urlRows.set(u, []);
    urlRows.get(u).push(r);
  }
}
const cache = new Map();
const page = u => cache.has(u) ? cache.get(u) : (cache.set(u, get(u)), cache.get(u));
const label = r => `${r.acr} ${r.ed} ${r.cycle}`;

async function main() {
  const first = !fs.existsSync(BASELINE);
  const base = first ? { pages: {} } : JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  // 모든 URL을 한 번씩만 읽는다
  const urls = [...urlRows.keys()], queue = [...urls];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => { while (queue.length) await page(queue.shift()); }));
  for (const u of urls) {
    const p = await page(u);
    if (p.ok && wentBlank(dateTokens(p.text), base.pages[u]?.tokens)) cache.set(u, { ok: false, why: '응답은 200인데 날짜가 하나도 없음' });
  }

  // 1) 기록한 날짜가 페이지에서 사라졌는가
  const missing = [], rule = [];
  for (const r of live.filter(r => dlSoon(r) || notifSoon(r))) {
    const e = D.editions[r.eid] || {};
    if (/규칙에서 계산/.test(e.notes || '')) { rule.push(r); continue; }
    const us = [...new Set(pagesOf(r))].slice(0, 4);
    // 마감이 지난 행은 결과 발표일만 찾는다(지난 마감을 페이지에서 지우는 학회가 있어 오탐이 난다)
    const want = [...(dlSoon(r) ? [['본문', r.dl], ...(r.abs ? [['초록', r.abs]] : [])] : []), ...(notifSoon(r) ? [['결과', r.notif]] : [])];
    const found = Object.fromEntries(want.map(([k]) => [k, false]));
    let okPages = 0;
    for (const u of us) { const p = await page(u); if (!p.ok) continue; okPages++; for (const [k, iso] of want) if (forms(iso).some(f => onPage(p.text, f))) found[k] = true; }
    if (!us.length) missing.push({ r, why: '링크 없음', us, want });
    else if (!okPages) missing.push({ r, why: '페이지를 읽지 못함', us, want });
    else if (!Object.values(found).every(Boolean)) missing.push({ r, why: `페이지에서 ${Object.entries(found).map(([k, v]) => `${k} ${v ? '있음' : '없음'}`).join(', ')}`, us, want });
  }

  // 2) 새 날짜가 나타났는가 (기준선 대비)
  const next = { version: 1, updated: today, pages: { ...base.pages } };
  const appeared = [], restructured = [], failed = [];
  for (const u of urls) {
    const p = await page(u);
    if (!p.ok) { failed.push({ u, why: p.why }); continue; } // 읽지 못하면 기준선은 그대로 둔다
    // 기준선에 없는 페이지(새로 추가된 공식 페이지)는 빈 기준선과 비교해 날짜를 전부 보고한다 —
    // 그냥 넘기면 그 날짜가 보고 없이 기준선에 흡수된다(LICS 2027 CFP가 그럴 뻔했다).
    const tokens = dateTokens(p.text), prev = base.pages[u] || (first ? null : { tokens: [] });
    next.pages[u] = { tokens: [...tokens].sort() };
    if (!prev) continue;
    const added = [...tokens].filter(t => !prev.tokens.includes(t));
    if (!added.length) continue;
    const rs = [...new Set(urlRows.get(u).map(label))];
    if (added.length > RESTRUCTURED) restructured.push({ u, n: added.length, rs });
    else appeared.push({ u, added, rs, unpub: urlRows.get(u).some(r => !r.exact) });
  }
  if (UPDATE) { fs.mkdirSync(path.dirname(BASELINE), { recursive: true }); fs.writeFileSync(BASELINE, JSON.stringify(next)); }

  // ---- 보고서
  // 날짜가 크게 늘어난 페이지(새 CFP가 올라온 경우가 대표적)도 세야 이슈가 열린다
  const findings = missing.length + (first ? 0 : appeared.length + restructured.length);
  const L = [];
  L.push('# 투고 플래너 주간 변경 감지', '', `기준일 ${today} (KST). 점검한 공식 페이지 ${urls.length}곳, 앞으로 ${DAYS}일 안 확정 마감 ${live.filter(dlSoon).length}건, 결과 발표 ${live.filter(notifSoon).length}건.`,
    '자동 반영은 하지 않습니다. 아래 항목의 공식 페이지를 직접 확인하고 `tools/conf-planner/data/overrides.json`(결과 발표일은 `data/notifications.json`)을 고치세요.', '');
  if (first) L.push('> 첫 실행이라 기준선을 새로 만들었습니다. "새 날짜" 비교는 다음 실행부터 시작합니다.', '');
  L.push(`## 1. 기록한 마감·결과 발표 날짜가 공식 페이지에서 확인되지 않음 (${missing.length}건)`, '');
  L.push(...(missing.length ? missing.map(x => `- **${label(x.r)}**: 기록 ${x.want.map(([k, d]) => `${k} ${d} (D-${diff(d)})`).join(', ')}, ${x.why}\n  - 확인할 페이지: ${x.us.join(', ') || '없음'}`) : ['없음']), '');
  L.push(`## 2. 공식 페이지에 새 날짜가 나타남 (${first ? '비교 전' : appeared.length + '건'})`, '',
    '예상이던 회차에 CFP가 올라왔거나, 연장·정정 공지가 붙었을 수 있습니다. 소식·행사 날짜가 늘어난 오탐도 있습니다.', '');
  if (!first) L.push(...(appeared.length ? appeared.sort((a, b) => b.unpub - a.unpub).map(x => `- ${x.unpub ? '**[예상이던 회차]** ' : ''}${x.rs.slice(0, 4).join(', ')}${x.rs.length > 4 ? ` 외 ${x.rs.length - 4}건` : ''}\n  - 새 날짜: ${x.added.slice(0, MAX_NEW).join(', ')}${x.added.length > MAX_NEW ? ` 외 ${x.added.length - MAX_NEW}개` : ''}\n  - ${x.u}`) : ['없음']), '');
  if (restructured.length) L.push('### 페이지가 크게 바뀐 곳 (날짜가 많이 늘어 개별 보고 생략)', '', ...restructured.map(x => `- ${x.rs.slice(0, 3).join(', ')}: ${x.n}개 증가, ${x.u}`), '');
  L.push(`## 3. 읽지 못한 페이지 (${failed.length}곳)`, '', ...(failed.length ? failed.map(x => `- ${x.u} (${x.why})`) : ['없음']), '');
  L.push(`## 4. 규칙으로 계산한 항목 (${rule.length}건)`, '', ...(rule.length ? rule.map(r => `- ${label(r)}: ${r.dl}`) : ['없음']), '');
  fs.writeFileSync(OUT, L.join('\n'));
  console.log(`페이지 ${urls.length}곳 점검. 기록 날짜 확인 불가 ${missing.length}, 새 날짜 ${first ? '(첫 실행)' : appeared.length}, 큰 변경 ${restructured.length}, 읽기 실패 ${failed.length} -> ${OUT}`);
  console.log(`FINDINGS=${findings}`);
}

module.exports = { wentBlank, dateTokens };
if (require.main === module) main();
