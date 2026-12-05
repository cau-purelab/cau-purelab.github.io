// 교수님이 주는 월간 플래너 HTML을 지금 배포본(public/conf-planner/index.html)과 비교해 반영 후보를 보고한다.
// 보고만 하고 데이터는 고치지 않는다 — 후보는 공식 페이지 원문을 읽은 뒤 overrides.json·notifications.json에 넣는다.
// 사용: node tools/conf-planner/compare-source.cjs <교수님 파일.html> [회차 id ...]   (회차 id를 주면 그 회차의 교수님 원자료도 출력)
const fs=require('fs'),path=require('path');
const [,,src,...show]=process.argv;
if(!src){console.error('사용: node compare-source.cjs <교수님 파일.html> [회차 id ...]');process.exit(1)}

// HTML 안의 `const DATA = {...}` 리터럴을 문자열을 건너뛰며 괄호 짝으로 잘라 낸다
function extract(file){const h=fs.readFileSync(file,'utf8');const at=h.indexOf('const DATA');if(at<0)throw new Error('DATA 리터럴 없음: '+file);
  const i=h.indexOf('{',at);let d=0,q=null,esc=false,j=i;
  for(;j<h.length;j++){const c=h[j];if(q){if(esc)esc=false;else if(c==='\\')esc=true;else if(c===q)q=null;continue}
    if(c==='"'||c==="'"||c==='`')q=c;else if(c==='{')d++;else if(c==='}'&&!--d)break}
  return JSON.parse(h.slice(i,j+1))}

const P=extract(src),O=extract(path.join(__dirname,'..','..','public','conf-planner','index.html'));
const S=x=>x===undefined||x===null?'-':String(x),sec=t=>console.log('\n## '+t);
const sidsP=new Set(P.series.map(s=>s.id)),sidsO=new Set(O.series.map(s=>s.id));
console.log('교수님 기준일',P.meta.report_date,'| 시리즈 교수님',sidsP.size,'/ 우리',sidsO.size,'| 회차',Object.keys(P.editions).length,'/',Object.keys(O.editions).length);
sec('교수님 파일에 없는 우리 시리즈 (덮어쓰면 사라짐)');console.log(' ',[...sidsO].filter(s=>!sidsP.has(s)).join(', ')||'없음');
sec('우리에게 없는 교수님 시리즈');console.log(' ',[...sidsP].filter(s=>!sidsO.has(s)).join(', ')||'없음');
sec('우리에게 없는 교수님 회차');console.log(' ',Object.keys(P.editions).filter(k=>!O.editions[k]&&sidsO.has(k.replace(/-\d{4}$/,''))).join(', ')||'없음');

// 투고 행: 같은 회차·사이클(이름의 "(예상)"은 무시)을 찾아 교수님 확정값과 비교한다
const base=c=>c.replace(/\s*\(예상\)/,'');const byE={};for(const r of O.rows)(byE[r.eid]=byE[r.eid]||[]).push(r);
const fmt=r=>[r.abs&&'초록 '+r.abs,'논문 '+(r.dl||r.dlText),r.tz,r.notif&&'결과 '+r.notif].filter(Boolean).join(' / ');
const out={'새 정보 (교수님 확정, 우리 예상)':[],'값이 다름':[],'결과일만 새로 있음':[],'같음':[]};
for(const r of P.rows){if(!r.exact)continue;const c=byE[r.eid]||[];
  // 같은 이름 사이클이 여럿이면(VLDB 'PVLDB monthly') 마감이 같은 행부터 짝짓는다 — 첫 행과 비교하면 '값이 다름'으로 잘못 나온다
  const m=c.find(x=>x.cycle===r.cycle&&x.dl===r.dl)||c.find(x=>x.cycle===r.cycle)||c.find(x=>base(x.cycle)===base(r.cycle))||c.find(x=>x.dl===r.dl);
  if(!m)continue;const tag=`${r.eid} ${r.cycle}: 교수님 ${fmt(r)} | 우리 ${fmt(m)}`;
  if(!m.exact)out['새 정보 (교수님 확정, 우리 예상)'].push(tag);
  else if(m.dl!==r.dl||(r.abs&&m.abs!==r.abs)||(r.notif&&m.notif&&m.notif!==r.notif))out['값이 다름'].push(tag);
  else if(r.notif&&!m.notif)out['결과일만 새로 있음'].push(tag);else out['같음'].push(tag)}
for(const k in out){sec(k+' '+out[k].length);if(k!=='같음')out[k].forEach(x=>console.log('  '+x))}

sec('개최일·장소가 다른 회차');for(const k of Object.keys(P.editions)){const p=P.editions[k],o=O.editions[k];if(!o||!p.start)continue;
  if(p.start!==o.start||p.end!==o.end||(p.city&&o.city&&p.city!==o.city))console.log(`  ${k}: 교수님 ${S(p.start)}~${S(p.end)} ${S(p.city)} | 우리 ${S(o.start)}~${S(o.end)} ${S(o.city)}`)}

for(const k of show){const e=P.editions[k];sec('교수님 원자료 '+k);if(!e){console.log('  없음');continue}
  console.log(JSON.stringify({start:e.start,end:e.end,city:e.city,tz:e.tz,url:e.url,cfp:e.cfp,src:e.src,verified:e.verified,cycles:e.cycles},null,1));console.log('  메모:',e.notes)}
