/* =========================================================================
   GROWTH KOREA OPS — 앱 로직
   라우팅 · 전자계약 · CRM · 알림톡 · 문서 뷰어 · 서명페이지
   ========================================================================= */
(function () {
  "use strict";

  var D = window.GK_DATA;
  var LS_KEY = "gk.ops.v1";
  var TODAY = new Date();
  var VIEW_LABEL = {
    dashboard: ["대시보드", "오늘의 업무"],
    contracts: ["전자계약", "계약서 발송·서명"],
    crm: ["거래처 CRM", "매장·블로거 관리"],
    messages: ["알림톡·안내페이지", "카카오 알림톡 빌더"],
    settings: ["설정", "Supabase·발송 연동"]
  };
  var STATUS_CLASS = {
    "운영중": "st-on", "계약진행": "st-contract", "상담중": "st-talk", "재계약예정": "st-renew",
    "작성중": "st-draft", "서명요청": "st-sent", "서명완료": "st-signed", "보관": "st-archived"
  };
  var VAR_FIELD = {
    "이름": "name", "매장명": "store", "방문일": "visitDate", "방문시간": "visitTime",
    "주소": "addr", "거래처명": "client", "기준월": "month", "노출요약": "rank",
    "체험단요약": "campaign", "예약자명": "name", "예약일시": "__datetime", "인원": "people",
    "룸": "room", "청구월": "month", "공급가액": "supply", "부가세": "vat", "합계": "total",
    "발행일": "issue", "담당자": "manager", "첫리포트일": "report", "사유": "reason",
    "요청": "request", "기한": "due"
  };

  /* ---------------------------------------------------------------- utils */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }
  function attr(s) { return esc(s); }
  function nf(n) {
    var num = Number(n);
    if (!num) return "0";
    return num.toLocaleString("ko-KR");
  }
  function iso(d) {
    var x = d || new Date();
    return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  }
  function parseDate(s) {
    if (!s) return null;
    var m = String(s).match(/(\d{4})[-. ](\d{1,2})[-. ](\d{1,2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function dateKo(s) {
    var d = parseDate(s);
    if (!d) return s || "-";
    return d.getFullYear() + ". " + (d.getMonth() + 1) + ". " + d.getDate() + ".";
  }
  function dateShort(s) {
    var d = parseDate(s);
    if (!d) return s || "-";
    return (d.getMonth() + 1) + "/" + d.getDate();
  }
  function frDate(s) {
    var d = parseDate(s);
    if (!d) return s || "-";
    return d.getFullYear() + "." + (d.getMonth() + 1) + "." + d.getDate();
  }
  function daysUntil(s) {
    var d = parseDate(s);
    if (!d) return null;
    var t = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
    return Math.round((d - t) / 86400000);
  }
  function daysSince(s) {
    var d = parseDate(s);
    if (!d) return null;
    var t = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
    return Math.round((t - d) / 86400000);
  }
  function uid(prefix) {
    return (prefix || "id") + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  }
  function nowStamp() {
    var d = new Date();
    return iso(d) + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  function ico(name, cls) {
    return '<svg class="ico ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }
  function b64(s) {
    return btoa(unescape(encodeURIComponent(s))).replace(/=+$/, "");
  }
  function unb64(s) {
    try { return decodeURIComponent(escape(atob(s))); } catch (e) { return ""; }
  }
  function toast(msg, kind) {
    var wrap = $("#toastWrap");
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " " + kind : "");
    el.innerHTML = ico(kind === "warn" ? "bell" : "check-circle", "ico-sm") + "<span>" + esc(msg) + "</span>";
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = "opacity .2s, transform .2s";
      el.style.opacity = "0";
      el.style.transform = "translateY(6px)";
      setTimeout(function () { el.remove(); }, 220);
    }, 2600);
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); toast(okMsg || "복사했습니다."); }
      catch (e) { toast("복사에 실패했습니다. 직접 선택해 복사해 주세요.", "warn"); }
      ta.remove();
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || "복사했습니다."); }, fallback);
    } else fallback();
  }

  /* ---------------------------------------------------------------- state */
  function templateById(id, kind) {
    var list = kind === "doc" ? D.docTemplates : kind === "msg" ? D.msgTemplates : D.contractTemplates;
    return list.filter(function (t) { return t.id === id; })[0] || list[0];
  }
  function docTplById(id) { return D.docTemplates.filter(function (t) { return t.id === id; })[0] || null; }
  function newState() {
    var s = {
      version: 1,
      createdAt: nowStamp(),
      clients: JSON.parse(JSON.stringify(D.seed.clients)),
      contracts: JSON.parse(JSON.stringify(D.seed.contracts)),
      docs: JSON.parse(JSON.stringify(D.seed.docs)),
      messages: JSON.parse(JSON.stringify(D.seed.messages)),
      activity: JSON.parse(JSON.stringify(D.seed.activity)),
      settings: {
        supabaseUrl: "", supabaseKey: "",
        provider: "솔라피", apiKey: "", senderKey: "", senderPhone: "",
        testAt: "",
        company: {
          name: "주식회사 그로스코리아", ceo: "이창희", bizNo: "000-00-00000",
          addr: "대구광역시 중구 동성로2길 00, 3층", tel: "053-000-0000",
          email: "contact@growthkorea.co.kr"
        }
      }
    };
    s.contracts.forEach(function (c) {
      c.signatures = c.signatures || [];
      if (c.status === "서명완료") {
        var tpl = templateById(c.tpl);
        var name = c.fields && (c.fields.name || c.fields.clientCeo || c.fields.influencer) || "서명자";
        c.signatures = [{ role: "b", name: name, at: (c.signedAt || c.createdAt) + " 10:24", kind: "stamp" }];
      }
    });
    s.clients.forEach(function (c) {
      c.notes = c.notes || [];
    });
    return s;
  }
  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.clients)) {
          parsed.clients.forEach(function (c) { c.notes = c.notes || []; });
          parsed.contracts.forEach(function (c) { c.signatures = c.signatures || []; });
          parsed.docs = parsed.docs || [];
          parsed.messages = parsed.messages || [];
          parsed.activity = parsed.activity || [];
          parsed.settings = parsed.settings || newState().settings;
          parsed.settings.company = Object.assign(
            { name: "주식회사 그로스코리아", ceo: "이창희", bizNo: "000-00-00000",
              addr: "대구광역시 중구 동성로2길 00, 3층", tel: "053-000-0000",
              email: "contact@growthkorea.co.kr" },
            parsed.settings.company || {}
          );
          return parsed;
        }
      }
    } catch (e) { /* 손상된 저장값은 새로 시작 */ }
    return newState();
  }
  var S = load();

  function save() {
    S.updatedAt = nowStamp();
    try { localStorage.setItem(LS_KEY, JSON.stringify(S)); }
    catch (e) { toast("저장 공간이 부족합니다. 데이터를 내보낸 뒤 정리해 주세요.", "warn"); }
    paintCounts();
  }
  function applyCompany() {
    if (!S.settings.company) return;
    Object.keys(S.settings.company).forEach(function (k) {
      if (D.company[k] != null || k in D.company) D.company[k] = S.settings.company[k];
    });
  }
  function paintCounts() {
    var pending = S.contracts.filter(function (c) { return c.status === "서명요청"; }).length;
    $$("[data-count='contracts']").forEach(function (el) {
      el.textContent = String(S.contracts.length);
      el.classList.toggle("hot", pending > 0);
    });
    $$("[data-count='clients']").forEach(function (el) { el.textContent = String(S.clients.length); });
    $$("[data-count='docs']").forEach(function (el) { el.textContent = String(S.docs.length); });
    var nd = $("#notiDot");
    if (nd) nd.hidden = pending === 0;
  }
  function logAct(kind, text, clientId) {
    S.activity.unshift({ at: nowStamp(), kind: kind, text: text, clientId: clientId || "" });
    S.activity = S.activity.slice(0, 60);
  }
  function clientById(id) {
    return S.clients.filter(function (c) { return c.id === id; })[0] || null;
  }
  function contractById(id) {
    return S.contracts.filter(function (c) { return c.id === id; })[0] || null;
  }
  function docById(id) {
    return S.docs.filter(function (c) { return c.id === id; })[0] || null;
  }

  /* ---------------------------------------------------------------- 계약서 렌더 */
  function contractDocHtml(c) {
    var tpl = templateById(c.tpl);
    var html = c.body || tpl.body(c.fields || {});
    if (html.indexOf("<h1") < 0) {
      var party = (c.fields && (c.fields.clientName || c.fields.store || c.fields.brand || c.fields.name)) || "";
      html = '<p class="doc-kicker">E-CONTRACT · GROWTH KOREA</p>' +
        '<h1>' + tpl.title(c.fields || {}) + '</h1>' +
        '<p class="doc-sub">' + (party ? esc(party) + ' · ' : '') + dateKo(c.createdAt || iso()) + ' 작성</p>' + html;
    }
    var sigs = c.signatures || [];
    ["a", "b"].forEach(function (role) {
      var sig = sigs.filter(function (s) { return s.role === role; })[0];
      var re = new RegExp('<div class="stamp" data-sign-slot="' + role + '">[^<]*</div>', "g");
      if (sig) {
        var inner = sig.data
          ? '<img src="' + attr(sig.data) + '" alt="' + attr(sig.name) + ' 서명">'
          : '<span class="stamp-done">전자서명</span>';
        html = html.replace(re, '<div class="stamp has" title="' + attr(sig.name + " · " + sig.at) + '">' + inner + "</div>");
      }
    });
    return html;
  }
  function contractFullHtml(c) {
    return '<div class="doc-sheet">' + contractDocHtml(c) + "</div>";
  }
  function signLink(c) {
    var payload = b64(JSON.stringify({
      id: c.id, tpl: c.tpl, title: c.title, amount: c.amount,
      fields: c.fields, createdAt: c.createdAt
    }));
    return location.origin + location.pathname + "?sign=" + encodeURIComponent(c.id) + "#c=" + payload;
  }
  function docLink(d, payloadInline) {
    if (!d) return location.origin + location.pathname;
    var base = location.origin + location.pathname + "?doc=" + encodeURIComponent(d.id);
    if (!payloadInline) return base;
    return base + "#d=" + b64(JSON.stringify({ id: d.id, tpl: d.tpl, title: d.title, fields: d.fields }));
  }

  /* ---------------------------------------------------------------- 라우터 */
  function startApp() {
    if (!location.hash) location.hash = "#/dashboard";
    window.addEventListener("hashchange", route);
    bindApp();
    route();
    paintCounts();
    paintEnv();
  }
  function currentRoute() {
    var h = location.hash.replace(/^#\/?/, "").split("?")[0];
    return VIEW_LABEL[h] ? h : "dashboard";
  }
  function route() {
    var r = currentRoute();
    var p = document.getElementById("notiPop");
    if (p) p.remove();
    if ($("#overlayRoot").children.length) closeOverlay();
    var v = VIEW_LABEL[r];
    $("#tbTitle").textContent = v[0];
    $("#tbCrumb").textContent = v[1];
    document.title = v[0] + " · 그로스코리아 OPS";
    $$(".nav-item[data-route]").forEach(function (a) {
      a.classList.toggle("is-on", a.getAttribute("data-route") === r);
    });
    $$(".tab").forEach(function (a) {
      a.classList.toggle("is-on", a.getAttribute("data-tab") === r);
    });
    document.body.classList.remove("nav-open");
    window.scrollTo(0, 0);
    var host = $("#view");
    if (r === "dashboard") host.innerHTML = viewDashboard();
    else if (r === "contracts") host.innerHTML = viewContracts();
    else if (r === "crm") host.innerHTML = viewCrm();
    else if (r === "messages") host.innerHTML = viewMessages();
    else if (r === "settings") host.innerHTML = viewSettings();
    ui.afterRender.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    ui.afterRender = [];
  }

  var ui = {
    crmView: "list", crmStatus: "전체", crmQuery: "",
    ctStatus: "전체", ctQuery: "",
    drawer: null, drawerTab: "overview",
    msgTpl: "mt-signup", msgClient: "", msgVars: null, msgText: "", msgDocId: "",
    wizard: null, afterRender: []
  };

  /* ---------------------------------------------------------------- 추천 */
  function buildRecs(clientId) {
    var recs = [];
    var today = iso();
    S.contracts.forEach(function (c) {
      if (clientId && c.clientId !== clientId) return;
      if (c.status !== "서명요청") return;
      var d = daysSince(c.sentAt || c.createdAt) || 0;
      if (d >= 2) {
        recs.push({
          id: "r-sign-" + c.id, clientId: c.clientId, pri: "hi", icon: "pen",
          title: "서명 리마인드 · " + c.title,
          why: "서명 요청 후 " + d + "일 지났고 아직 서명 전입니다.",
          act: { label: "서명 링크 복사", kind: "copySign", id: c.id }
        });
      }
    });
    S.clients.forEach(function (cl) {
      if (clientId && cl.id !== clientId) return;
      var left = cl.end ? daysUntil(cl.end) : null;
      if (cl.type === "매장" && (cl.status === "재계약예정" || (left !== null && left >= 0 && left <= 45))) {
        recs.push({
          id: "r-renew-" + cl.id, clientId: cl.id, pri: "hi", icon: "calendar",
          title: "재계약 제안 · " + cl.name,
          why: (left !== null ? "계약 종료 D-" + left : "재계약 시즌") + " · 지난 리포트 열람 기록을 근거로 갱신 견적을 보내세요.",
          act: { label: "재계약서 만들기", kind: "newContract", id: cl.id }
        });
      }
      var since = cl.lastContact ? daysSince(cl.lastContact) : null;
      if (cl.type === "매장" && cl.status === "운영중" && since !== null && since >= 14) {
        recs.push({
          id: "r-touch-" + cl.id, clientId: cl.id, pri: "mid", icon: "chat",
          title: "안부 연락 · " + cl.name,
          why: "최근 연락 " + since + "일 전입니다. 이번 달 순위 변동을 짧게 공유해 보세요.",
          act: { label: "알림톡 작성", kind: "msg", id: cl.id }
        });
      }
      if (cl.status === "상담중" && since !== null && since >= 2) {
        recs.push({
          id: "r-quote-" + cl.id, clientId: cl.id, pri: "mid", icon: "doc",
          title: "견적·제안서 발송 · " + cl.name,
          why: "상담 후 " + since + "일째 견적이 나가지 않았습니다.",
          act: { label: "계약서 초안", kind: "newContract", id: cl.id }
        });
      }
    });
    S.docs.forEach(function (d) {
      if (clientId && d.clientId !== clientId) return;
      if (d.views > 0 && d.clicks > 0) {
        var cl = clientById(d.clientId);
        if (!cl) return;
        recs.push({
          id: "r-view-" + d.id, clientId: d.clientId, pri: "mid", icon: "eye",
          title: "열람 후속 연락 · " + (cl.name || "거래처"),
          why: "‘" + d.title + "’을 " + d.views + "회 열람하고 링크를 " + d.clicks + "번 눌렀습니다. 확인 전화를 걸 타이밍입니다.",
          act: { label: "문서 열기", kind: "openDoc", id: d.id }
        });
      }
    });
    var order = { hi: 0, mid: 1 };
    recs.sort(function (a, b) { return order[a.pri] - order[b.pri]; });
    return recs;
  }

  /* ---------------------------------------------------------------- 대시보드 */
  function viewDashboard() {
    var stores = S.clients.filter(function (c) { return c.type === "매장" || c.type === "브랜드"; });
    var active = stores.filter(function (c) { return c.status === "운영중"; }).length;
    var pending = S.contracts.filter(function (c) { return c.status === "서명요청"; });
    var oldestPending = pending.reduce(function (a, c) {
      var dd = daysSince(c.sentAt || c.createdAt) || 0;
      return Math.max(a, dd);
    }, 0);
    var feeSum = S.clients.reduce(function (a, c) {
      var isStore = c.type === "매장" || c.type === "브랜드";
      return a + (isStore && (c.status === "운영중" || c.status === "재계약예정") ? Number(c.fee || 0) : 0);
    }, 0);
    var views = S.docs.reduce(function (a, d) { return a + Number(d.views || 0); }, 0);
    var recs = buildRecs().slice(0, 4);
    var renewals = S.clients.filter(function (c) { return c.end && c.type === "매장"; })
      .map(function (c) { return { c: c, left: daysUntil(c.end) }; })
      .filter(function (x) { return x.left !== null && x.left >= -3 && x.left <= 120; })
      .sort(function (a, b) { return a.left - b.left; }).slice(0, 4);
    var statusOrder = ["상담중", "계약진행", "운영중", "재계약예정"];
    var counts = statusOrder.map(function (s) {
      return S.clients.filter(function (c) { return c.status === s; }).length;
    });
    var maxCount = Math.max.apply(null, counts.concat([1]));

    var hour = new Date().getHours();
    var greet = hour < 6 ? "늦은 시간까지 고생 많으세요" : hour < 12 ? "좋은 아침입니다" : hour < 18 ? "오늘 하루도 잘 보내고 계신가요" : "오늘 하루 수고 많으셨어요";

    return '' +
      '<section class="greet">' +
      '<div><span class="eyebrow">GROWTH KOREA · OPS</span>' +
      '<h1>대표님, ' + greet + '.<br>처리할 일 <em>' + recs.length + '건</em>을 정리했어요.</h1>' +
      '<p class="date">' + iso() + ' (' + ["일", "월", "화", "수", "목", "금", "토"][new Date().getDay()] + ') · 계약 ' + S.contracts.length + '건 · 관리 매장 ' + stores.length + '곳</p></div>' +
      '<div class="greet-actions">' +
      '<button class="btn btn-ghost" data-act="go" data-route="crm"><svg class="ico"><use href="#i-users"/></svg> 거래처 보기</button>' +
      '<button class="btn btn-primary" data-act="new-contract"><svg class="ico"><use href="#i-plus"/></svg> 새 계약서</button>' +
      '</div></section>' +

      '<div class="kpis">' +
      kpi("관리 매장", stores.length, "곳", "운영중 <b>" + active + "</b>곳 · 그 외 <b>" + (stores.length - active) + "</b>곳", "users", "") +
      kpi("이번 달 관리료", nf(feeSum), "원", "VAT 별도 · 운영·재계약 매장 합계", "chart", "green") +
      kpi("서명 대기", pending.length, "건", pending.length ? "가장 오래된 요청 <b>" + oldestPending + "일</b> 경과" : "대기 중인 계약이 없습니다", "pen", "brand") +
      kpi("문서 열람", views, "회", "안내페이지 기준 누적 · 클릭 " + S.docs.reduce(function (a, d) { return a + Number(d.clicks || 0); }, 0) + "회", "eye", "blue") +
      '</div>' +

      '<div class="dash-grid" style="margin-top:14px">' +
        '<div class="card"><div class="card-head"><h3>오늘 먼저 볼 일</h3><span class="muted">규칙 기반 추천 · ' + iso() + '</span></div>' +
          '<div class="todo-list">' + (recs.length ? recs.map(todoRow).join("") :
            '<div class="empty-box">' + ico("check-circle") + '<b>오늘 급한 일은 없습니다</b><p>새 계약서를 만들거나 거래처에 안부를 전해 보세요.</p></div>') + '</div>' +
          '<div style="padding:0 18px 14px"><button class="btn btn-ghost btn-block" data-act="go" data-route="crm">거래처별 추천 전체 보기</button></div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><h3>파이프라인</h3><span class="muted">' + S.clients.length + '개 연락처</span></div>' +
          '<div class="funnel">' + statusOrder.map(function (s, i) {
            return '<div class="fun-row"><span class="fun-name">' + s + '</span>' +
              '<span class="fun-bar"><i class="b' + (i + 1) + '" style="width:' + Math.round(counts[i] / maxCount * 100) + '%"></i></span>' +
              '<span class="fun-n">' + counts[i] + '</span></div>';
          }).join("") + '</div>' +
          '<div style="padding:0 18px 16px"><div class="panel-title" style="margin-top:0">재계약 임박</div>' +
          (renewals.length ? renewals.map(function (r) {
            return '<button class="mini-row" style="padding-left:0;padding-right:0" data-act="crm-open" data-id="' + attr(r.c.id) + '">' +
              '<span class="m-main"><b>' + esc(r.c.name) + '</b><span>' + dateKo(r.c.end) + ' 종료 · 월 ' + nf(r.c.fee) + '원</span></span>' +
              '<span class="dday-chip ' + (r.left <= 20 ? "soon" : "") + '">' + (r.left < 0 ? "만료" : "D-" + r.left) + '</span></button>';
          }).join("") : '<p class="t-sm" style="font-size:11.5px;color:var(--mute)">3개월 안에 끝나는 계약이 없습니다.</p>') +
          '</div></div>' +
      '</div>' +

      '<div class="dash-grid" style="margin-top:14px">' +
        '<div class="card"><div class="card-head"><h3>서명 대기 계약</h3><a class="link-more" href="#/contracts">전체 계약 ' + ico("chevron", "ico-sm") + '</a></div>' +
          (pending.length ? '<div class="mini-list">' + pending.map(function (c) {
            return '<div class="mini-row"><span class="m-main"><b>' + esc(c.title) + '</b>' +
              '<span>' + esc((clientById(c.clientId) || {}).name || "-") + ' · ' + dateKo(c.sentAt || c.createdAt) + ' 발송</span></span>' +
              '<button class="btn btn-sm btn-ghost" data-act="copy-sign" data-id="' + attr(c.id) + '">' + ico("link", "ico-sm") + ' 링크</button></div>';
          }).join("") + '</div>' : '<div class="empty-box">' + ico("check-circle") + '<b>서명 대기 중인 계약이 없습니다</b></div>') +
        '</div>' +
        '<div class="card"><div class="card-head"><h3>최근 활동</h3><span class="muted">자동 기록</span></div>' +
          '<div class="mini-list">' + S.activity.slice(0, 5).map(function (a) {
            return '<div class="mini-row" style="cursor:default"><span class="m-main"><b><span class="tiny-tag">' + esc(a.kind) + '</span> ' + esc(a.text) + '</b>' +
              '<span>' + esc(a.at) + '</span></span></div>';
          }).join("") + '</div>' +
        '</div>' +
      '</div>';
  }
  function kpi(label, val, unit, foot, icon, tone) {
    return '<div class="card kpi"><div class="k-label">' + label + '</div>' +
      '<div class="k-ico ' + (tone || "") + '">' + ico(icon) + '</div>' +
      '<div class="k-val">' + val + '<small>' + unit + '</small></div>' +
      '<div class="k-foot">' + foot + '</div></div>';
  }
  function todoRow(r) {
    var cl = clientById(r.clientId);
    return '<div class="todo"><span class="todo-pri ' + (r.pri === "hi" ? "hi" : "mid") + '"></span>' +
      '<div class="todo-main"><b>' + esc(r.title) + '</b>' +
      '<div class="why">' + (cl ? '<span class="who">' + esc(cl.name) + '</span>' : "") + esc(r.why) + '</div></div>' +
      '<div class="todo-side">' + recButton(r.act) + '</div></div>';
  }
  function recButton(act) {
    if (act.kind === "copySign") return '<button class="btn btn-sm btn-ghost" data-act="copy-sign" data-id="' + attr(act.id) + '">' + ico("link", "ico-sm") + ' 링크</button>';
    if (act.kind === "newContract") return '<button class="btn btn-sm btn-primary" data-act="new-contract" data-client="' + attr(act.id) + '">계약서</button>';
    if (act.kind === "msg") return '<button class="btn btn-sm btn-kakao" data-act="compose-msg" data-client="' + attr(act.id) + '">알림톡</button>';
    if (act.kind === "openDoc") return '<button class="btn btn-sm btn-ghost" data-act="open-doc" data-id="' + attr(act.id) + '">열기</button>';
    return "";
  }

  /* ---------------------------------------------------------------- 전자계약 */
  function viewContracts() {
    var list = S.contracts.slice().filter(function (c) {
      if (ui.ctStatus !== "전체" && c.status !== ui.ctStatus) return false;
      if (ui.ctQuery) {
        var q = ui.ctQuery.toLowerCase();
        var cl = clientById(c.clientId) || {};
        return (c.title + " " + (cl.name || "")).toLowerCase().indexOf(q) >= 0;
      }
      return true;
    });
    var counts = { "전체": S.contracts.length };
    ["작성중", "서명요청", "서명완료"].forEach(function (s) {
      counts[s] = S.contracts.filter(function (c) { return c.status === s; }).length;
    });

    return '' +
      '<div class="page-head"><div><span class="eyebrow">E-CONTRACT</span><h1>전자계약</h1>' +
      '<p>서식을 고르고 보내면, 상대는 로그인 없이 링크에서 서명합니다. 완료된 계약서는 거래처 문서함에 쌓입니다.</p></div>' +
      '<button class="btn btn-primary btn-lg" data-act="new-contract">' + ico("plus") + ' 새 계약서</button></div>' +

      '<div class="toolbar">' +
      '<div class="chips">' + ["전체", "작성중", "서명요청", "서명완료"].map(function (s) {
        return '<button class="chip' + (ui.ctStatus === s ? " is-on" : "") + '" data-act="ct-filter" data-status="' + attr(s) + '">' +
          s + ' <span class="n">' + counts[s] + '</span></button>';
      }).join("") + '</div>' +
      '<div class="search-box">' + ico("search", "ico-sm") +
      '<input type="search" id="ctSearch" placeholder="계약명·거래처 검색" value="' + attr(ui.ctQuery) + '"></div>' +
      '<span class="spacer"></span>' +
      '<span class="t-muted only-desk">인쇄는 계약서를 열고 <b>인쇄/PDF</b>를 누르세요.</span>' +
      '</div>' +

      '<div class="card">' +
      (list.length ? '<div class="ct-list" style="padding:10px">' + list.map(ctCard).join("") + '</div>' :
        '<div class="ct-empty">' + ico("doc") + '<b>조건에 맞는 계약서가 없습니다</b><p>새 계약서를 만들면 서명 링크까지 한 번에 보낼 수 있습니다.</p>' +
        '<button class="btn btn-primary" data-act="new-contract" style="margin-top:12px">새 계약서 만들기</button></div>') +
      '</div>' +

      '<div class="sec-head"><h2>서식 보관함</h2><span class="sub">그로스코리아 표준 서식 4종 · 클릭하면 바로 작성합니다</span></div>' +
      '<div class="tpl-grid">' + D.contractTemplates.map(function (t) {
        return '<button class="tpl-card" data-act="new-contract" data-tpl="' + attr(t.id) + '">' +
          '<span class="tpl-ico ' + (t.tag === "체험단" ? "b" : "") + '">' + ico(t.icon) + '</span>' +
          '<span class="tpl-main"><b>' + esc(t.name) + '</b><p>' + esc(t.desc) + '</p>' +
          '<span class="tags"><span class="tiny-tag">' + esc(t.tag) + '</span><span class="tiny-tag">' + t.fields.length + '개 항목</span></span></span>' +
          '<span class="tpl-go">' + ico("chevron") + '</span></button>';
      }).join("") + '</div>' +

      '<div class="card" style="margin-top:18px;padding:16px 18px;display:flex;gap:12px;align-items:flex-start">' +
      '<span class="tpl-ico" style="background:var(--soft-amber);color:var(--amber)">' + ico("bolt") + '</span>' +
      '<div style="min-width:0"><b style="font-size:12.5px">서명 링크는 데이터를 함께 담아 전달합니다</b>' +
      '<p style="margin-top:3px;font-size:11.5px;color:var(--mute);line-height:1.65">상대방이 다른 기기에서 열어도 계약서가 보이도록 계약 내용을 링크에 포함합니다. 링크를 아는 사람은 내용을 볼 수 있으니 필요한 상대에게만 보내세요. 서명 결과는 받은 쪽에서 <b>결과 파일</b>로 내려받아 문서함에 첨부할 수 있습니다.</p></div>' +
      '</div>';
  }
  function ctCard(c) {
    var tpl = templateById(c.tpl);
    var cl = clientById(c.clientId) || {};
    var side = c.status === "서명완료" ? dateKo(c.signedAt) : c.status === "서명요청" ? dateKo(c.sentAt) : dateKo(c.createdAt);
    var sideLabel = c.status === "서명요청" ? "발송일" : c.status === "서명완료" ? "서명일" : "작성일";
    return '<button class="ct-card" data-act="open-contract" data-id="' + attr(c.id) + '">' +
      '<span class="ct-ico ' + (tpl.tag === "체험단" ? "brandb" : "") + '">' + esc(tpl.tag) + '</span>' +
      '<span class="ct-main"><b>' + esc(c.title) + '</b>' +
      '<span class="ct-sub">' + esc(cl.name || "-") + ' · ' + esc(tpl.short) + '</span>' +
      '<span class="ct-mob-meta"><span class="st ' + (STATUS_CLASS[c.status] || "") + '">' + esc(c.status) + '</span>' +
      '<em>' + (c.amount ? nf(c.amount) + "원" : "금액 없음") + '</em><em>' + esc(sideLabel) + " " + side + '</em></span></span>' +
      '<span class="ct-side"><b>' + side + '</b>' + sideLabel + '</span>' +
      '<span class="ct-side"><span class="st ' + (STATUS_CLASS[c.status] || "") + '">' + esc(c.status) + '</span></span>' +
      '<span class="tpl-go" style="color:var(--mute-2)">' + ico("chevron") + '</span>' +
      '</button>';
  }

  /* ---------------------------------------------------------------- 계약 상세 모달 */
  function openContractModal(id) {
    var c = contractById(id);
    if (!c) return;
    var cl = clientById(c.clientId) || {};
    var tpl = templateById(c.tpl);
    var sent = c.sentAt ? daysSince(c.sentAt) : null;
    var body = contractFullHtml(c);
    var side = '' +
      '<div style="display:grid;gap:10px">' +
      '<div class="meta-pill" style="justify-content:space-between;width:100%"><span>거래처</span><b>' + esc(cl.name || "-") + '</b></div>' +
      '<div class="meta-pill" style="justify-content:space-between;width:100%"><span>서식</span><b>' + esc(tpl.short) + '</b></div>' +
      '<div class="meta-pill" style="justify-content:space-between;width:100%"><span>금액</span><b>' + (c.amount ? nf(c.amount) + "원" : "-") + '</b></div>' +
      '<div class="meta-pill" style="justify-content:space-between;width:100%"><span>상태</span><span class="st ' + (STATUS_CLASS[c.status] || "") + '">' + esc(c.status) + '</span></div>' +
      '<div class="meta-pill" style="justify-content:space-between;width:100%"><span>작성</span><b>' + dateKo(c.createdAt) + '</b></div>' +
      (c.sentAt ? '<div class="meta-pill" style="justify-content:space-between;width:100%"><span>발송</span><b>' + dateKo(c.sentAt) + (sent !== null ? " · " + sent + "일 전" : "") + '</b></div>' : "") +
      (c.signedAt ? '<div class="meta-pill" style="justify-content:space-between;width:100%"><span>서명</span><b>' + dateKo(c.signedAt) + '</b></div>' : "") +
      '</div>' +
      '<div class="panel-title">서명</div>' +
      ((c.signatures || []).length ? (c.signatures || []).map(function (s) {
        return '<div class="lib-item" style="cursor:default"><span class="lib-ico" style="background:var(--soft-green);color:var(--green)">' + ico("check") + '</span>' +
          '<span class="lib-main"><b>' + esc(s.name || "서명자") + '</b><span>' + esc(s.at || "") + ' · ' + (s.data ? "캔버스 서명" : "전자서명 기록") + '</span></span></div>';
      }).join("") : '<p style="font-size:11.5px;color:var(--mute)">아직 서명 전입니다. 서명 링크를 복사해 상대에게 보내세요.</p>') +
      '<div class="panel-title">문서 작업</div>' +
      '<button class="btn btn-ghost btn-block" data-act="contract-sign-file" data-id="' + attr(c.id) + '" style="margin-bottom:6px">' + ico("upload") + ' 서명 결과 파일 첨부</button>' +
      '<button class="btn btn-ghost btn-block" data-act="open-client" data-id="' + attr(c.clientId) + '">' + ico("users") + ' 거래처 문서함 열기</button>' +
      '<p style="margin-top:10px;font-size:10.5px;color:var(--mute);line-height:1.6">서명 결과 파일은 서명 페이지에서 내려받을 수 있습니다. 첨부하면 계약 상태가 서명완료로 바뀝니다.</p>';

    openModal({
      title: c.title,
      sub: (cl.name || "") + " · " + tpl.name,
      wide: true,
      body: '<div class="ct-detail"><div class="ct-doc">' + body + '</div><aside class="ct-aside">' + side + '</aside></div>',
      foot: '<span class="hint">' + (c.status === "서명요청" ? "서명 대기 중" : c.status) + '</span><span class="grow"></span>' +
        '<button class="btn btn-ghost" data-act="contract-delete" data-id="' + attr(c.id) + '">' + ico("trash") + ' 삭제</button>' +
        '<button class="btn btn-ghost" data-act="contract-edit" data-id="' + attr(c.id) + '">' + ico("edit") + ' 항목 편집</button>' +
        '<button class="btn btn-ghost" data-act="contract-body-edit" data-id="' + attr(c.id) + '">' + ico("pen") + ' 본문 수정</button>' +
        '<button class="btn btn-ghost" data-act="print-contract" data-id="' + attr(c.id) + '">' + ico("print") + ' 인쇄/PDF</button>' +
        '<button class="btn btn-primary" data-act="copy-sign" data-id="' + attr(c.id) + '">' + ico("link") + ' 서명 링크 복사</button>'
    });
  }

  /* ---------------------------------------------------------------- 새 계약서 마법사 */
  function openWizard(opts) {
    opts = opts || {};
    var editing = opts.editId ? contractById(opts.editId) : null;
    ui.wizard = {
      step: opts.tpl || editing ? 2 : 1,
      tpl: editing ? editing.tpl : (opts.tpl || null),
      clientId: editing ? editing.clientId : (opts.clientId || ""),
      fields: editing ? JSON.parse(JSON.stringify(editing.fields || {})) : {},
      editId: editing ? editing.id : ""
    };
    if (!editing && opts.tpl) {
      var t = templateById(opts.tpl);
      t.fields.forEach(function (f) { ui.wizard.fields[f.key] = f.def != null ? f.def : ""; });
    }
    if (!editing && opts.clientId) prefillFromClient(ui.wizard, opts.clientId);
    renderWizard();
  }
  function prefillFromClient(w, clientId) {
    var cl = clientById(clientId);
    if (!cl) return;
    w.clientId = clientId;
    var f = w.fields;
    if ("clientName" in f || w.tpl === "ct-marketing") {
      f.clientName = cl.name;
      f.clientCeo = cl.owner || "";
      f.clientPhone = cl.phone || "";
      f.clientAddr = f.clientAddr || "";
      f.clientManager = cl.owner || "";
    }
    if ("store" in f) f.store = cl.name;
    if ("name" in f && cl.type !== "매장") f.name = cl.owner;
    if ("brand" in f) f.brand = cl.name;
    if ("fee" in f && cl.fee) f.fee = cl.fee;
    if ("startDate" in f && !f.startDate) {
      f.startDate = cl.start || iso();
      if (!f.endDate) {
        var st = parseDate(f.startDate) || new Date();
        f.endDate = iso(new Date(st.getFullYear() + 1, st.getMonth(), st.getDate() - 1));
      }
    }
    if ("endDate" in f && !f.endDate) f.endDate = cl.end || "";
    if ("client" in f) f.client = cl.name;
    if ("campaign" in f) f.campaign = cl.name + " 블로그 체험단";
  }
  function renderWizard() {
    var w = ui.wizard;
    var tpl = w.tpl ? templateById(w.tpl) : null;
    var steps = '<div class="steps">' +
      '<div class="step ' + (w.step === 1 ? "on" : w.step > 1 ? "done" : "") + '"><span class="n">1</span> 서식 선택</div>' +
      '<div class="step ' + (w.step === 2 ? "on" : w.step > 2 ? "done" : "") + '"><span class="n">2</span> 내용 입력</div>' +
      '<div class="step ' + (w.step === 3 ? "on" : "") + '"><span class="n">3</span> 확인·발송</div></div>';
    var body = "", foot = "", title = w.editId ? "계약서 편집" : "새 계약서";

    if (w.step === 1) {
      body = steps + '<p class="t-muted" style="margin-bottom:10px">그로스코리아 표준 서식입니다. 고르면 항목이 자동으로 채워집니다.</p>' +
        '<div class="tpl-grid">' + D.contractTemplates.map(function (t) {
          return '<button class="tpl-card" data-act="wiz-tpl" data-tpl="' + attr(t.id) + '">' +
            '<span class="tpl-ico ' + (t.tag === "체험단" ? "b" : "") + '">' + ico(t.icon) + '</span>' +
            '<span class="tpl-main"><b>' + esc(t.name) + '</b><p>' + esc(t.desc) + '</p></span>' +
            '<span class="tpl-go">' + ico("chevron") + '</span></button>';
        }).join("") + '</div>';
      foot = '<span class="hint">서식은 나중에 바꿀 수 없고, 새로 만들어야 합니다.</span><span class="grow"></span>' +
        '<button class="btn btn-ghost" data-act="close-modal">취소</button>';
    } else if (w.step === 2 && tpl) {
      title = tpl.short + " 작성";
      body = steps +
        '<div class="form-grid">' +
        '<div class="fld full"><label>거래처 연결</label>' +
        '<select class="sel" data-act="wiz-client">' + clientOptions(w.clientId, tpl) + '</select>' +
        '<span class="hint">거래처를 고르면 이름·연락처가 자동 입력되고, 서명 완료 시 문서함에 연결됩니다.</span></div>' +
        tpl.fields.map(function (f) {
          var val = w.fields[f.key] != null ? w.fields[f.key] : (f.def || "");
          var input;
          if (f.type === "textarea") {
            input = '<textarea class="txa" data-field="' + attr(f.key) + '" placeholder="' + attr(f.ph || "") + '">' + esc(val) + '</textarea>';
          } else if (f.type === "select") {
            input = '<select class="sel" data-field="' + attr(f.key) + '">' + (f.options || []).map(function (o) {
              return '<option' + (o === val ? " selected" : "") + '>' + esc(o) + '</option>';
            }).join("") + '</select>';
          } else if (f.type === "checks") {
            input = '<div class="check-row">' + (f.options || []).map(function (o) {
              var on = Array.isArray(val) && val.indexOf(o) >= 0;
              return '<label class="check"><input type="checkbox" data-check="' + attr(f.key) + '" value="' + attr(o) + '"' + (on ? " checked" : "") + '>' + esc(o) + '</label>';
            }).join("") + '</div>';
          } else {
            input = '<input class="inp" type="' + (f.type === "date" ? "date" : f.type === "number" ? "number" : "text") + '" data-field="' + attr(f.key) + '" value="' + attr(val) + '" placeholder="' + attr(f.ph || "") + '">';
          }
          return '<div class="fld' + (f.full || f.type === "checks" || f.type === "textarea" ? " full" : "") + '">' +
            '<label>' + esc(f.label) + (f.req ? ' <span class="req">*</span>' : "") + '</label>' + input +
            (f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : "") + '</div>';
        }).join("") + '</div>';
      foot = '<button class="btn btn-ghost" data-act="wiz-back">이전</button><span class="grow"></span>' +
        '<button class="btn btn-primary" data-act="wiz-next">미리보기 ' + ico("chevron") + '</button>';
    } else if (w.step === 3 && tpl) {
      title = "계약서 확인";
      body = steps +
        '<div class="doc-sheet" style="box-shadow:none;border-radius:10px">' + contractDocHtml({ tpl: tpl.id, fields: w.fields, createdAt: iso(), signatures: [] }) + '</div>' +
        '<p style="margin-top:10px;font-size:11px;color:var(--mute)">저장 후 계약서 화면에서 본문을 직접 고칠 수도 있습니다.</p>';
      foot = '<button class="btn btn-ghost" data-act="wiz-back">이전</button><span class="grow"></span>' +
        '<button class="btn btn-ghost" data-act="wiz-save">' + (w.editId ? "수정 저장" : "저장만") + '</button>' +
        (w.editId ? '' : '<button class="btn btn-primary" data-act="wiz-save-send">' + ico("send") + ' 저장하고 서명 요청</button>');
    }
    openModal({ title: title, sub: tpl ? tpl.name : "표준 서식 4종", body: body, foot: foot, wide: true, keepWizard: true });
  }
  function clientOptions(selected, tpl) {
    var types = tpl && tpl.id === "ct-blog-consent" ? ["블로거"] : ["매장", "브랜드", "프리랜서", "블로거"];
    return '<option value="">— 연결 안 함 —</option>' + S.clients.filter(function (c) {
      return types.indexOf(c.type) >= 0;
    }).map(function (c) {
      return '<option value="' + attr(c.id) + '"' + (c.id === selected ? " selected" : "") + '>' + esc(c.name) + ' · ' + esc(c.type) + '</option>';
    }).join("");
  }

  /* ---------------------------------------------------------------- CRM */
  function viewCrm() {
    var list = S.clients.filter(function (c) {
      if (ui.crmStatus !== "전체" && c.status !== ui.crmStatus) return false;
      if (ui.crmQuery) {
        var q = ui.crmQuery.toLowerCase();
        return (c.name + " " + c.brand + " " + (c.keywords || []).join(" ") + " " + (c.owner || "")).toLowerCase().indexOf(q) >= 0;
      }
      return true;
    });
    var counts = { "전체": S.clients.length };
    ["상담중", "계약진행", "운영중", "재계약예정"].forEach(function (s) {
      counts[s] = S.clients.filter(function (c) { return c.status === s; }).length;
    });

    return '' +
      '<div class="page-head"><div><span class="eyebrow">CRM</span><h1>거래처·블로거</h1>' +
      '<p>매장과 블로거, 프리랜서까지 한 곳에서. 상담 이력과 계약서·리포트가 연락처별로 쌓입니다.</p></div>' +
      '<button class="btn btn-primary btn-lg" data-act="new-client">' + ico("plus") + ' 연락처 추가</button></div>' +

      '<div class="toolbar">' +
      '<div class="chips">' + ["전체", "상담중", "계약진행", "운영중", "재계약예정"].map(function (s) {
        return '<button class="chip' + (ui.crmStatus === s ? " is-on" : "") + '" data-act="crm-filter" data-status="' + attr(s) + '">' +
          s + ' <span class="n">' + counts[s] + '</span></button>';
      }).join("") + '</div>' +
      '<div class="search-box">' + ico("search", "ico-sm") +
      '<input type="search" id="crmSearch" placeholder="매장·키워드·대표 검색" value="' + attr(ui.crmQuery) + '"></div>' +
      '<span class="spacer"></span>' +
      '<div class="seg"><button class="' + (ui.crmView === "list" ? "is-on" : "") + '" data-act="crm-view" data-view="list">' + ico("filter", "ico-sm") + ' 목록</button>' +
      '<button class="' + (ui.crmView === "board" ? "is-on" : "") + '" data-act="crm-view" data-view="board">' + ico("chart", "ico-sm") + ' 보드</button></div>' +
      '</div>' +

      (ui.crmView === "list" ? crmTable(list) : crmBoard(list, true)) +
      (list.length === 0 ? '<div class="card" style="margin-top:12px"><div class="empty-box">' + ico("users") + '<b>조건에 맞는 연락처가 없습니다</b><p>검색어를 바꾸거나 새 연락처를 추가해 보세요.</p></div></div>' : "");
  }
  function crmTable(list) {
    return '<div class="card only-desk" style="overflow:hidden"><div class="tbl-wrap"><table class="tbl">' +
      '<thead><tr><th>매장·연락처</th><th>구분</th><th>담당</th><th>상태</th><th>계약 기간</th><th class="t-right">월 관리료</th><th>최근 연락</th><th></th></tr></thead>' +
      '<tbody id="crmRows">' + crmRows(list) + '</tbody></table></div></div>' +
      '<div class="mob-list only-mob" id="crmCards">' + crmCards(list) + '</div>';
  }
  function crmRows(list) {
    return list.map(function (c) {
      var left = c.end ? daysUntil(c.end) : null;
      return '<tr data-act="crm-open" data-id="' + attr(c.id) + '">' +
        '<td><div class="t-name"><span class="avatar" style="width:30px;height:30px;font-size:11px;background:' + (c.type === "매장" ? "var(--navy)" : c.type === "블로거" ? "var(--blue)" : "var(--teal)") + '">' + esc(c.name.slice(0, 1)) + '</span>' +
        '<span><b>' + esc(c.name) + '</b><span>' + esc(c.category) + ' · ' + esc(c.region) + '</span></span></div></td>' +
        '<td><span class="tiny-tag">' + esc(c.type) + '</span></td>' +
        '<td>' + esc(c.manager) + '</td>' +
        '<td><span class="st ' + (STATUS_CLASS[c.status] || "") + '">' + esc(c.status) + '</span></td>' +
        '<td class="t-muted">' + (c.start ? (c.end ? frDate(c.start) + " ~ " + frDate(c.end) : frDate(c.start) + " 시작") : "-") +
        (left !== null && left >= 0 && left <= 45 ? ' <span class="dday-chip ' + (left <= 20 ? "soon" : "") + '">D-' + left + '</span>' : "") + '</td>' +
        '<td class="t-num t-right">' + (c.fee ? nf(c.fee) + "원" : "-") + '</td>' +
        '<td class="t-muted">' + (c.lastContact ? dateShort(c.lastContact) : "-") + '</td>' +
        '<td><span class="row-btn">' + ico("chevron", "ico-sm") + '</span></td></tr>';
    }).join("");
  }
  function crmCards(list) {
    return list.map(function (c) {
      return '<button class="cc" data-act="crm-open" data-id="' + attr(c.id) + '">' +
        '<b>' + esc(c.name) + '</b><span class="sub">' + esc(c.category) + ' · ' + esc(c.manager) + '</span>' +
        '<span class="meta"><span class="st ' + (STATUS_CLASS[c.status] || "") + '">' + esc(c.status) + '</span>' +
        '<span class="fee">' + (c.fee ? nf(c.fee) + "원" : "-") + '</span></span></button>';
    }).join("");
  }
  function crmBoard(list, withId) {
    var cols = ["상담중", "계약진행", "운영중", "재계약예정"];
    return '<div class="board"' + (withId ? ' id="crmBoard"' : '') + '>' + cols.map(function (st) {
      var items = list.filter(function (c) { return c.status === st; });
      return '<div class="col"><div class="col-head"><span class="dot" style="background:' +
        ({ "상담중": "#9aa0aa", "계약진행": "#2f5be7", "운영중": "#1e9e5a", "재계약예정": "#c07a0a" }[st]) +
        '"></span><b>' + st + '</b><span class="n">' + items.length + '</span></div>' +
        '<div class="col-cards">' + items.map(function (c) {
          return '<button class="cc" data-act="crm-open" data-id="' + attr(c.id) + '"><b>' + esc(c.name) + '</b>' +
            '<span class="sub">' + esc(c.category) + '</span>' +
            '<span class="meta">' + (c.campaign ? '<span class="tiny-tag">' + esc(c.campaign) + '</span>' : '') +
            '<span class="fee">' + (c.fee ? nf(c.fee) + "원" : "-") + '</span></span></button>';
        }).join("") + '</div></div>';
    }).join("") + '</div>';
  }

  function openClientDrawer(id, tab) {
    var c = clientById(id);
    if (!c) return;
    ui.drawer = id;
    ui.drawerTab = tab || "overview";
    var left = c.end ? daysUntil(c.end) : null;
    var head = '<div class="drawer-top"><div style="min-width:0">' +
      '<h2>' + esc(c.name) + '</h2>' +
      '<div class="sub"><span class="st ' + (STATUS_CLASS[c.status] || "") + '">' + esc(c.status) + '</span>' +
      '<span>' + esc(c.type) + '</span><span>·</span><span>' + esc(c.category) + '</span><span>·</span><span>' + esc(c.region) + '</span></div></div>' +
      '<button class="drawer-close" data-act="close-drawer" aria-label="닫기">' + ico("x") + '</button></div>' +
      '<div class="drawer-meta">' +
      '<span class="meta-pill">담당 <b>' + esc(c.manager) + '</b></span>' +
      (c.fee ? '<span class="meta-pill">월 <b>' + nf(c.fee) + '원</b></span>' : '') +
      (left !== null ? '<span class="meta-pill">계약 ' + (left < 0 ? "만료" : "D-" + left) + '</span>' : '') +
      (c.campaign ? '<span class="meta-pill">' + esc(c.campaign) + '</span>' : '') +
      '</div>' +
      '<div class="drawer-tabs">' +
      '<button class="dtab' + (ui.drawerTab === "overview" ? " is-on" : "") + '" data-act="drawer-tab" data-tab="overview">개요·상담 이력</button>' +
      '<button class="dtab' + (ui.drawerTab === "docs" ? " is-on" : "") + '" data-act="drawer-tab" data-tab="docs">문서함</button>' +
      '<button class="dtab' + (ui.drawerTab === "ai" ? " is-on" : "") + '" data-act="drawer-tab" data-tab="ai">추천</button>' +
      '</div>';

    var body = "";
    if (ui.drawerTab === "overview") body = drawerOverview(c);
    else if (ui.drawerTab === "docs") body = drawerDocs(c);
    else body = drawerAi(c);

    var foot = '<select class="sel" style="max-width:130px" data-act="set-status" data-id="' + attr(c.id) + '">' +
      ["상담중", "계약진행", "운영중", "재계약예정"].map(function (s) {
        return '<option' + (s === c.status ? " selected" : "") + '>' + s + '</option>';
      }).join("") + '</select>' +
      '<span class="grow"></span>' +
      '<button class="btn btn-ghost" data-act="new-contract" data-client="' + attr(c.id) + '">' + ico("doc") + ' 계약서</button>' +
      '<button class="btn btn-primary" data-act="compose-msg" data-client="' + attr(c.id) + '">' + ico("chat") + ' 알림톡</button>';

    openDrawer({ head: head, body: body, foot: foot });
  }
  function drawerOverview(c) {
    var notes = (c.notes || []).slice().sort(function (a, b) { return (b.at || "").localeCompare(a.at || ""); });
    var acts = S.activity.filter(function (a) { return a.clientId === c.id; }).slice(0, 6);
    return '' +
      '<div class="panel-title">기본 정보</div>' +
      '<dl class="kv">' +
      '<dt>대표</dt><dd>' + esc(c.owner || "-") + '</dd>' +
      '<dt>연락처</dt><dd>' + esc(c.phone || "-") + ' <button class="copy-mini" data-act="copy" data-text="' + attr(c.phone || "") + '">' + ico("copy", "ico-sm") + '</button></dd>' +
      '<dt>이메일</dt><dd>' + esc(c.email || "-") + '</dd>' +
      '<dt>계약 기간</dt><dd>' + (c.start ? dateKo(c.start) + " ~ " + dateKo(c.end) : "-") + '</dd>' +
      '<dt>관리 채널</dt><dd>' + ((c.channels || []).length ? c.channels.map(function (x) { return '<span class="tiny-tag">' + esc(x) + '</span>'; }).join(" ") : "-") + '</dd>' +
      '<dt>키워드</dt><dd>' + ((c.keywords || []).length ? c.keywords.map(function (x) { return '<span class="tiny-tag">' + esc(x) + '</span>'; }).join(" ") : "-") + '</dd>' +
      (c.note ? '<dt>메모</dt><dd>' + esc(c.note) + '</dd>' : "") +
      '</dl>' +
      '<div class="panel-title">상담 메모 추가</div>' +
      '<div class="memo-box"><textarea id="memoInput" placeholder="상담 내용, 요청 사항, 다음 연락 일정을 적어 두세요."></textarea>' +
      '<div class="row"><button class="btn btn-primary btn-sm" data-act="memo-save" data-id="' + attr(c.id) + '">' + ico("check", "ico-sm") + ' 메모 저장</button>' +
      '<span style="font-size:10.5px;color:var(--mute)">저장하면 이력에 남고 최근 연락일이 갱신됩니다.</span></div></div>' +
      '<div class="panel-title">이력</div>' +
      '<div class="timeline">' +
      notes.map(function (n) {
        return '<div class="tl-item hi"><div class="tl-when">' + esc(n.at) + '</div><div class="tl-what">' + esc(n.text) + '</div></div>';
      }).join("") +
      acts.map(function (a) {
        return '<div class="tl-item"><div class="tl-when">' + esc(a.at) + '</div><div class="tl-what"><span class="tl-kind">' + esc(a.kind) + '</span>' + esc(a.text) + '</div></div>';
      }).join("") +
      (!notes.length && !acts.length ? '<div class="tl-item"><div class="tl-when">-</div><div class="tl-what">아직 기록이 없습니다. 첫 상담 메모를 남겨 보세요.</div></div>' : "") +
      '</div>';
  }
  function drawerDocs(c) {
    var cts = S.contracts.filter(function (x) { return x.clientId === c.id; });
    var ds = S.docs.filter(function (x) { return x.clientId === c.id; });
    var ms = S.messages.filter(function (x) { return x.clientId === c.id; });
    return '' +
      '<div class="panel-title">계약서 <span style="color:var(--mute);letter-spacing:0">' + cts.length + '건</span></div>' +
      (cts.length ? '<div class="doc-lib">' + cts.map(function (x) {
        return '<button class="lib-item" data-act="open-contract" data-id="' + attr(x.id) + '">' +
          '<span class="lib-ico">' + ico("doc") + '</span>' +
          '<span class="lib-main"><b>' + esc(x.title) + '</b><span>' + dateKo(x.createdAt) + ' · ' + (x.amount ? nf(x.amount) + "원" : "금액 없음") + '</span></span>' +
          '<span class="lib-side"><span class="st ' + (STATUS_CLASS[x.status] || "") + '">' + esc(x.status) + '</span></span></button>';
      }).join("") + '</div>' : '<p class="t-muted" style="font-size:11.5px">아직 계약서가 없습니다.</p>') +
      '<div class="panel-title">안내페이지 <span style="color:var(--mute);letter-spacing:0">' + ds.length + '건</span></div>' +
      (ds.length ? '<div class="doc-lib">' + ds.map(function (x) {
        return '<button class="lib-item" data-act="open-doc" data-id="' + attr(x.id) + '">' +
          '<span class="lib-ico doc">' + ico("eye") + '</span>' +
          '<span class="lib-main"><b>' + esc(x.title) + '</b><span>' + dateKo(x.createdAt) + ' · 열람 ' + (x.views || 0) + '회 · 클릭 ' + (x.clicks || 0) + '회</span></span>' +
          '<span class="lib-side">' + ico("chevron", "ico-sm") + '</span></button>';
      }).join("") + '</div>' : '<p class="t-muted" style="font-size:11.5px">아직 보낸 안내페이지가 없습니다.</p>') +
      '<div class="panel-title">알림톡 <span style="color:var(--mute);letter-spacing:0">' + ms.length + '건</span></div>' +
      (ms.length ? '<div class="doc-lib">' + ms.map(function (x) {
        var t = templateById(x.tpl, "msg");
        return '<div class="lib-item" style="cursor:default"><span class="lib-ico msg">' + ico("chat") + '</span>' +
          '<span class="lib-main"><b>' + esc(t.name) + '</b><span>' + esc(x.sentAt) + ' · ' + esc(x.to) + (x.simulated ? " · 시뮬레이션" : " · 발송") + '</span></span>' +
          '<span class="lib-side"><span class="st st-signed">발송</span></span></div>';
      }).join("") + '</div>' : '<p class="t-muted" style="font-size:11.5px">발송 이력이 없습니다.</p>');
  }
  function drawerAi(c) {
    var recs = buildRecs(c.id);
    if (!recs.length) return '<div class="empty-box">' + ico("spark") + '<b>지금은 제안할 일이 없습니다</b><p>계약이 안정적으로 운영 중입니다. 새 캠페인을 제안해 보세요.</p></div>';
    return '<p class="t-muted" style="font-size:11px;margin-bottom:10px">계약 상태·최근 연락일·문서 열람 기록으로 만든 제안입니다.</p>' +
      recs.map(function (r) {
        return '<div class="ai-card"><div class="ai-top">' + ico(r.icon, "ico-sm") + '<b>' + esc(r.title) + '</b><span class="ai-badge">AI 제안</span></div>' +
          '<p>' + esc(r.why) + '</p><div class="ai-act">' + recButton(r.act) + '</div></div>';
      }).join("");
  }

  /* ---------------------------------------------------------------- 알림톡 */
  function msgTplById(id) { return templateById(id, "msg"); }
  function currentMsgTpl() {
    var t = D.msgTemplates.filter(function (x) { return x.id === ui.msgTpl; })[0] || D.msgTemplates[0];
    if (ui.msgDocOverride) {
      t = Object.assign({}, t, { docId: ui.msgDocOverride });
    }
    return t;
  }
  function docFieldsForMsg(tpl, vars) {
    var dt = docTplById(tpl.docId);
    var fields = {};
    if (dt) dt.fields.forEach(function (f) { fields[f.key] = f.def || ""; });
    Object.keys(vars || {}).forEach(function (k) {
      var key = VAR_FIELD[k];
      if (key === "__datetime") {
        var parts = String(vars[k] || "").split(" ");
        fields.date = fields.date || parts[0] || "";
        fields.time = fields.time || parts[1] || "";
      } else if (key) fields[key] = vars[k];
    });
    return fields;
  }
  function extractVars(text) {
    var out = [], re = /#\{([^}]+)\}/g, m;
    while ((m = re.exec(text))) if (out.indexOf(m[1]) < 0) out.push(m[1]);
    return out;
  }
  function initMsgVars(tpl, clientId) {
    var dt = docTplById(tpl.docId);
    var vars = {};
    extractVars(tpl.text).forEach(function (k) {
      var key = VAR_FIELD[k];
      var val = "";
      if (key === "__datetime" && dt) {
        var f = {};
        dt.fields.forEach(function (x) { f[x.key] = x.def; });
        val = (f.date || "") + " " + (f.time || "");
      } else if (key && dt) {
        var hit = dt.fields.filter(function (x) { return x.key === key; })[0];
        val = hit ? (hit.def || "") : "";
        if (hit && hit.type === "date" && /^\d{4}-\d{2}-\d{2}$/.test(val)) val = frDate(val);
      }
      vars[k] = val;
    });
    if (clientId) {
      var cl = clientById(clientId);
      if (cl) {
        if (vars["이름"] != null) vars["이름"] = cl.owner;
        if (vars["매장명"] != null) vars["매장명"] = cl.name;
        if (vars["거래처명"] != null) vars["거래처명"] = cl.name;
        if (vars["예약자명"] != null) vars["예약자명"] = cl.owner;
        if (vars["공급가액"] != null) vars["공급가액"] = String(cl.fee || "");
        if (vars["부가세"] != null) vars["부가세"] = String(Math.round((cl.fee || 0) * 0.1));
      }
    }
    return vars;
  }
  function viewMessages() {
    var tpl = currentMsgTpl();
    if (!ui.msgVars) { ui.msgVars = initMsgVars(tpl, ui.msgClient); ui.msgText = tpl.text; }
    var vars = ui.msgVars || {};
    var text = ui.msgText || tpl.text;
    var dt = docTplById(tpl.docId);
    var logs = S.messages.slice().sort(function (a, b) { return (b.sentAt || "").localeCompare(a.sentAt || ""); });

    return '' +
      '<div class="page-head"><div><span class="eyebrow">KAKAO ALERT · GUIDE PAGE</span><h1>알림톡 &amp; 안내페이지</h1>' +
      '<p>문자 대신 카카오 알림톡으로 보내고, ‘자세히 보기’를 누르면 안내페이지가 열립니다. 누가 읽었는지도 남습니다.</p></div>' +
      '<button class="btn btn-ghost btn-lg" data-act="go" data-route="settings">' + ico("settings") + ' 발송 연동 설정</button></div>' +

      '<div class="sec-head"><h2>템플릿</h2><span class="sub">실무에서 쓰는 6종 · 클릭해서 내용을 바꿔 보세요</span></div>' +
      '<div class="tpl-grid">' + D.msgTemplates.map(function (t) {
        return '<button class="tpl-card' + (t.id === tpl.id ? "" : "") + '" data-act="msg-tpl" data-id="' + attr(t.id) + '" style="' + (t.id === tpl.id ? "border-color:var(--navy);box-shadow:0 0 0 1px var(--navy)" : "") + '">' +
          '<span class="tpl-ico ' + (t.category === "체험단" ? "b" : "") + '">' + ico(t.category === "체험단" ? "users" : t.category === "예약" ? "calendar" : t.category === "정산" ? "receipt" : "chat") + '</span>' +
          '<span class="tpl-main"><b>' + esc(t.name) + '</b><p>' + esc(t.text.split("\n")[0]) + '</p>' +
          '<span class="tags"><span class="tiny-tag">' + esc(t.category) + '</span><span class="tiny-tag">변수 ' + extractVars(t.text).length + '개</span></span></span>' +
          '<span class="tpl-go">' + ico("chevron") + '</span></button>';
      }).join("") + '</div>' +

      '<div class="sec-head"><h2>보내기 · 미리보기</h2><span class="sub">오른쪽은 실제 카카오톡 화면과 같은 형태입니다</span></div>' +
      '<div class="build-grid">' +
      '<div class="card">' +
      '<div class="card-head"><h3>' + esc(tpl.name) + '</h3><span class="muted">' + esc(tpl.note) + '</span></div>' +
      '<div style="padding:16px 18px 18px">' +
      '<div class="form-grid">' +
      '<div class="fld full"><label>받는 사람</label><select class="sel" data-act="msg-client">' + msgClientOptions(tpl) + '</select>' +
      '<span class="hint">CRM 연락처를 고르면 이름·상호가 자동으로 들어갑니다.</span></div>' +
      '<div class="fld full"><label>연결 안내페이지</label><select class="sel" data-act="msg-doc">' +
      D.docTemplates.map(function (d) { return '<option value="' + attr(d.id) + '"' + (d.id === tpl.docId ? " selected" : "") + '>' + esc(d.name) + '</option>'; }).join("") +
      '</select><span class="hint">‘자세히 보기’ 버튼이 이 페이지로 연결됩니다.</span></div>' +
      (extractVars(text).length ? '<div class="fld full"><label>변수 값</label><div class="form-grid" style="gap:8px">' +
        extractVars(text).map(function (k) {
          return '<div class="fld"><label style="font-size:10.5px;color:var(--mute)">#{' + esc(k) + '}</label>' +
            '<input class="inp" data-var="' + attr(k) + '" value="' + attr(vars[k] || "") + '" placeholder="' + esc(k) + '"></div>';
        }).join("") + '</div></div>' : "") +
      '<div class="fld full"><label>메시지 본문</label>' +
      '<textarea class="txa" id="msgText" style="min-height:150px" data-act="msg-text">' + esc(text) + '</textarea>' +
      '<div class="count-row"><span>카카오 알림톡은 1,000자 이내 · 변수를 넣으면 발송 시 값이 채워집니다.</span><span id="msgCount">' + text.length + ' / 1000</span></div>' +
      '<div class="var-chips">' + extractVars(text).map(function (k) { return '<span class="var-chip">#{' + esc(k) + '}</span>'; }).join("") + '</div></div>' +
      '<div class="fld"><label>버튼 이름</label><input class="inp" id="msgBtn" value="' + attr(tpl.buttonLabel) + '"></div>' +
      '<div class="fld"><label>버튼 연결</label><input class="inp" value="' + (tpl.buttonUrl === "doc" ? "안내페이지 (?doc=문서ID)" : tpl.buttonUrl) + '" readonly style="color:var(--mute);background:#faf9f5"></div>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-top:14px;flex-wrap:wrap">' +
      '<button class="btn btn-kakao" data-act="msg-send">' + ico("send") + ' 알림톡 발송</button>' +
      '<button class="btn btn-ghost" data-act="msg-preview-doc">' + ico("eye") + ' 안내페이지 미리보기</button>' +
      '<button class="btn btn-ghost" data-act="msg-reset">' + ico("edit") + ' 원래 문구로</button>' +
      '<span class="spacer" style="flex:1"></span>' +
      '<span class="st st-renew">' + (isLiveMsg() ? "발송 설정 입력됨 · 서버 연결 전" : "시뮬레이션 모드") + '</span>' +
      '</div>' +
      '<p style="margin-top:9px;font-size:10.5px;color:var(--mute);line-height:1.6">' + (isLiveMsg()
        ? "API 키가 입력되어 있습니다. 실제 전송은 키 보호를 위해 서버(Edge Function)에서 중계사 API를 호출해야 하며, 이 화면에서는 발송 요청 데이터와 기록을 만듭니다."
        : "API 키가 없어 실제로 전송되지 않습니다. 발송 기록과 열람 로그만 이 브라우저에 남습니다. 설정에서 솔라피·알리고 키를 넣으면 연동 준비 상태로 바뀝니다.") + '</p>' +
      '</div></div>' +

      '<div class="preview-col">' +
      '<div class="phone"><div class="phone-in">' +
      '<div class="ph-status"><span>9:41</span><span>◍ ◍ ▮</span></div>' +
      '<div class="ph-nav"><span class="ph-back">‹</span><span>그로스코리아</span></div>' +
      '<div class="ph-chat"><div class="ph-time">오늘 오후</div>' +
      '<div class="msg-row"><span class="kakao-prof">G</span><div class="msg-main">' +
      '<div class="msg-who">그로스코리아 <span class="alim">알림톡</span></div>' +
      '<div class="kbubble"><div class="kb-top"><b>' + esc(tpl.name) + '</b><span>알림톡 도착</span></div>' +
      '<div class="kb-text" id="kbText">' + esc(renderVars(text, vars)) + '</div>' +
      '<div class="kb-btn"><span>' + esc(tpl.buttonLabel) + ' ›</span></div></div>' +
      '</div></div></div></div>' +
      '</div></div>' +
      '<div class="card" style="padding:14px 16px">' +
      '<div style="display:flex;align-items:center;gap:8px"><span class="lib-ico doc">' + ico("eye") + '</span>' +
      '<div style="min-width:0"><b style="font-size:12px">열람·클릭 로그</b><span style="display:block;font-size:10.5px;color:var(--mute)">실제 발송 시 카카오 중계사가 수신 결과를 돌려줍니다.</span></div></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px"><button class="btn btn-sm btn-ghost" data-act="log-sim">' + ico("bolt", "ico-sm") + ' 로그 시뮬레이션</button>' +
      '<button class="btn btn-sm btn-ghost" data-act="view-logs">' + ico("chart", "ico-sm") + ' 전체 로그</button></div>' +
      '</div></div></div>' +

      '<div class="sec-head"><h2>최근 발송</h2><span class="sub">총 ' + logs.length + '건</span></div>' +
      '<div class="card"><div class="tbl-wrap"><table class="tbl">' +
      '<thead><tr><th>템플릿</th><th>받는 사람</th><th>연결 문서</th><th>발송 시각</th><th>열람</th><th>상태</th></tr></thead><tbody>' +
      logs.map(function (m) {
        var t = templateById(m.tpl, "msg");
        var cl = clientById(m.clientId) || {};
        var d = docById(m.docId);
        return '<tr data-act="open-doc" data-id="' + attr(m.docId || "") + '" style="cursor:pointer">' +
          '<td><b style="font-size:12.5px">' + esc(t.name) + '</b></td>' +
          '<td>' + esc(cl.name || m.to) + '</td>' +
          '<td class="t-muted">' + esc(d ? d.title : "-") + '</td>' +
          '<td class="t-muted">' + esc(m.sentAt) + '</td>' +
          '<td class="t-num">' + (d ? (d.views || 0) + "회" : "-") + '</td>' +
          '<td><span class="st st-signed">' + (m.simulated ? "시뮬레이션" : "발송완료") + '</span></td></tr>';
      }).join("") +
      '</tbody></table></div></div>';
  }
  function msgClientOptions(tpl) {
    var wantType = tpl.category === "체험단" ? ["블로거", "매장"] : ["매장", "브랜드", "프리랜서"];
    return '<option value="">— 직접 입력 —</option>' + S.clients.filter(function (c) {
      return wantType.indexOf(c.type) >= 0;
    }).map(function (c) {
      return '<option value="' + attr(c.id) + '"' + (c.id === ui.msgClient ? " selected" : "") + '>' + esc(c.name) + ' · ' + esc(c.type) + '</option>';
    }).join("");
  }
  function renderVars(text, vars) {
    return String(text).replace(/#\{([^}]+)\}/g, function (m, k) {
      var v = vars && vars[k] != null && String(vars[k]).trim() !== "" ? vars[k] : "[" + k + "]";
      return v;
    });
  }
  function isLiveMsg() {
    return !!(S.settings.apiKey && S.settings.senderKey);
  }
  function sendMessage() {
    var tpl = currentMsgTpl();
    var text = $("#msgText") ? $("#msgText").value : ui.msgText || tpl.text;
    var btn = $("#msgBtn") ? $("#msgBtn").value : tpl.buttonLabel;
    var vars = {};
    $$("[data-var]").forEach(function (inp) { vars[inp.getAttribute("data-var")] = inp.value; });
    var bodies = renderVars(text, vars);
    var missing = (bodies.match(/\[[가-힣A-Za-z]{1,12}\]/g) || []);
    if (missing.length) {
      toast("채우지 않은 변수가 있습니다: " + missing.join(", "), "warn");
      return;
    }
    var warnMsg = isLiveMsg()
      ? "API 키는 입력되어 있지만, 이 화면은 실제 발송을 하지 않습니다(서버 연동 필요).\n\n발송 요청 데이터와 기록만 남길까요?"
      : "지금은 API 키가 없어 실제로 발송되지 않습니다.\n\n시뮬레이션으로 발송 기록만 남길까요?";
    if (!window.confirm(warnMsg)) return;
    var dt = docTplById(tpl.docId);
    var fields = dt ? docFieldsForMsg(tpl, vars) : {};
    var doc = {
      id: uid("doc"), tpl: tpl.docId, clientId: ui.msgClient || "",
      title: (clientById(ui.msgClient) || {}).name ? (clientById(ui.msgClient).name + " · " + dt.name) : dt.name,
      status: "발송", createdAt: iso(), fields: fields, views: 0, clicks: 0
    };
    S.docs.unshift(doc);
    var cl = clientById(ui.msgClient);
    S.messages.unshift({
      id: uid("mg"), tpl: tpl.id, clientId: ui.msgClient || "", docId: doc.id,
      status: "발송완료", sentAt: nowStamp(), to: (cl && cl.phone) || "010-****-0000",
      simulated: true, channelConfigured: isLiveMsg(), text: bodies, buttonLabel: btn
    });
    if (cl) { cl.lastContact = iso(); }
    logAct("알림톡", (cl ? cl.name : "수신자") + "님께 " + tpl.name + " 발송 기록(시뮬레이션)", ui.msgClient);
    save();
    toast(isLiveMsg() ? "발송 요청을 기록했습니다. 실제 전송은 서버 연동 후 가능합니다." : "시뮬레이션 발송 기록을 남겼습니다.");
    route();
    setTimeout(function () { openDocModal(doc.id); }, 120);
  }

  /* ---------------------------------------------------------------- 문서 뷰어 */
  function openDocModal(id) {
    var d = docById(id);
    if (!d) return;
    var tpl = docTplById(d.tpl);
    openModal({
      title: d.title, sub: "안내페이지 미리보기 · 열람 " + (d.views || 0) + "회",
      wide: true,
      body: '<div class="guide-sheet">' + tpl.build(d.fields) + '</div>',
      foot: '<span class="hint">‘자세히 보기’ 링크로 고객에게 전달되는 화면입니다.</span><span class="grow"></span>' +
        '<button class="btn btn-ghost" data-act="doc-open-tab" data-id="' + attr(d.id) + '">' + ico("external") + ' 새 탭에서 열기</button>' +
        '<button class="btn btn-primary" data-act="doc-copy" data-id="' + attr(d.id) + '">' + ico("link") + ' 링크 복사</button>'
    });
  }

  /* ---------------------------------------------------------------- 설정 */
  function viewSettings() {
    var st = S.settings;
    var co = st.company || {};
    var live = isLiveMsg();
    return '' +
      '<div class="page-head"><div><span class="eyebrow">SETTINGS</span><h1>설정</h1>' +
      '<p>지금은 데이터가 브라우저(localStorage)에 저장되는 시연 모드입니다. 아래 값을 넣으면 실서비스 연동 구조로 바뀝니다.</p></div></div>' +

      '<div class="set-grid" style="margin-top:18px">' +
      '<div class="card set-card"><h3>' + ico("bolt") + ' Supabase (데이터베이스)</h3>' +
      '<p class="desc">Project URL과 anon public key를 넣으면 계약서·거래처·문서가 기기 간에 공유됩니다. 테이블은 아래 SQL로 만듭니다.</p>' +
      '<div class="set-body">' +
      '<div class="fld"><label>Project URL</label><input class="inp" id="sbUrl" placeholder="https://xxxx.supabase.co" value="' + attr(st.supabaseUrl) + '"></div>' +
      '<div class="fld"><label>anon public key</label><input class="inp" id="sbKey" placeholder="eyJhbGciOi..." value="' + attr(st.supabaseKey) + '"></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" data-act="save-settings">저장</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="test-supabase">연결 테스트</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="sql-copy">' + ico("copy", "ico-sm") + ' SQL 복사</button></div>' +
      '</div>' +
      '<div class="status-line ' + (st.supabaseUrl ? "" : "warn") + '" id="sbStatus"><span class="dot"></span>' +
      (st.supabaseUrl ? "Project URL이 입력되어 있습니다. 연결 테스트로 확인하세요." : "키가 없어 <b>로컬 저장 모드</b>입니다.") + '</div>' +
      '<div class="code-box" id="sqlBox">' + esc(D.sql).replace(/-- (.*)/g, "-- <b>$1</b>") + '</div>' +
      '</div>' +

      '<div class="card set-card"><h3>' + ico("chat") + ' 카카오 알림톡 중계 API</h3>' +
      '<p class="desc">솔라피·알리고 등 중계사 키를 넣으면 실제 발송을 요청합니다. 카카오 비즈니스 채널과 발신프로필, 승인된 템플릿 코드가 먼저 필요합니다.</p>' +
      '<div class="set-body">' +
      '<div class="form-grid">' +
      '<div class="fld"><label>중계사</label><select class="sel" id="alProvider">' + ["솔라피", "알리고", "카카오 직접", "기타"].map(function (p) {
        return '<option' + (p === st.provider ? " selected" : "") + '>' + p + '</option>';
      }).join("") + '</select></div>' +
      '<div class="fld"><label>발신번호</label><input class="inp" id="alSender" placeholder="053-000-0000" value="' + attr(st.senderPhone) + '"></div>' +
      '<div class="fld full"><label>API Key</label><input class="inp" id="alKey" type="password" placeholder="API 키" value="' + attr(st.apiKey) + '"></div>' +
      '<div class="fld full"><label>발신프로필 키 (senderKey)</label><input class="inp" id="alProfile" placeholder="카카오 발신프로필 키" value="' + attr(st.senderKey) + '"></div>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" data-act="save-settings">저장</button>' +
      '<button class="btn btn-ghost btn-sm" data-act="test-alimtalk">설정 확인</button></div>' +
      '</div>' +
      '<div class="status-line warn"><span class="dot"></span>' +
      (live ? "<b>발송 설정 입력됨</b> · 실제 전송은 중계사 API를 호출하는 서버(Edge Function) 연결 후 가능합니다." : "키가 없어 <b>시뮬레이션 모드</b>입니다. 실제로 전송되지 않습니다.") + '</div>' +
      '</div>' +

      '<div class="card set-card"><h3>' + ico("archive") + ' 데이터 관리</h3>' +
      '<p class="desc">계약서·거래처·문서·발송 기록을 JSON 파일로 옮길 수 있습니다. 브라우저를 바꾸거나 백업할 때 사용하세요. 매장·캠페인은 실제 관리 목록이지만 <b>사업자번호·연락처·금액은 시연용 예시</b>입니다.</p>' +
      '<div class="set-body"><div class="data-actions">' +
      '<button class="btn btn-ghost btn-sm" data-act="data-export">' + ico("download", "ico-sm") + ' JSON 내보내기</button>' +
      '<label class="btn btn-ghost btn-sm" style="position:relative;overflow:hidden">' + ico("upload", "ico-sm") + ' JSON 가져오기' +
      '<input type="file" accept="application/json,.json" id="importFile" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>' +
      '<button class="btn btn-danger btn-sm" data-act="data-reset">' + ico("trash", "ico-sm") + ' 시연 데이터로 초기화</button>' +
      '</div>' +
      '<div class="status-line"><span class="dot ok"></span>마지막 저장 <b>' + esc(S.updatedAt || S.createdAt || "-") + '</b> · 계약 ' + S.contracts.length + '건 · 거래처 ' + S.clients.length + '곳 · 문서 ' + S.docs.length + '건</div>' +
      '</div></div>' +

      '<div class="card set-card"><h3>' + ico("brief") + ' 회사 정보 (계약서에 표시)</h3>' +
      '<p class="desc">서식에 들어가는 상호·대표·사업자번호·주소입니다. 실제 발송 전에 한 번 확인해 주세요. 변경하면 새로 만드는 계약서부터 적용됩니다.</p>' +
      '<div class="set-body">' +
      '<div class="form-grid">' +
      '<div class="fld"><label>상호</label><input class="inp" id="coName" value="' + attr(co.name) + '"></div>' +
      '<div class="fld"><label>대표자</label><input class="inp" id="coCeo" value="' + attr(co.ceo) + '"></div>' +
      '<div class="fld"><label>사업자등록번호</label><input class="inp" id="coBiz" value="' + attr(co.bizNo) + '"></div>' +
      '<div class="fld"><label>연락처</label><input class="inp" id="coTel" value="' + attr(co.tel) + '"></div>' +
      '<div class="fld full"><label>주소</label><input class="inp" id="coAddr" value="' + attr(co.addr) + '"></div>' +
      '<div class="fld full"><label>이메일</label><input class="inp" id="coEmail" value="' + attr(co.email) + '"></div>' +
      '</div>' +
      '<div><button class="btn btn-primary btn-sm" data-act="save-company">회사 정보 저장</button></div>' +
      '</div></div>' +

      '<div class="card set-card"><h3>' + ico("lock") + ' 공개 페이지 주의사항</h3>' +
      '<p class="desc">서명 링크와 안내페이지는 로그인 없이 열리는 주소입니다.</p>' +
      '<div class="set-body" style="font-size:11.5px;color:var(--ink-2);line-height:1.7">' +
      '<p>· 서명 링크에는 계약 내용이 함께 담겨 있어, 링크를 받은 사람은 누구나 내용을 볼 수 있습니다. 상대방에게만 전달하세요.</p>' +
      '<p>· 현재 저장은 접속한 브라우저에만 됩니다. 팀원과 같은 데이터를 보려면 Supabase를 연결해야 합니다.</p>' +
      '<p>· 서명 결과 파일에는 서명 이미지와 이름이 들어 있습니다. 개인정보이므로 필요한 곳에만 보관하세요.</p>' +
      '</div></div>' +
      '</div>';
  }
  function saveSettings() {
    var st = S.settings;
    if ($("#sbUrl")) st.supabaseUrl = $("#sbUrl").value.trim();
    if ($("#sbKey")) st.supabaseKey = $("#sbKey").value.trim();
    if ($("#alProvider")) st.provider = $("#alProvider").value;
    if ($("#alSender")) st.senderPhone = $("#alSender").value.trim();
    if ($("#alKey")) st.apiKey = $("#alKey").value.trim();
    if ($("#alProfile")) st.senderKey = $("#alProfile").value.trim();
    st.testAt = nowStamp();
    save();
    paintEnv();
    toast("설정을 저장했습니다.");
    route();
  }
  function paintEnv() {
    var live = isLiveMsg();
    var dot = $("#envDot");
    if (dot) dot.className = "dot" + (live ? " warn" : "");
    var l = $("#envLabel"), d = $("#envDesc");
    if (l) l.textContent = live ? "발송 설정 입력됨" : "시뮬레이션 모드";
    if (d) d.textContent = live ? "실제 전송은 서버 연동 후 가능합니다" : "Supabase·알림톡 키를 넣으면 실연동 준비 완료";
  }

  /* ---------------------------------------------------------------- 공개: 서명 */
  function renderSignPage(id) {
    document.getElementById("app").style.display = "none";
    var payload = null;
    var hm = location.hash.match(/#c=(.+)$/);
    if (hm) { try { payload = JSON.parse(unb64(hm[1])); } catch (e) { payload = null; } }
    var c = contractById(id) || null;
    if (!c && payload) {
      c = {
        id: payload.id, tpl: payload.tpl, title: payload.title, amount: payload.amount,
        fields: payload.fields || {}, status: "서명요청", createdAt: payload.createdAt, signatures: []
      };
    }
    var root = document.createElement("div");
    root.className = "pub";
    document.body.insertBefore(root, document.getElementById("printRoot"));

    if (!c) {
      root.innerHTML = pubTop("전자계약") +
        '<div class="done-wrap"><div class="done-card"><div class="done-ico" style="background:var(--soft-red);color:var(--red)">' + ico("lock", "ico-lg") + '</div>' +
        '<h1>계약서를 찾을 수 없습니다</h1><p>링크가 만료되었거나 주소가 잘렸습니다.<br>보낸 담당자에게 서명 링크를 다시 요청해 주세요.</p>' +
        '<div class="done-actions"><a class="btn btn-primary" href="mailto:contact@growthkorea.co.kr">담당자에게 메일</a></div></div></div>' + pubFoot();
      return;
    }
    var tpl = templateById(c.tpl);
    var nameDefault = (c.fields && (c.fields.name || c.fields.clientCeo || c.fields.influencer)) || "";
    var already = (c.signatures || []).filter(function (s) { return s.role === "b"; })[0];

    root.innerHTML = pubTop("전자계약 서명") +
      '<div class="sign-wrap">' +
      '<div>' +
      '<div class="doc-sheet" id="signSheet">' + contractDocHtml(c) + '</div>' +
      '<p style="margin-top:12px;font-size:10.5px;color:#8a8578;line-height:1.7">본 계약은 「전자문서 및 전자거래 기본법」에 따른 전자문서로, 서명 완료 시 자필서명과 같은 효력을 가집니다. 서명 후에는 내용을 수정할 수 없으니 다시 한 번 확인해 주세요.</p>' +
      '</div>' +
      '<aside class="sign-side">' +
      (already ?
        '<div class="card sign-panel"><h3>이미 서명한 계약서입니다</h3>' +
        '<p class="desc">' + esc(already.name) + ' · ' + esc(already.at) + '</p>' +
        '<div style="margin-top:12px;border:1px solid var(--line);border-radius:10px;padding:10px;background:#fff">' +
        (already.data ? '<img src="' + attr(already.data) + '" alt="서명" style="margin:0 auto;max-height:90px">' : '<p style="text-align:center;font-size:12px">전자서명 완료</p>') +
        '</div>' +
        '<button class="btn btn-primary btn-block" style="margin-top:12px" data-act="print-sign">' + ico("print") + ' 서명본 인쇄 / PDF</button></div>'
        :
        '<div class="card sign-panel">' +
        '<h3>서명해 주세요</h3>' +
        '<p class="desc">아래에 이름을 적고 손가락이나 마우스로 서명해 주세요. 서명은 이 계약서에만 사용됩니다.</p>' +
        '<div class="sign-progress"><span class="sp-dot on"></span><span class="sp-dot"></span><span class="sp-dot"></span></div>' +
        '<div class="fld" style="margin-top:12px"><label>이름 <span class="req">*</span></label>' +
        '<input class="inp" id="signName" value="' + attr(nameDefault) + '" placeholder="성명을 입력해 주세요"></div>' +
        '<div class="pad-wrap" id="padWrap"><canvas id="signPad"></canvas>' +
        '<div class="pad-hint"><b>여기에 서명</b><span>손가락 또는 마우스로 그려 주세요</span></div></div>' +
        '<div class="pad-actions"><span class="hint">서명은 이미지로 저장됩니다</span>' +
        '<button class="btn btn-sm btn-ghost" data-act="sign-clear">다시 쓰기</button></div>' +
        '<div class="agree">' +
        '<label class="all"><input type="checkbox" id="agAll"> 계약 내용을 모두 확인했고 이에 동의합니다</label>' +
        '<label><input type="checkbox" class="ag" id="ag1"> 계약서의 내용을 읽고 이해했습니다.</label>' +
        '<label><input type="checkbox" class="ag" id="ag2"> 전자서명이 자필서명과 동일한 효력을 가짐에 동의합니다.</label>' +
        '<label><input type="checkbox" class="ag" id="ag3"> 개인정보(이름·서명)의 수집·이용에 동의합니다.</label>' +
        '</div>' +
        '<button class="btn btn-primary btn-block btn-lg sign-submit" id="signSubmit" data-act="sign-submit" data-id="' + attr(c.id) + '">서명하고 제출</button>' +
        '<p class="sign-note">제출 후에는 수정할 수 없습니다.<br>문의: 053-000-0000</p>' +
        '</div>') +
      '<div class="card sign-panel" style="padding:14px 16px">' +
      '<div style="display:flex;gap:8px;align-items:flex-start"><span class="lib-ico" style="background:var(--soft-green);color:var(--green)">' + ico("lock", "ico-sm") + '</span>' +
      '<div><b style="font-size:11.5px">안전한 서명 링크</b><p style="margin-top:3px;font-size:10.5px;color:var(--mute);line-height:1.6">이 링크는 계약 당사자에게만 발송되었습니다. 서명 결과는 담당자에게 전달되어 문서함에 보관됩니다.</p></div></div>' +
      '</div>' +
      '</aside></div>' + pubFoot();

    if (!already) {
      var fab = document.createElement("button");
      fab.className = "sign-fab";
      fab.setAttribute("data-act", "scroll-sign");
      fab.innerHTML = ico("pen") + " 아래에서 서명하기";
      root.appendChild(fab);
      initSignPad();
    }
  }
  function pubTop(tag) {
    return '<div class="sign-top"><div class="sign-top-in">' +
      '<img src="assets/logo-h-black.png" alt="GROWTH KOREA">' +
      '<span class="badge">' + ico("check", "ico-sm") + ' ' + esc(tag) + '</span>' +
      '<span class="lock">' + ico("lock", "ico-sm") + ' 로그인 없이 서명</span>' +
      '</div></div>';
  }
  function pubFoot() {
    return '<div class="pub-foot"><b>주식회사 그로스코리아</b> · 대표 이창희 · 대구 중구 동성로2길 00 · 053-000-0000 · contact@growthkorea.co.kr<br>' +
      '본 페이지는 계약·안내 문서 열람용으로 발급되었습니다. 링크를 제3자에게 공유하지 마세요.</div>';
  }

  var pad = { ctx: null, drawing: false, strokes: [], cur: null, w: 0, h: 0 };
  function initSignPad() {
    var cv = $("#signPad");
    if (!cv) return;
    var wrap = $("#padWrap");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = cv.getBoundingClientRect();
    var w = Math.max(rect.width, 200), h = Math.max(rect.height, 140);
    cv.width = w * dpr; cv.height = h * dpr;
    var ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#14161c";
    pad.ctx = ctx; pad.w = w; pad.h = h; pad.strokes = []; pad.drawing = false;
    function pos(ev) {
      var r = cv.getBoundingClientRect();
      var p = ev.touches ? ev.touches[0] : ev;
      return { x: (p.clientX - r.left), y: (p.clientY - r.top) };
    }
    function down(ev) {
      ev.preventDefault();
      pad.drawing = true;
      pad.cur = [pos(ev)];
      pad.strokes.push(pad.cur);
      wrap.classList.add("drawn");
    }
    function move(ev) {
      if (!pad.drawing) return;
      ev.preventDefault();
      var pt = pos(ev);
      var last = pad.cur[pad.cur.length - 1];
      pad.cur.push(pt);
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }
    function up() { pad.drawing = false; }
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  function clearPad() {
    if (!pad.ctx) return;
    pad.ctx.clearRect(0, 0, pad.w, pad.h);
    pad.strokes = [];
    $("#padWrap").classList.remove("drawn");
  }
  function padDataUrl() {
    var cv = $("#signPad");
    if (!cv || !pad.strokes.length) return "";
    // 여백을 잘라 서명 이미지로 만듭니다
    var xs = [], ys = [];
    pad.strokes.forEach(function (s) { s.forEach(function (p) { xs.push(p.x); ys.push(p.y); }); });
    var minX = Math.max(0, Math.min.apply(null, xs) - 8);
    var minY = Math.max(0, Math.min.apply(null, ys) - 8);
    var maxX = Math.min(pad.w, Math.max.apply(null, xs) + 8);
    var maxY = Math.min(pad.h, Math.max.apply(null, ys) + 8);
    var w = Math.max(40, maxX - minX), h = Math.max(24, maxY - minY);
    var out = document.createElement("canvas");
    out.width = w * 2; out.height = h * 2;
    var o = out.getContext("2d");
    o.scale(2, 2);
    o.translate(-minX, -minY);
    o.lineWidth = 2.4; o.lineCap = "round"; o.lineJoin = "round"; o.strokeStyle = "#14161c";
    pad.strokes.forEach(function (s) {
      if (s.length < 2) {
        o.beginPath(); o.arc(s[0].x, s[0].y, 1.2, 0, Math.PI * 2); o.fillStyle = "#14161c"; o.fill();
        return;
      }
      o.beginPath();
      o.moveTo(s[0].x, s[0].y);
      for (var i = 1; i < s.length; i++) o.lineTo(s[i].x, s[i].y);
      o.stroke();
    });
    return out.toDataURL("image/png");
  }
  function submitSign(id) {
    var name = ($("#signName") || {}).value || "";
    name = name.trim();
    var ags = [$("#ag1"), $("#ag2"), $("#ag3")];
    if (!name) { toast("이름을 입력해 주세요.", "warn"); $("#signName").focus(); return; }
    if (!pad.strokes.length) { toast("서명을 그려 주세요.", "warn"); return; }
    if (ags.some(function (a) { return a && !a.checked; })) { toast("동의 항목을 모두 체크해 주세요.", "warn"); return; }
    var data = padDataUrl();
    var at = nowStamp();
    var target = contractById(id);
    var hm = location.hash.match(/#c=(.+)$/);
    var payload = null;
    if (hm) { try { payload = JSON.parse(unb64(hm[1])); } catch (e) {} }
    if (!target && payload) {
      target = {
        id: payload.id, tpl: payload.tpl, title: payload.title, amount: payload.amount,
        fields: payload.fields || {}, status: "서명요청", createdAt: payload.createdAt,
        clientId: "", signatures: []
      };
      S.contracts.unshift(target);
    }
    if (target) {
      target.signatures = (target.signatures || []).filter(function (s) { return s.role !== "b"; });
      target.signatures.push({ role: "b", name: name, at: at, data: data });
      target.status = "서명완료";
      target.signedAt = iso();
      var cl = clientById(target.clientId);
      logAct("전자서명", (cl ? cl.name : name) + "님이 ‘" + target.title + "’에 서명했습니다.", target.clientId);
      save();
    }
    var code = b64(JSON.stringify({ id: id, name: name, at: at, contract: target ? target.title : "", data: data }));
    renderSignDone(target || { title: "계약서", fields: {}, signatures: [{ role: "b", name: name, at: at, data: data }] }, name, at, data, code);
  }
  function renderSignDone(c, name, at, data, code) {
    var app = document.getElementById("app");
    app.style.display = "none";
    var root = $(".pub");
    if (!root) {
      root = document.createElement("div");
      root.className = "pub";
      document.body.insertBefore(root, document.getElementById("printRoot"));
    }
    root.innerHTML = pubTop("서명 완료") +
      '<div class="done-wrap"><div class="done-card">' +
      '<div class="done-ico">' + ico("check-circle", "ico-lg") + '</div>' +
      '<h1>서명이 완료되었습니다</h1>' +
      '<p>' + esc(name) + '님, 계약서에 서명해 주셔서 감사합니다.<br>담당자가 확인한 뒤 문서함에 보관됩니다.</p>' +
      '<div class="done-sign"><img src="' + attr(data) + '" alt="서명"><small>' + esc(name) + ' · ' + esc(at) + '</small></div>' +
      '<div class="done-sum">' +
      '<div class="done-row"><span>문서</span><b>' + esc(c.title || "계약서") + '</b></div>' +
      '<div class="done-row"><span>서명자</span><b>' + esc(name) + '</b></div>' +
      '<div class="done-row"><span>서명 시각</span><b>' + esc(at) + '</b></div>' +
      '<div class="done-row"><span>문서 상태</span><b>서명완료</b></div>' +
      '</div>' +
      '<div class="done-actions">' +
      '<button class="btn btn-primary" data-act="print-sign">' + ico("print") + ' 서명본 인쇄 / PDF</button>' +
      '<button class="btn btn-ghost" data-act="download-result" data-code="' + attr(code) + '">' + ico("download") + ' 결과 파일 저장</button>' +
      '</div>' +
      '<div class="code-block"><details><summary>서명 결과 코드 보기 <span>· 다른 기기에서 서명한 경우 담당자에게 전달</span></summary>' +
      '<textarea readonly id="resultCode">' + esc(code) + '</textarea>' +
      '<button class="btn btn-sm btn-ghost" style="margin-top:6px" data-act="copy-result">' + ico("copy", "ico-sm") + ' 코드 복사</button></details></div>' +
      '<p style="margin-top:14px;font-size:10.5px;color:var(--mute);line-height:1.6">이 창을 닫아도 서명본은 인쇄하거나 파일로 저장할 수 있습니다. 문의: 053-000-0000</p>' +
      '</div></div>' + pubFoot();
  }
  function downloadResult(code) {
    var blob = new Blob([JSON.stringify({ type: "gk-ops-signature", code: code }, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "서명결과-" + iso() + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast("서명 결과 파일을 저장했습니다.");
  }
  function applySignatureFile(id, text) {
    var c = contractById(id);
    if (!c) return;
    var raw = text || "";
    try {
      var obj = JSON.parse(raw);
      var code = obj.code || obj;
      var data = JSON.parse(unb64(code));
      c.signatures = (c.signatures || []).filter(function (s) { return s.role !== "b"; });
      c.signatures.push({ role: "b", name: data.name || "서명자", at: data.at || nowStamp(), data: data.data || "" });
      c.status = "서명완료";
      c.signedAt = iso();
      var cl = clientById(c.clientId);
      logAct("전자서명", (cl ? cl.name : (data.name || "서명자")) + "님의 서명 결과를 문서함에 첨부했습니다.", c.clientId);
      save();
      toast("서명 결과를 첨부했습니다.");
      route();
      setTimeout(function () { openContractModal(id); }, 60);
    } catch (e) {
      toast("서명 결과 파일을 읽을 수 없습니다.", "warn");
    }
  }

  /* ---------------------------------------------------------------- 공개: 안내페이지 */
  function renderDocPage(id) {
    document.getElementById("app").style.display = "none";
    var d = docById(id);
    var hm = location.hash.match(/#d=(.+)$/);
    var payload = null;
    if (hm) { try { payload = JSON.parse(unb64(hm[1])); } catch (e) {} }
    if (!d && payload) d = { id: payload.id, tpl: payload.tpl, title: payload.title, fields: payload.fields || {}, views: 0, clicks: 0 };
    var root = document.createElement("div");
    root.className = "pub";
    document.body.insertBefore(root, document.getElementById("printRoot"));
    if (!d) {
      root.innerHTML = pubTop("안내페이지") + '<div class="done-wrap"><div class="done-card"><div class="done-ico" style="background:var(--soft-red);color:var(--red)">' + ico("lock", "ico-lg") + '</div><h1>페이지를 찾을 수 없습니다</h1><p>주소가 만료되었거나 잘렸습니다. 담당자에게 다시 요청해 주세요.</p></div></div>' + pubFoot();
      return;
    }
    var tpl = docTplById(d.tpl) || D.docTemplates[0];
    if (d.id && docById(d.id)) {
      d.views = Number(d.views || 0) + 1;
      if (!d.logs) d.logs = [];
      d.logs.unshift({ at: nowStamp(), event: "view" });
      save();
    }
    root.innerHTML = '<div class="pub-top"><div class="pub-top-in"><img src="assets/logo-h-black.png" alt="GROWTH KOREA"><span class="tag">' + esc(tpl.tag) + ' 안내</span></div></div>' +
      '<div class="pub-wrap"><div class="guide-sheet">' + tpl.build(d.fields || {}) + '</div>' +
      '<p style="margin-top:14px;font-size:10.5px;color:#8a8578;text-align:center;line-height:1.7">이 페이지는 그로스코리아가 발급한 안내 페이지입니다. 문의: 053-000-0000</p></div>' + pubFoot();
    // 클릭 로그
    root.querySelectorAll(".guide-cta a").forEach(function (a) {
      a.addEventListener("click", function () {
        if (d.id && docById(d.id)) {
          d.clicks = Number(d.clicks || 0) + 1;
          if (!d.logs) d.logs = [];
          d.logs.unshift({ at: nowStamp(), event: "click", target: a.getAttribute("href") });
          save();
        }
      });
    });
  }

  /* ---------------------------------------------------------------- 모달/드로어 */
  function openModal(opt) {
    closeOverlay();
    var wrap = document.createElement("div");
    wrap.className = "modal-scrim";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.innerHTML = '<div class="modal' + (opt.wide ? " wide" : "") + (opt.slim ? " slim" : "") + '">' +
      '<div class="modal-head"><div style="min-width:0"><h2>' + esc(opt.title) + '</h2>' +
      (opt.sub ? '<p class="sub">' + esc(opt.sub) + '</p>' : "") + '</div>' +
      '<button class="drawer-close" style="margin-left:auto" data-act="close-modal" aria-label="닫기">' + ico("x") + '</button></div>' +
      '<div class="modal-body">' + opt.body + '</div>' +
      (opt.foot ? '<div class="modal-foot">' + opt.foot + '</div>' : "") +
      '</div>';
    wrap.addEventListener("mousedown", function (e) {
      if (e.target === wrap) closeOverlay();
    });
    $("#overlayRoot").appendChild(wrap);
    document.documentElement.style.overflow = "hidden";
  }
  function openDrawer(opt) {
    closeOverlay();
    var wrap = document.createElement("div");
    wrap.className = "scrim";
    wrap.innerHTML = '<div class="drawer" role="dialog" aria-modal="true">' +
      '<div class="drawer-head">' + opt.head + '</div>' +
      '<div class="drawer-body">' + opt.body + '</div>' +
      (opt.foot ? '<div class="drawer-foot">' + opt.foot + '</div>' : "") + '</div>';
    wrap.addEventListener("mousedown", function (e) { if (e.target === wrap) closeOverlay(); });
    $("#overlayRoot").appendChild(wrap);
    document.documentElement.style.overflow = "hidden";
  }
  function closeOverlay() {
    $("#overlayRoot").innerHTML = "";
    document.documentElement.style.overflow = "";
  }
  function closeIfOverlay() {
    if ($("#overlayRoot").children.length) { closeOverlay(); return true; }
    return false;
  }

  /* ---------------------------------------------------------------- 인쇄 */
  function printContract(id) {
    var c = contractById(id);
    if (!c) return;
    $("#printRoot").innerHTML = '<div class="print-head"><img src="assets/logo-h-black.png" alt="GROWTH KOREA"><span>E-CONTRACT · GROWTH KOREA OPS</span></div>' +
      contractFullHtml(c);
    document.title = c.title;
    setTimeout(function () { window.print(); }, 80);
  }

  /* ---------------------------------------------------------------- 이벤트 */
  function bindApp() {
    document.addEventListener("click", onClick);
    document.addEventListener("change", onChange);
    document.addEventListener("input", onInput);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (!closeIfOverlay()) document.body.classList.remove("nav-open"); }
      if (e.key === "/" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
        e.preventDefault();
        var s = $("#globalSearch");
        if (s) s.focus();
      }
    });
    $("#menuBtn").addEventListener("click", function () { document.body.classList.toggle("nav-open"); });
    if ($("#navScrim")) $("#navScrim").addEventListener("click", function () { document.body.classList.remove("nav-open"); });
    $("#notiBtn").addEventListener("click", toggleNotifications);
    $("#printPageBtn").addEventListener("click", function () {
      var openId = $("#overlayRoot").querySelector("[data-act='print-contract']");
      if (openId) openId.click();
      else toast("계약서를 먼저 열어 주세요. 계약서 화면에서 인쇄할 수 있습니다.", "warn");
    });
    $("#globalSearch").addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        ui.crmQuery = this.value.trim();
        ui.crmStatus = "전체";
        if (currentRoute() === "crm") route(); else location.hash = "#/crm";
        toast("’" + ui.crmQuery + "’ 검색 결과입니다.");
      }
    });
    document.addEventListener("click", function (e) {
      var pop = $("#notiPop");
      if (pop && !pop.contains(e.target) && !e.target.closest("#notiBtn")) pop.remove();
    });
    window.addEventListener("storage", function (e) {
      if (e.key !== LS_KEY) return;
      S = load();
      applyCompany();
      paintCounts();
      route();
    });
  }

  function onClick(e) {
    var t = e.target.closest("[data-act]");
    if (!t) return;
    var act = t.getAttribute("data-act");
    var id = t.getAttribute("data-id");
    var clientId = t.getAttribute("data-client");

    // 셀렉트/인풋 자체 클릭은 change 핸들러가 처리
    if (act === "set-status" || act === "msg-client" || act === "msg-doc" || act === "wiz-client") return;

    switch (act) {
      case "close-modal": ui.wizard = null; closeOverlay(); break;
      case "close-drawer": ui.drawer = null; closeOverlay(); break;
      case "go":
        closeOverlay();
        location.hash = "#/" + t.getAttribute("data-route");
        break;
      case "new-contract":
        e.preventDefault();
        openWizard({ tpl: t.getAttribute("data-tpl") || undefined, clientId: clientId || undefined });
        break;
      case "wiz-tpl":
        ui.wizard.tpl = t.getAttribute("data-tpl");
        ui.wizard.step = 2;
        var tpl = templateById(ui.wizard.tpl);
        tpl.fields.forEach(function (f) { if (ui.wizard.fields[f.key] == null) ui.wizard.fields[f.key] = f.def != null ? f.def : ""; });
        if (ui.wizard.clientId) prefillFromClient(ui.wizard, ui.wizard.clientId);
        renderWizard();
        break;
      case "wiz-back":
        ui.wizard.step = Math.max(1, ui.wizard.step - 1);
        renderWizard();
        break;
      case "wiz-next":
        if (!collectWizardFields()) return;
        ui.wizard.step = 3;
        renderWizard();
        break;
      case "wiz-save":
      case "wiz-save-send":
        if (!collectWizardFields(true)) return;
        saveContract(act === "wiz-save-send");
        break;
      case "open-contract": openContractModal(id); break;
      case "contract-print": printContract(id); break;
      case "copy-sign": {
        var c = contractById(id);
        if (c) {
          if (c.status !== "서명완료") { c.status = "서명요청"; c.sentAt = c.sentAt || iso(); save(); }
          copyText(signLink(c), "서명 링크를 복사했습니다. 상대방에게 보내면 로그인 없이 서명합니다.");
        }
        break;
      }
      case "contract-edit": {
        var cc = contractById(id);
        if (cc) openWizard({ editId: cc.id });
        break;
      }
      case "contract-delete": {
        var del = contractById(id);
        if (!del) break;
        if (window.confirm("‘" + del.title + "’ 계약서를 삭제할까요?\n삭제하면 되돌릴 수 없습니다.")) {
          S.contracts = S.contracts.filter(function (x) { return x.id !== id; });
          save(); closeOverlay(); route(); toast("계약서를 삭제했습니다.");
        }
        break;
      }
      case "contract-sign-file": {
        var inp = document.createElement("input");
        inp.type = "file";
        inp.accept = ".json,application/json";
        inp.onchange = function () {
          var f = inp.files[0];
          if (!f) return;
          var reader = new FileReader();
          reader.onload = function () { applySignatureFile(id, String(reader.result)); };
          reader.readAsText(f);
        };
        inp.click();
        break;
      }
      case "contract-body-edit": {
        var sheet = $(".modal-body .doc-sheet");
        if (!sheet) break;
        sheet.setAttribute("contenteditable", "true");
        sheet.focus();
        t.setAttribute("data-act", "contract-body-save");
        t.innerHTML = ico("check") + " 본문 저장";
        toast("본문을 직접 고친 뒤 ‘본문 저장’을 눌러 주세요.");
        break;
      }
      case "contract-body-save": {
        var sheet2 = $(".modal-body .doc-sheet");
        var cc2 = contractById(id);
        if (!sheet2 || !cc2) break;
        cc2.body = sheet2.innerHTML;
        save();
        toast("계약서 본문을 저장했습니다.");
        openContractModal(id);
        break;
      }
      case "print-contract": printContract(id); break;
      case "copy-result": {
        var ta = $("#resultCode");
        if (ta) copyText(ta.value, "서명 결과 코드를 복사했습니다.");
        break;
      }
      case "download-result": downloadResult(t.getAttribute("data-code")); break;
      case "open-client": closeOverlay(); openClientDrawer(id, "docs"); break;
      case "open-doc": openDocModal(id); break;
      case "doc-open-tab": window.open(docLink(docById(id), true), "_blank"); break;
      case "doc-copy": copyText(docLink(docById(id), true), "안내페이지 링크를 복사했습니다."); break;
      case "crm-open": openClientDrawer(id); break;
      case "crm-view": ui.crmView = t.getAttribute("data-view"); route(); break;
      case "crm-filter": ui.crmStatus = t.getAttribute("data-status"); route(); break;
      case "ct-filter": ui.ctStatus = t.getAttribute("data-status"); route(); break;
      case "drawer-tab": ui.drawerTab = t.getAttribute("data-tab"); openClientDrawer(ui.drawer, ui.drawerTab); break;
      case "memo-save": {
        var cl = clientById(id);
        var box = $("#memoInput");
        var val = box ? box.value.trim() : "";
        if (!cl || !val) { toast("메모 내용을 입력해 주세요.", "warn"); break; }
        cl.notes = cl.notes || [];
        cl.notes.unshift({ at: nowStamp(), text: val });
        cl.lastContact = iso();
        logAct("CRM", cl.name + " 상담 메모: " + val.slice(0, 40), cl.id);
        save(); toast("메모를 저장했습니다."); openClientDrawer(cl.id, "overview");
        break;
      }
      case "compose-msg": {
        ui.msgClient = clientId || "";
        ui.msgTpl = "mt-report";
        ui.msgVars = null;
        ui.msgText = "";
        closeOverlay();
        var tpl2 = currentMsgTpl();
        ui.msgVars = initMsgVars(tpl2, ui.msgClient);
        ui.msgText = tpl2.text;
        if (location.hash !== "#/messages") location.hash = "#/messages"; else route();
        break;
      }
      case "msg-tpl": {
        ui.msgTpl = id;
        var t3 = currentMsgTpl();
        ui.msgVars = initMsgVars(t3, ui.msgClient);
        ui.msgText = t3.text;
        route();
        break;
      }
      case "msg-reset": {
        var t4 = currentMsgTpl();
        ui.msgText = t4.text;
        route();
        toast("원래 문구로 되돌렸습니다.");
        break;
      }
      case "msg-send": sendMessage(); break;
      case "msg-preview-doc": {
        var dt = docTplById(currentMsgTpl().docId);
        var vars = {};
        $$("[data-var]").forEach(function (inp) { vars[inp.getAttribute("data-var")] = inp.value; });
        var fields = docFieldsForMsg(currentMsgTpl(), vars);
        var temp = { id: "", tpl: dt.id, title: dt.name, fields: fields, views: 0, clicks: 0 };
        openModal({
          title: dt.name, sub: "안내페이지 미리보기 · 저장 전", wide: true,
          body: '<div class="guide-sheet">' + dt.build(fields) + '</div>',
          foot: '<span class="hint">저장하면 고유 주소가 생기고, 열람·클릭이 기록됩니다.</span><span class="grow"></span>' +
            '<button class="btn btn-primary" data-act="close-modal">확인</button>'
        });
        break;
      }
      case "log-sim": {
        var d = S.docs[0];
        if (!d) { toast("먼저 알림톡을 발송해 주세요.", "warn"); break; }
        d.views = (d.views || 0) + 1 + Math.floor(Math.random() * 2);
        d.clicks = Math.min(d.views, (d.clicks || 0) + 1);
        save(); toast("열람 " + d.views + "회 · 클릭 " + d.clicks + "회로 기록했습니다. (시뮬레이션)"); route();
        break;
      }
      case "view-logs": location.hash = "#/messages"; toast("최근 발송 목록 맨 아래에서 확인할 수 있습니다."); break;
      case "save-settings": saveSettings(); break;
      case "save-company": {
        S.settings.company = {
          name: ($("#coName") || {}).value || "",
          ceo: ($("#coCeo") || {}).value || "",
          bizNo: ($("#coBiz") || {}).value || "",
          addr: ($("#coAddr") || {}).value || "",
          tel: ($("#coTel") || {}).value || "",
          email: ($("#coEmail") || {}).value || ""
        };
        applyCompany();
        save();
        toast("회사 정보를 저장했습니다. 새 계약서부터 반영됩니다.");
        break;
      }
      case "test-supabase": testSupabase(); break;
      case "test-alimtalk": {
        if (isLiveMsg()) toast("설정이 입력되어 있습니다. 실제 전송은 서버 연동 후 가능합니다.");
        else toast("API 키가 없어 시뮬레이션 모드입니다.");
        break;
      }
      case "sql-copy": copyText(D.sql, "Supabase SQL을 복사했습니다."); break;
      case "data-export": exportData(); break;
      case "data-reset": {
        if (window.confirm("모든 계약서·거래처·문서를 지우고 시연 데이터로 되돌립니다.\n계속할까요?")) {
          S = newState(); save(); closeOverlay(); route(); toast("시연 데이터로 초기화했습니다.");
        }
        break;
      }
      case "copy": copyText(t.getAttribute("data-text") || ""); break;
      case "new-client": openNewClient(); break;
      case "save-client": saveNewClient(); break;
      default: break;
    }
  }

  function onChange(e) {
    var t = e.target;
    if (t.matches("[data-field]") && ui.wizard) {
      ui.wizard.fields[t.getAttribute("data-field")] = t.value;
      if (ui.wizard.step === 3) return;
    }
    if (t.matches("[data-check]") && ui.wizard) {
      var key = t.getAttribute("data-check");
      var list = Array.isArray(ui.wizard.fields[key]) ? ui.wizard.fields[key].slice() : [];
      if (t.checked) { if (list.indexOf(t.value) < 0) list.push(t.value); }
      else list = list.filter(function (x) { return x !== t.value; });
      ui.wizard.fields[key] = list;
    }
    if (t.id === "wizClient" || t.getAttribute("data-act") === "wiz-client") {
      ui.wizard.clientId = t.value;
      prefillFromClient(ui.wizard, t.value);
      renderWizard();
      return;
    }
    if (t.getAttribute("data-act") === "msg-client") {
      ui.msgClient = t.value;
      ui.msgVars = initMsgVars(currentMsgTpl(), ui.msgClient);
      route();
      return;
    }
    if (t.getAttribute("data-act") === "msg-doc") {
      // 연결 문서를 바꾸면 변수 기본값도 그 문서 기준으로 다시 채웁니다
      var tpl = currentMsgTpl();
      var copy = Object.assign({}, tpl, { docId: t.value });
      ui.msgVars = initMsgVars(copy, ui.msgClient);
      // 템플릿 자체는 유지하고 문서만 임시로 바꾸기 위해 세션 값 사용
      ui.msgDocOverride = t.value;
      route();
      return;
    }
    if (t.getAttribute("data-act") === "set-status") {
      var c = clientById(t.getAttribute("data-id"));
      if (c) {
        var before = c.status;
        c.status = t.value;
        logAct("CRM", c.name + " 파이프라인 " + before + " → " + t.value, c.id);
        save(); toast(c.name + " 상태를 ‘" + t.value + "(으)로 바꿨습니다.");
        openClientDrawer(c.id, ui.drawerTab);
      }
      return;
    }
    if (t.id === "agAll") {
      $$(".ag").forEach(function (x) { x.checked = t.checked; });
    }
    if (t.id === "importFile") {
      var f = t.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var obj = JSON.parse(String(reader.result));
          if (!obj.clients || !obj.contracts) throw new Error("형식");
          if (!window.confirm("현재 데이터를 가져온 파일로 바꿉니다. 계속할까요?")) return;
          obj.version = 1;
          obj.clients.forEach(function (c) { c.notes = c.notes || []; });
          obj.contracts.forEach(function (c) { c.signatures = c.signatures || []; });
          S = obj; save(); route(); toast("데이터를 가져왔습니다.");
        } catch (err) { toast("이 앱에서 내보낸 JSON 파일이 아닙니다.", "warn"); }
      };
      reader.readAsText(f);
    }
  }

  function onInput(e) {
    var t = e.target;
    if (t.id === "ctSearch") {
      ui.ctQuery = t.value;
      var host = $("#view");
      // 목록만 다시 그리지 않고 필터 적용(포커스 유지 위해 카드 영역만 교체)
      var cards = host.querySelector(".card");
      if (cards) {
        var list = S.contracts.filter(function (c) {
          if (ui.ctStatus !== "전체" && c.status !== ui.ctStatus) return false;
          var cl = clientById(c.clientId) || {};
          return (c.title + " " + (cl.name || "")).toLowerCase().indexOf(ui.ctQuery.toLowerCase()) >= 0;
        });
        cards.innerHTML = list.length ? '<div class="ct-list" style="padding:10px">' + list.map(ctCard).join("") + '</div>' :
          '<div class="ct-empty">' + ico("doc") + '<b>검색 결과가 없습니다</b><p>다른 이름으로 찾아보세요.</p></div>';
      }
    }
    if (t.id === "crmSearch") {
      ui.crmQuery = t.value;
      var list = S.clients.filter(function (c) {
        if (ui.crmStatus !== "전체" && c.status !== ui.crmStatus) return false;
        return (c.name + " " + c.brand + " " + (c.keywords || []).join(" ") + " " + (c.owner || "")).toLowerCase().indexOf(ui.crmQuery.toLowerCase()) >= 0;
      });
      if (ui.crmView === "list") {
        var rows = $("#crmRows"), cards = $("#crmCards");
        if (rows) rows.innerHTML = crmRows(list) || '<tr><td colspan="8" style="text-align:center;color:var(--mute);padding:26px 0">검색 결과가 없습니다.</td></tr>';
        if (cards) cards.innerHTML = crmCards(list) || '<div class="empty-box"><b>검색 결과가 없습니다</b><p>다른 검색어로 찾아보세요.</p></div>';
      } else {
        var b = $("#crmBoard");
        if (b) b.outerHTML = crmBoard(list, true);
      }
    }
    if (t.id === "msgText") {
      ui.msgText = t.value;
      var kb = $("#kbText");
      var vars = {};
      $$("[data-var]").forEach(function (inp) { vars[inp.getAttribute("data-var")] = inp.value; });
      if (kb) kb.textContent = renderVars(t.value, vars);
      var cnt = $("#msgCount");
      if (cnt) {
        cnt.textContent = t.value.length + " / 1000";
        cnt.classList.toggle("over", t.value.length > 1000);
      }
    }
    if (t.matches("[data-var]")) {
      var vars2 = {};
      $$("[data-var]").forEach(function (inp) { vars2[inp.getAttribute("data-var")] = inp.value; });
      ui.msgVars = vars2;
      var kb2 = $("#kbText");
      var ta = $("#msgText");
      if (kb2) kb2.textContent = renderVars(ta ? ta.value : ui.msgText, vars2);
    }
  }

  function collectWizardFields(final) {
    var w = ui.wizard;
    if (!w || !w.tpl) return false;
    var tpl = templateById(w.tpl);
    $$("[data-field]").forEach(function (inp) { w.fields[inp.getAttribute("data-field")] = inp.value; });
    $$("[data-check]:checked").forEach(function (inp) {
      var k = inp.getAttribute("data-check");
      var list = Array.isArray(w.fields[k]) ? w.fields[k] : [];
      if (list.indexOf(inp.value) < 0) list.push(inp.value);
      w.fields[k] = list;
    });
    var missing = tpl.fields.filter(function (f) {
      return f.req && (!w.fields[f.key] || (Array.isArray(w.fields[f.key]) && !w.fields[f.key].length));
    });
    if (missing.length) {
      toast("필수 항목을 입력해 주세요: " + missing.map(function (m) { return m.label; }).join(", "), "warn");
      return false;
    }
    return true;
  }
  function saveContract(send) {
    var w = ui.wizard;
    if (!w) return;
    var tpl = templateById(w.tpl);
    var existing = w.editId ? contractById(w.editId) : null;
    var title = (w.fields.clientName || w.fields.store || w.fields.brand || w.fields.name || "신규") + " " + tpl.short;
    if (tpl.id === "ct-marketing") title = (w.fields.clientName || "거래처") + " 마케팅 대행 위탁 계약서";
    if (tpl.id === "ct-blog-consent") title = (w.fields.store || "매장") + " 체험단 동의서 · " + (w.fields.name || "");
    if (tpl.id === "ct-reels") title = (w.fields.brand || "브랜드") + " 릴스 제작 동의서 · " + (w.fields.influencer || "");
    if (tpl.id === "ct-freelance") title = "에디터 업무 위촉 계약서 · " + (w.fields.name || "");
    var amount = Number(String(w.fields.fee || w.fields.penalty || 0).replace(/[^0-9]/g, "")) || 0;

    if (existing) {
      existing.title = title;
      existing.clientId = w.clientId || existing.clientId;
      existing.fields = JSON.parse(JSON.stringify(w.fields));
      existing.amount = amount;
      existing.body = null;
      logAct("계약", existing.title + " 수정", existing.clientId);
      save(); closeOverlay();
      if (location.hash !== "#/contracts") location.hash = "#/contracts"; else route();
      setTimeout(function () { openContractModal(existing.id); toast("계약서를 수정했습니다."); }, 100);
      return;
    }

    var c = {
      id: uid("ctn"), tpl: tpl.id, clientId: w.clientId || "",
      title: title,
      status: send ? "서명요청" : "작성중",
      amount: amount,
      createdAt: iso(), sentAt: send ? iso() : "", signedAt: "",
      fields: JSON.parse(JSON.stringify(w.fields)), signatures: []
    };
    var cl = clientById(c.clientId);
    S.contracts.unshift(c);
    if (cl && send) { cl.status = cl.status === "상담중" ? "계약진행" : cl.status; }
    logAct("계약", c.title + (send ? " 서명 요청 발송" : " 작성"), c.clientId);
    save();
    closeOverlay();
    if (location.hash !== "#/contracts") location.hash = "#/contracts"; else route();
    setTimeout(function () {
      openContractModal(c.id);
      if (send) {
        copyText(signLink(c), "계약서를 저장하고 서명 링크를 복사했습니다. 상대방에게 보내면 됩니다.");
      } else {
        toast("계약서를 저장했습니다.");
      }
    }, 120);
  }

  function openNewClient() {
    openModal({
      title: "연락처 추가", sub: "매장·블로거·프리랜서 모두 등록할 수 있습니다.", slim: false,
      body: '<div class="form-grid">' +
        '<div class="fld"><label>이름 <span class="req">*</span></label><input class="inp" id="ncName" placeholder="와그자그 교동점"></div>' +
        '<div class="fld"><label>구분</label><select class="sel" id="ncType"><option>매장</option><option>브랜드</option><option>블로거</option><option>프리랜서</option></select></div>' +
        '<div class="fld"><label>업종</label><input class="inp" id="ncCat" placeholder="술집·음식점"></div>' +
        '<div class="fld"><label>지역</label><input class="inp" id="ncRegion" placeholder="대구 중구"></div>' +
        '<div class="fld"><label>대표</label><input class="inp" id="ncOwner" placeholder="홍길동"></div>' +
        '<div class="fld"><label>연락처</label><input class="inp" id="ncPhone" placeholder="010-****-0000"></div>' +
        '<div class="fld"><label>파이프라인</label><select class="sel" id="ncStatus"><option>상담중</option><option>계약진행</option><option>운영중</option><option>재계약예정</option></select></div>' +
        '<div class="fld"><label>월 관리료</label><input class="inp" id="ncFee" type="number" placeholder="1500000"></div>' +
        '</div>',
      foot: '<span class="hint">저장하면 CRM 목록에 바로 나타납니다.</span><span class="grow"></span>' +
        '<button class="btn btn-ghost" data-act="close-modal">취소</button>' +
        '<button class="btn btn-primary" data-act="save-client">저장</button>'
    });
  }
  function saveNewClient() {
    var name = ($("#ncName") || {}).value;
    if (!name || !name.trim()) { toast("이름을 입력해 주세요.", "warn"); return; }
    var c = {
      id: uid("cl"), name: name.trim(), brand: name.trim(), branch: "",
      type: $("#ncType").value, category: ($("#ncCat").value || "-").trim(),
      region: ($("#ncRegion").value || "-").trim(), status: $("#ncStatus").value,
      fee: Number($("#ncFee").value || 0), start: "", end: "",
      manager: "유영", owner: ($("#ncOwner").value || "").trim(), phone: ($("#ncPhone").value || "").trim(),
      email: "", campaign: "", channels: [], keywords: [], lastContact: iso(), notes: []
    };
    S.clients.push(c);
    logAct("CRM", c.name + " 연락처 추가", c.id);
    save(); closeOverlay(); route(); toast(c.name + "을(를) CRM에 추가했습니다.");
  }

  function testSupabase() {
    var url = ($("#sbUrl") || {}).value || "";
    var key = ($("#sbKey") || {}).value || "";
    var box = $("#sbStatus");
    if (!url || !key) { if (box) { box.className = "status-line warn"; box.innerHTML = '<span class="dot"></span>Project URL과 anon key를 먼저 입력해 주세요.'; } return; }
    if (box) { box.className = "status-line"; box.innerHTML = '<span class="dot"></span>연결 확인 중…'; }
    fetch(url.replace(/\/$/, "") + "/rest/v1/ops_clients?select=id&limit=1", {
      headers: { apikey: key, Authorization: "Bearer " + key }
    }).then(function (r) {
      if (box) {
        box.className = "status-line " + (r.ok ? "ok" : "err");
        box.innerHTML = '<span class="dot"></span>' + (r.ok ? "<b>연결되었습니다.</b> 테이블 응답을 확인했습니다." : "응답 " + r.status + " · SQL로 테이블을 먼저 만들어 주세요.");
      }
    }).catch(function () {
      if (box) { box.className = "status-line err"; box.innerHTML = '<span class="dot"></span>연결할 수 없습니다. URL과 네트워크를 확인해 주세요.'; }
    });
  }
  function exportData() {
    var data = JSON.stringify(S, null, 2);
    var blob = new Blob([data], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "그로스코리아-ops-backup-" + iso() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    toast("백업 파일을 내려받았습니다.");
  }

  /* ---------------------------------------------------------------- 알림 */
  function toggleNotifications() {
    var ex = $("#notiPop");
    if (ex) { ex.remove(); return; }
    var btn = $("#notiBtn");
    var r = btn.getBoundingClientRect();
    var pending = S.contracts.filter(function (c) { return c.status === "서명요청"; });
    var pop = document.createElement("div");
    pop.className = "pop"; pop.id = "notiPop";
    pop.style.top = (r.bottom + 8) + "px";
    pop.style.left = Math.max(12, r.right - 320) + "px";
    pop.innerHTML = '<div class="pop-head">알림<span>' + pending.length + '건 대기</span></div>' +
      (pending.length ? pending.map(function (c) {
        return '<button class="pop-item" data-act="open-contract" data-id="' + attr(c.id) + '"><b>' + esc(c.title) + '</b>' +
          '<span>서명 요청 · ' + (daysSince(c.sentAt || c.createdAt) || 0) + '일 경과</span></button>';
      }).join("") : '<div class="pop-item" style="cursor:default"><b>대기 중인 서명이 없습니다</b><span>새 계약서를 만들어 보세요.</span></div>') +
      '<button class="pop-item" data-act="go" data-route="contracts"><b>계약 전체 보기</b><span>목록에서 링크를 복사할 수 있습니다.</span></button>';
    document.body.appendChild(pop);
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    applyCompany();
    var q = new URLSearchParams(location.search);
    if (q.get("sign")) { renderSignPage(q.get("sign")); return; }
    if (q.get("doc")) { renderDocPage(q.get("doc")); return; }
    startApp();
  }
  boot();

  // 공개 페이지에서 쓰는 액션 (앱 셸이 숨어 있어도 동작)
  if (!document.__gkBound) {
    document.__gkBound = true;
    document.addEventListener("change", function (e) {
      if (e.target && e.target.id === "agAll") {
        $$(".ag").forEach(function (x) { x.checked = e.target.checked; });
      }
    });
    document.addEventListener("click", function (e) {
      var t = e.target.closest("[data-act]");
      if (!t) return;
      var act = t.getAttribute("data-act");
      if (["sign-submit", "sign-clear", "print-sign", "copy-result", "download-result", "scroll-sign"].indexOf(act) < 0) return;
      if (act === "sign-submit") submitSign(t.getAttribute("data-id"));
      if (act === "sign-clear") clearPad();
      if (act === "scroll-sign") {
        var panel = $(".sign-panel");
        if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (act === "print-sign") {
        var cid = new URLSearchParams(location.search).get("sign");
        var c = contractById(cid);
        $("#printRoot").innerHTML = '<div class="print-head"><img src="assets/logo-h-black.png" alt="GROWTH KOREA"><span>E-CONTRACT · SIGNED</span></div>' + (c ? contractFullHtml(c) : "");
        setTimeout(function () { window.print(); }, 80);
      }
      if (act === "copy-result") { var ta = $("#resultCode"); if (ta) copyText(ta.value, "서명 결과 코드를 복사했습니다."); }
      if (act === "download-result") downloadResult(t.getAttribute("data-code"));
    });
  }
})();
