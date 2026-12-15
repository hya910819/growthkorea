#!/usr/bin/env bash
# 그로스코리아 GitHub Pages 배포본 동기화 (커밋·푸시 없이 파일만 갱신)
#   사용: bash work/growthkorea-pages/sync.sh
#
# 소스 (작업 원본)
#   work/groskorea-website/index.html                          → ./index.html   (v3)
#   work/groskorea-website/assets/work-*.webp                  → ./assets/
#   work/groskorea-website/vendor/*                            → ./vendor/
#   work/place-rank-dashboard/dist/place-rank-dashboard.html   → ./rank/index.html
#   work/wagzag-booking/dist/wagzag-booking.html               → ./wagzag-booking/index.html
#   work/creator-platform/dist/index.html                      → ./creator/index.html
#
# 홈페이지의 '체험단 사이트 보기' 링크는 배포된 메이트립 사이트를 직접 가리킵니다.
# (v2 까지는 로컬 MVP 경로를 치환했지만, v3 는 처음부터 절대 주소를 씁니다.)
set -euo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
WEB="$DIR/../groskorea-website"
RANK="$DIR/../place-rank-dashboard"
BOOK="$DIR/../wagzag-booking"
MATETRIP_URL="https://hya910819.github.io/matetrip/"

echo "== 1) 홈페이지 복사"
cp "$WEB/index.html" "$DIR/index.html"

echo "== 2) 케이스 스터디 이미지 복사"
mkdir -p "$DIR/assets"
cp "$WEB"/assets/work-*.webp "$DIR/assets/"

echo "== 3) 에셋(vendor) 복사"
rm -rf "$DIR/vendor"
cp -R "$WEB/vendor" "$DIR/vendor"

echo "== 4) 순위 대시보드 단일 파일 빌드·복사"
python3 "$RANK/build.py"
mkdir -p "$DIR/rank"
cp "$RANK/dist/place-rank-dashboard.html" "$DIR/rank/index.html"

echo "== 4-1) 증거 캡처(assets/evidence) · 일일 카드 HTML 복사"
rm -rf "$DIR/rank/assets"
mkdir -p "$DIR/rank/assets/evidence"
cp "$RANK"/assets/evidence/*.webp "$DIR/rank/assets/evidence/"
mkdir -p "$DIR/rank/cards"
cp "$RANK"/preview/daily-cards/html/*.html "$DIR/rank/cards/" 2>/dev/null || true

echo "== 5) 와그자그 예약 보드 복사"
python3 "$BOOK/build.py"
# 바로가기 아이콘·매니페스트까지 같이 올려야 홈 화면·바탕화면 바로가기에 전용 아이콘이 나옵니다.
rm -rf "$DIR/wagzag-booking"
mkdir -p "$DIR/wagzag-booking/assets"
cp "$BOOK/dist/wagzag-booking.html" "$DIR/wagzag-booking/index.html"
cp "$BOOK/dist/manifest.webmanifest" "$DIR/wagzag-booking/manifest.webmanifest"
cp "$BOOK/dist/sw.js" "$DIR/wagzag-booking/sw.js"
cp "$BOOK"/dist/assets/*.png "$DIR/wagzag-booking/assets/"

echo "== 6) 크리에이터스 플랫폼 빌드·복사"
python3 "$DIR/../creator-platform/build.py"
mkdir -p "$DIR/creator"
cp "$DIR/../creator-platform/dist/index.html" "$DIR/creator/index.html"

echo "== 6-1) GROSS PASS 체험단 플랫폼 빌드·복사"
python3 "$DIR/../gross-pass/build.py"

echo "== 6-2) 클라이언트 전용 페이지 빌드·복사"
python3 "$DIR/../client-page/build.py"
rm -rf "$DIR/client"
cp -R "$DIR/../client-page/dist" "$DIR/client"

echo "== 7) 점검"
grep -q "$MATETRIP_URL" "$DIR/index.html" || { echo "   ✗ 메이트립 링크가 없습니다"; exit 1; }
if grep -q "gross-experience-site" "$DIR/index.html"; then
  echo "   ✗ 로컬 MVP 링크가 남아 있습니다"; exit 1
fi
if grep -q "{{CSS}}\|{{JS}}" "$DIR/index.html"; then
  echo "   ✗ 미치환 토큰이 남아 있습니다"; exit 1
fi
for f in "$DIR"/assets/work-*.webp; do
  [ -s "$f" ] || { echo "   ✗ 누락: $f"; exit 1; }
done
for f in "$DIR/vendor/three.min.js" "$DIR/vendor/gsap.min.js" "$DIR/vendor/ScrollTrigger.min.js"; do
  [ -s "$f" ] || { echo "   ✗ 누락: $f"; exit 1; }
done
[ -s "$DIR/rank/index.html" ] || { echo "   ✗ 누락: rank/index.html"; exit 1; }
[ "$(ls "$DIR"/rank/assets/evidence/*.webp 2>/dev/null | wc -l)" -ge 14 ] || { echo "   ✗ 증거 캡처 누락"; exit 1; }
[ -s "$DIR/wagzag-booking/index.html" ] || { echo "   ✗ 누락: wagzag-booking/index.html"; exit 1; }
[ -s "$DIR/wagzag-booking/manifest.webmanifest" ] || { echo "   ✗ 누락: wagzag-booking/manifest.webmanifest"; exit 1; }
for f in favicon.png apple-touch-icon.png icon-192.png icon-512.png icon-maskable-512.png; do
  [ -s "$DIR/wagzag-booking/assets/$f" ] || { echo "   ✗ 누락: wagzag-booking/assets/$f"; exit 1; }
done
[ -s "$DIR/wagzag-booking/sw.js" ] || { echo "   ✗ 누락: wagzag-booking/sw.js"; exit 1; }
grep -q "addEventListener('fetch'" "$DIR/wagzag-booking/sw.js" || { echo "   ✗ sw.js 에 fetch 처리기 없음"; exit 1; }
grep -q "navigator.serviceWorker.register('./sw.js'" "$DIR/wagzag-booking/index.html" || { echo "   ✗ index.html 에 서비스 워커 등록 없음"; exit 1; }
grep -q '"assets/icon-512.png"' "$DIR/wagzag-booking/manifest.webmanifest" || { echo "   ✗ 매니페스트에 icon-512 없음"; exit 1; }
grep -q '"assets/icon-maskable-512.png"' "$DIR/wagzag-booking/manifest.webmanifest" || { echo "   ✗ 매니페스트에 icon-maskable-512 없음"; exit 1; }
grep -q '"display": "standalone"' "$DIR/wagzag-booking/manifest.webmanifest" || { echo "   ✗ 매니페스트 display standalone 아님"; exit 1; }
grep -q 'rel="manifest" href="manifest.webmanifest"' "$DIR/wagzag-booking/index.html" || { echo "   ✗ index.html 에 매니페스트 링크 없음"; exit 1; }
[ -s "$DIR/creator/index.html" ] || { echo "   ✗ 누락: creator/index.html"; exit 1; }
[ -s "$DIR/platform/index.html" ] || { echo "   ✗ 누락: platform/index.html"; exit 1; }
[ -s "$DIR/platform/assets/data.js" ] || { echo "   ✗ 누락: platform/assets/data.js"; exit 1; }
[ -s "$DIR/client/index.html" ] || { echo "   ✗ 누락: client/index.html"; exit 1; }
[ -s "$DIR/ops/index.html" ] || { echo "   ✗ 누락: ops/index.html"; exit 1; }
[ -s "$DIR/ops/assets/app.js" ] || { echo "   ✗ 누락: ops/assets/app.js"; exit 1; }
[ -s "$DIR/jober/index.html" ] || { echo "   ✗ 누락: jober/index.html"; exit 1; }
[ -s "$DIR/jober/app.html" ] || { echo "   ✗ 누락: jober/app.html"; exit 1; }
[ -s "$DIR/client/assets/logo-h-black.png" ] || { echo "   ✗ 누락: client 로고"; exit 1; }
[ -f "$DIR/platform/assets/logo/logo-h-black-sm.png" ] || { echo "   ✗ 누락: platform 로고"; exit 1; }
if grep -qE "<script[^>]+src=|<link[^>]+rel=\"stylesheet\"" "$DIR/creator/index.html"; then
  echo "   ✗ creator/index.html 에 외부 스크립트·스타일 참조가 있습니다"; exit 1
fi
echo "   완료 · index.html $(wc -c < "$DIR/index.html" | tr -d ' ') bytes · assets $(ls "$DIR"/assets | wc -l | tr -d ' ')개 · rank $(wc -c < "$DIR/rank/index.html" | tr -d ' ') bytes · wagzag-booking $(wc -c < "$DIR/wagzag-booking/index.html" | tr -d ' ') bytes + 아이콘 $(ls "$DIR"/wagzag-booking/assets | wc -l | tr -d ' ')개 · creator $(wc -c < "$DIR/creator/index.html" | tr -d ' ') bytes · platform $(wc -c < "$DIR/platform/index.html" | tr -d ' ') bytes"
