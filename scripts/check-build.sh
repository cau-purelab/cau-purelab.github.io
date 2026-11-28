#!/usr/bin/env bash
# npm run build:pages 결과(dist/) 점검. ci.yml(PR)과 deploy.yml(main push·sync 배포)이 같은 검사를 돈다 —
# 사람의 변경은 대부분 main에 바로 푸시되므로 PR에만 두면 실제 배포에서는 한 번도 돌지 않는다.
set -euo pipefail
failed=0

# 1) 플래너 페이지는 빌드 결과를 커밋해 둔다. 데이터(tools/conf-planner/data)만 고치고 다시 빌드하지
#    않으면 라이브에 옛 일정이 남으므로, 다시 만들어 커밋본과 같은지 본다.
node tools/conf-planner/build.cjs > /dev/null
if git diff --quiet -- public/conf-planner; then
  echo "ok   플래너 페이지가 데이터와 일치"
else
  echo "FAIL public/conf-planner/index.html이 데이터와 다름 — node tools/conf-planner/build.cjs 결과를 커밋할 것"
  failed=1
fi

# 2) 라우트별 HTML 생성이 깨지면 배포 후 스모크 테스트에서야 잡힌다. 여기서 먼저 막는다.
for f in index.html research.html people.html publications.html scholar.html news.html 404.html sitemap.xml robots.txt feed.xml CNAME; do
  if [ -s "dist/$f" ]; then
    echo "ok   dist/$f"
  else
    echo "FAIL dist/$f (없음 또는 빈 파일)"
    failed=1
  fi
done

# 라우트마다 canonical이 서로 달라야 한다(전부 같으면 치환이 실패한 것이다)
uniq_canonical=$(grep -ho 'rel="canonical" href="[^"]*"' dist/research.html dist/people.html dist/scholar.html | sort -u | wc -l)
if [ "$uniq_canonical" -lt 3 ]; then
  echo "FAIL 라우트별 canonical이 구분되지 않음 ($uniq_canonical/3)"
  failed=1
else
  echo "ok   라우트별 canonical 구분됨"
fi

# 404 페이지는 색인되면 안 된다
if grep -q noindex dist/404.html; then
  echo "ok   404.html noindex"
else
  echo "FAIL 404.html에 noindex 없음"
  failed=1
fi

# 3) 초기 번들이 조용히 불어나는 것을 막는다. publications.json은 지연 로드 청크에
#    남아 있어야 하며, 초기 번들에 합쳐지면 첫 화면 전송량이 몇 배로 뛴다.
entry=$(ls -S dist/assets/index-*.js | head -1)
kb=$(( $(gzip -c "$entry" | wc -c) / 1024 ))
echo "초기 번들 gzip: ${kb} KB ($entry)"
if [ "$kb" -gt 130 ]; then
  echo "FAIL 초기 번들 예산 초과 (${kb} KB > 130 KB)"
  failed=1
fi
# jcr_source는 publications.json에만 있는 키다. constants.tsx의 대표 논문에도
# bibtex 문자열이 있으므로 '@article{' 로는 판별할 수 없다(오탐).
if grep -q 'jcr_source' "$entry"; then
  echo "FAIL 논문 데이터가 초기 번들에 포함됨 — 지연 로드 분할이 깨졌다"
  failed=1
fi

exit $failed
