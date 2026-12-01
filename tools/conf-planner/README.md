# 투고 플래너 갱신 절차

구성: `data/base.json`(2026-11-05 원본) + `data/overrides.json`(공식 페이지로 정정한 마감·개최일) + `data/checks.json`(공식 대조 이력) + `build.cjs`(합치기) + `template.html`(화면) → `public/conf-planner/index.html`(배포 경로, 링크 공유 전용).

## 일정 값을 고칠 때
1. 공식 페이지를 직접 읽고 원문을 확인한다. 검색 요약이나 에이전트 보고만으로 바꾸지 않는다(PODS 개최일이 그렇게 틀렸다).
2. `data/overrides.json`에 항목을 추가한다. `deadline`(abs, dl, tz, conf, ref=근거 URL, checked=확인일), `conf`(start, end, city, country), `edition`(set, append_note), `row`(같은 회차의 다른 제출 단계를 새 행으로 — RSS 2단계 심사) 네 종류.
3. 시간대가 페이지에 없으면 `tz`를 비운다. 마감 시각이 적혀 있으면 `time`(그 시간대 기준 `HH:MM`, 예: VLDB `17:00` PT)도 적는다 — 화면은 AoE·UTC-12(정의상 23:59)이거나 `time`이 있을 때만 '한국 시간 …'을 보여 주고, 모르면 표시하지 않는다. 캘린더 파일(.ics)도 같아서, 시각을 아는 마감만 시각 있는 일정이 된다. 한국 시간으로 바꿀 수 있는 시간대는 `template.html`의 `ZONE`(AoE·UTC-12·UTC·PT)뿐이라, 다른 시간대를 쓰면 거기에 IANA 이름을 추가한다. 날짜표가 아니라 규칙으로 계산한 값은 edition 메모에 "규칙에서 계산"을 적는다(변경 감지에서 제외됨).
4. `node build.cjs` 로 `index.html`을 다시 만든다.

## 변경 기록 ('출처와 변경사항' 탭)
일정을 고치거나 화면을 바꾸면 `data/changelog.json` 맨 앞에 날짜와 항목을 추가한다(구성원이 읽는 문장, ~습니다체). 탭 상단의 '마지막 공식 확인'·대조 건수·결과 발표일 건수는 빌드가 데이터에서 계산하므로 손으로 고치지 않는다.

## 결과 발표일
`data/notifications.json`에 회차별로 `date`(ISO) 또는 `text`와 `ref`(근거 URL), `checked`를 적는다. 아직 공고되지 않았으면 `state:"unpub"`, 페이지를 읽지 못했으면 `state:"unread"`. 날짜가 라벨 앞에 오는 표는 텍스트만 보지 말고 원본 HTML 구조로 짝을 확인한다.
빌드는 날짜 형식(`YYYY-MM-DD`)·`state` 값이 틀리거나 결과일이 그 회차의 마감일보다 이르면 멈춘다(표를 한 칸 어긋나게 읽은 경우). 결과일을 넣었는데 그 회차 마감이 아직 예상이어도 멈춘다 — 같은 공식 페이지에 마감도 있으니 `overrides.json`에 함께 넣을 것(LICS 2027). 모든 행에 항목이 있어야 하므로, 새 회차·행을 추가하면 이 파일에도 항목(모르면 `state:"unread"`)을 넣는다.

## 재투고 경로 (상세 창, 2026-12-01~)
`template.html`의 `NEXT`가 시리즈별 다음 후보(ML: ICML→NeurIPS·AAAI, NeurIPS→ICLR, AAAI→ICML·IJCAI, ICLR→ICML, IJCAI→NeurIPS / 비전: CVPR→ICCV·ECCV, ICCV·ECCV→CVPR / NLP: ARR 학회끼리)를 정한다. 출처는 연간 투고 흐름을 정리한 인스타그램 게시물(@colorless.phd, 2026-12-01)과 기존 '투고 전략' 문구다. 후보 목록은 흔한 흐름일 뿐 공식 규정이 아니고, 화면의 날짜는 플래너 데이터(공식 결과 발표일이 있으면 그 뒤, 없으면 마감 뒤 첫 마감)에서 계산한다. 게시물의 날짜 숫자는 옮기지 않았다. ARR 문구(합불 없음·커밋 또는 재제출·메타리뷰 1.5/1 재제출 제한)는 https://aclrollingreview.org/cfp 원문(2026-12-01 확인) 기준이다 — ARR 규칙이 바뀌면 같이 고칠 것.

## 주간 변경 감지 (자동, 월요일 09:41 KST)
`.github/workflows/conf-planner-check.yml`이 `check-changes.cjs`를 돌려 ①기록한 마감·결과 발표 날짜가 사라졌는지(결과 발표일은 마감이 지나도 발표일까지 계속 본다) ②공식 페이지에 새 날짜가 나타났는지(`data/page-baseline.json` 대비)를 찾고, 있으면 `conf-planner` 라벨 이슈로 알린다.
- 자동 반영·배포는 없다. 알림을 받으면 공식 페이지를 직접 읽고 `overrides.json`을 고친 뒤 `node build.cjs` 결과와 함께 커밋한다.
- 수동: `node check-changes.cjs --no-update`(기준선 갱신 안 함, 보고서는 `check-report.md`, 커밋하지 않음).
- 한계: 날짜를 JS로 그리는 페이지는 못 읽고, 소식 날짜가 늘면 오탐이 난다. 연장 공지가 옛 날짜를 남기면 ①은 놓치고 ②가 잡는다.

## 상태 표기
- 공식 페이지 확인: 해당 회차의 공식 페이지에서 값을 읽어 일치 확인
- 공식 미게시 확인: 공식 사이트를 읽었고 아직 마감이 없음(예상 유지)
- 공식 근거 못 찾음: 공식 페이지에 접근하지 못했거나 근거가 없음
- 자료 기준: 아직 대조하지 않은 값(2026-11-05 자료). 2026-11-24 전수 대조 이후에는 새 회차·새 사이클이 생길 때만 나온다
