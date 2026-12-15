/* 와그자그 교동점 · 예약 보드 — 최소 서비스 워커 (2026-12-15)
 *
 * 목적: 안드로이드 크롬이 이 보드를 '앱'으로 설치하고 주소창 없이(standalone) 열 수 있게 하는 것.
 *       크롬은 매니페스트 + 서비스 워커(fetch 처리기)가 있어야 '앱 설치'를 내줍니다.
 *
 * 원칙: 예약은 항상 구글 시트에서 새로 받아와야 하므로 **캐시를 쓰지 않습니다.**
 *       - install : skipWaiting() → 새 서비스 워커가 기다리지 않고 바로 대기열을 건너뜁니다.
 *       - activate: clients.claim() → 열려 있는 화면도 바로 새 워커 관할로 들어갑니다.
 *       - fetch   : 잡은 요청을 네트워크로 그대로 통과시킵니다(캐시 저장·대체 없음).
 *       오프라인일 때 예전 화면(낡은 예약)을 보여 주는 것보다, 연결 오류를 그대로 보여 주는 편이
 *       예약 보드에서는 안전합니다.
 */
'use strict';

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  /* 저장(POST)·시트 웹앱(다른 도메인) 요청은 잡지 않고 브라우저가 그대로 처리하게 둡니다. */
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  /* 같은 사이트의 GET(화면·매니페스트·아이콘)만 네트워크로 통과 — 캐시에 담지 않습니다. */
  event.respondWith(fetch(request));
});
