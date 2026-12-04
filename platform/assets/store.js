/* ============================================================================
   GROSS PASS — 저장소 어댑터
   · Supabase 설정이 비어 있으면 localStorage 데모 모드
   · 설정이 있으면 같은 스키마의 테이블로 REST 호출 (앱 코드는 그대로)
   테이블 스키마는 supabase/schema.sql 참고.
   ========================================================================== */
(function () {
  const CFG = window.GROSSPASS_CONFIG;
  const SB = CFG.supabase || {};
  const LIVE = !!(SB.url && SB.anonKey);

  const EMPTY = {
    version: 1,
    decisions: {},   // applicantId -> {status, at, memo}
    trust: {},       // applicantId -> {delta, log:[{type, at}]}
    checks: {},      // applicantId:date -> 'pre' | 'day'
    inspections: [], // 검수 이력
    bookings: [],    // 방문 예약
    applied: [],     // 블로거 신청 내역
    hours: {}        // 캠페인별 방문 가능 시간 설정
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function readLocal() {
    try {
      const raw = localStorage.getItem(CFG.storageKey);
      if (!raw) return clone(EMPTY);
      const parsed = JSON.parse(raw);
      return Object.assign(clone(EMPTY), parsed);
    } catch (e) {
      return clone(EMPTY);
    }
  }

  function writeLocal(s) {
    try { localStorage.setItem(CFG.storageKey, JSON.stringify(s)); } catch (e) { /* quota */ }
  }

  function headers(extra) {
    return Object.assign({
      'apikey': SB.anonKey,
      'Authorization': 'Bearer ' + SB.anonKey,
      'Content-Type': 'application/json'
    }, extra || {});
  }

  async function rest(path, opts) {
    const res = await fetch(SB.url.replace(/\/$/, '') + '/rest/v1/' + path, Object.assign({
      headers: headers()
    }, opts || {}));
    if (!res.ok) throw new Error('Supabase ' + res.status + ' ' + path);
    const txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  }

  /* 실서비스 모드에서 서버 상태를 읽어 로컬 상태 형태로 맞춘다.
     (테이블이 비어 있으면 시드 데이터로 그대로 동작) */
  async function pull() {
    const s = readLocal();
    if (!LIVE) return s;
    try {
      const [decisions, inspections, bookings] = await Promise.all([
        rest(SB.tables.decisions + '?select=*'),
        rest(SB.tables.inspections + '?select=*&order=created_at.desc&limit=100'),
        rest(SB.tables.bookings + '?select=*&order=created_at.desc&limit=300')
      ]);
      (decisions || []).forEach(function (d) {
        s.decisions[d.applicant_id] = { status: d.status, memo: d.memo, at: d.updated_at };
      });
      if (inspections && inspections.length) s.inspections = inspections.map(function (r) {
        return { id: r.id, cmp: r.campaign_id, appId: r.applicant_id, name: r.applicant_name, url: r.posting_url, verdict: r.verdict, at: r.created_at, items: r.items };
      });
      if (bookings && bookings.length) s.bookings = bookings.map(function (r) {
        return { id: r.id, cmp: r.campaign_id, date: r.visit_date, time: r.visit_time, persons: r.persons, name: r.booker_name, createdAt: r.created_at };
      });
    } catch (e) {
      console.warn('[GROSS PASS] Supabase 동기화 실패 — 로컬 상태로 계속합니다.', e);
    }
    return s;
  }

  function pushDecision(id, status, memo) {
    if (!LIVE) return;
    rest(SB.tables.decisions, {
      method: 'POST',
      headers: headers({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
      body: JSON.stringify({ applicant_id: id, status: status, memo: memo || null, updated_at: new Date().toISOString() })
    }).catch(function (e) { console.warn('decision push 실패', e); });
  }

  function pushInspection(row) {
    if (!LIVE) return;
    rest(SB.tables.inspections, {
      method: 'POST',
      headers: headers({ 'Prefer': 'return=minimal' }),
      body: JSON.stringify({
        campaign_id: row.cmp, applicant_id: row.appId, applicant_name: row.name,
        posting_url: row.url, verdict: row.verdict, items: row.items, created_at: row.at
      })
    }).catch(function (e) { console.warn('inspection push 실패', e); });
  }

  function pushBooking(row) {
    if (!LIVE) return;
    rest(SB.tables.bookings, {
      method: 'POST',
      headers: headers({ 'Prefer': 'return=minimal' }),
      body: JSON.stringify({
        campaign_id: row.cmp, visit_date: row.date, visit_time: row.time,
        persons: row.persons, booker_name: row.name, created_at: row.createdAt
      })
    }).catch(function (e) { console.warn('booking push 실패', e); });
  }

  window.GPStore = {
    mode: LIVE ? 'live' : 'demo',
    readLocal: readLocal,
    writeLocal: writeLocal,
    pull: pull,
    pushDecision: pushDecision,
    pushInspection: pushInspection,
    pushBooking: pushBooking
  };
})();
