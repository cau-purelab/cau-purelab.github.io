// sync가 사람 확인 없이 라이브 데이터를 쓰는 판정만 오프라인으로 검사한다. 실패하면 종료 코드 1.
// 사용: npm test (CI·배포 워크플로가 검증 단계에서 돌린다)
const assert = require('assert');
const { hasPiAuthor } = require('./lib.cjs');
const { parseConferenceEntries, parseSiteEntries, detailSkipReason } = require('./sync_scholar.cjs');

// 저자 게이트: 이어 붙인 문자열이 아니라 저자 한 명씩 비교해야 한다
for (const authors of ['Seungmin Rho', 'J Kim, S Rho, A Lee', 'Rho, Seungmin and Kim, Jae', 'SM Rho; MY Lee']) {
  assert.ok(hasPiAuthor(authors, 'Seungmin Rho'), `PI로 봐야 함: ${authors}`);
}
for (const authors of ['Charles Rhodes, Jane Doe', 'James Rhoades', 'Thomas Rhodes and Seung Kim', '']) {
  assert.ok(!hasPiAuthor(authors, 'Seungmin Rho'), `PI가 아님: ${authors}`);
}

// 학회 구역: 모양이 다른 항목 하나 뒤의 항목도 읽고, 건너뛴 줄을 알려야 한다
const segment = [
  '[Conference] Publications',
  'Paper One [ITRC-26]', 'A Kim, S Rho', 'Submitted (AAAI-27 @ Montreal, Canada)',
  'Paper Two', 'B Lee, S Rho', 'Submitted to NeurIPS-27 (Virtual)',
  'Paper Three', 'C Park, S Rho', 'FedCSIS-25 @ Kraków, Poland (Sept. 2025)',
  '[Journal] Publications (', // 다음 구역 헤딩의 앞부분이 구역 끝에 걸린다(실제 Sites 모양)
].join('\n');
const { entries, skipped } = parseConferenceEntries(segment);
assert.deepStrictEqual(entries.map(e => e.title), ['Paper One', 'Paper Three']);
assert.strictEqual(entries[0].venue, 'AAAI-27 @ Montreal, Canada');
assert.ok(skipped.includes('Paper Two'), '건너뛴 항목이 보고돼야 함');
assert.ok(!skipped.some(l => /Publications/.test(l)), '구역 헤딩은 건너뛴 줄로 보고하지 않음');

// 학회 구역의 상태 표기: 채택·준비 중도 게재처와 상태로 나눠 읽는다
const [accepted, preparing, held] = parseConferenceEntries([
  'Paper Four', 'A Kim, S Rho', 'Accepted (EACL-27 @ Athens, Greece) [To appear]',
  'Paper Five', 'A Kim, S Rho', 'Preparation (IJCAI-27 @ Kyoto, Japan)',
  'Paper Six', 'A Kim, S Rho', 'ACCV-26 Workshop MLCSA2026 @ Osaka, Japan (December 14 ~ 18)',
].join('\n')).entries;
assert.deepStrictEqual([accepted.status, accepted.venue], ['Accepted', 'EACL-27 @ Athens, Greece']);
assert.deepStrictEqual([preparing.status, preparing.venue], ['Preparation', 'IJCAI-27 @ Kyoto, Japan']);
assert.deepStrictEqual([held.status, held.venue], [null, 'ACCV-26 Workshop MLCSA2026 @ Osaka, Japan (December 14 ~ 18)']);

// 심사 중 구역: 투고처 없는 준비 중 항목을 읽고, 제목에 붙은 학술지 메일 문구는 뗀다
const [prep, removed] = parseSiteEntries([
  'A paper that is still being prepared [ITRC-26]', 'A Kim, S Rho', '(Preparation, Dec. 2026)',
  'A resubmitted paper on stock trading has been removed from our system [ITRC-27]', 'B Lee, S Rho', 'Scientific Reports (Submitted, Dec. 2026)',
].join('\n'), { requireStatusWords: true });
assert.deepStrictEqual([prep.status, prep.journal], ['Preparation, Dec. 2026', 'Venue to be decided']);
assert.strictEqual(removed.title, 'A resubmitted paper on stock trading');
assert.deepStrictEqual(parseSiteEntries([
  'A long enough paper title about unlearning [ITRC-27]', 'Byeongcheon Lee, Seungmin Rho', 'Scientific Reports', '(Submitted, Dec. 2026)',
].join('\n'), { requireStatusWords: true }), [], '학술지명이 줄바꿈된 항목의 저자 줄을 제목으로 읽으면 안 됨');

// 출판 전환·신규 추가 공통 게이트: 프리프린트와 타인 논문은 반영하지 않는다
assert.match(detailSkipReason({ Authors: 'S Rho, A Kim', Journal: 'arXiv preprint arXiv:2601.00001' }, 'Seungmin Rho'), /프리프린트/);
assert.match(detailSkipReason({ Authors: 'Charles Rhodes', Journal: 'IEEE Access' }, 'Seungmin Rho'), /PI 없음/);
assert.strictEqual(detailSkipReason({ Authors: 'S Rho, A Kim', Journal: 'IEEE Access' }, 'Seungmin Rho'), null);

console.log('test_sync OK');
