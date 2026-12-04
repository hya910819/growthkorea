/* ============================================================================
   GROSS PASS — 앱 로직 (프레임워크 없이 동작하는 단일 파일)
   화면: 캠페인 탐색 · 방문 캘린더 · 관리자 콘솔 · 포스팅 검수 · 성과 리포트
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.GROSSPASS_CONFIG;
  var DATA = window.GROSSPASS_SEED;
  var CAMPS = DATA.campaigns;
  var APPS = DATA.applicants;
  var KWS = DATA.keywords || [];
  var CAMP = {};
  CAMPS.forEach(function (c) { CAMP[c.id] = c; });

  var DAY = 86400000;
  var NOW = new Date();
  var TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
  var TODAY_S = ymd(TODAY);

  var S = window.GPStore.readLocal();
  function persist() { window.GPStore.writeLocal(S); }

  var state = {
    tab: 'explore',
    q: '',
    region: '전체',
    category: '전체',
    channel: '전체',
    status: '전체',
    sort: 'recommend',
    month: TODAY_S.slice(0, 7),
    selDate: TODAY_S,
    calCmp: null,
    slot: null,
    adminCmp: 'all',
    adminStatus: 'all',
    adminSort: 'score',
    adminQ: '',
    adminLimit: 25,
    reviewCmp: 'CMP-016',
    lastReview: null,
    reportCmp: 'all'
  };

  /* ------------------------------------------------------------------ utils */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function nfmt(n) { return (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('ko-KR'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function md(s) { return s ? s.slice(5).replace('-', '.') : ''; }
  function weekdayKo(d) { return ['일', '월', '화', '수', '목', '금', '토'][d.getDay()]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h); }
  function mean(arr) { if (!arr.length) return 0; return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length; }

  function icon(name) {
    var p = {
      pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
      gift: '<path d="M20 12v8H4v-8M2 8h20v4H2zM12 8v12"/><path d="M12 8S9.6 3.2 7.2 4.6 8.5 8 12 8Zm0 0s2.4-4.8 4.8-3.4S15.5 8 12 8Z"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14c2 .8 3 2.9 3 6"/>',
      check: '<path d="M4.5 12.5l5 5 10-11"/>',
      x: '<path d="M6 6l12 12M18 6L6 18"/>',
      chevL: '<path d="M14 6l-6 6 6 6"/>',
      chevR: '<path d="M10 6l6 6-6 6"/>',
      arrow: '<path d="M5 12h13M13 6l6 6-6 6"/>',
      chart: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
      doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/>',
      shield: '<path d="M12 3l7 3v6c0 4.4-3 7.6-7 9-4-1.4-7-4.6-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
      spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
      alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.4v.1"/>',
      info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.1"/>',
      filter: '<path d="M3 5h18M6 12h12M10 19h4"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',
      grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
      star: '<path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 9.8l5.9-.8z"/>',
      receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
      edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="M14 6l4 4"/>',
      target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/><path d="M12 2v2M22 12h-2M12 22v-2M2 12h2"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (p[name] || '') + '</svg>';
  }

  function toast(msg) {
    var root = $('#toastRoot');
    while (root.children.length >= 2) { root.removeChild(root.firstElementChild); }
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = icon('check') + '<span>' + esc(msg) + '</span>';
    root.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('is-on'); });
    setTimeout(function () {
      el.classList.remove('is-on');
      setTimeout(function () { el.remove(); }, 250);
    }, 2600);
  }

  /* ------------------------------------------------------------------ status */
  var STATUS_META = {
    '신청': { cls: 'new', label: '신청' },
    '확인중': { cls: 'check', label: '확인중' },
    '예약확정': { cls: 'booked', label: '방문 확정' },
    '방문완료': { cls: 'visited', label: '방문 완료' },
    '포스팅완료': { cls: 'posted', label: '포스팅 완료' },
    '노쇼': { cls: 'noshow', label: '노쇼' },
    '보류': { cls: 'hold', label: '보류' },
    '탈락': { cls: 'drop', label: '탈락' }
  };
  function effStatus(a) {
    var d = S.decisions[a.id];
    return (d && d.status) ? d.status : a.status;
  }
  function statusChip(st) {
    var m = STATUS_META[st] || STATUS_META['신청'];
    return '<span class="status status--' + m.cls + '">' + m.label + '</span>';
  }
  function decide(id, status) {
    if (!S.decisions[id]) S.decisions[id] = {};
    S.decisions[id].status = status;
    S.decisions[id].at = new Date().toISOString();
    persist();
    window.GPStore.pushDecision(id, status, S.decisions[id].memo);
  }
  function trustScore(a) {
    var st = effStatus(a);
    var v = 86;
    if (st === '포스팅완료') v += 8;
    else if (st === '방문완료') v += 5;
    else if (st === '예약확정') v += 2;
    else if (st === '노쇼') v -= 38;
    else if (st === '탈락') v -= 6;
    if (/노쇼/.test(a.memo)) v -= 24;
    if (/지각/.test(a.memo)) v -= 8;
    if (/미제출/.test(a.memo)) v -= 10;
    if (/수정요청/.test(a.memo)) v -= 5;
    if (/검수 통과/.test(a.memo)) v += 3;
    var t = S.trust[a.id];
    if (t && t.delta) v += t.delta;
    return clamp(Math.round(v), 20, 100);
  }
  function trustMeta(v) {
    if (v >= 92) return { label: '우수', cls: 'excellent' };
    if (v >= 78) return { label: '일반', cls: 'normal' };
    if (v >= 60) return { label: '주의', cls: 'caution' };
    return { label: '제한', cls: 'limited' };
  }
  function trustChip(a) {
    var v = trustScore(a), m = trustMeta(v);
    return '<span class="trust trust--' + m.cls + '"><i></i>' + m.label + '</span>';
  }

  function deadlineOf(c) {
    if (c.status === '종료') return { label: '종료', cls: 'done', text: '모집 종료' };
    if (c.status === '진행중') return { label: '진행중', cls: 'open', text: '방문 진행 중' };
    if (!c.end) return { label: '상시', cls: 'always', text: '상시 모집' };
    var diff = Math.round((parseYmd(c.end) - TODAY) / DAY);
    if (diff < 0) return { label: '마감', cls: 'done', text: md(c.end) + ' 마감' };
    if (diff === 0) return { label: 'D-DAY', cls: 'hot', text: '오늘 마감' };
    if (diff <= 3) return { label: 'D-' + diff, cls: 'hot', text: '~' + md(c.end) };
    if (diff <= 7) return { label: 'D-' + diff, cls: 'soon', text: '~' + md(c.end) };
    return { label: 'D-' + diff, cls: 'open', text: '~' + md(c.end) };
  }

  function extraApplied(cid) {
    return (S.applied || []).filter(function (x) { return x.cmp === cid; }).length;
  }
  function appliedCount(c) { return c.applicants + extraApplied(c.id); }

  /* ------------------------------------------------------------------ modal */
  function openModal(html, opts) {
    var root = $('#modalRoot');
    var size = (opts && opts.size === 'sm') ? ' modal--sm' : '';
    root.innerHTML = '<div class="overlay" data-overlay><div class="modal' + size + '" role="dialog" aria-modal="true">' + html + '</div></div>';
    var ov = $('.overlay', root);
    requestAnimationFrame(function () { ov.classList.add('is-on'); });
    document.body.style.overflow = 'hidden';
    if (opts && opts.focus) setTimeout(function () { var f = $(opts.focus); if (f) f.focus(); }, 120);
  }
  function closeModal() {
    var root = $('#modalRoot');
    var ov = $('.overlay', root);
    if (!ov) return;
    ov.classList.remove('is-on');
    setTimeout(function () {
      root.innerHTML = '';
      document.body.style.overflow = ($('#drawerRoot') && $('#drawerRoot').innerHTML) ? 'hidden' : '';
      if (state.tab === 'explore') renderExploreResults();
    }, 170);
  }
  function openDrawer(html) {
    var root = $('#drawerRoot');
    root.innerHTML = '<div class="drawer-bg" data-drawer-bg></div><aside class="drawer" role="dialog" aria-modal="true">' + html + '</aside>';
    requestAnimationFrame(function () {
      $('.drawer-bg', root).classList.add('is-on');
      $('.drawer', root).classList.add('is-on');
    });
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    var root = $('#drawerRoot');
    var d = $('.drawer', root);
    if (!d) return;
    d.classList.remove('is-on');
    $('.drawer-bg', root).classList.remove('is-on');
    setTimeout(function () { root.innerHTML = ''; document.body.style.overflow = ''; }, 210);
  }

  /* ==================================================================
     탐색 (Explore)
     ================================================================== */
  var FILTERS = {
    region: ['전체'].concat(['대구', '서울', '부산', '강릉', '창원'].filter(function (r) {
      return CAMPS.some(function (c) { return c.region === r; });
    }), CAMPS.some(function (c) { return ['대구', '서울', '부산', '강릉', '창원'].indexOf(c.region) < 0; }) ? ['기타'] : []),
    category: ['전체', '술집·포차', '음식점', '카페·보드게임', '정비·생활'],
    channel: ['전체', '블로그', '클립', '영수증'],
    status: ['전체', '모집중', '진행중', '종료']
  };

  function exploreStats() {
    var active = CAMPS.filter(function (c) { return c.status !== '종료'; });
    var visits = APPS.filter(function (a) { return effStatus(a) === '예약확정'; });
    var posted = APPS.filter(function (a) { return effStatus(a) === '포스팅완료'; });
    var reach = posted.reduce(function (s, a) { return s + (a.visitors || 0); }, 0);
    var scores = APPS.filter(function (a) { return a.score != null; }).map(function (a) { return a.score; });
    return {
      active: active.length,
      total: APPS.length + (S.applied || []).length,
      visits: visits.length,
      waiting: APPS.filter(function (a) { return effStatus(a) === '방문완료'; }).length,
      posted: posted.length,
      reach: reach,
      avg: Math.round(mean(scores))
    };
  }

  function filteredCamps() {
    var q = state.q.trim().toLowerCase();
    var list = CAMPS.filter(function (c) {
      if (state.region !== '전체' && c.region !== state.region) return false;
      if (state.category !== '전체' && c.category !== state.category) return false;
      if (state.channel !== '전체' && c.channels.indexOf(state.channel) < 0) return false;
      if (state.status !== '전체' && c.status !== state.status) return false;
      if (q) {
        var hay = [c.store, c.name, c.benefit, c.mainKeyword, c.subKeyword, c.hashtags, c.region, c.category].join(' ').toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    var rank = { '모집중': 0, '선정중': 1, '진행중': 2, '종료': 3 };
    list.sort(function (a, b) {
      if (state.sort === 'applicants') return appliedCount(b) - appliedCount(a);
      if (state.sort === 'score') return b.avgScore - a.avgScore;
      if (state.sort === 'deadline') {
        var ae = a.end || '9999-12-31', be = b.end || '9999-12-31';
        return ae < be ? -1 : ae > be ? 1 : 0;
      }
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      var ae2 = a.end || '9999-12-31', be2 = b.end || '9999-12-31';
      return ae2 < be2 ? -1 : ae2 > be2 ? 1 : 0;
    });
    return list;
  }

  function chipRow(kind, label) {
    var items = FILTERS[kind];
    return '<div class="filter-row"><span class="fk">' + label + '</span><div class="chips">' +
      items.map(function (v) {
        var on = state[kind] === v;
        var count = '';
        if (v !== '전체') {
          if (kind === 'region') count = CAMPS.filter(function (c) { return (v === '기타' ? ['대구','서울','부산','강릉','창원'].indexOf(c.region) < 0 : c.region === v); }).length;
          if (kind === 'category') count = CAMPS.filter(function (c) { return c.category === v; }).length;
          if (kind === 'status') count = CAMPS.filter(function (c) { return c.status === v; }).length;
          if (kind === 'channel') count = CAMPS.filter(function (c) { return c.channels.indexOf(v) >= 0; }).length;
          count = '<span class="c">' + count + '</span>';
        }
        return '<button type="button" class="chip' + (on ? ' is-on' : '') + '" data-action="filter" data-kind="' + kind + '" data-value="' + esc(v) + '">' + esc(v === '기타' ? '지역 미확인' : v) + count + '</button>';
      }).join('') + '</div></div>';
  }

  function cardHTML(c) {
    var d = deadlineOf(c);
    var total = appliedCount(c);
    var pct = c.capacity ? clamp(Math.round(total / c.capacity * 100), 0, 100) : null;
    var open = c.status !== '종료';
    return '<article class="camp' + (open ? '' : ' camp--closed') + '" data-action="open-apply" data-cmp="' + c.id + '" tabindex="0" role="button" aria-label="' + esc(c.store + ' ' + c.name) + ' 신청">' +
      '<div class="camp-top"><span class="camp-store">' + icon('pin') + '<span>' + esc(c.store) + '</span></span>' +
      '<span class="dday dday--' + d.cls + '">' + d.label + '</span></div>' +
      '<h3>' + esc(c.name) + '</h3>' +
      '<p class="camp-benefit">' + icon('gift') + '<span>' + esc(c.benefit) + '</span></p>' +
      '<div class="tags"><span class="tag tag--region">' + esc(c.region === '기타' ? '지역 미확인' : c.region) + '</span><span class="tag">' + esc(c.category) + '</span>' +
      c.channels.map(function (ch) { return '<span class="tag tag--line">' + esc(ch) + '</span>'; }).join('') + '</div>' +
      '<div class="gauge">' +
      (pct != null
        ? '<div class="gauge-top"><span>신청 <b>' + total + '</b> / 정원 ' + c.capacity + '</span><span class="pct">' + pct + '%</span></div><div class="bar"><i style="width:' + pct + '%"></i></div>'
        : '<div class="gauge-top"><span>신청 <b>' + total + '</b>명</span><span class="pct" style="color:var(--mint-600)">' + esc(c.quotaText) + '</span></div><div class="bar bar--open"></div>') +
      '</div>' +
      '<div class="camp-foot"><span class="camp-deadline">' + icon('clock') + '<span>' + esc(d.text) + ' · ' + esc(c.hours ? c.hours.split('/')[0].trim() : '시간 협의') + '</span></span>' +
      '<button type="button" class="btn btn--sm' + (open ? '' : ' btn--quiet') + '" data-action="open-apply" data-cmp="' + c.id + '">' + (open ? '신청하기' : '모집 종료') + '</button></div>' +
      '</article>';
  }

  function renderExploreResults() {
    var list = filteredCamps();
    var box = $('#exploreResults');
    var cnt = $('#exploreCount');
    if (!box) return;
    cnt.textContent = list.length;
    box.innerHTML = list.length
      ? list.map(cardHTML).join('')
      : '<div class="empty" style="grid-column:1/-1"><b>조건에 맞는 캠페인이 없습니다</b>검색어나 필터를 바꿔 보세요.</div>';
  }

  function renderExplore() {
    var st = exploreStats();
    var html = '' +
      '<section class="hero"><div class="wrap">' +
      '<div class="hero-grid">' +
      '<div>' +
      '<span class="kicker"><i></i>GROSSKOREA 체험단 운영 플랫폼</span>' +
      '<h1>신청부터 <em>방문·검수·성과</em>까지<br>한 곳에서 끝나는 체험단</h1>' +
      '<p>레뷰처럼 빠른 모집·신청, 슈퍼멤버스처럼 촘촘한 방문·신뢰도 관리. 블로그 체험단 운영에 필요한 전 과정을 하나의 화면에 담았습니다.</p>' +
      '<div class="hero-actions">' +
      '<button type="button" class="btn" data-action="scroll-camps">캠페인 둘러보기' + icon('arrow') + '</button>' +
      '<button type="button" class="btn btn--ghost" data-action="goto" data-tab="calendar">' + icon('calendar') + '방문 캘린더</button>' +
      '</div>' +
      '<div class="hero-note"><span>' + icon('check') + '노쇼 패널티·신뢰도 자동 관리</span><span>' + icon('check') + '포스팅 자동 검수 체크리스트</span></div>' +
      '</div>' +
      '<aside class="board">' +
      '<div class="board-head"><b>오늘의 운영 현황</b><span class="board-live"><i></i>실시간 집계</span></div>' +
      '<div class="board-body">' +
      '<div class="board-row"><span class="k"><i></i>모집·진행 중 캠페인</span><span class="v">' + st.active + '<small>개</small></span></div>' +
      '<div class="board-row"><span class="k"><i style="background:#D1FAE5"></i>방문 확정 인원</span><span class="v">' + st.visits + '<small>명</small></span></div>' +
      '<div class="board-row"><span class="k"><i style="background:#FDE68A"></i>검수 대기 포스팅</span><span class="v">' + st.waiting + '<small>건</small></span></div>' +
      '<div class="board-row"><span class="k"><i style="background:#C7D2FE"></i>누적 블로그 일방문자</span><span class="v">' + nfmt(st.reach) + '<small>명</small></span></div>' +
      '</div>' +
      '<div class="board-foot"><span>기준 2026-12-04</span><span>통합 관리 대장 연동</span></div>' +
      '</aside>' +
      '</div>' +
      '<div class="stats">' +
      '<div class="stat"><div class="l">등록 캠페인</div><div class="n">' + CAMPS.length + '<small>개</small></div><div class="d">' + st.active + '개 모집·진행 중</div></div>' +
      '<div class="stat"><div class="l">누적 신청</div><div class="n">' + nfmt(st.total) + '<small>명</small></div><div class="d">전체 캠페인 합산</div></div>' +
      '<div class="stat"><div class="l">포스팅 완료</div><div class="n">' + st.posted + '<small>건</small></div><div class="d">방문 확정 ' + st.visits + '명</div></div>' +
      '<div class="stat"><div class="l">평균 매칭점수</div><div class="n">' + st.avg + '<small>점</small></div><div class="d">A·B·C 등급 자동 산정</div></div>' +
      '</div>' +
      '</div></section>' +
      '<section class="wrap" id="campSection" style="padding-top:34px">' +
      '<div class="section-head"><div><h2>모집 중인 캠페인</h2><p>지역·카테고리·채널별로 골라 신청하세요.</p></div><div class="right">정원 대비 신청 현황 실시간 반영</div></div>' +
      '<div class="filterbar">' +
      '<div class="search">' + icon('search') + '<input id="q" type="search" placeholder="매장명, 캠페인, 키워드로 검색" value="' + esc(state.q) + '" autocomplete="off"><span class="hint">Enter</span></div>' +
      chipRow('region', '지역') + chipRow('category', '카테고리') + chipRow('channel', '채널') + chipRow('status', '상태') +
      '</div>' +
      '<div class="result-line"><b>캠페인 <em id="exploreCount">0</em>개</b>' +
      '<div class="sortsel"><span>정렬</span><select class="sel" id="sortSel">' +
      '<option value="recommend"' + (state.sort === 'recommend' ? ' selected' : '') + '>추천순</option>' +
      '<option value="deadline"' + (state.sort === 'deadline' ? ' selected' : '') + '>마감 임박순</option>' +
      '<option value="applicants"' + (state.sort === 'applicants' ? ' selected' : '') + '>신청 많은순</option>' +
      '<option value="score"' + (state.sort === 'score' ? ' selected' : '') + '>매칭점수순</option>' +
      '</select></div></div>' +
      '<div class="cards" id="exploreResults"></div>' +
      '<div class="note-strip" style="margin-top:22px">' + icon('info') +
      '<span>시드 데이터는 2026-12-04 통합 관리 대장(1_캠페인_마스터 · 2_모집_선정_스케줄) 기준이며, 블로거 이름·연락처 등 개인정보는 마스킹해 표시합니다. 신청·예약·검수 기록은 이 브라우저에 저장되는 데모 모드입니다.</span></div>' +
      '</section>';
    $('#app').innerHTML = html;
    renderExploreResults();
  }

  /* ------------------------------------------------------------------ apply */
  function estimateByUrl(url) {
    var h = hashStr(url);
    var visitors = 140 + (h % 1900);
    var posts = 9 + (h % 22);
    var act = Math.round((Math.min(visitors, 2500) / 2500) * 21 + (Math.min(posts, 30) / 30) * 9);
    var fit = 24;
    var hist = 13 + (h % 11);
    var manner = 9 + (h % 7);
    var score = clamp(act + fit + hist + manner, 42, 96);
    var grade = score >= 85 ? 'A' : score >= 70 ? 'B' : 'C';
    return { visitors: visitors, posts: posts, score: score, grade: grade };
  }

  function openApply(cid) {
    var c = CAMP[cid];
    if (!c) return;
    var d = deadlineOf(c);
    var done = c.status === '종료';
    var body = '' +
      '<div class="modal-head"><div><h3>체험단 신청</h3><p>' + esc(c.store) + ' · ' + esc(c.name) + '</p></div>' +
      '<button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="apply-grid">' +
      '<aside class="apply-sum">' +
      '<div class="st">' + esc(c.region) + ' · ' + esc(c.category) + '</div>' +
      '<h4>' + esc(c.name) + '</h4>' +
      '<div class="kv"><span class="k">제공 내역</span><span class="v">' + esc(c.benefit) + '</span></div>' +
      '<div class="kv"><span class="k">모집 기간</span><span class="v">' + esc(c.period || '상시') + '</span></div>' +
      '<div class="kv"><span class="k">방문 가능</span><span class="v">' + esc((c.hours || '매장 협의').split('/')[0].trim()) + '</span></div>' +
      '<div class="kv"><span class="k">리뷰 항목</span><span class="v">' + esc(c.items || '블로그') + '</span></div>' +
      '<div class="kv"><span class="k">모집 인원</span><span class="v">' + esc(c.quotaText || (c.capacity ? c.capacity + '명' : '상시')) + '</span></div>' +
      '<div class="kv"><span class="k">필수 키워드</span><span class="v">' + esc(c.mainKeyword || '현장 안내') + '</span></div>' +
      (c.hashtags ? '<div class="kv"><span class="k">해시태그</span><span class="v">' + esc(c.hashtags) + '</span></div>' : '') +
      '<div style="margin-top:12px" class="note-strip">' + icon('shield') + '<span>선정 후 방문 일정과 가이드라인이 자동 발급됩니다. 노쇼 시 신뢰도 점수가 차감됩니다.</span></div>' +
      '</aside>' +
      '<form id="applyForm" data-cmp="' + c.id + '" novalidate>' +
      '<div class="field"><label for="applyUrl">블로그 / SNS 주소 <span class="req">*</span></label>' +
      '<input class="input" id="applyUrl" name="url" type="url" placeholder="https://blog.naver.com/내블로그" autocomplete="url">' +
      '<div class="hint">대표 블로그나 릴스·클립 계정 주소를 넣으면 예상 매칭 등급을 미리 볼 수 있습니다.</div>' +
      '<div class="grade-preview" id="gradePreview"></div>' +
      '</div>' +
      '<div class="row2">' +
      '<div class="field"><label for="applyPersons">동반 인원</label><select class="input" id="applyPersons" name="persons">' +
      '<option value="1">1인</option><option value="2" selected>2인</option><option value="3">3인</option><option value="4">4인</option></select></div>' +
      '<div class="field"><label for="applyDate">희망 방문일</label><input class="input" id="applyDate" name="date" type="date" min="' + TODAY_S + '"></div>' +
      '</div>' +
      '<div class="field"><label for="applyNote">한마디 <span class="muted" style="font-weight:600">(선택)</span></label>' +
      '<textarea class="textarea" id="applyNote" name="note" placeholder="블로그 주제, 방문 목적, 함께 소개하고 싶은 메뉴 등을 적어 주세요."></textarea></div>' +
      '<label class="check"><input type="checkbox" id="agreePrivacy"><span><b>개인정보 수집·이용에 동의합니다.</b> 블로그 주소·방문 기록은 체험단 선정과 사후 관리 목적으로만 사용됩니다.</span></label>' +
      '<label class="check"><input type="checkbox" id="agreeNoShow"><span><b>노쇼 패널티 정책에 동의합니다.</b> 방문 2일 전까지 취소하지 않거나 포스팅을 제출하지 않으면 신뢰도 점수가 차감됩니다.</span></label>' +
      '<div class="modal-actions"><button type="button" class="btn btn--ghost" data-action="close-modal">취소</button>' +
      '<button type="submit" class="btn" ' + (done ? 'disabled' : '') + '>' + (done ? '모집이 종료되었습니다' : '신청서 제출' + '') + '</button></div>' +
      '</form>' +
      '</div></div>';
    openModal(body, { focus: '#applyUrl' });
    var inp = $('#applyUrl');
    if (inp) inp.addEventListener('input', updateGradePreview);
    var dt = $('#applyDate');
    if (dt && c.start) dt.min = c.start > TODAY_S ? c.start : TODAY_S;
  }

  function updateGradePreview() {
    var inp = $('#applyUrl');
    var box = $('#gradePreview');
    if (!inp || !box) return;
    var url = inp.value.trim();
    if (url.length < 8) { box.classList.remove('is-on'); box.innerHTML = ''; return; }
    var valid = /^https?:\/\/[\w.-]+\.[a-z]{2,}/i.test(url);
    if (!valid) {
      box.classList.add('is-on');
      box.innerHTML = '<div class="gp-top"><div class="gp-grade">!</div><div class="gp-t">주소 형식을 확인해 주세요<small>http(s):// 로 시작하는 전체 주소를 입력해 주세요.</small></div></div>';
      return;
    }
    var e = estimateByUrl(url);
    box.classList.add('is-on');
    box.innerHTML = '<div class="gp-top"><div class="gp-grade">' + e.grade + '</div>' +
      '<div class="gp-t">예상 매칭 등급 ' + e.grade + ' · ' + e.score + '점<small>데모 산식 미리보기 · 실제 지표 수집 후 확정됩니다</small></div></div>' +
      '<div class="gp-metrics"><div>예상 일방문자<b>' + nfmt(e.visitors) + '명</b></div><div>최근 30일 글<b>' + e.posts + '건</b></div><div>추천 판정<b>' + (e.grade === 'A' ? '우선 선정' : e.grade === 'B' ? '선정 가능' : '검토 필요') + '</b></div></div>';
  }

  function submitApply(form) {
    var cid = form.dataset.cmp;
    var url = $('#applyUrl').value.trim();
    var ok = true;
    if (!/^https?:\/\/[\w.-]+\.[a-z]{2,}/i.test(url)) { $('#applyUrl').classList.add('is-error'); ok = false; }
    if (!$('#agreePrivacy').checked) { $('#agreePrivacy').closest('.check').style.color = 'var(--red)'; ok = false; }
    if (!$('#agreeNoShow').checked) { $('#agreeNoShow').closest('.check').style.color = 'var(--red)'; ok = false; }
    if (!ok) { toast('입력하지 않았거나 동의하지 않은 항목이 있습니다.'); return; }
    var e = estimateByUrl(url);
    var id = 'AP' + Date.now();
    (S.applied = S.applied || []).push({
      id: id, cmp: cid, url: url,
      persons: +$('#applyPersons').value,
      date: $('#applyDate').value || '',
      note: $('#applyNote').value.trim(),
      grade: e.grade, score: e.score,
      at: new Date().toISOString()
    });
    persist();
    var c = CAMP[cid];
    var receipt = (S.applied[S.applied.length - 1]);
    openModal('<div class="modal-head"><div><h3>신청 완료</h3><p>' + esc(c.store) + '</p></div><button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><div class="success-box">' +
      '<div class="success-icon">' + icon('check') + '</div>' +
      '<h3>신청이 접수되었습니다</h3>' +
      '<p>선정 결과는 담당자 검토 후 2~3일 내에 안내됩니다. 선정되면 방문 일정과 가이드라인이 자동으로 발급됩니다.</p>' +
      '<div class="receipt">' +
      '<div class="kv"><span class="k">접수번호</span><span class="v">' + receipt.id + '</span></div>' +
      '<div class="kv"><span class="k">캠페인</span><span class="v">' + esc(c.name) + '</span></div>' +
      '<div class="kv"><span class="k">예상 등급</span><span class="v">' + receipt.grade + ' · ' + receipt.score + '점</span></div>' +
      '<div class="kv"><span class="k">희망 방문</span><span class="v">' + (receipt.date ? receipt.date : '캘린더에서 선택') + ' · ' + receipt.persons + '인</span></div>' +
      '</div>' +
      '<div class="hstack" style="justify-content:center"><button type="button" class="btn btn--ghost" data-action="close-modal">확인</button>' +
      '<button type="button" class="btn" data-action="goto-calendar">방문 캘린더에서 예약' + icon('arrow') + '</button></div>' +
      '</div></div>');
    var card = document.querySelector('[data-cmp="' + cid + '"]');
    if (card) { /* 카드 게이지는 목록 재렌더 시 반영 */ }
  }

  /* ==================================================================
     방문 캘린더
     ================================================================== */
  function parseHours(text) {
    var t = String(text || '').replace(/\n/g, ' ');
    var seg = t.split('/')[0];
    var map = { '일': 0, '월': 1, '화': 2, '수': 3, '목': 4, '금': 5, '토': 6 };
    var days = null;
    var rm = seg.match(/([일월화수목금토])\s*~\s*([일월화수목금토])/);
    if (rm) {
      var a = map[rm[1]], b = map[rm[2]];
      days = [];
      var d = a;
      for (var i = 0; i < 8; i++) { days.push(d); if (d === b) break; d = (d + 1) % 7; }
    } else if (/매일/.test(seg)) {
      days = [0, 1, 2, 3, 4, 5, 6];
    }
    var times = [];
    var re = /(\d{1,2}):(\d{2})\s*~\s*(\d{1,2}):(\d{2})/g, m;
    while ((m = re.exec(seg))) {
      var h = +m[1], mi = +m[2], eh = +m[3];
      var endH = eh <= h ? eh + 24 : eh;
      while (h < endH && times.length < 12) {
        if (h <= 23) times.push(pad2(h) + ':' + pad2(mi));
        h++;
      }
    }
    if (!times.length) {
      if (/13\s*시/.test(seg)) times.push('13:00');
      if (/19\s*시/.test(seg)) times.push('19:00');
      if (/14\s*시/.test(seg)) times.push('14:00');
    }
    if (!times.length) times = ['18:00', '19:00', '20:00'];
    return { days: days || [2, 3, 4, 5, 6], times: times, flexible: !rm && !/매일/.test(seg) };
  }

  function hoursOf(c) {
    var o = (S.hours || {})[c.id];
    if (o && o.days && o.days.length && o.from && o.to) {
      var f = +o.from.split(':')[0], t = +o.to.split(':')[0];
      var mi = (o.from.split(':')[1] || '00');
      if (t <= f) t += 24;
      var times = [];
      for (var h = f; h < t && times.length < 12; h++) { if (h <= 23) times.push(pad2(h) + ':' + mi); }
      return { days: o.days, times: times.length ? times : [o.from], custom: true, from: o.from, to: o.to };
    }
    return parseHours(c.hours);
  }

  function activeCamps() {
    return CAMPS.filter(function (c) { return c.status !== '종료'; });
  }

  function visitsOn(date) {
    var rows = APPS.filter(function (a) {
      return a.visitDate === date && ['예약확정', '방문완료', '포스팅완료', '노쇼'].indexOf(effStatus(a)) >= 0;
    }).map(function (a) {
      return { id: a.id, time: a.time || '', name: a.name, store: a.store, cmp: a.cmp, persons: a.persons, status: effStatus(a), kind: 'seed' };
    });
    var bks = (S.bookings || []).filter(function (b) { return b.date === date; }).map(function (b) {
      var c = CAMP[b.cmp];
      return { id: b.id, time: b.time, name: b.name, store: c ? c.store : '체험단', cmp: b.cmp, persons: b.persons, status: '예약확정', kind: 'mine' };
    });
    return rows.concat(bks).sort(function (x, y) { return (x.time || '99:99') < (y.time || '99:99') ? -1 : 1; });
  }

  function calendarHTML() {
    var parts = state.month.split('-');
    var y = +parts[0], mo = +parts[1];
    var first = new Date(y, mo - 1, 1);
    var startDow = first.getDay();
    var daysIn = new Date(y, mo, 0).getDate();
    var cells = [];
    for (var i = 0; i < startDow; i++) cells.push(null);
    for (var d = 1; d <= daysIn; d++) cells.push(new Date(y, mo - 1, d));
    while (cells.length % 7) cells.push(null);
    var body = cells.map(function (dt) {
      if (!dt) return '<div class="cal-cell is-out"></div>';
      var iso = ymd(dt);
      var evs = visitsOn(iso);
      var cls = 'cal-cell';
      if (dt.getDay() === 0 || dt.getDay() === 6) cls += ' is-weekend';
      if (iso === TODAY_S) cls += ' is-today';
      if (iso === state.selDate) cls += ' is-sel';
      var shown = evs.slice(0, 2).map(function (e) {
        var c = 'ev' + (e.status === '방문완료' ? ' mint' : e.status === '포스팅완료' ? ' mint' : e.status === '노쇼' ? ' amber' : '');
        return '<span class="' + c + '" title="' + esc(e.name + ' ' + e.time) + '">' + esc((e.time ? e.time + ' ' : '') + e.name) + '</span>';
      }).join('');
      return '<button type="button" class="' + cls + '" data-action="pick-date" data-date="' + iso + '" aria-label="' + iso + ' 방문 ' + evs.length + '건">' +
        '<span class="dn">' + dt.getDate() + '</span>' + shown + (evs.length > 2 ? '<span class="more">+' + (evs.length - 2) + '건</span>' : '') + '</button>';
    }).join('');
    return '<div class="cal-dow"><span class="sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span></div>' +
      '<div class="cal-grid">' + body + '</div>' +
      '<div class="cal-legend"><span><i></i>방문 확정</span><span><i class="mint"></i>방문·포스팅 완료</span><span><i class="amber"></i>노쇼</span></div>';
  }

  function timeslotHTML() {
    var c = CAMP[state.calCmp] || activeCamps()[0];
    if (!c) return '<div class="mini-empty">진행 중인 캠페인이 없습니다.</div>';
    state.calCmp = c.id;
    var h = hoursOf(c);
    var sel = parseYmd(state.selDate);
    var allowed = h.days.indexOf(sel.getDay()) >= 0;
    var booked = visitsOn(state.selDate).filter(function (v) { return v.cmp === c.id; });
    var slots = h.times.map(function (t) {
      var used = booked.filter(function (b) { return b.time === t; }).length;
      var cap = 2 + booked.filter(function (b) { return b.time === t && b.kind === 'mine'; }).length;
      var full = used >= 2;
      return '<button type="button" class="slot' + (state.slot === t ? ' is-on' : '') + '" data-action="pick-slot" data-time="' + t + '"' + (full ? ' disabled' : '') + '>' +
        t + '<small>' + (full ? '마감' : used + '/2 예약') + '</small></button>';
    }).join('');
    return '<div class="field" style="margin-bottom:10px"><label for="calCmp">캠페인</label>' +
      '<select class="input" id="calCmp">' + activeCamps().map(function (x) {
        return '<option value="' + x.id + '"' + (x.id === c.id ? ' selected' : '') + '>' + esc(x.store + ' · ' + x.name) + '</option>';
      }).join('') + '</select></div>' +
      '<p class="slot-note">' + icon('clock') + '<span>' + esc(c.hours || '방문 시간은 매장과 협의해 정해집니다.') + (h.custom ? ' <b style="color:var(--indigo-700)">· 매장 설정 ' + h.from + '~' + h.to + ' 적용 중</b>' : '') + '</span></p>' +
      (allowed
        ? '<div class="slot-list">' + slots + '</div>'
        : '<div class="mini-empty">' + state.selDate + '은(는) ' + weekdayKo(sel) + '요일 · 이 캠페인 방문 가능 요일이 아닙니다.<br>가능 요일: ' + h.days.map(function (d) { return ['일', '월', '화', '수', '목', '금', '토'][d]; }).join('·') + '요일</div>') +
      '<div style="margin-top:12px"><button type="button" class="btn btn-block' + (state.slot ? '' : ' btn--quiet') + '" data-action="book-slot"' + (allowed ? '' : ' disabled') + '>' +
      (state.slot ? state.slot + ' · ' + state.selDate.slice(5).replace('-', '/') + ' 예약 확정' : '시간을 선택해 주세요') + '</button></div>' +
      '<div class="hint" style="margin-top:8px;font-size:11px;color:var(--muted)">예약 후 변경·취소는 방문 2일 전까지 가능합니다. 예약 없이 방문하면 노쇼로 처리될 수 있습니다.</div>';
  }

  function dayPanelHTML() {
    var evs = visitsOn(state.selDate);
    var sel = parseYmd(state.selDate);
    return '<div class="panel-head"><h3>' + (+state.selDate.slice(5, 7)) + '월 ' + (+state.selDate.slice(8, 10)) + '일 ' + weekdayKo(sel) + '요일</h3>' +
      '<span class="tag tag--mint">' + evs.length + '팀 방문</span></div>' +
      '<div class="panel-body">' + (evs.length ? '<div class="day-list">' + evs.map(function (e) {
        var key = e.id + ':' + state.selDate;
        var ck = S.checks[key];
        var c = CAMP[e.cmp];
        return '<div class="day-item"><div class="tm">' + esc(e.time || '미정') + '</div>' +
          '<div class="who"><b>' + esc(e.name) + (e.kind === 'mine' ? ' <span class="tag tag--mint" style="font-size:10px">내 예약</span>' : '') + '</b>' +
          '<span>' + esc(e.store) + ' · ' + (e.persons ? e.persons + '인' : '인원 미정') + '</span></div>' +
          (e.kind === 'seed' && effStatus(APPS.filter(function (a) { return a.id === e.id; })[0] || {}) === '예약확정'
            ? '<div style="display:flex;gap:4px"><button type="button" class="mini-btn' + (ck === 'pre' ? ' pick' : '') + '" data-action="check" data-id="' + e.id + '" data-date="' + state.selDate + '" data-state="pre">전날</button>' +
              '<button type="button" class="mini-btn' + (ck === 'day' ? ' pick' : '') + '" data-action="check" data-id="' + e.id + '" data-date="' + state.selDate + '" data-state="day">당일</button></div>'
            : statusChip(e.status)) +
          '</div>';
      }).join('') + '</div>' : '<div class="mini-empty">이 날짜에 예약된 방문이 없습니다.<br>오른쪽에서 캠페인과 시간을 골라 예약할 수 있습니다.</div>') + '</div>';
  }

  function renderCalendar() {
    var cntAll = APPS.filter(function (a) { return effStatus(a) === '예약확정'; }).length;
    var html = '<div class="wrap">' +
      '<div class="page-head"><div><h1>방문 캘린더</h1><p>캠페인별 방문 가능 시간과 일자별 방문 예정자를 한눈에 확인합니다.</p></div>' +
      '<div class="ph-right"><span class="tag tag--line">방문 확정 ' + cntAll + '명</span></div></div>' +
      '<div class="cal-layout">' +
      '<div class="panel"><div class="cal-top"><div class="cal-month">' + (+state.month.slice(0, 4)) + '년 ' + (+state.month.slice(5, 7)) + '월<small>방문 예정 ' + APPS.filter(function (a) { return a.visitDate && a.visitDate.indexOf(state.month) === 0; }).length + '건</small></div>' +
      '<div class="cal-nav"><button type="button" data-action="cal-prev" aria-label="이전 달">' + icon('chevL') + '</button>' +
      '<button type="button" data-action="cal-today" style="width:auto;padding:0 10px;font-size:11.5px;font-weight:700">오늘</button>' +
      '<button type="button" data-action="cal-next" aria-label="다음 달">' + icon('chevR') + '</button></div></div>' +
      calendarHTML() + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:18px">' +
      '<div class="panel"><div class="panel-head"><h3>방문 시간 예약</h3><div class="hstack"><span class="tag tag--line">' + esc(weekdayKo(parseYmd(state.selDate))) + '요일</span><button type="button" class="mini-btn" data-action="edit-hours">시간 설정</button></div></div><div class="panel-body" id="slotWrap">' + timeslotHTML() + '</div></div>' +
      '<div class="panel" id="dayPanel">' + dayPanelHTML() + '</div>' +
      '</div></div></div>';
    $('#app').innerHTML = html;
  }

  /* ==================================================================
     관리자 콘솔
     ================================================================== */
  function adminApps() {
    var q = state.adminQ.trim().toLowerCase();
    return APPS.filter(function (a) {
      if (state.adminCmp !== 'all' && a.cmp !== state.adminCmp) return false;
      if (state.adminStatus !== 'all' && effStatus(a) !== state.adminStatus) return false;
      if (q && a.name.toLowerCase().indexOf(q) < 0 && a.store.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function sortedAdmin(list) {
    var arr = list.slice();
    var k = state.adminSort;
    arr.sort(function (a, b) {
      if (k === 'visitors') return (b.visitors || 0) - (a.visitors || 0);
      if (k === 'posts') return (b.posts || 0) - (a.posts || 0);
      if (k === 'trust') return trustScore(b) - trustScore(a);
      if (k === 'date') {
        var ad = a.visitDate || '9999', bd = b.visitDate || '9999';
        return ad < bd ? -1 : 1;
      }
      return (b.score || 0) - (a.score || 0);
    });
    return arr;
  }

  function actionButtons(a) {
    var st = effStatus(a);
    var pick = (st === '신청' || st === '확인중' || st === '보류')
      ? '<button type="button" class="mini-btn pick" data-action="decide" data-id="' + a.id + '" data-status="예약확정">선정</button>' : '';
    var hold = (st !== '보류' && st !== '탈락' && st !== '포스팅완료')
      ? '<button type="button" class="mini-btn hold" data-action="decide" data-id="' + a.id + '" data-status="보류">보류</button>' : '';
    var drop = (st !== '탈락')
      ? '<button type="button" class="mini-btn drop" data-action="decide" data-id="' + a.id + '" data-status="탈락">탈락</button>' : '';
    if (!pick && !hold && !drop) return '<span class="muted" style="font-size:11px">처리 완료</span>';
    return pick + hold + drop;
  }

  function adminRow(a, i) {
    var c = CAMP[a.cmp] || { store: a.store };
    return '<tr>' +
      '<td class="num" style="color:var(--muted);font-weight:700">' + (i + 1) + '</td>' +
      '<td><button type="button" class="nm" style="border:0;background:none;padding:0;text-align:left" data-action="open-app" data-id="' + a.id + '">' + esc(a.name) + '</button>' +
      '<span class="sub">' + esc(c.store) + ' · ' + esc(a.btype || '블로그') + '</span></td>' +
      '<td>' + statusChip(effStatus(a)) + '</td>' +
      '<td class="num"><b>' + (a.score == null ? '—' : a.score) + '</b></td>' +
      '<td><span class="grade ' + (a.grade || 'C') + '">' + (a.grade || '–') + '</span></td>' +
      '<td>' + trustChip(a) + '</td>' +
      '<td class="num">' + nfmt(a.visitors) + '</td>' +
      '<td class="num">' + (a.posts == null ? '—' : a.posts) + '</td>' +
      '<td style="white-space:nowrap;font-size:11.5px;color:var(--sub)">' + (a.visitDate ? md(a.visitDate) : '—') + (a.time ? ' ' + a.time : '') + '</td>' +
      '<td><div class="acts">' + actionButtons(a) + '</div></td>' +
      '</tr>';
  }

  function adminCard(a) {
    var c = CAMP[a.cmp] || { store: a.store };
    return '<div class="row-card">' +
      '<div class="rc-top"><span class="rc-name"><span class="grade ' + (a.grade || 'C') + '">' + (a.grade || '–') + '</span>' + esc(a.name) + '</span>' + statusChip(effStatus(a)) + '</div>' +
      '<div class="rc-meta"><span>' + esc(c.store) + Prov(a) + '</span><span>일방문 ' + nfmt(a.visitors) + '</span><span>30일 ' + (a.posts == null ? '—' : a.posts) + '건</span><span>' + trustChip(a) + '</span></div>' +
      '<div class="rc-meta"><span>매칭 ' + (a.score == null ? '—' : a.score) + '점</span><span>' + (a.visitDate ? md(a.visitDate) + (a.time ? ' ' + a.time : '') : '방문일 미정') + '</span></div>' +
      '<div class="rc-acts"><button type="button" class="mini-btn" data-action="open-app" data-id="' + a.id + '">상세</button>' + actionButtons(a) + '</div>' +
      '</div>';
  }
  function Prov(a) { return a.persons ? ' · ' + a.persons + '인' : ''; }

  function adminKpisHTML() {
    var list = APPS.filter(function (a) { return state.adminCmp === 'all' || a.cmp === state.adminCmp; });
    var sel = list.filter(function (a) { return ['예약확정', '방문완료', '포스팅완료'].indexOf(effStatus(a)) >= 0; });
    var visit = list.filter(function (a) { return ['방문완료', '포스팅완료'].indexOf(effStatus(a)) >= 0; });
    var post = list.filter(function (a) { return effStatus(a) === '포스팅완료'; });
    var noshow = list.filter(function (a) { return effStatus(a) === '노쇼'; });
    var wait = list.filter(function (a) { return effStatus(a) === '신청' || effStatus(a) === '확인중'; });
    return '' +
      '<div class="kpi"><div class="l">전체 신청</div><div class="n">' + nfmt(list.length) + '<small>명</small></div><div class="s">선정 대기 ' + wait.length + '명</div></div>' +
      '<div class="kpi"><div class="l">선정</div><div class="n">' + sel.length + '<small>명</small></div><div class="s up">선정률 ' + (list.length ? Math.round(sel.length / list.length * 100) : 0) + '%</div></div>' +
      '<div class="kpi"><div class="l">방문 완료</div><div class="n">' + visit.length + '<small>명</small></div><div class="s">방문율 ' + (sel.length ? Math.round(visit.length / sel.length * 100) : 0) + '%</div></div>' +
      '<div class="kpi"><div class="l">포스팅 완료</div><div class="n">' + post.length + '<small>건</small></div><div class="s">완료율 ' + (sel.length ? Math.round(post.length / sel.length * 100) : 0) + '%</div></div>' +
      '<div class="kpi"><div class="l">노쇼</div><div class="n">' + noshow.length + '<small>명</small></div><div class="s" style="color:' + (noshow.length ? 'var(--red)' : 'var(--muted)') + '">신뢰도 차감 대상</div></div>';
  }

  function adminTableHTML() {
    var list = sortedAdmin(adminApps());
    var shown = list.slice(0, state.adminLimit);
    if (!list.length) return '<div class="empty"><b>조건에 맞는 신청자가 없습니다</b>캠페인이나 상태 필터를 바꿔 보세요.</div>';
    return '<div class="table-wrap"><table class="tbl"><thead><tr>' +
      '<th style="width:34px">#</th><th>신청자</th><th>상태</th><th class="num">매칭</th><th>등급</th><th>신뢰도</th><th class="num">일방문</th><th class="num">30일 글</th><th>방문일</th><th style="text-align:right">선정 처리</th>' +
      '</tr></thead><tbody>' + shown.map(adminRow).join('') + '</tbody></table>' +
      (list.length > shown.length ? '<div class="more-row"><button type="button" class="btn btn--ghost btn--sm" data-action="admin-more">' + (list.length - shown.length) + '명 더 보기</button></div>' : '') +
      '</div>' +
      '<div class="row-cards">' + shown.map(adminCard).join('') +
      (list.length > shown.length ? '<div class="more-row" style="border:0"><button type="button" class="btn btn--ghost btn--sm" data-action="admin-more">' + (list.length - shown.length) + '명 더 보기</button></div>' : '') +
      '</div>';
  }

  function renderAdmin() {
    var html = '<div class="wrap">' +
      '<div class="page-head"><div><h1>관리자 콘솔</h1><p>매칭점수·신뢰도 기준으로 정렬하고, 원클릭으로 선정·보류·탈락을 처리합니다.</p></div>' +
      '<div class="ph-right"><span class="tag tag--line">' + APPS.length + '명 신청</span></div></div>' +
      '<div class="kpis" id="adminKpis">' + adminKpisHTML() + '</div>' +
      '<div class="admin-toolbar">' +
      '<select class="sel" id="adminCmp" aria-label="캠페인">' +
      '<option value="all">전체 캠페인</option>' + CAMPS.map(function (c) {
        return '<option value="' + c.id + '"' + (state.adminCmp === c.id ? ' selected' : '') + '>' + c.id + ' · ' + esc(c.store) + '</option>';
      }).join('') + '</select>' +
      '<select class="sel" id="adminStatus" aria-label="상태">' +
      ['all', '신청', '확인중', '예약확정', '방문완료', '포스팅완료', '노쇼', '보류', '탈락'].map(function (s) {
        return '<option value="' + s + '"' + (state.adminStatus === s ? ' selected' : '') + '>' + (s === 'all' ? '전체 상태' : (STATUS_META[s] ? STATUS_META[s].label : s)) + '</option>';
      }).join('') + '</select>' +
      '<select class="sel" id="adminSort" aria-label="정렬">' +
      [['score', '매칭점수순'], ['visitors', '일방문자순'], ['posts', '30일 발행량순'], ['trust', '신뢰도순'], ['date', '방문일순']].map(function (p) {
        return '<option value="' + p[0] + '"' + (state.adminSort === p[0] ? ' selected' : '') + '>' + p[1] + '</option>';
      }).join('') + '</select>' +
      '<div class="search">' + icon('search') + '<input id="adminQ" type="search" placeholder="신청자·매장 검색" value="' + esc(state.adminQ) + '"></div>' +
      '</div>' +
      '<div id="adminTableWrap">' + adminTableHTML() + '</div>' +
      '<div class="note-strip" style="margin-top:18px">' + icon('info') + '<span>선정 시 방문 확정과 함께 포스팅 가이드라인이 자동 발급됩니다. 신청자 이름을 누르면 점수 구성과 노쇼·지각·미제출 이력 관리 화면이 열립니다. (개인정보는 마스킹 표시)</span></div>' +
      '</div>';
    $('#app').innerHTML = html;
  }

  function refreshAdminTable() {
    var wrap = $('#adminTableWrap');
    if (wrap) wrap.innerHTML = adminTableHTML();
    var kp = $('#adminKpis');
    if (kp) kp.innerHTML = adminKpisHTML();
  }

  /* ------------------------------------------------------------------ drawer */
  function openApplicant(id) {
    var a = APPS.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var c = CAMP[a.cmp] || { store: a.store, name: a.campaignName };
    var v = trustScore(a), tm = trustMeta(v);
    var d = a.detail || {};
    var act = (d.a1 || 0) + (d.a2 || 0);
    var bars = [
      ['활동성', act, 30], ['적합도', d.b || 0, 30], ['이력·매너', d.c || 0, 25]
    ].map(function (b) {
      return '<div class="sb"><span>' + b[0] + '</span><div class="sb-bar"><i style="width:' + clamp(Math.round(b[1] / b[2] * 100), 0, 100) + '%"></i></div><span class="sb-v">' + b[1] + '/' + b[2] + '</span></div>';
    }).join('');
    openDrawer('<div class="drawer-head"><b>신청자 상세</b><button type="button" class="icon-btn" data-action="close-drawer" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="drawer-body">' +
      '<div class="dr-hero"><div class="dr-avatar">' + esc(a.name.slice(0, 1)) + '</div><div><div class="h-nm">' + esc(a.name) + '</div><div class="h-sub">' + esc(c.store) + ' · ' + esc(c.name || a.campaignName) + '</div></div></div>' +
      '<div class="hstack" style="margin-bottom:12px">' + statusChip(effStatus(a)) + '<span class="grade ' + (a.grade || 'C') + '">' + (a.grade || '–') + '</span><span class="muted" style="font-size:12px">매칭 ' + (a.score == null ? '—' : a.score) + '점</span></div>' +
      '<div class="dr-block"><h5>매칭 점수 구성</h5>' + bars + '<div class="hint" style="font-size:11px;color:var(--muted);margin-top:6px">A 85점 이상 · B 70~84 · C 70 미만</div></div>' +
      '<div class="dr-block"><h5>신뢰도</h5><div class="hstack" style="justify-content:space-between"><span class="trust trust--' + tm.cls + '"><i></i>' + tm.label + '</span><b style="font-size:18px;letter-spacing:-.02em">' + v + '점</b></div>' +
      '<div class="bar" style="margin-top:8px"><i style="width:' + v + '%;background:' + (v >= 78 ? 'var(--mint)' : v >= 60 ? '#E0A800' : 'var(--red)') + '"></i></div>' +
      '<div class="hint" style="font-size:11px;color:var(--muted);margin-top:6px">노쇼 -25 · 지각 -8 · 미제출 -12점. 누적 60점 미만은 선정 제한입니다.</div></div>' +
      '<div class="dr-block"><h5>블로그 지표</h5><div class="kv"><span class="k">일방문자</span><span class="v">' + nfmt(a.visitors) + '명</span></div>' +
      '<div class="kv"><span class="k">최근 30일 발행</span><span class="v">' + (a.posts == null ? '—' : a.posts + '건') + '</span></div>' +
      '<div class="kv"><span class="k">방문 일정</span><span class="v">' + (a.visitDate ? a.visitDate + ' ' + (a.time || '') : '미정') + '</span></div>' +
      '<div class="kv"><span class="k">동반 인원</span><span class="v">' + (a.persons ? a.persons + '인' : '미정') + '</span></div></div>' +
      '<div class="dr-block"><h5>검수·운영 메모</h5><div class="note-box">' + esc(a.memo || '등록된 메모가 없습니다.') + '</div></div>' +
      '<div class="dr-block"><h5>신뢰도 조정</h5><div class="dr-acts">' +
      '<button type="button" class="mini-btn drop" data-action="penalty" data-id="' + a.id + '" data-type="noshow">노쇼 -25</button>' +
      '<button type="button" class="mini-btn hold" data-action="penalty" data-id="' + a.id + '" data-type="late">지각 -8</button>' +
      '<button type="button" class="mini-btn" data-action="penalty" data-id="' + a.id + '" data-type="nopost">미제출 -12</button>' +
      '<button type="button" class="mini-btn" data-action="penalty" data-id="' + a.id + '" data-type="reset">초기화</button>' +
      '</div></div>' +
      '<div class="dr-acts" style="margin-top:14px">' +
      '<button type="button" class="btn btn--ghost btn--sm" data-action="decide" data-id="' + a.id + '" data-status="보류">보류</button>' +
      '<button type="button" class="btn btn--mint btn--sm" data-action="decide" data-id="' + a.id + '" data-status="예약확정">선정 · 가이드 발급</button>' +
      '</div></div>');
  }

  /* ------------------------------------------------------------------ guideline */
  function openGuideline(id) {
    var a = APPS.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var c = CAMP[a.cmp] || { store: a.store, name: a.campaignName, hours: '', benefit: '', mainKeyword: '', subKeyword: '', hashtags: '' };
    var kw = [c.mainKeyword, c.subKeyword].filter(Boolean).join(', ') || '현장 안내 키워드';
    openModal('<div class="modal-head"><div><h3>선정 · 가이드라인 발급</h3><p>' + esc(a.name) + ' · ' + esc(c.store) + '</p></div>' +
      '<button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="verdict pass" style="margin-bottom:14px"><div class="vb">' + icon('check') + '</div><div><b>선정 처리되었습니다</b><span>방문 확정과 함께 아래 가이드라인이 자동 발급됩니다.</span></div></div>' +
      '<div class="guide-doc"><h4>' + esc(c.name) + '</h4><div class="g-sub">포스팅 가이드라인 · 발급일 ' + TODAY_S + '</div>' +
      '<div class="g-row"><span class="g-k">방문 일정</span><span class="g-v">' + (a.visitDate ? a.visitDate + ' ' + (a.time || '시간 협의') + ' · ' + (a.persons || 2) + '인' : '방문일 미정 — 캘린더에서 예약해 주세요.') + '</span></div>' +
      '<div class="g-row"><span class="g-k">제공 내역</span><span class="g-v">' + esc(c.benefit || '현장 안내') + '</span></div>' +
      '<div class="g-row"><span class="g-k">필수 키워드</span><span class="g-v">' + esc(kw) + '</span></div>' +
      (c.hashtags ? '<div class="g-row"><span class="g-k">해시태그</span><span class="g-v">' + esc(c.hashtags) + '</span></div>' : '') +
      '<div class="g-row"><span class="g-k">방문 시간</span><span class="g-v">' + esc(c.hours || '매장 협의') + '</span></div>' +
      '<div class="g-row"><span class="g-k">제출 기한</span><span class="g-v">방문 후 7일 이내 · 플랫폼에 포스팅 URL 제출</span></div>' +
      '<div class="divider"></div><b style="font-size:12.5px">작성 규칙</b><ul>' +
      '<li>본문에 대가성 문구를 명시해 주세요. 예: “OO으로부터 서비스를 제공받아 작성한 후기입니다.”</li>' +
      '<li>사진 5장 이상, 영업시간과 주소를 본문에 포함해 주세요.</li>' +
      '<li>필수 키워드는 제목 또는 본문 첫 문단에 1회 이상 넣어 주세요.</li>' +
      '<li>예약 변경·취소는 방문 2일 전까지 담당자에게 알려 주세요. 노쇼 시 신뢰도 점수가 차감됩니다.</li>' +
      '</ul></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn--ghost" data-action="close-modal">닫기</button>' +
      '<button type="button" class="btn" data-action="copy-guide" data-id="' + a.id + '">가이드 복사' + '</button></div>' +
      '</div>', { focus: null });
  }

  function guidelineText(id) {
    var a = APPS.filter(function (x) { return x.id === id; })[0];
    if (!a) return '';
    var c = CAMP[a.cmp] || {};
    return '[GROSS PASS 방문 가이드]\n' +
      '· 캠페인: ' + (c.store || a.store) + ' · ' + (c.name || a.campaignName) + '\n' +
      '· 방문: ' + (a.visitDate ? a.visitDate + ' ' + (a.time || '') : '미정') + ' · ' + (a.persons || 2) + '인\n' +
      '· 제공: ' + (c.benefit || '') + '\n' +
      '· 키워드: ' + [c.mainKeyword, c.subKeyword].filter(Boolean).join(', ') + '\n' +
      (c.hashtags ? '· 해시태그: ' + c.hashtags + '\n' : '') +
      '· 작성: 대가성 문구 명시, 사진 5장 이상, 영업시간·주소 포함, 방문 후 7일 이내 발행\n' +
      '· 취소: 방문 2일 전까지 담당자에게 연락 (노쇼 시 신뢰도 차감)';
  }

  /* ==================================================================
     포스팅 검수
     ================================================================== */
  function reviewApps(cmp) {
    return APPS.filter(function (a) {
      return a.cmp === cmp && effStatus(a) !== '탈락';
    });
  }

  function renderReviewApplicants() {
    var cid = state.reviewCmp || (CAMPS[0] && CAMPS[0].id);
    state.reviewCmp = cid;
    var sel = $('#reviewApp');
    if (!sel) return;
    sel.innerHTML = reviewApps(cid).map(function (a) {
      return '<option value="' + a.id + '">' + esc(a.name) + ' · ' + STATUS_META[effStatus(a)].label + '</option>';
    }).join('') || '<option value="">신청자가 없습니다</option>';
  }

  function runInspection(c) {
    var text = $('#reviewText').value;
    var photos = parseInt($('#reviewPhotos').value, 10) || 0;
    var url = $('#reviewUrl').value.trim();
    var norm = text.replace(/\s+/g, ' ');
    var mains = String(c.mainKeyword || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var subs = String(c.subKeyword || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var mainHit = mains.filter(function (k) { return norm.indexOf(k) >= 0; });
    var subHit = subs.filter(function (k) { return norm.indexOf(k) >= 0; });
    var hasAd = /(제공\s*받|체험단|협찬|무료\s*(로)?\s*(제공|이용|체험)|서비스\s*제공|리뷰어)/.test(norm);
    var hasHours = /(영업\s*시간|오픈|OPEN|opening)/i.test(norm) || /\d{1,2}\s*:\s*\d{2}\s*[~\-]\s*\d{1,2}\s*:\s*\d{2}/.test(norm) || /\d{1,2}시\s*[~\-]/.test(norm);
    var hasAddr = /(주소|위치)/.test(norm) || /(중구|동|로|길)\s*\d/.test(norm);
    var tags = String(c.hashtags || '').split(/[\s,]+/).filter(Boolean);
    var tagHit = tags.filter(function (t) { return norm.indexOf(t) >= 0; });
    var items = [
      { key: 'url', ok: /^https?:\/\//.test(url), t: '포스팅 URL', d: url ? '제출 주소가 확인되었습니다.' : '발행한 글 주소를 입력해 주세요.' },
      { key: 'main', ok: mains.length ? (mainHit.length >= 1) : true, t: '메인 키워드', d: mains.length ? ('필수 키워드 ' + mains.length + '개 중 ' + mainHit.length + '개 포함' + (mainHit.length ? ' · ' + mainHit.join(', ') : '')) : '캠페인에 지정된 메인 키워드가 없습니다.' },
      { key: 'sub', ok: subs.length ? (subHit.length >= 1) : true, t: '서브 키워드', d: subs.length ? ('서브 키워드 ' + subs.length + '개 중 ' + subHit.length + '개 포함' + (subHit.length ? ' · ' + subHit.join(', ') : '')) : '지정된 서브 키워드가 없습니다.' },
      { key: 'ad', ok: hasAd, t: '대가성 문구', d: hasAd ? '제공 사실을 알리는 문구가 확인되었습니다.' : '“제공받아 작성한 후기” 등 대가성 문구가 필요합니다.' },
      { key: 'photo', ok: photos >= 5, t: '사진 수', d: photos + '장 · 최소 5장 필요' },
      { key: 'hours', ok: hasHours, t: '영업시간', d: hasHours ? '영업시간 표기가 확인되었습니다.' : '영업시간을 본문에 적어 주세요.' },
      { key: 'addr', ok: hasAddr, t: '주소', d: hasAddr ? '주소·위치 표기가 확인되었습니다.' : '매장 주소를 본문에 적어 주세요.' },
      { key: 'tag', ok: tags.length ? tagHit.length === tags.length : true, t: '필수 해시태그', d: tags.length ? (tagHit.length + '/' + tags.length + '개 포함') : '지정된 해시태그가 없습니다.' }
    ];
    var pass = items.filter(function (i) { return !i.ok; }).length === 0;
    return { pass: pass, items: items, url: url, photos: photos, at: new Date().toISOString() };
  }

  function renderReviewResult(res, c, a) {
    var box = $('#reviewResult');
    if (!box) return;
    if (!res) {
      box.innerHTML = '<div class="mini-empty">캠페인을 고르고 포스팅 내용을 붙여넣은 뒤 <b style="color:var(--ink)">자동 검수</b>를 실행하세요.<br>필수 키워드·대가성 문구·사진 수·영업시간·주소를 한 번에 확인합니다.</div>';
      return;
    }
    box.innerHTML = '<div class="verdict ' + (res.pass ? 'pass' : 'fail') + '"><div class="vb">' + icon(res.pass ? 'check' : 'alert') + '</div>' +
      '<div><b>' + (res.pass ? '검수 통과' : '수정 요청') + '</b><span>' + esc(a ? a.name : '') + ' · ' + esc(c ? c.store : '') + ' · ' + res.items.filter(function (i) { return i.ok; }).length + '/' + res.items.length + '개 항목 충족</span></div></div>' +
      '<div class="checklist">' + res.items.map(function (i) {
        return '<div class="ck ' + (i.ok ? 'ok' : 'fail') + '"><span class="ic">' + icon(i.ok ? 'check' : 'x') + '</span><div><div class="ct">' + esc(i.t) + '</div><div class="cd">' + esc(i.d) + '</div></div></div>';
      }).join('') + '</div>';
  }

  function reviewHistoryHTML() {
    var list = (S.inspections || []).slice(0, 6);
    if (!list.length) return '<div class="mini-empty">아직 검수 이력이 없습니다.</div>';
    return '<div class="hist">' + list.map(function (h) {
      var c = CAMP[h.cmp] || {};
      return '<div class="hist-item"><span class="dot' + (h.verdict === '통과' ? '' : ' bad') + '"></span>' +
        '<div class="h-mid"><b>' + esc(h.name || '신청자') + ' · ' + esc(c.store || h.cmp) + '</b>' +
        '<span>' + esc((h.at || '').slice(5, 16).replace('T', ' ')) + ' · ' + esc(h.verdict) + '</span></div>' +
        '<span class="status status--' + (h.verdict === '통과' ? 'posted' : 'noshow') + '">' + esc(h.verdict) + '</span></div>';
    }).join('') + '</div>';
  }

  function sampleText(c, good) {
    var kw = (c.mainKeyword || c.store).split(',')[0].trim();
    var sub = (c.subKeyword || '데이트').split(',')[0].trim();
    var hours = (c.hours || '17:00~23:00').split('/')[0].trim();
    var addr = c.address || (c.region + ' 소재 매장 (상세 주소는 발급 가이드 참고)');
    if (good) {
      return '[' + kw + '] ' + c.store + ' 다녀온 후기\n\n' + '주말에 ' + sub + ' 하러 다녀왔습니다. 매장 분위기가 좋고 음식도 만족스러웠어요.\n' +
        c.store + '에서 ' + (c.benefit || '제공 서비스') + '을 제공받아 작성한 후기입니다.\n\n' +
        '영업시간은 ' + hours + '이고, 주소는 ' + addr + '입니다.\n' +
        (c.hashtags || ('#' + kw.replace(/\s/g, ''))) + '\n\n사진 6장 첨부했습니다.';
    }
    return '[' + kw + '] ' + c.store + ' 방문 후기\n\n음식이 맛있었고 분위기도 괜찮았습니다. 다음에 또 오고 싶네요.\n' +
      '사진 3장 첨부.';
  }

  function renderReview() {
    if (!state.reviewCmp) state.reviewCmp = CAMPS[0].id;
    var c = CAMP[state.reviewCmp] || CAMPS[0];
    var html = '<div class="wrap">' +
      '<div class="page-head"><div><h1>포스팅 검수</h1><p>제출된 포스팅을 체크리스트로 자동 검수하고 통과·수정요청을 판정합니다.</p></div>' +
      '<div class="ph-right"><span class="tag tag--line" id="reviewCount">검수 이력 ' + (S.inspections || []).length + '건</span></div></div>' +
      '<div class="review-grid">' +
      '<div class="panel"><div class="panel-head"><h3>검수 실행</h3><span class="tag tag--mint">자동 체크리스트 8항목</span></div><div class="panel-body">' +
      '<form id="reviewForm" novalidate>' +
      '<div class="field"><label for="reviewCmp">캠페인</label><select class="input" id="reviewCmp">' +
      CAMPS.map(function (x) { return '<option value="' + x.id + '"' + (x.id === c.id ? ' selected' : '') + '>' + x.id + ' · ' + esc(x.store) + ' — ' + esc(x.name) + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="field"><label for="reviewApp">신청자</label><select class="input" id="reviewApp"></select></div>' +
      '<div class="field"><label for="reviewUrl">포스팅 URL <span class="req">*</span></label><input class="input" id="reviewUrl" type="url" placeholder="https://blog.naver.com/..."></div>' +
      '<div class="form-row">' +
      '<div class="field"><label for="reviewPhotos">본문 사진 수</label><input class="input" id="reviewPhotos" type="number" min="0" max="60" value="6"></div>' +
      '<div class="field" style="display:flex;align-items:flex-end"><button type="button" class="btn btn--ghost btn-block" data-action="fill-sample" data-sample="good">통과 예시 채우기</button></div>' +
      '</div>' +
      '<div class="field"><label for="reviewText">본문 텍스트 <span class="req">*</span></label>' +
      '<textarea class="textarea" id="reviewText" style="min-height:150px" placeholder="발행한 글의 본문을 붙여넣어 주세요. 키워드·대가성 문구·영업시간·주소를 자동으로 확인합니다."></textarea>' +
      '<div class="hint">검수 기준: 필수 키워드 · 대가성 문구 · 사진 5장 이상 · 영업시간 · 주소 · 해시태그</div></div>' +
      '<div class="modal-actions" style="border:0;padding-top:4px">' +
      '<button type="button" class="btn btn--quiet" data-action="fill-sample" data-sample="bad">수정요청 예시</button>' +
      '<button type="submit" class="btn">' + icon('shield') + '자동 검수 실행</button></div>' +
      '</form></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:18px">' +
      '<div class="panel"><div class="panel-head"><h3>검수 결과</h3><span class="tag tag--line" id="reviewVerdictTag">대기</span></div><div class="panel-body" id="reviewResult"></div></div>' +
      '<div class="panel"><div class="panel-head"><h3>최근 검수 이력</h3><span class="tag tag--line">이 브라우저 저장</span></div><div class="panel-body" id="reviewHistory">' + reviewHistoryHTML() + '</div></div>' +
      '</div></div></div>';
    $('#app').innerHTML = html;
    renderReviewApplicants();
    renderReviewResult(state.lastReview ? state.lastReview.res : null, state.lastReview ? CAMP[state.lastReview.cmp] : c, state.lastReview ? APPS.filter(function (x) { return x.id === state.lastReview.appId; })[0] : null);
  }

  /* ==================================================================
     성과 리포트
     ================================================================== */
  function reportData() {
    var scope = state.reportCmp;
    var apps = scope === 'all' ? APPS.slice() : APPS.filter(function (a) { return a.cmp === scope; });
    var camps = scope === 'all' ? CAMPS.slice() : CAMPS.filter(function (c) { return c.id === scope; });
    var sel = apps.filter(function (a) { return ['예약확정', '방문완료', '포스팅완료'].indexOf(effStatus(a)) >= 0; });
    var visit = apps.filter(function (a) { return ['방문완료', '포스팅완료'].indexOf(effStatus(a)) >= 0; });
    var post = apps.filter(function (a) { return effStatus(a) === '포스팅완료'; });
    var reach = post.reduce(function (s, a) { return s + (a.visitors || 0); }, 0);
    return { apps: apps, camps: camps, sel: sel, visit: visit, post: post, reach: reach };
  }

  function renderReport() {
    var d = reportData();
    var scopeC = state.reportCmp === 'all' ? null : CAMP[state.reportCmp];
    var total = d.apps.length;
    var pct = function (v) { return total ? Math.round(v / total * 100) : 0; };
    var funnel = [
      ['신청', total, 100],
      ['선정', d.sel.length, pct(d.sel.length)],
      ['방문 완료', d.visit.length, pct(d.visit.length)],
      ['포스팅 완료', d.post.length, pct(d.post.length)]
    ];
    var perfCamps = d.camps.filter(function (c) { return c.applicants > 0; }).sort(function (a, b) { return b.applicants - a.applicants; }).slice(0, 8);
    var kws = KWS.filter(function (k) { return scopeC ? k.store.indexOf(scopeC.store.split('(')[0]) === 0 : true; }).slice(0, 8);
    var ch = { '블로그': 0, '클립': 0, '영수증': 0 };
    d.camps.forEach(function (c) { c.channels.forEach(function (x) { if (ch[x] != null) ch[x]++; }); });
    var chMax = Math.max(ch['블로그'], ch['클립'], ch['영수증'], 1);
    var html = '<div class="wrap">' +
      '<div class="page-head"><div><h1>성과 리포트</h1><p>캠페인별 선정·방문·포스팅 완료율과 키워드 노출을 집계합니다.</p></div>' +
      '<div class="ph-right"><select class="sel" id="reportCmp"><option value="all">전체 캠페인</option>' +
      CAMPS.map(function (c) { return '<option value="' + c.id + '"' + (state.reportCmp === c.id ? ' selected' : '') + '>' + c.id + ' · ' + esc(c.store) + '</option>'; }).join('') +
      '</select></div></div>' +
      '<div class="kpis k4">' +
      '<div class="kpi"><div class="l">신청 → 포스팅 완료율</div><div class="n">' + (total ? Math.round(d.post.length / total * 100) : 0) + '<small>%</small></div><div class="s">' + d.post.length + '/' + total + '명</div></div>' +
      '<div class="kpi"><div class="l">방문 완료율</div><div class="n">' + (d.sel.length ? Math.round(d.visit.length / d.sel.length * 100) : 0) + '<small>%</small></div><div class="s">선정 ' + d.sel.length + '명 중 ' + d.visit.length + '명</div></div>' +
      '<div class="kpi"><div class="l">누적 일방문자</div><div class="n">' + nfmt(d.reach) + '<small>명</small></div><div class="s">포스팅 완료 기준 합산</div></div>' +
      '<div class="kpi"><div class="l">예상 도달</div><div class="n">' + nfmt(Math.round(d.reach * 1.5)) + '<small>명</small></div><div class="s">일방문자 × 1.5 추정</div></div>' +
      '</div>' +
      '<div class="report-grid" style="margin-top:18px">' +
      '<div class="panel"><div class="panel-head"><h3>전환 퍼널</h3><span class="tag tag--line">신청 대비</span></div><div class="panel-body"><div class="funnel">' +
      funnel.map(function (f, i) {
        return '<div class="fn-row"><div class="fn-top"><span>' + f[0] + '</span><b>' + nfmt(f[1]) + '명 · ' + f[2] + '%</b></div><div class="fn-bar' + (i >= 2 ? ' mint' : '') + '"><i style="width:' + Math.max(2, f[2]) + '%"></i><span>' + f[2] + '%</span></div></div>';
      }).join('') + '</div></div></div>' +
      '<div class="panel"><div class="panel-head"><h3>채널 비중</h3><span class="tag tag--line">캠페인 리뷰 항목</span></div><div class="panel-body"><div class="channel-mix">' +
      Object.keys(ch).map(function (k) {
        return '<div class="cm-row"><span class="cm-l">' + k + '</span><div class="cm-bar"><i style="width:' + Math.round(ch[k] / chMax * 100) + '%;background:' + (k === '클립' ? 'var(--mint)' : k === '영수증' ? '#A5B4FC' : 'var(--indigo)') + '"></i></div><span class="cm-v">' + ch[k] + '</span></div>';
      }).join('') +
      '</div><div class="divider"></div><div class="note-strip">' + icon('info') + '<span>블로그·영수증·클립 항목을 동시에 요구하는 캠페인이 늘어나는 추세입니다.</span></div></div></div>' +
      '</div>' +
      '<div class="report-grid" style="margin-top:18px">' +
      '<div class="panel"><div class="panel-head"><h3>캠페인별 성과</h3><span class="tag tag--line">신청 · 선정 · 포스팅</span></div><div class="panel-body"><div class="camp-perf">' +
      '<div class="cp-row cp-head"><div class="cp-n">캠페인</div><div class="cp-v">신청</div><div class="cp-v">선정</div><div class="cp-v">포스팅</div></div>' +
      (perfCamps.length ? perfCamps.map(function (c) {
        var as = APPS.filter(function (a) { return a.cmp === c.id; });
        var s = as.filter(function (a) { return ['예약확정', '방문완료', '포스팅완료'].indexOf(effStatus(a)) >= 0; }).length;
        var p = as.filter(function (a) { return effStatus(a) === '포스팅완료'; }).length;
        return '<div class="cp-row"><div class="cp-n"><b>' + esc(c.store) + '</b><span>' + esc(c.name) + '</span></div>' +
          '<div class="cp-v">' + as.length + '<small>명</small></div><div class="cp-v">' + s + '<small>명</small></div><div class="cp-v">' + p + '<small>건</small></div></div>';
      }).join('') : '<div class="mini-empty">집계할 캠페인이 없습니다.</div>') +
      '</div></div></div>' +
      '<div class="panel"><div class="panel-head"><h3>키워드 노출</h3><span class="tag tag--line">블로그탭·본문 순위</span></div><div class="panel-body">' +
      (kws.length ? kws.map(function (k) {
        return '<div class="kw-row"><span class="kw-rank' + (k.rank ? '' : ' out') + '">' + (k.rank ? k.rank + '위' : '권외') + '</span><div class="kw-main"><b>' + esc(k.keyword) + '</b><span>' + esc(k.store) + ' · ' + esc(k.blogger) + ' · ' + esc(k.date.slice(5)) + '</span></div></div>';
      }).join('') : '<div class="mini-empty">이 캠페인의 키워드 노출 기록이 없습니다.</div>') +
      '<div class="divider"></div><div class="note-strip">' + icon('info') + '<span>4_키워드_노출_순위 탭의 최근 실측값입니다. 순위는 네이버 블로그탭·본문 영역 기준입니다.</span></div>' +
      '</div></div>' +
      '</div>' +
      '<div class="note-strip" style="margin-top:22px">' + icon('info') + '<span>모든 수치는 2026-12-04 통합 관리 대장 기준이며, 예상 도달은 일방문자 × 1.5 추정치입니다. 클라이언트 보고서에는 이 화면의 캠페인 필터를 매장별로 선택해 사용하세요.</span></div>' +
      '</div>';
    $('#app').innerHTML = html;
  }

  function openHoursEditor() {
    var c = CAMP[state.calCmp] || activeCamps()[0];
    if (!c) return;
    var h = hoursOf(c);
    var names = ['일', '월', '화', '수', '목', '금', '토'];
    var from = h.from || (h.times[0] || '18:00');
    var to = h.to || (h.times[h.times.length - 1] || '21:00');
    if (h.to) { /* 설정값 그대로 */ } else {
      var last = h.times[h.times.length - 1] || '20:00';
      var lh = +last.split(':')[0], lm = last.split(':')[1] || '00';
      to = lh >= 23 ? '00:00' : pad2(lh + 1) + ':' + lm;
    }
    openModal('<div class="modal-head"><div><h3>방문 가능 시간 설정</h3><p>' + esc(c.store) + ' · ' + esc(c.name) + '</p></div>' +
      '<button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body"><form id="hoursForm" data-cmp="' + c.id + '">' +
      '<div class="field"><label>방문 가능 요일</label><div class="daypick">' +
      names.map(function (n, i) {
        return '<label><input type="checkbox" name="day" value="' + i + '"' + (h.days.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + n + '</span></label>';
      }).join('') + '</div><div class="hint">주말·브레이크타임을 제외하려면 해당 요일과 시간대를 빼고 저장하세요.</div></div>' +
      '<div class="row2"><div class="field"><label for="hFrom">시작 시간</label><input class="input" type="time" id="hFrom" value="' + from + '"></div>' +
      '<div class="field"><label for="hTo">종료 시간</label><input class="input" type="time" id="hTo" value="' + to + '"></div></div>' +
      '<div class="note-strip">' + icon('info') + '<span>설정한 시간은 1시간 단위 타임슬롯으로 만들어집니다. 캠페인별로 저장되며 이 브라우저에 유지됩니다.</span></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn--ghost" data-action="close-modal">취소</button><button type="submit" class="btn">설정 저장</button></div>' +
      '</form></div>', { size: 'sm' });
  }

  function saveHours(form) {
    var cid = form.dataset.cmp;
    var days = $$('input[name="day"]:checked', form).map(function (i) { return +i.value; });
    var from = $('#hFrom').value, to = $('#hTo').value;
    if (!days.length) { toast('방문 가능 요일을 하나 이상 선택해 주세요.'); return; }
    if (!from || !to) { toast('시작·종료 시간을 입력해 주세요.'); return; }
    S.hours = S.hours || {};
    S.hours[cid] = { days: days.sort(), from: from, to: to };
    persist();
    state.calCmp = cid;
    state.slot = null;
    closeModal();
    renderCalendar();
    toast('방문 가능 시간을 저장했습니다.');
  }

  /* ==================================================================
     이용 안내
     ================================================================== */
  function openGuide() {
    openModal('<div class="modal-head"><div><h3>GROSS PASS 이용 안내</h3><p>그로스코리아 체험단 운영 플랫폼</p></div>' +
      '<button type="button" class="icon-btn" data-action="close-modal" aria-label="닫기">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="guide-doc"><h4>한 화면에서 끝나는 체험단 운영</h4><div class="g-sub">레뷰형 모집·신청 + 슈퍼멤버스형 방문·신뢰도 관리</div>' +
      '<div class="g-row"><span class="g-k">캠페인 탐색</span><span class="g-v">지역·카테고리·채널·모집상태 필터와 경쟁률·마감 D-day를 보고 원클릭으로 신청합니다.</span></div>' +
      '<div class="g-row"><span class="g-k">방문 캘린더</span><span class="g-v">캠페인별 방문 가능 요일·시간대를 자동 계산해 타임슬롯을 만들고, 일자별 방문 예정자를 집계합니다.</span></div>' +
      '<div class="g-row"><span class="g-k">관리자 콘솔</span><span class="g-v">매칭점수·일방문자·발행량·신뢰도로 정렬하고 선정·보류·탈락을 처리합니다. 선정 시 가이드라인이 자동 발급됩니다.</span></div>' +
      '<div class="g-row"><span class="g-k">포스팅 검수</span><span class="g-v">필수 키워드·대가성 문구·사진 수·영업시간·주소·해시태그를 자동 확인해 통과·수정요청을 판정합니다.</span></div>' +
      '<div class="g-row"><span class="g-k">성과 리포트</span><span class="g-v">캠페인별 전환 퍼널, 누적 일방문자, 키워드 노출을 집계합니다.</span></div>' +
      '</div>' +
      '<div class="note-strip" style="margin-top:16px">' + icon('shield') + '<span><b style="color:var(--ink)">데이터 안내</b> — 시드는 2026-12-04 통합 관리 대장(캠페인 18개 · 신청 165명)이며 블로거 이름은 마스킹, 연락처·블로그 주소는 화면에 노출하지 않습니다. 신청·예약·검수 기록은 이 브라우저(localStorage)에만 저장됩니다.</span></div>' +
      '<div class="note-strip" style="margin-top:8px">' + icon('info') + '<span><b style="color:var(--ink)">실서비스 전환</b> — assets/config.js 의 supabase.url·anonKey 를 채우면 같은 화면이 Supabase 테이블(gp_applications 등)로 저장됩니다. 테이블 DDL은 supabase/schema.sql 에 있습니다.</span></div>' +
      '<div class="modal-actions"><button type="button" class="btn" data-action="close-modal">확인</button></div></div>');
  }

  /* ==================================================================
     이벤트
     ================================================================== */
  function setTab(tab) {
    if (location.hash !== '#/' + tab) location.hash = '#/' + tab;
    else route();
  }

  function render() {
    $$('.tab').forEach(function (t) { t.classList.toggle('is-active', t.dataset.tab === state.tab); });
    var badge = $('#reviewBadge');
    if (badge) {
      var n = (S.inspections || []).length;
      badge.textContent = n;
      badge.style.display = n ? 'inline-flex' : 'none';
    }
    if (state.tab === 'explore') renderExplore();
    else if (state.tab === 'calendar') renderCalendar();
    else if (state.tab === 'admin') renderAdmin();
    else if (state.tab === 'review') renderReview();
    else if (state.tab === 'report') renderReport();
  }

  function route() {
    var m = (location.hash || '').match(/^#\/([a-z]+)/);
    var tab = m ? m[1] : 'explore';
    if (['explore', 'calendar', 'admin', 'review', 'report'].indexOf(tab) < 0) tab = 'explore';
    state.tab = tab;
    render();
    window.scrollTo(0, 0);
  }

  function onClick(e) {
    var ov = e.target.closest('[data-overlay]');
    if (ov && e.target === ov) { closeModal(); return; }
    var bg = e.target.closest('[data-drawer-bg]');
    if (bg) { closeDrawer(); return; }

    var el = e.target.closest('[data-action]');
    var tab = e.target.closest('[data-tab]');
    if (tab && tab.classList.contains('tab')) { setTab(tab.dataset.tab); return; }
    if (!el) return;
    var act = el.dataset.action;

    switch (act) {
      case 'goto':
        setTab(el.dataset.tab);
        break;
      case 'scroll-camps':
        var cs = $('#campSection');
        if (cs) cs.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      case 'goto-calendar':
        closeModal();
        state.tab = 'calendar';
        setTab('calendar');
        break;
      case 'filter':
        state[el.dataset.kind] = el.dataset.value;
        if (state.tab === 'explore') renderExplore();
        break;
      case 'open-apply':
        openApply(el.dataset.cmp);
        break;
      case 'close-modal':
        closeModal();
        break;
      case 'close-drawer':
        closeDrawer();
        break;
      case 'open-app':
        openApplicant(el.dataset.id);
        break;
      case 'decide':
        var id = el.dataset.id, status = el.dataset.status;
        decide(id, status);
        if (status === '예약확정') {
          openGuideline(id);
        } else {
          toast('상태를 ' + (STATUS_META[status] ? STATUS_META[status].label : status) + '(으)로 변경했습니다.');
        }
        if (state.tab === 'admin') { refreshAdminTable(); }
        else if (state.tab === 'calendar') { renderCalendar(); }
        else if (state.tab === 'report') { renderReport(); }
        break;
      case 'penalty':
        applyPenalty(el.dataset.id, el.dataset.type);
        break;
      case 'copy-guide':
        copyText(guidelineText(el.dataset.id));
        break;
      case 'pick-date':
        state.selDate = el.dataset.date;
        state.slot = null;
        if (el.dataset.date.slice(0, 7) !== state.month) state.month = el.dataset.date.slice(0, 7);
        renderCalendar();
        break;
      case 'cal-prev':
      case 'cal-next':
        shiftMonth(act === 'cal-next' ? 1 : -1);
        break;
      case 'cal-today':
        state.month = TODAY_S.slice(0, 7);
        state.selDate = TODAY_S;
        state.slot = null;
        renderCalendar();
        break;
      case 'pick-slot':
        state.slot = el.dataset.time;
        var sw = $('#slotWrap');
        if (sw) sw.innerHTML = timeslotHTML();
        break;
      case 'book-slot':
        bookSlot();
        break;
      case 'check':
        var key = el.dataset.id + ':' + el.dataset.date;
        S.checks[key] = (S.checks[key] === el.dataset.state) ? null : el.dataset.state;
        persist();
        var dp = $('#dayPanel');
        if (dp) dp.innerHTML = dayPanelHTML();
        toast(S.checks[key] ? '방문 ' + (S.checks[key] === 'pre' ? '전날 확인' : '당일 체크') + '으로 표시했습니다.' : '체크를 해제했습니다.');
        break;
      case 'admin-more':
        state.adminLimit += 25;
        refreshAdminTable();
        break;
      case 'fill-sample':
        fillSample(el.dataset.sample);
        break;
      case 'edit-hours':
        openHoursEditor();
        break;
      case 'guide':
        openGuide();
        break;
    }
  }

  function shiftMonth(delta) {
    var p = state.month.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1 + delta, 1);
    state.month = d.getFullYear() + '-' + pad2(d.getMonth() + 1);
    var day = Math.min(+state.selDate.slice(8, 10), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate());
    state.selDate = state.month + '-' + pad2(day);
    state.slot = null;
    renderCalendar();
  }

  function bookSlot() {
    var c = CAMP[state.calCmp];
    if (!c) return;
    if (!state.slot) { toast('예약할 시간을 먼저 선택해 주세요.'); return; }
    var b = {
      id: 'BK' + Date.now(), cmp: c.id, date: state.selDate, time: state.slot,
      persons: 2, name: '나의 예약', createdAt: new Date().toISOString()
    };
    S.bookings = S.bookings || [];
    S.bookings.push(b);
    persist();
    window.GPStore.pushBooking(b);
    toast(c.store + ' · ' + state.selDate.slice(5).replace('-', '/') + ' ' + state.slot + ' 예약이 확정되었습니다.');
    state.slot = null;
    renderCalendar();
  }

  function applyPenalty(id, type) {
    var map = { noshow: -25, late: -8, nopost: -12 };
    if (!S.trust[id]) S.trust[id] = { delta: 0, log: [] };
    if (type === 'reset') {
      S.trust[id] = { delta: 0, log: [] };
      if (S.decisions[id] && S.decisions[id].status === '노쇼') S.decisions[id].status = '예약확정';
      persist();
      openApplicant(id);
      toast('신뢰도 이력을 초기화했습니다.');
      return;
    }
    S.trust[id].delta = (S.trust[id].delta || 0) + map[type];
    S.trust[id].log = S.trust[id].log || [];
    S.trust[id].log.push({ type: type, at: new Date().toISOString() });
    if (type === 'noshow') {
      if (!S.decisions[id]) S.decisions[id] = {};
      S.decisions[id].status = '노쇼';
      window.GPStore.pushDecision(id, '노쇼', null);
    }
    persist();
    openApplicant(id);
    if (state.tab === 'admin') refreshAdminTable();
    toast({ noshow: '노쇼 처리 · 신뢰도 -25점', late: '지각 · 신뢰도 -8점', nopost: '미제출 · 신뢰도 -12점' }[type]);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('가이드라인을 복사했습니다.'); }, function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('가이드라인을 복사했습니다.'); } catch (err) { toast('복사에 실패했습니다.'); }
    ta.remove();
  }

  function fillSample(kind) {
    var c = CAMP[state.reviewCmp] || CAMPS[0];
    var t = $('#reviewText');
    var p = $('#reviewPhotos');
    var u = $('#reviewUrl');
    if (!t) return;
    t.value = sampleText(c, kind === 'good');
    p.value = kind === 'good' ? 6 : 3;
    if (!u.value) u.value = 'https://blog.naver.com/demo/' + c.id.toLowerCase();
    toast(kind === 'good' ? '통과 예시를 채웠습니다. 자동 검수를 실행해 보세요.' : '수정요청 예시를 채웠습니다. 어떤 항목이 걸리는지 확인해 보세요.');
  }

  function onSubmit(e) {
    if (e.target.id === 'applyForm') {
      e.preventDefault();
      submitApply(e.target);
      return;
    }
    if (e.target.id === 'hoursForm') {
      e.preventDefault();
      saveHours(e.target);
      return;
    }
    if (e.target.id === 'reviewForm') {
      e.preventDefault();
      var c = CAMP[state.reviewCmp] || CAMPS[0];
      var url = $('#reviewUrl');
      var text = $('#reviewText');
      var ok = true;
      if (!url.value.trim()) { url.classList.add('is-error'); ok = false; }
      if (!text.value.trim()) { text.classList.add('is-error'); ok = false; }
      if (!ok) { toast('포스팅 URL과 본문을 입력해 주세요.'); return; }
      var res = runInspection(c);
      var selA = $('#reviewApp');
      var aid = selA ? selA.value : '';
      var a = APPS.filter(function (x) { return x.id === aid; })[0] || null;
      state.lastReview = { appId: aid, cmp: c.id, res: res };
      var tag = $('#reviewVerdictTag');
      if (tag) { tag.textContent = res.pass ? '통과' : '수정 요청'; tag.style.background = res.pass ? 'var(--mint-50)' : 'var(--red-50)'; tag.style.color = res.pass ? 'var(--mint-600)' : 'var(--red)'; }
      renderReviewResult(res, c, a);
      var row = { id: 'IN' + Date.now(), cmp: c.id, appId: aid, name: a ? a.name : '신청자', url: res.url, verdict: res.pass ? '통과' : '수정요청', at: res.at, items: res.items.map(function (i) { return { t: i.t, ok: i.ok }; }) };
      S.inspections = S.inspections || [];
      S.inspections.unshift(row);
      S.inspections = S.inspections.slice(0, 100);
      persist();
      window.GPStore.pushInspection(row);
      if (res.pass && aid) {
        decide(aid, '포스팅완료');
        toast('검수 통과 · 포스팅 완료로 처리했습니다.');
      } else {
        toast(res.pass ? '검수 통과' : '수정요청 판정 · 실패 ' + res.items.filter(function (i) { return !i.ok; }).length + '건');
      }
      var hb = $('#reviewHistory');
      if (hb) hb.innerHTML = reviewHistoryHTML();
      var badge = $('#reviewBadge');
      if (badge) { badge.textContent = S.inspections.length; badge.style.display = 'inline-flex'; }
      var rcnt = $('#reviewCount');
      if (rcnt) rcnt.textContent = '검수 이력 ' + S.inspections.length + '건';

    }
  }

  function onInput(e) {
    if (e.target.id === 'q') {
      state.q = e.target.value;
      renderExploreResults();
    } else if (e.target.id === 'adminQ') {
      state.adminQ = e.target.value;
      state.adminLimit = 25;
      refreshAdminTable();
    } else if (e.target.id === 'applyUrl') {
      e.target.classList.remove('is-error');
    } else if (e.target.id === 'reviewUrl' || e.target.id === 'reviewText') {
      e.target.classList.remove('is-error');
    }
  }

  function onChange(e) {
    var t = e.target;
    if (t.id === 'sortSel') { state.sort = t.value; renderExploreResults(); }
    else if (t.id === 'calCmp') { state.calCmp = t.value; state.slot = null; var sw = $('#slotWrap'); if (sw) sw.innerHTML = timeslotHTML(); }
    else if (t.id === 'adminCmp') { state.adminCmp = t.value; state.adminLimit = 25; refreshAdminTable(); }
    else if (t.id === 'adminStatus') { state.adminStatus = t.value; state.adminLimit = 25; refreshAdminTable(); }
    else if (t.id === 'adminSort') { state.adminSort = t.value; refreshAdminTable(); }
    else if (t.id === 'reviewCmp') {
      state.reviewCmp = t.value;
      renderReviewApplicants();
      state.lastReview = null;
      renderReviewResult(null);
    }
    else if (t.id === 'reportCmp') { state.reportCmp = t.value; renderReport(); }
  }

  function onKey(e) {
    if (e.key === 'Escape') { closeModal(); closeDrawer(); }
    if (e.key === 'Enter' && e.target.closest && e.target.closest('.camp')) {
      openApply(e.target.closest('.camp').dataset.cmp);
    }
  }

  /* ------------------------------------------------------------------ boot */
  function boot() {
    $('#brandName').textContent = CFG.brand.name;
    document.title = CFG.brand.name + ' · ' + CFG.brand.nameKo;
    var chip = $('#modeChip');
    if (window.GPStore.mode === 'live') {
      chip.innerHTML = '<i></i>실서비스 연동';
      chip.style.background = 'var(--indigo-50)';
      chip.style.color = 'var(--indigo-700)';
      window.GPStore.pull().then(function (s) { S = s; render(); });
    } else {
      chip.innerHTML = '<i></i>데모 데이터';
    }
    $('#guideBtn').addEventListener('click', openGuide);
    window.addEventListener('hashchange', route);
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('keydown', onKey);
    state.calCmp = (activeCamps()[0] || CAMPS[0] || {}).id;
    route();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
