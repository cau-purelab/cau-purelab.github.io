// check-changes.cjs의 읽기 실패 판정만 오프라인으로 검사한다. npm test가 돌린다.
const assert = require('assert');
const { wentBlank, dateTokens } = require('./check-changes.cjs');
const y = +new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date()).slice(0, 4);

const blank = dateTokens('just a moment... enable javascript and cookies to continue');
assert.equal(wentBlank(blank, [`${y}-02-08`]), true, '있던 날짜가 모두 사라진 200 응답은 읽기 실패');
assert.equal(wentBlank(blank, ['02-08']), true, '연도 없는 날짜도 같다');
assert.equal(wentBlank(blank, []), false, '원래 날짜가 없던 페이지');
assert.equal(wentBlank(blank, undefined), false, '기준선에 없던 새 페이지');
assert.equal(wentBlank(blank, [`${y - 1}-11-30`]), false, '해가 바뀌어 지난 해 날짜만 빠진 페이지');
assert.equal(wentBlank(dateTokens(`deadline: february 15, ${y}`), [`${y}-02-08`]), false, '날짜가 바뀐 페이지는 새 날짜로 보고');
console.log('test-check OK');
