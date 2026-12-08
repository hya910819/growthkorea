/* =========================================================================
   GROWTH KOREA OPS — 서식 · 시연 데이터
   - 전자계약 서식 4종 (실제 그로스코리아 업무 기준)
   - 안내페이지 6종 · 카카오 알림톡 템플릿 6종
   - 관리 매장·블로거·프리랜서 시연 데이터 (2026-12 기준)
   * 매장명·캠페인은 실제 관리 목록, 사업자번호·연락처·금액은 시연용 예시입니다.
   ========================================================================= */
(function () {
  "use strict";

  var BLANK = '<span class="blank">　　　　</span>';

  function v(vals, key, fallback) {
    var raw = vals && vals[key] != null ? String(vals[key]).trim() : "";
    if (!raw) return fallback || BLANK;
    return raw
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/\n/g, "<br>");
  }
  function won(n) {
    var num = Number(String(n == null ? "" : n).replace(/[^0-9.-]/g, ""));
    if (!num || isNaN(num)) return BLANK;
    return num.toLocaleString("ko-KR") + "원";
  }
  function dateKo(s) {
    if (!s) return BLANK;
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return v({ k: s }, "k");
    return m[1] + ". " + Number(m[2]) + ". " + Number(m[3]) + ".";
  }

  /* ---------------------------------------------------------------- 공통 */
  var COMPANY = {
    name: "주식회사 그로스코리아",
    ceo: "이창희",
    bizNo: "000-00-00000",
    addr: "대구광역시 중구 동성로2길 00, 3층",
    tel: "053-000-0000",
    email: "contact@growthkorea.co.kr"
  };

  function partiesRow(label, name, extra) {
    return '<tr><th>' + label + '</th><td><b>' + name + '</b>' +
      (extra ? '<br><span class="p-extra">' + extra + '</span>' : "") + "</td></tr>";
  }

  /* ---------------------------------------------------------------- 서식 1 */
  var blogConsent = {
    id: "ct-blog-consent",
    name: "블로그 체험단 포스팅·초상권·위약금 동의서",
    short: "체험단 동의서",
    tag: "체험단",
    icon: "pen",
    desc: "선정된 블로거에게 방문 전 보내는 표준 동의서. 포스팅 조건·2차 활용·위약금을 한 장으로 정리합니다.",
    partyA: "회사(갑) · 그로스코리아",
    partyB: "체험단(을)",
    fields: [
      { key: "store", label: "매장명", ph: "와그자그 교동점", def: "", req: true },
      { key: "campaign", label: "캠페인명", ph: "와그자그 교동점 12월 블로그 체험단", def: "", req: true, full: true },
      { key: "name", label: "체험단 이름", ph: "김혜수", def: "", req: true },
      { key: "phone", label: "연락처", ph: "010-0000-0000", def: "", req: true },
      { key: "blog", label: "블로그 주소", ph: "blog.naver.com/example", def: "", full: true },
      { key: "visitDate", label: "방문일", type: "date", def: "", req: true },
      { key: "dueDate", label: "포스팅 마감일", type: "date", def: "", req: true, hint: "방문일 + 7일" },
      { key: "keywords", label: "필수 키워드", ph: "대구 교동 술집, 동성로 술집, 교동 회식", def: "", req: true, full: true },
      { key: "offer", label: "제공 내역", ph: "2인 식사 + 주류 1병 (약 12만 원 상당)", def: "", req: true, full: true },
      { key: "penalty", label: "위약금 기준액(원)", type: "number", ph: "120000", def: "120000", req: true },
      { key: "manager", label: "담당자", ph: "유영", def: "유영" }
    ],
    title: function (d) {
      return v(d, "store", "매장") + " 블로그 체험단<br>포스팅·초상권·위약금 동의서";
    },
    body: function (d) {
      var pen = won(d.penalty);
      return (
        '<p class="doc-lead">본 동의서는 ' + COMPANY.name + '(이하 "회사")가 운영하는 블로그 체험단 캠페인에 참여하는 자(이하 "체험단")가 게시물 작성, 콘텐츠 2차 활용 및 위약금에 관하여 합의한 내용을 확인하는 문서입니다. 체험단은 방문 전 본 동의서를 읽고 서명합니다.</p>' +
        '<table class="doc-parties">' +
        partiesRow("캠페인", v(d, "campaign"), "체험 제공: " + v(d, "offer")) +
        partiesRow("매장", v(d, "store")) +
        partiesRow("체험단", v(d, "name"), "연락처 " + v(d, "phone") + (d.blog ? " · " + v(d, "blog") : "")) +
        partiesRow("방문 일정", dateKo(d.visitDate) + " 방문 · " + dateKo(d.dueDate) + "까지 포스팅") +
        partiesRow("필수 키워드", v(d, "keywords")) +
        '</table>' +

        '<section class="doc-art"><h2>제1조 (목적)</h2>' +
        '<p>본 동의서는 체험단이 제공받은 체험(이하 "체험")에 대한 후기를 블로그에 게시하고, 회사가 그 결과물을 홍보에 활용하는 과정에서 필요한 작성 기준·권리·의무를 정하는 것을 목적으로 합니다.</p></section>' +

        '<section class="doc-art"><h2>제2조 (포스팅 작성 의무)</h2>' +
        '<ol>' +
        '<li>체험단은 방문일로부터 <b>7일 이내</b>에 본인 블로그에 후기 1건을 게시합니다. (마감: ' + dateKo(d.dueDate) + ')</li>' +
        '<li>본문은 공백 제외 <b>1,000자 이상</b>, 사진은 <b>10장 이상</b>(매장 외관·내부·음식이 각 1장 이상 포함)을 권장 기준으로 작성합니다.</li>' +
        '<li>필수 키워드(<b>' + v(d, "keywords") + '</b>)를 본문에 자연스럽게 포함합니다. 어색한 반복, 목록형 나열, 숨김 텍스트는 인정되지 않습니다.</li>' +
        '<li>공정거래위원회 「추천·보증 등에 관한 표시·광고 심사지침」에 따라 본문 상단 또는 하단에 <b>대가성 문구</b>(예: "본 포스팅은 업체로부터 제품·서비스를 제공받아 작성하였습니다")를 표기합니다.</li>' +
        '<li>매장 영업시간·위치·메뉴 가격은 방문 당시 확인한 내용으로 정확히 기재하며, 실제와 다른 정보로 인한 민원은 체험단이 책임집니다.</li>' +
        '<li>게시 후 <b>6개월간</b> 글을 삭제·비공개·수정하여 키워드나 대가성 문구를 빼는 행위를 하지 않습니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제3조 (검수 및 수정 요청)</h2>' +
        '<ol>' +
        '<li>회사는 게시물을 확인한 뒤 <b>3영업일 이내</b>에 수정을 요청할 수 있습니다.</li>' +
        '<li>수정 요청은 원칙적으로 <b>2회</b>까지이며, 체험단은 요청받은 날로부터 3영업일 내에 반영합니다.</li>' +
        '<li>키워드 누락, 대가성 문구 누락, 사진 기준 미달은 수정 요청 사유에 해당합니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제4조 (콘텐츠 2차 활용 및 초상권)</h2>' +
        '<ol>' +
        '<li>체험단은 게시물과 그에 포함된 사진·영상의 <b>2차 활용권</b>을 회사에 부여합니다. 회사는 이를 회사 블로그·SNS·네이버 플레이스·광고 소재 등에 사용할 수 있습니다.</li>' +
        '<li>2차 활용 기간은 <b>2년</b>, 지역 제한은 없으며 별도 사용료는 발생하지 않습니다.</li>' +
        '<li>회사는 사진을 자르거나 보정할 수 있으나, 체험단의 명예를 훼손하는 방식으로 사용하지 않습니다.</li>' +
        '<li>체험단은 자신이 촬영한 사진의 저작자로서, 회사는 2차 활용 시 출처를 표기할 수 있습니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제5조 (개인정보 수집·이용 동의)</h2>' +
        '<table class="doc-table"><tr><th>수집 항목</th><th>이용 목적</th><th>보유 기간</th></tr>' +
        '<tr><td>이름, 연락처, 블로그 주소</td><td>체험단 선정 안내, 방문 일정 조율, 포스팅 검수</td><td>캠페인 종료 후 1년</td></tr></table>' +
        '<p>체험단은 위 개인정보 수집·이용에 동의하며, 동의를 거부할 권리가 있으나 이 경우 캠페인 참여가 제한될 수 있음을 확인합니다.</p></section>' +

        '<section class="doc-art"><h2>제6조 (위약금 및 손해배상)</h2>' +
        '<table class="doc-table"><tr><th>사유</th><th>금액</th></tr>' +
        '<tr><td>방문 예약 후 연락 없이 불참(노쇼) 또는 포스팅 미게시</td><td>' + pen + '</td></tr>' +
        '<tr><td>필수 키워드·대가성 문구 누락 후 수정 요청 미반영</td><td>1회당 30,000원</td></tr>' +
        '<tr><td>게시 후 6개월 내 삭제·비공개</td><td>제공 내역 가액의 2배</td></tr>' +
        '<tr><td>허위 사실 기재로 매장에 손해가 발생한 경우</td><td>실손해 배상</td></tr></table>' +
        '<p>위약금은 회사가 체험을 제공하며 발생한 비용과 모집·운영 비용을 기준으로 산정하며, 체험단은 사유 발생 시 회사의 청구에 따라 지급합니다.</p></section>' +

        '<section class="doc-art"><h2>제7조 (기타)</h2>' +
        '<ol>' +
        '<li>본 동의서는 「전자문서 및 전자거래 기본법」에 따른 전자문서로 작성되며, 전자서명은 자필서명과 동일한 효력을 가집니다.</li>' +
        '<li>본 동의서에 정하지 않은 사항은 관계 법령과 상관례에 따릅니다.</li>' +
        '<li>분쟁이 발생한 경우 대구지방법원을 제1심 관할 법원으로 합니다.</li>' +
        '</ol></section>' +

        '<div class="doc-sign">' +
        '<div class="sign-box"><span class="role">갑 (회사)</span><div class="who">' + COMPANY.name + '<br><span>대표 ' + COMPANY.ceo + '</span></div>' +
        '<div class="sign-area"><div class="stamp">회사 직인</div></div></div>' +
        '<div class="sign-box"><span class="role">을 (체험단)</span><div class="who">' + v(d, "name") + '<br><span>' + v(d, "phone") + '</span></div>' +
        '<div class="sign-area"><div class="stamp" data-sign-slot="b">서명</div><div class="sign-date">' + dateKo(d.visitDate) + '</div></div></div>' +
        '</div>' +
        '<p class="doc-foot">발급일: ' + dateKo(new Date().toISOString().slice(0, 10)) + ' · 담당 ' + v(d, "manager", "유영") + ' · 문의 ' + COMPANY.tel + ' · 본 문서는 체험단 동의 이력으로 보관됩니다.</p>'
      );
    }
  };

  /* ---------------------------------------------------------------- 서식 2 */
  var marketing = {
    id: "ct-marketing",
    name: "마케팅 대행 위탁 계약서",
    short: "마케팅 대행 계약",
    tag: "거래처",
    icon: "brief",
    desc: "플레이스·블로그·릴스 월간 관리를 맡을 때 쓰는 기본 계약서. 업무 범위와 성과 기준, 해지 조건까지 담았습니다.",
    partyA: "위탁사(갑)",
    partyB: "수탁사(을) · 그로스코리아",
    fields: [
      { key: "clientName", label: "위탁사 상호", ph: "와그자그 교동점", def: "", req: true },
      { key: "clientCeo", label: "대표자", ph: "홍길동", def: "", req: true },
      { key: "clientBizNo", label: "사업자등록번호", ph: "000-00-00000", def: "" },
      { key: "clientPhone", label: "연락처", ph: "010-0000-0000", def: "" },
      { key: "clientAddr", label: "사업장 주소", ph: "대구 중구 ...", def: "", full: true },
      { key: "clientManager", label: "담당자", ph: "홍길동 실장", def: "" },
      {
        key: "scope", label: "서비스 범위", type: "checks", full: true,
        options: ["네이버 플레이스 최적화", "블로그 체험단 운영", "릴스 콘텐츠 제작", "키워드 순위 리포트", "파워링크 광고 운영"],
        def: ["네이버 플레이스 최적화", "블로그 체험단 운영", "키워드 순위 리포트"]
      },
      { key: "startDate", label: "계약 시작일", type: "date", def: "", req: true },
      { key: "endDate", label: "계약 종료일", type: "date", def: "", req: true },
      { key: "fee", label: "월 대행료(원, VAT 별도)", type: "number", ph: "1500000", def: "", req: true },
      { key: "payDay", label: "지급일", ph: "5", def: "5", hint: "매월 O일" },
      { key: "deliverables", label: "월간 산출물", ph: "플레이스 관리 리포트, 체험단 결과보고서", def: "월간 성과 리포트, 체험단 결과보고서", full: true },
      { key: "note", label: "특약사항", type: "textarea", ph: "예: 광고비는 별도 부담, 매장 촬영은 월 1회", def: "", full: true }
    ],
    title: function (d) {
      return "마케팅 대행 위탁 계약서";
    },
    body: function (d) {
      var scope = Array.isArray(d.scope) && d.scope.length ? d.scope : ["네이버 플레이스 최적화", "블로그 체험단 운영"];
      var rows = scope.map(function (s) {
        var detail = {
          "네이버 플레이스 최적화": { how: "플레이스 정보·사진·메뉴·키워드 정비, 리뷰 답글 관리", cycle: "월 2회 이상" },
          "블로그 체험단 운영": { how: "체험단 모집·선정·방문 조율·포스팅 검수·키워드 확인", cycle: "캠페인별" },
          "릴스 콘텐츠 제작": { how: "기획·촬영·편집·업로드 대행", cycle: "월 2~4편" },
          "키워드 순위 리포트": { how: "주요 키워드 노출 순위 실측 및 리포트 제공", cycle: "월 1회" },
          "파워링크 광고 운영": { how: "키워드·소재·입찰 관리, 광고비 집행 대행", cycle: "상시" }
        }[s] || { how: "세부 내용은 별도 합의", cycle: "-" };
        return '<tr><td>' + s + '</td><td>' + detail.how + '</td><td>' + detail.cycle + '</td></tr>';
      }).join("");

      return (
        '<p class="doc-lead">' + v(d, "clientName") + '(이하 "갑")과 ' + COMPANY.name + '(이하 "을")은 매장의 온라인 마케팅 업무를 을에게 위탁하고, 그 범위와 조건을 정하기 위해 다음과 같이 계약합니다.</p>' +
        '<table class="doc-parties">' +
        partiesRow("갑 (위탁사)", v(d, "clientName"), "대표 " + v(d, "clientCeo") + " · 사업자번호 " + v(d, "clientBizNo") + "<br>" + v(d, "clientAddr") + "<br>담당 " + v(d, "clientManager") + " · " + v(d, "clientPhone")) +
        partiesRow("을 (수탁사)", COMPANY.name, "대표 " + COMPANY.ceo + " · 사업자번호 " + COMPANY.bizNo + "<br>" + COMPANY.addr + "<br>" + COMPANY.tel) +
        partiesRow("계약 기간", dateKo(d.startDate) + " ~ " + dateKo(d.endDate) + " (자동 갱신)") +
        partiesRow("월 대행료", won(d.fee) + " (VAT 별도) · 매월 " + v(d, "payDay", "5") + "일 지급") +
        '</table>' +

        '<section class="doc-art"><h2>제1조 (목적)</h2><p>본 계약은 갑이 운영하는 매장의 네이버 플레이스·블로그·SNS 등 온라인 채널 관리 업무를 을에게 위탁하고, 그 대가와 책임 범위를 정하는 것을 목적으로 합니다.</p></section>' +

        '<section class="doc-art"><h2>제2조 (업무의 범위)</h2>' +
        '<table class="doc-table"><tr><th>서비스</th><th>수행 내용</th><th>주기</th></tr>' + rows + '</table>' +
        '<p>위 범위를 넘는 추가 업무(신규 매장 세팅, 영상 촬영, 인쇄물 제작 등)는 별도 견적과 갑의 승인을 거쳐 진행합니다.</p></section>' +

        '<section class="doc-art"><h2>제3조 (계약 기간 및 갱신)</h2>' +
        '<ol><li>계약 기간은 ' + dateKo(d.startDate) + '부터 ' + dateKo(d.endDate) + '까지로 합니다.</li>' +
        '<li>계약 만료 30일 전까지 어느 일방도 갱신 거절 의사를 밝히지 않으면, 동일한 조건으로 1개월씩 자동 갱신됩니다.</li></ol></section>' +

        '<section class="doc-art"><h2>제4조 (대행료 및 지급)</h2>' +
        '<ol>' +
        '<li>월 대행료는 ' + won(d.fee) + '(VAT 별도)로 하며, 갑은 매월 ' + v(d, "payDay", "5") + '일에 을이 발행한 세금계산서에 따라 지급합니다.</li>' +
        '<li>광고비(파워링크·플레이스 광고 등)는 대행료에 포함되지 않으며 갑이 별도로 부담합니다.</li>' +
        '<li>대행료를 2회 이상 연속 미납한 경우 을은 업무를 중단할 수 있으며, 이로 인한 성과 저하는 을의 책임으로 보지 않습니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제5조 (업무 수행 및 협조)</h2>' +
        '<ol>' +
        '<li>갑은 플레이스·블로그·SNS 계정 접근 권한, 매장 사진·메뉴·영업시간 등 업무에 필요한 자료를 제공합니다.</li>' +
        '<li>갑의 승인이 필요한 사항(공지 문구, 쿠폰, 체험단 모집 조건 등)은 요청일로부터 <b>3영업일 이내</b>에 회신합니다. 회신이 지연되면 일정이 순연될 수 있습니다.</li>' +
        '<li>을은 업무 수행 과정에서 알게 된 매출·고객 정보를 제3자에게 제공하지 않습니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제6조 (성과의 기준과 한계)</h2>' +
        '<ol>' +
        '<li>을은 업무를 선량한 관리자의 주의로 수행하되, 검색 순위·노출량·매출 등 플랫폼이 결정하는 결과를 보장하지 않습니다.</li>' +
        '<li>성과는 월간 리포트로 공유하며, 측정 기준(지역·기기·로그인 여부·측정 시각)을 함께 표기합니다.</li>' +
        '<li>플랫폼 정책 변경, 매장 정보 변경, 리뷰·평점 변동 등 을의 통제를 벗어난 사유로 발생한 손실에 대해서는 책임을 지지 않습니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제7조 (비밀유지)</h2><p>양 당사자는 본 계약과 관련하여 알게 된 상대방의 영업 비밀, 매출 자료, 고객 정보를 계약 종료 후 2년간 제3자에게 공개하지 않습니다.</p></section>' +

        '<section class="doc-art"><h2>제8조 (계약의 해지)</h2>' +
        '<ol>' +
        '<li>양 당사자는 상대방에게 30일 전 서면(이메일·카카오톡 포함)으로 통지하고 계약을 해지할 수 있습니다.</li>' +
        '<li>갑이 대행료를 2회 이상 미납하거나, 을이 정당한 사유 없이 업무를 2주 이상 중단한 경우 상대방은 즉시 해지할 수 있습니다.</li>' +
        '<li>해지 시까지 수행한 업무에 대한 대행료는 일할 계산하여 정산합니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제9조 (손해배상 및 면책)</h2><p>양 당사자는 자신의 귀책 사유로 상대방에게 손해를 입힌 경우 이를 배상합니다. 다만 천재지변, 플랫폼 장애, 정부 정책 변경 등 불가항력으로 인한 손해에는 책임을 지지 않습니다.</p></section>' +

        '<section class="doc-art"><h2>제10조 (기타)</h2>' +
        '<ol>' +
        '<li>본 계약은 전자문서로 체결되며, 전자서명은 자필서명과 동일한 효력을 가집니다.</li>' +
        '<li>본 계약에 없는 사항은 양 당사자 협의로 정하고, 협의가 되지 않는 경우 대구지방법원을 관할 법원으로 합니다.</li>' +
        '</ol>' +
        (d.note ? '<p><b>특약사항:</b> ' + v(d, "note") + '</p>' : "") +
        '</section>' +

        '<div class="doc-sign">' +
        '<div class="sign-box"><span class="role">갑 (위탁사)</span><div class="who">' + v(d, "clientName") + '<br><span>대표 ' + v(d, "clientCeo") + '</span></div>' +
        '<div class="sign-area"><div class="stamp" data-sign-slot="b">서명</div></div></div>' +
        '<div class="sign-box"><span class="role">을 (수탁사)</span><div class="who">' + COMPANY.name + '<br><span>대표 ' + COMPANY.ceo + '</span></div>' +
        '<div class="sign-area"><div class="stamp" data-sign-slot="a">직인</div></div></div>' +
        '</div>' +
        '<p class="doc-foot">작성일: ' + dateKo(new Date().toISOString().slice(0, 10)) + ' · 월간 산출물: ' + v(d, "deliverables", "월간 성과 리포트") + '</p>'
      );
    }
  };

  /* ---------------------------------------------------------------- 서식 3 */
  var reels = {
    id: "ct-reels",
    name: "인플루언서 릴스 제작·2차 활용 동의서",
    short: "릴스 제작 동의서",
    tag: "릴스",
    icon: "video",
    desc: "릴스 콘텐츠를 맡길 때 쓰는 동의서. 업로드 기한·광고 표기·2차 활용 범위·독점 조항을 정리합니다.",
    partyA: "브랜드(갑) · 그로스코리아",
    partyB: "인플루언서(을)",
    fields: [
      { key: "brand", label: "브랜드·매장", ph: "계판장 포차", def: "", req: true },
      { key: "influencer", label: "인플루언서 이름", ph: "정하늘", def: "", req: true },
      { key: "channel", label: "채널 URL", ph: "instagram.com/example", def: "", full: true },
      { key: "followers", label: "팔로워 수", ph: "12,400", def: "" },
      { key: "shootDate", label: "촬영일", type: "date", def: "", req: true },
      { key: "uploadDue", label: "업로드 기한", type: "date", def: "", req: true },
      { key: "count", label: "릴스 수량", ph: "2", def: "1" },
      { key: "fee", label: "건당 단가(원)", type: "number", ph: "300000", def: "", req: true },
      { key: "usagePeriod", label: "2차 활용 기간", ph: "12개월", def: "12개월" },
      { key: "exclusive", label: "경쟁사 독점 기간", ph: "30일", def: "30일" }
    ],
    title: function (d) { return "인플루언서 릴스 제작·2차 활용 동의서"; },
    body: function (d) {
      var cnt = Number(String(d.count || "1").replace(/[^0-9]/g, "")) || 1;
      var total = Number(String(d.fee || "0").replace(/[^0-9]/g, "")) * cnt;
      return (
        '<p class="doc-lead">' + COMPANY.name + '(이하 "회사")와 인플루언서 ' + v(d, "influencer") + '(이하 "인플루언서")는 ' + v(d, "brand") + '의 릴스 콘텐츠 제작·업로드 및 그 결과물의 활용에 관하여 다음과 같이 합의합니다.</p>' +
        '<table class="doc-parties">' +
        partiesRow("브랜드", v(d, "brand")) +
        partiesRow("인플루언서", v(d, "influencer"), v(d, "channel") + "<br>팔로워 " + v(d, "followers")) +
        partiesRow("촬영·업로드", dateKo(d.shootDate) + " 촬영 · " + dateKo(d.uploadDue) + "까지 업로드") +
        partiesRow("제작 수량", cnt + "편 · 편당 " + won(d.fee) + " (합계 " + won(total) + ", 원천징수 별도)") +
        '</table>' +

        '<section class="doc-art"><h2>제1조 (제작 및 업로드)</h2>' +
        '<ol>' +
        '<li>인플루언서는 촬영일로부터 ' + dateKo(d.uploadDue) + '까지 본인 채널에 릴스 ' + cnt + '편을 업로드합니다.</li>' +
        '<li>영상은 세로형(9:16) 15~40초 분량으로 제작하고, 매장명·대표 메뉴·방문 정보가 확인되도록 촬영합니다.</li>' +
        '<li>본문 또는 자막에 필수 해시태그와 <b>광고 표기</b>(예: "#광고", "업체로부터 제작비를 지원받았습니다")를 반드시 포함합니다.</li>' +
        '<li>인플루언서는 업로드 후 회사에 게시물 링크를 전달하고, 회사는 업로드 사실을 확인합니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제2조 (사전 검수 및 수정)</h2>' +
        '<ol>' +
        '<li>인플루언서는 업로드 전 편집본을 회사에 공유하며, 회사는 1회에 한해 수정을 요청할 수 있습니다.</li>' +
        '<li>수정 요청은 브랜드명·메뉴명·가격 등 사실관계와 광고 표기에 관한 사항으로 한정합니다.</li>' +
        '<li>업로드 후에는 <b>' + (d.usagePeriod || "12개월") + '간</b> 게시물을 삭제·비공개하지 않습니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제3조 (2차 활용 및 저작권)</h2>' +
        '<ol>' +
        '<li>인플루언서는 결과물(영상 원본·편집본·썸네일)을 회사에 제공하고, 회사가 이를 브랜드 SNS·광고·매장 화면 등에 활용하는 것을 허락합니다.</li>' +
        '<li>2차 활용 기간은 <b>' + v(d, "usagePeriod", "12개월") + '</b>, 지역 제한은 없으며, 별도 추가 사용료는 발생하지 않습니다.</li>' +
        '<li>회사는 2차 활용 시 인플루언서의 크레딧(@계정)을 표기할 수 있으며, 원본을 훼손하는 편집은 하지 않습니다.</li>' +
        '<li>2차 활용 기간이 지난 뒤 계속 사용하려면 양 당사자가 별도로 합의합니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제4조 (독점 및 금지 행위)</h2>' +
        '<ol>' +
        '<li>인플루언서는 업로드일로부터 <b>' + v(d, "exclusive", "30일") + '</b>간 같은 업종의 경쟁 브랜드 콘텐츠를 제작·게시하지 않습니다.</li>' +
        '<li>허위·과장 표현, 실제와 다른 가격·메뉴 안내, 타 매장 비방은 금지합니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제5조 (대가 및 지급)</h2>' +
        '<ol>' +
        '<li>제작 대가는 편당 ' + won(d.fee) + ', 합계 ' + won(total) + '로 합니다.</li>' +
        '<li>회사는 업로드 확인 후 <b>7영업일 이내</b>에 지급하며, 사업소득세 3.3%를 원천징수한 금액을 입금합니다.</li>' +
        '<li>세금계산서 발행이 필요한 경우 인플루언서는 사업자 정보를 회사에 제공합니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제6조 (위약금)</h2>' +
        '<p>인플루언서가 정당한 사유 없이 업로드하지 않거나, 업로드 후 ' + v(d, "usagePeriod", "12개월") + ' 내 삭제·비공개한 경우 회사는 지급한 대가의 2배를 청구할 수 있습니다. 다만 플랫폼 정책으로 게시가 제한된 경우는 제외합니다.</p></section>' +

        '<section class="doc-art"><h2>제7조 (기타)</h2><p>본 동의서는 전자문서로 체결되며 전자서명은 자필서명과 동일한 효력을 가집니다. 정하지 않은 사항은 관계 법령에 따르며, 분쟁은 대구지방법원을 관할로 합니다.</p></section>' +

        '<div class="doc-sign">' +
        '<div class="sign-box"><span class="role">갑 (브랜드)</span><div class="who">' + COMPANY.name + '<br><span>대표 ' + COMPANY.ceo + '</span></div><div class="sign-area"><div class="stamp">직인</div></div></div>' +
        '<div class="sign-box"><span class="role">을 (인플루언서)</span><div class="who">' + v(d, "influencer") + '<br><span>' + v(d, "channel") + '</span></div><div class="sign-area"><div class="stamp" data-sign-slot="b">서명</div></div></div>' +
        '</div>' +
        '<p class="doc-foot">작성일: ' + dateKo(new Date().toISOString().slice(0, 10)) + ' · 문의 ' + COMPANY.tel + '</p>'
      );
    }
  };

  /* ---------------------------------------------------------------- 서식 4 */
  var freelance = {
    id: "ct-freelance",
    name: "프리랜서·에디터 업무 위촉 계약서",
    short: "프리랜서 위촉",
    tag: "내부",
    icon: "user",
    desc: "체험단 검수·원고 작성 등 실무를 맡기는 프리랜서·에디터용 위촉 계약서. 성과물 귀속과 세무 처리를 포함합니다.",
    partyA: "위탁자(갑) · 그로스코리아",
    partyB: "수탁자(을)",
    fields: [
      { key: "name", label: "수탁자 이름", ph: "정하늘", def: "", req: true },
      { key: "residentNo", label: "주민등록번호(앞 6자리)", ph: "900101-0******", def: "" },
      { key: "phone", label: "연락처", ph: "010-0000-0000", def: "", req: true },
      { key: "email", label: "이메일", ph: "name@example.com", def: "" },
      { key: "task", label: "업무 내용", type: "textarea", ph: "체험단 포스팅 검수, 주 3회 시트 업데이트, 원고 교정", def: "체험단 포스팅 검수 및 시트 업데이트", req: true, full: true },
      { key: "startDate", label: "위촉 시작일", type: "date", def: "", req: true },
      { key: "endDate", label: "위촉 종료일", type: "date", def: "", req: true },
      { key: "payType", label: "보수 형태", type: "select", options: ["월 정액", "건당 지급"], def: "월 정액" },
      { key: "pay", label: "보수(원)", type: "number", ph: "1200000", def: "", req: true },
      { key: "payDay", label: "지급일", ph: "10", def: "10", hint: "매월 O일" }
    ],
    title: function (d) { return "프리랜서·에디터 업무 위촉 계약서"; },
    body: function (d) {
      return (
        '<p class="doc-lead">' + COMPANY.name + '(이하 "갑")과 ' + v(d, "name") + '(이하 "을")은 그로스코리아의 실무 업무를 을에게 위촉하고 그 조건을 정하기 위해 다음과 같이 계약합니다. 본 계약은 근로계약이 아닌 업무 위촉 계약입니다.</p>' +
        '<table class="doc-parties">' +
        partiesRow("갑 (위탁자)", COMPANY.name, "대표 " + COMPANY.ceo + " · " + COMPANY.addr) +
        partiesRow("을 (수탁자)", v(d, "name"), "연락처 " + v(d, "phone") + " · " + v(d, "email")) +
        partiesRow("위촉 기간", dateKo(d.startDate) + " ~ " + dateKo(d.endDate)) +
        partiesRow("보수", v(d, "payType", "월 정액") + " " + won(d.pay) + " · 매월 " + v(d, "payDay", "10") + "일 지급") +
        '</table>' +

        '<section class="doc-art"><h2>제1조 (업무의 위촉)</h2>' +
        '<p>갑은 다음 업무를 을에게 위촉하고, 을은 이를 성실히 수행합니다.</p>' +
        '<table class="doc-table"><tr><th>구분</th><th>업무 내용</th></tr>' +
        '<tr><td>주요 업무</td><td>' + v(d, "task", "체험단 포스팅 검수 및 시트 업데이트") + '</td></tr>' +
        '<tr><td>보고</td><td>업무 진행 상황을 주 1회 공유, 이슈 발생 시 즉시 보고</td></tr>' +
        '<tr><td>근무 형태</td><td>재택·원격 (매장 방문이 필요한 경우 사전 협의)</td></tr></table></section>' +

        '<section class="doc-art"><h2>제2조 (근로관계의 부인)</h2>' +
        '<p>을은 갑의 근로자가 아니며, 갑은 을에 대하여 근로기준법상의 근로시간·휴일·연차를 적용하지 않습니다. 을은 자신의 업무 수행 방법과 순서를 스스로 정하되, 결과물의 품질과 기한은 갑과 합의한 기준을 따릅니다.</p></section>' +

        '<section class="doc-art"><h2>제3조 (보수 및 지급)</h2>' +
        '<ol>' +
        '<li>보수는 ' + v(d, "payType", "월 정액") + ' ' + won(d.pay) + '로 하며, 갑은 매월 ' + v(d, "payDay", "10") + '일에 을의 계좌로 입금합니다.</li>' +
        '<li>지급 시 사업소득세 3.3%를 원천징수합니다. 을이 사업자등록을 한 경우 세금계산서 발행으로 갈음할 수 있습니다.</li>' +
        '<li>업무량이 크게 늘어나는 경우 양 당사자 협의로 보수를 조정할 수 있습니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제4조 (성과물의 귀속)</h2>' +
        '<ol>' +
        '<li>을이 업무 수행 중 작성한 원고·검수 기록·시트·이미지 등 성과물의 저작권은 갑에게 귀속됩니다.</li>' +
        '<li>을은 갑의 동의 없이 성과물을 제3자에게 제공하거나 자신의 포트폴리오 외 용도로 사용하지 않습니다.</li>' +
        '<li>을이 사용한 기존 저작물(폰트·이미지 등)의 권리는 해당 권리자에게 있으며, 갑은 사용 범위를 확인하여 제공합니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제5조 (비밀유지)</h2>' +
        '<p>을은 업무 중 알게 된 매장 정보, 매출 자료, 체험단 개인정보, 클라이언트 정보를 계약 기간 및 종료 후 2년간 제3자에게 공개하지 않습니다. 개인정보는 업무 목적 외로 저장·전송하지 않습니다.</p></section>' +

        '<section class="doc-art"><h2>제6조 (계약의 해지)</h2>' +
        '<ol>' +
        '<li>양 당사자는 14일 전 서면으로 통지하고 계약을 해지할 수 있습니다.</li>' +
        '<li>을이 업무를 정당한 사유 없이 1주 이상 중단하거나, 비밀유지 의무를 위반한 경우 갑은 즉시 해지할 수 있습니다.</li>' +
        '<li>해지 시 이미 수행한 업무에 대한 보수는 일할 계산하여 정산합니다.</li>' +
        '</ol></section>' +

        '<section class="doc-art"><h2>제7조 (기타)</h2>' +
        '<p>본 계약은 전자문서로 체결되며 전자서명은 자필서명과 동일한 효력을 가집니다. 정하지 않은 사항은 관계 법령에 따르며, 분쟁은 대구지방법원을 관할로 합니다.</p></section>' +

        '<div class="doc-sign">' +
        '<div class="sign-box"><span class="role">갑 (위탁자)</span><div class="who">' + COMPANY.name + '<br><span>대표 ' + COMPANY.ceo + '</span></div><div class="sign-area"><div class="stamp">직인</div></div></div>' +
        '<div class="sign-box"><span class="role">을 (수탁자)</span><div class="who">' + v(d, "name") + '<br><span>' + v(d, "phone") + '</span></div><div class="sign-area"><div class="stamp" data-sign-slot="b">서명</div></div></div>' +
        '</div>' +
        '<p class="doc-foot">작성일: ' + dateKo(new Date().toISOString().slice(0, 10)) + ' · 문의 ' + COMPANY.email + '</p>'
      );
    }
  };

  var contractTemplates = [blogConsent, marketing, reels, freelance];

  /* ---------------------------------------------------------------- 안내페이지 */
  function guideHero(d, kicker, title, sub, meta) {
    return '<div class="guide-hero"><div class="gk">GROWTH KOREA</div><h1>' + title + '</h1>' +
      (sub ? '<p>' + sub + '</p>' : "") +
      (meta && meta.length ? '<div class="hero-meta">' + meta.map(function (m) {
        return '<span class="hero-chip">' + m + '</span>';
      }).join("") + '</div>' : "") + '</div>';
  }
  function sec(n, h, inner) {
    return '<section class="guide-sec"><h2><span class="num">' + n + '</span>' + h + '</h2>' + inner + '</section>';
  }
  function ctaBlock(title, desc, label, url) {
    return '<div class="guide-cta"><div class="gc-txt"><b>' + title + '</b>' + desc + '</div>' +
      '<a href="' + url + '" target="_blank" rel="noopener"><svg class="ico ico-sm"><use href="#i-external"/></svg>' + label + '</a></div>';
  }

  var docTemplates = [
    {
      id: "dg-signup",
      name: "체험단 선정·방문 가이드",
      tag: "체험단",
      icon: "users",
      desc: "선정 안내와 방문 당일 준비사항, 포스팅 조건을 한 페이지로. 알림톡 '자세히 보기'에 연결합니다.",
      kakao: "안녕하세요 #{이름}님, 그로스코리아입니다.\n#{매장명} 블로그 체험단에 선정되셨습니다.\n\n▸ 방문일: #{방문일}\n▸ 방문시간: #{방문시간}\n▸ 주소: #{주소}\n\n방문 전 아래 안내를 꼭 확인해 주세요.",
      button: "선정 안내 보기",
      fields: [
        { key: "name", label: "체험단 이름", def: "김혜수", req: true },
        { key: "store", label: "매장명", def: "와그자그 교동점", req: true },
        { key: "campaign", label: "캠페인명", def: "와그자그 교동점 12월 블로그 체험단", full: true },
        { key: "visitDate", label: "방문일", type: "date", def: "2026-12-12" },
        { key: "visitTime", label: "방문 시간", def: "19:00" },
        { key: "people", label: "방문 인원", def: "2인" },
        { key: "addr", label: "매장 주소", def: "대구 중구 동성로2길 00, 2층", full: true },
        { key: "parking", label: "주차 안내", def: "인근 공영주차장 2시간 지원" },
        { key: "manager", label: "담당자·연락처", def: "유영 · 053-000-0000" }
      ],
      build: function (d) {
        return guideHero(d, "체험단", v(d, "store") + " 블로그 체험단<br>선정·방문 안내",
          v(d, "name") + "님, 그로스코리아 체험단에 선정되셨습니다. 아래 일정과 준비사항을 확인해 주세요.",
          ["방문 " + dateKo(d.visitDate) + " " + v(d, "visitTime", "19:00"), v(d, "people", "2인"), "포스팅 마감 방문 후 7일"]) +
          '<div class="guide-body">' +
          sec(1, "방문 일정", '<div class="info-grid">' +
            '<div class="info-cell"><span>방문일</span><b>' + dateKo(d.visitDate) + ' (' + (['일', '월', '화', '수', '목', '금', '토'][new Date(d.visitDate || "2026-12-12").getDay()] || "-") + ')</b></div>' +
            '<div class="info-cell"><span>방문 시간</span><b>' + v(d, "visitTime", "19:00") + '</b></div>' +
            '<div class="info-cell"><span>인원</span><b>' + v(d, "people", "2인") + '</b></div>' +
            '<div class="info-cell"><span>담당</span><b>' + v(d, "manager", "유영") + '</b></div>' +
            '</div>') +
          sec(2, "방문 전 확인해 주세요", '<ul>' +
            '<li>방문 하루 전 담당자에게 카카오톡으로 방문 시간을 한 번 더 알려 주세요.</li>' +
            '<li>주차: ' + v(d, "parking", "인근 공영주차장 2시간 지원") + '</li>' +
            '<li>매장 촬영은 가능하나 다른 손님이 나오지 않게 주의해 주세요.</li>' +
            '<li>메뉴는 현장에서 2인 기준으로 안내드리며, 주류 1병까지 제공됩니다.</li>' +
            '</ul>') +
          sec(3, "포스팅 조건", '<ul>' +
            '<li>방문일로부터 <b>7일 이내</b> 본인 블로그에 1건 게시 (사진 10장 이상)</li>' +
            '<li>필수 키워드: <b>대구 교동 술집, 동성로 술집, 교동 회식</b> — 본문에 자연스럽게 1회 이상</li>' +
            '<li>본문 상단 또는 하단에 대가성 문구를 꼭 넣어 주세요. (예: 업체로부터 서비스를 제공받아 작성했습니다)</li>' +
            '<li>게시 후 6개월간 삭제·비공개는 어렵습니다.</li>' +
            '</ul>') +
          ctaBlock("매장 위치·길찾기", "방문 전 매장 위치와 주차장을 확인해 두세요.", "네이버 지도에서 보기", "https://map.naver.com/p/search/" + encodeURIComponent(d.store || "와그자그 교동점")) +
          '<div class="guide-notice">일정 변경이나 취소는 방문 최소 2일 전까지 담당자에게 알려 주세요. 사전 연락 없는 불참은 동의서의 위약금 조항이 적용됩니다.</div>' +
          '</div>' +
          '<div class="guide-foot">' + COMPANY.name + ' · ' + COMPANY.addr + ' · ' + COMPANY.tel + '<br>본 페이지는 체험단 안내용으로 발급되었습니다. 문의: ' + COMPANY.email + '</div>';
      }
    },
    {
      id: "dg-report",
      name: "월간 성과 리포트 안내",
      tag: "거래처",
      icon: "chart",
      desc: "매월 성과 리포트가 올라갔다는 안내. 클라이언트 전용 페이지(/client/)로 바로 연결합니다.",
      kakao: "안녕하세요 #{거래처명} 대표님, 그로스코리아입니다.\n#{기준월} 성과 리포트가 준비되었습니다.\n\n▸ 플레이스 노출: #{노출요약}\n▸ 블로그 체험단: #{체험단요약}\n\n아래 버튼에서 상세 내용을 확인하실 수 있습니다.",
      button: "리포트 보기",
      fields: [
        { key: "client", label: "거래처명", def: "와그자그 교동점", req: true },
        { key: "month", label: "기준월", def: "2026년 11월" },
        { key: "rank", label: "노출 요약", def: "'대구 교동 술집' 30위 (전월 33위 → 5계단 상승)" },
        { key: "campaign", label: "체험단 요약", def: "15명 참여 · 합산 방문자 5,035명" },
        { key: "clientUrl", label: "리포트 링크", def: "https://hya910819.github.io/growthkorea/client/", full: true }
      ],
      build: function (d) {
        return guideHero(d, "월간 리포트", v(d, "client") + " " + v(d, "month", "") + "<br>성과 리포트",
          "이번 달 진행한 업무와 검색 노출 결과를 정리했습니다. 숫자는 측정 기준(지역·기기)에 따라 달라질 수 있습니다.",
          [v(d, "month", "2026년 11월"), "플레이스 · 블로그 · 릴스"]) +
          '<div class="guide-body">' +
          sec(1, "이번 달 핵심 결과", '<div class="info-grid">' +
            '<div class="info-cell"><span>플레이스 노출</span><b>' + v(d, "rank", "-") + '</b></div>' +
            '<div class="info-cell"><span>체험단</span><b>' + v(d, "campaign", "-") + '</b></div>' +
            '</div>') +
          sec(2, "진행한 업무", '<ul>' +
            '<li>플레이스 정보·사진 정비, 리뷰 답글 관리</li>' +
            '<li>블로그 체험단 모집·방문 조율·포스팅 검수</li>' +
            '<li>주요 키워드 노출 순위 실측 및 기록</li>' +
            '</ul>') +
          sec(3, "다음 달 계획", '<ul><li>체험단 2차 모집 (12월 둘째 주)</li><li>연말 프로모션 공지 문구 제작</li><li>키워드 추가 발굴 2건</li></ul>') +
          ctaBlock("상세 리포트 보기", "매장별 일정과 순위 추이를 실시간으로 확인할 수 있습니다.", "클라이언트 페이지 열기", d.clientUrl || "https://hya910819.github.io/growthkorea/client/") +
          '<div class="guide-notice">리포트의 순위는 네이버 모바일 플레이스 기준이며, 광고 영역은 제외한 값입니다. 같은 키워드라도 측정 시각·지역에 따라 1~2계단 차이가 날 수 있습니다.</div>' +
          '</div>' +
          '<div class="guide-foot">' + COMPANY.name + ' · 담당 ' + (d.manager || "유영") + ' · ' + COMPANY.tel + '</div>';
      }
    },
    {
      id: "dg-booking",
      name: "와그자그 예약 확정 안내",
      tag: "예약",
      icon: "calendar",
      desc: "예약 확정 시 보내는 안내. 방문 시간·인원·룸·유의사항을 담고 예약 보드(/wagzag-booking/)로 연결합니다.",
      kakao: "안녕하세요 #{예약자명}님, 와그자그 교동점입니다.\n예약이 확정되었습니다.\n\n▸ 일시: #{예약일시}\n▸ 인원: #{인원}\n▸ 룸: #{룸}\n\n방문 시 아래 안내를 확인해 주세요.",
      button: "예약 안내 보기",
      fields: [
        { key: "name", label: "예약자명", def: "홍길동", req: true },
        { key: "date", label: "예약일", type: "date", def: "2026-12-13" },
        { key: "time", label: "예약 시간", def: "19:30" },
        { key: "people", label: "인원", def: "4명" },
        { key: "room", label: "룸·좌석", def: "2층 룸 A" },
        { key: "deposit", label: "예약금", def: "없음" },
        { key: "phone", label: "매장 연락처", def: "053-000-0000" }
      ],
      build: function (d) {
        return guideHero(d, "예약 확정", "와그자그 교동점<br>예약이 확정되었습니다",
          v(d, "name") + "님, 예약이 확정되었습니다. 방문 시간에 맞춰 자리를 준비해 두겠습니다.",
          [dateKo(d.date) + " " + v(d, "time", "19:30"), v(d, "people", "4명"), v(d, "room", "2층 룸 A")]) +
          '<div class="guide-body">' +
          sec(1, "예약 정보", '<div class="info-grid">' +
            '<div class="info-cell"><span>일시</span><b>' + dateKo(d.date) + ' ' + v(d, "time", "19:30") + '</b></div>' +
            '<div class="info-cell"><span>인원</span><b>' + v(d, "people", "4명") + '</b></div>' +
            '<div class="info-cell"><span>좌석</span><b>' + v(d, "room", "2층 룸 A") + '</b></div>' +
            '<div class="info-cell"><span>예약금</span><b>' + v(d, "deposit", "없음") + '</b></div>' +
            '</div>') +
          sec(2, "방문 시 유의사항", '<ul>' +
            '<li>예약 시간보다 10분 늦어지면 매장으로 전화 주세요. 20분 이상 연락이 없으면 예약이 취소될 수 있습니다.</li>' +
            '<li>룸은 2시간 기준이며, 연장은 현장에서 안내드립니다.</li>' +
            '<li>외부 음식·주류 반입은 어렵습니다.</li>' +
            '<li>단체(8인 이상)는 미리 말씀해 주시면 메뉴를 준비해 두겠습니다.</li>' +
            '</ul>') +
          ctaBlock("예약 변경·취소", "방문 1일 전까지 매장으로 연락 주세요.", "예약 보드 열기", "https://hya910819.github.io/growthkorea/wagzag-booking/") +
          '<div class="guide-notice">예약 보드는 매장 직원용 화면입니다. 고객님은 전화(' + v(d, "phone", "053-000-0000") + ')로 변경·취소를 요청해 주세요.</div>' +
          '</div>' +
          '<div class="guide-foot">와그자그 교동점 · 대구 중구 동성로2길 00 · ' + v(d, "phone", "053-000-0000") + '</div>';
      }
    },
    {
      id: "dg-invoice",
      name: "정산·세금계산서 안내",
      tag: "정산",
      icon: "receipt",
      desc: "월말 정산 안내. 청구 금액과 입금 기한, 세금계산서 발행일을 명확하게 전달합니다.",
      kakao: "안녕하세요 #{거래처명} 대표님, 그로스코리아입니다.\n#{청구월} 정산 안내드립니다.\n\n▸ 공급가액: #{공급가액}\n▸ 부가세: #{부가세}\n▸ 합계: #{합계}\n\n세금계산서는 #{발행일}에 발행됩니다.",
      button: "정산 내역 보기",
      fields: [
        { key: "client", label: "거래처명", def: "룸의정석 홍대점", req: true },
        { key: "month", label: "청구월", def: "2026년 12월" },
        { key: "supply", label: "공급가액(원)", type: "number", def: "1500000" },
        { key: "vat", label: "부가세(원)", type: "number", def: "150000" },
        { key: "due", label: "입금 기한", def: "2026-12-15" },
        { key: "issue", label: "세금계산서 발행일", def: "2026-12-10" },
        { key: "account", label: "입금 계좌", def: "○○은행 000-000-000000 (주)그로스코리아" }
      ],
      build: function (d) {
        var s = Number(String(d.supply || "0").replace(/[^0-9]/g, ""));
        var vt = Number(String(d.vat || "0").replace(/[^0-9]/g, ""));
        var total = s + vt;
        return guideHero(d, "정산 안내", v(d, "client") + " " + v(d, "month", "") + "<br>정산·세금계산서 안내",
          "이번 달 대행료 정산 내역입니다. 입금 기한과 세금계산서 발행일을 확인해 주세요.",
          [v(d, "month", "2026년 12월"), "합계 " + (total ? total.toLocaleString("ko-KR") + "원" : "-")]) +
          '<div class="guide-body">' +
          sec(1, "청구 내역", '<table class="doc-table"><tr><th>항목</th><th>금액</th></tr>' +
            '<tr><td>월 대행료 (공급가액)</td><td>' + (s ? s.toLocaleString("ko-KR") + "원" : "-") + '</td></tr>' +
            '<tr><td>부가세 (10%)</td><td>' + (vt ? vt.toLocaleString("ko-KR") + "원" : "-") + '</td></tr>' +
            '<tr><td><b>합계</b></td><td><b>' + (total ? total.toLocaleString("ko-KR") + "원" : "-") + '</b></td></tr></table>') +
          sec(2, "일정", '<ul>' +
            '<li>세금계산서 발행: <b>' + dateKo(d.issue) + '</b> (이메일 발송)</li>' +
            '<li>입금 기한: <b>' + dateKo(d.due) + '</b></li>' +
            '<li>입금 계좌: ' + v(d, "account", "-") + '</li>' +
            '</ul>') +
          '<div class="guide-notice">입금자명이 상호와 다른 경우 담당자에게 미리 알려 주세요. 세금계산서 정보(상호·사업자번호·대표자)가 변경되었으면 회신 부탁드립니다.</div>' +
          '</div>' +
          '<div class="guide-foot">' + COMPANY.name + ' · 사업자등록번호 ' + COMPANY.bizNo + ' · ' + COMPANY.email + '</div>';
      }
    },
    {
      id: "dg-onboarding",
      name: "신규 매장 온보딩 안내",
      tag: "온보딩",
      icon: "flag",
      desc: "계약 직후 첫 주에 보내는 온보딩 안내. 준비 자료와 진행 순서를 정리해 첫 달을 빠르게 시작합니다.",
      kakao: "안녕하세요 #{거래처명} 대표님, 그로스코리아입니다.\n계약이 완료되어 온보딩을 시작합니다.\n\n▸ 담당: #{담당자}\n▸ 첫 리포트: #{첫리포트일}\n\n준비해 주실 자료를 아래에서 확인해 주세요.",
      button: "온보딩 안내 보기",
      fields: [
        { key: "client", label: "거래처명", def: "혼미 대구교동점", req: true },
        { key: "manager", label: "담당자", def: "유영" },
        { key: "start", label: "업무 시작일", type: "date", def: "2026-12-15" },
        { key: "report", label: "첫 리포트 예정일", type: "date", def: "2027-01-05" },
        { key: "channel", label: "관리 채널", def: "네이버 플레이스 · 블로그 체험단", full: true }
      ],
      build: function (d) {
        return guideHero(d, "온보딩", v(d, "client") + "<br>온보딩 안내",
          "계약이 완료되었습니다. 첫 주에 준비할 자료와 진행 순서를 안내드립니다.",
          ["시작 " + dateKo(d.start), "담당 " + v(d, "manager", "유영")]) +
          '<div class="guide-body">' +
          sec(1, "준비해 주실 자료", '<ul>' +
            '<li>네이버 플레이스 관리자 권한 (스마트플레이스 > 업체 설정 > 멤버 관리)</li>' +
            '<li>매장 사진 원본 10장 이상 (외관·내부·메뉴)</li>' +
            '<li>메뉴판·가격표, 영업시간, 주차 안내</li>' +
            '<li>대표 키워드 후보 3~5개 (예: 대구 교동 술집)</li>' +
            '</ul>') +
          sec(2, "진행 순서", '<ul>' +
            '<li><b>1주차</b> 플레이스 정보 정비, 키워드 선정</li>' +
            '<li><b>2주차</b> 체험단 모집 공고, 첫 포스팅 검수</li>' +
            '<li><b>3~4주차</b> 리뷰 답글 관리, 순위 측정</li>' +
            '<li><b>다음 달 초</b> 첫 월간 리포트 (' + dateKo(d.report) + ' 예정)</li>' +
            '</ul>') +
          sec(3, "연락 방법", '<p>업무 관련 연락은 담당자 카카오톡으로 통일합니다. 급한 매장 이슈는 전화(' + COMPANY.tel + ')로 주세요. 평일 10:00~19:00에 답변드립니다.</p>') +
          ctaBlock("관리 채널 확인", "플레이스와 체험단 진행 상황은 클라이언트 페이지에서 볼 수 있습니다.", "클라이언트 페이지 열기", "https://hya910819.github.io/growthkorea/client/") +
          '</div>' +
          '<div class="guide-foot">' + COMPANY.name + ' · 담당 ' + v(d, "manager", "유영") + ' · ' + COMPANY.tel + '</div>';
      }
    },
    {
      id: "dg-revision",
      name: "체험단 포스팅 수정 요청",
      tag: "체험단",
      icon: "edit",
      desc: "검수에서 수정이 필요할 때 보내는 안내. 사유와 요청 사항을 정리해 재작성 부담을 줄입니다.",
      kakao: "안녕하세요 #{이름}님, 그로스코리아입니다.\n#{매장명} 포스팅 검수 결과 수정이 필요해 연락드립니다.\n\n▸ 사유: #{사유}\n▸ 요청: #{요청}\n\n확인 후 #{기한}까지 반영 부탁드립니다.",
      button: "수정 요청 확인",
      fields: [
        { key: "name", label: "체험단 이름", def: "이지민", req: true },
        { key: "store", label: "매장명", def: "노리터 부산서면점" },
        { key: "postUrl", label: "포스팅 URL", def: "blog.naver.com/example/00000000", full: true },
        { key: "reason", label: "수정 사유", type: "textarea", def: "필수 키워드 2개가 본문에 없고, 대가성 문구가 빠져 있습니다.", full: true },
        { key: "request", label: "요청 사항", type: "textarea", def: "'부산 실내 데이트', '서면역' 키워드를 본문에 한 번씩 넣고, 글 하단에 대가성 문구 한 줄을 추가해 주세요.", full: true },
        { key: "due", label: "반영 기한", type: "date", def: "2026-12-11" }
      ],
      build: function (d) {
        return guideHero(d, "수정 요청", v(d, "store") + " 포스팅<br>수정 요청 안내",
          v(d, "name") + "님, 글 잘 읽었습니다. 아래 부분만 보완해 주시면 검수를 마무리하겠습니다.",
          [dateKo(d.due) + "까지", "수정 2회까지 가능"]) +
          '<div class="guide-body">' +
          sec(1, "검수 결과", '<div class="info-grid">' +
            '<div class="info-cell"><span>포스팅</span><b>' + v(d, "postUrl", "-") + '</b></div>' +
            '<div class="info-cell"><span>반영 기한</span><b>' + dateKo(d.due) + '</b></div></div>') +
          sec(2, "수정이 필요한 부분", '<p>' + v(d, "reason", "-") + '</p>') +
          sec(3, "이렇게 수정해 주세요", '<ul><li>' + v(d, "request", "-") + '</li>' +
            '<li>수정 후 댓글이 아니라 글 저장만 해 주시면 확인 가능합니다.</li>' +
            '<li>이미지 추가가 필요한 경우 사진 3장 이상을 권장합니다.</li></ul>') +
          '<div class="guide-notice">수정이 어려운 경우 담당자에게 먼저 알려 주세요. 검수 기준은 공정위 표시·광고 지침과 캠페인 안내문을 따릅니다.</div>' +
          '</div>' +
          '<div class="guide-foot">' + COMPANY.name + ' · 담당 ' + (d.manager || "유영") + ' · ' + COMPANY.tel + '</div>';
      }
    }
  ];

  /* ---------------------------------------------------------------- 알림톡 템플릿 */
  function msgOf(id, name, category, docId, text, buttonLabel, buttonUrl, note) {
    return {
      id: id, name: name, category: category, docId: docId,
      text: text, buttonLabel: buttonLabel, buttonUrl: buttonUrl || "doc",
      note: note || "", enabled: true
    };
  }

  var msgTemplates = [
    msgOf("mt-signup", "체험단 선정 안내", "체험단", "dg-signup",
      "안녕하세요 #{이름}님, 그로스코리아입니다.\n#{매장명} 블로그 체험단에 선정되셨습니다.\n\n▸ 방문일: #{방문일}\n▸ 방문시간: #{방문시간}\n▸ 주소: #{주소}\n\n방문 전 아래 안내를 꼭 확인해 주세요.",
      "선정 안내 보기", "doc", "체험단 모집 마감 후 선정자에게 개별 발송"),
    msgOf("mt-report", "월간 성과 리포트 안내", "거래처", "dg-report",
      "안녕하세요 #{거래처명} 대표님, 그로스코리아입니다.\n#{기준월} 성과 리포트가 준비되었습니다.\n\n▸ 플레이스 노출: #{노출요약}\n▸ 블로그 체험단: #{체험단요약}\n\n아래 버튼에서 상세 내용을 확인하실 수 있습니다.",
      "리포트 보기", "https://hya910819.github.io/growthkorea/client/", "매월 초 리포트 링크와 함께 발송"),
    msgOf("mt-booking", "와그자그 예약 확정 안내", "예약", "dg-booking",
      "안녕하세요 #{예약자명}님, 와그자그 교동점입니다.\n예약이 확정되었습니다.\n\n▸ 일시: #{예약일시}\n▸ 인원: #{인원}\n▸ 룸: #{룸}\n\n방문 시 아래 안내를 확인해 주세요.",
      "예약 안내 보기", "doc", "예약 확정 직후 자동 발송"),
    msgOf("mt-invoice", "정산·세금계산서 안내", "정산", "dg-invoice",
      "안녕하세요 #{거래처명} 대표님, 그로스코리아입니다.\n#{청구월} 정산 안내드립니다.\n\n▸ 공급가액: #{공급가액}\n▸ 부가세: #{부가세}\n▸ 합계: #{합계}\n\n세금계산서는 #{발행일}에 발행됩니다.",
      "정산 내역 보기", "doc", "매월 10일 전후 발송"),
    msgOf("mt-onboarding", "신규 매장 온보딩 안내", "거래처", "dg-onboarding",
      "안녕하세요 #{거래처명} 대표님, 그로스코리아입니다.\n계약이 완료되어 온보딩을 시작합니다.\n\n▸ 담당: #{담당자}\n▸ 첫 리포트: #{첫리포트일}\n\n준비해 주실 자료를 아래에서 확인해 주세요.",
      "온보딩 안내 보기", "doc", "계약 서명 완료 후 1영업일 내"),
    msgOf("mt-revision", "체험단 수정 요청", "체험단", "dg-revision",
      "안녕하세요 #{이름}님, 그로스코리아입니다.\n#{매장명} 포스팅 검수 결과 수정이 필요해 연락드립니다.\n\n▸ 사유: #{사유}\n▸ 요청: #{요청}\n\n확인 후 #{기한}까지 반영 부탁드립니다.",
      "수정 요청 확인", "doc", "포스팅 검수 후 수정이 필요할 때")
  ];

  /* ---------------------------------------------------------------- 시연 데이터 */
  var clients = [
    { id: "cl-wagzag", name: "와그자그 교동점", brand: "와그자그", branch: "교동점", type: "매장", category: "술집·음식점", region: "대구 중구", status: "운영중", fee: 1800000, start: "2026-03-01", end: "2027-02-28", manager: "유영", owner: "이창희", phone: "010-****-5844", email: "wagzag@example.com", campaign: "CMP-001", channels: ["네이버 플레이스", "블로그 체험단", "리뷰 답글"], keywords: ["대구 교동 술집", "동성로 술집"], lastContact: "2026-12-08" },
    { id: "cl-rooms-hd", name: "룸의정석 홍대점", brand: "룸의정석", branch: "홍대점", type: "매장", category: "헌팅포차", region: "서울 마포", status: "운영중", fee: 1500000, start: "2026-06-01", end: "2027-05-31", manager: "유영", owner: "김도현", phone: "010-****-2211", email: "rooms.hd@example.com", campaign: "CMP-006", channels: ["네이버 플레이스", "릴스"], keywords: ["홍대 헌팅포차", "홍대 술집"], lastContact: "2026-12-05" },
    { id: "cl-rooms-gn", name: "룸의정석 강남점", brand: "룸의정석", branch: "강남점", type: "매장", category: "헌팅포차", region: "서울 강남", status: "운영중", fee: 1500000, start: "2026-06-01", end: "2027-05-31", manager: "유영", owner: "김도현", phone: "010-****-2212", email: "rooms.gn@example.com", campaign: "CMP-007", channels: ["네이버 플레이스", "릴스"], keywords: ["강남 헌팅포차", "강남역 술집"], lastContact: "2026-11-24" },
    { id: "cl-rooms-mr", name: "룸의정석 모란점", brand: "룸의정석", branch: "모란점", type: "매장", category: "헌팅포차", region: "성남 중원", status: "운영중", fee: 1300000, start: "2026-07-01", end: "2027-06-30", manager: "유영", owner: "김도현", phone: "010-****-2213", email: "rooms.mr@example.com", campaign: "CMP-008", channels: ["네이버 플레이스"], keywords: ["모란 헌팅포차", "모란역 술집"], lastContact: "2026-12-02" },
    { id: "cl-nonda-ds", name: "논다노래타운 동성로점", brand: "논다노래타운", branch: "동성로점", type: "매장", category: "노래방", region: "대구 중구", status: "운영중", fee: 1100000, start: "2026-08-01", end: "2027-07-31", manager: "유영", owner: "박정우", phone: "010-****-3390", email: "nonda.ds@example.com", campaign: "CMP-012", channels: ["네이버 플레이스", "릴스"], keywords: ["대구 동성로 노래방"], lastContact: "2026-11-30" },
    { id: "cl-nonda-sm", name: "논다노래타운 서면점", brand: "논다노래타운", branch: "부산서면점", type: "매장", category: "노래방", region: "부산 부산진", status: "운영중", fee: 1100000, start: "2026-08-01", end: "2027-07-31", manager: "유영", owner: "박정우", phone: "010-****-3391", email: "nonda.sm@example.com", campaign: "CMP-014", channels: ["네이버 플레이스"], keywords: ["부산 서면 노래방"], lastContact: "2026-11-18" },
    { id: "cl-noliter-ds", name: "노리터 동성로점", brand: "노리터", branch: "동성로점", type: "매장", category: "술집", region: "대구 중구", status: "운영중", fee: 1200000, start: "2026-05-15", end: "2027-05-14", manager: "유영", owner: "서지훈", phone: "010-****-4410", email: "noliter.ds@example.com", campaign: "CMP-002", channels: ["네이버 플레이스", "블로그 체험단"], keywords: ["대구 동성로 술집"], lastContact: "2026-12-04" },
    { id: "cl-noliter-sm", name: "노리터 부산서면점", brand: "노리터", branch: "서면점", type: "매장", category: "술집", region: "부산 부산진", status: "운영중", fee: 1200000, start: "2026-05-15", end: "2027-05-14", manager: "유영", owner: "서지훈", phone: "010-****-4411", email: "noliter.sm@example.com", campaign: "CMP-005", channels: ["네이버 플레이스", "블로그 체험단"], keywords: ["부산 서면 술집"], lastContact: "2026-12-03" },
    { id: "cl-noliter-hd", name: "노리터 홍대점", brand: "노리터", branch: "홍대점", type: "매장", category: "술집", region: "서울 마포", status: "재계약예정", fee: 1200000, start: "2026-01-05", end: "2026-12-31", manager: "유영", owner: "서지훈", phone: "010-****-4412", email: "noliter.hd@example.com", campaign: "CMP-009", channels: ["네이버 플레이스", "블로그 체험단"], keywords: ["홍대 술집", "홍대 데이트"], lastContact: "2026-11-20" },
    { id: "cl-sensenshi", name: "센센스시 여의도점", brand: "센센스시", branch: "여의도점", type: "매장", category: "일식·초밥", region: "서울 영등포", status: "운영중", fee: 1400000, start: "2026-09-01", end: "2027-08-31", manager: "유영", owner: "이수민", phone: "010-****-5520", email: "sensenshi@example.com", campaign: "CMP-010", channels: ["네이버 플레이스", "블로그 체험단"], keywords: ["여의도 일식", "여의도 초밥"], lastContact: "2026-12-02" },
    { id: "cl-sodam", name: "소담한우촌", brand: "소담한우촌", branch: "동래점", type: "매장", category: "한우·고기집", region: "부산 동래", status: "운영중", fee: 1600000, start: "2026-10-01", end: "2027-09-30", manager: "유영", owner: "정민석", phone: "010-****-6670", email: "sodam@example.com", campaign: "CMP-015", channels: ["네이버 플레이스", "블로그 상위노출"], keywords: ["동래 한우", "온천장 맛집"], lastContact: "2026-12-01" },
    { id: "cl-bobo", name: "보보차이나", brand: "보보차이나", branch: "동성로점", type: "매장", category: "중식", region: "대구 중구", status: "재계약예정", fee: 900000, start: "2026-01-01", end: "2026-12-20", manager: "유영", owner: "왕리", phone: "010-****-7781", email: "bobo@example.com", campaign: "CMP-011", channels: ["네이버 플레이스", "블로그 체험단"], keywords: ["대구 중식", "동성로 중식"], lastContact: "2026-11-27" },
    { id: "cl-honmi", name: "혼미 대구교동점", brand: "혼미", branch: "대구교동점", type: "매장", category: "이자카야", region: "대구 중구", status: "계약진행", fee: 1400000, start: "2026-12-15", end: "2027-12-14", manager: "유영", owner: "최윤아", phone: "010-****-8890", email: "honmi@example.com", campaign: "CMP-017", channels: ["네이버 플레이스", "블로그 체험단"], keywords: ["대구 교동 이자카야"], lastContact: "2026-12-08" },
    { id: "cl-jsgarden", name: "js가든 송도점", brand: "js가든", branch: "송도점", type: "매장", category: "베이커리·브런치", region: "인천 연수", status: "계약진행", fee: 1200000, start: "2026-12-22", end: "2027-12-21", manager: "유영", owner: "제이슨", phone: "010-****-9910", email: "jsgarden@example.com", campaign: "CMP-016", channels: ["네이버 플레이스", "블로그 체험단"], keywords: ["송도 브런치", "송도 카페"], lastContact: "2026-12-06" },
    { id: "cl-gyepanjang", name: "계판장 포차", brand: "계판장", branch: "동성로점", type: "브랜드", category: "닭발·포차", region: "대구 중구", status: "상담중", fee: 0, start: "", end: "", manager: "유영", owner: "문성호", phone: "010-****-1120", email: "gyepanjang@example.com", campaign: "", channels: ["브랜딩", "디자인"], keywords: ["대구 닭발"], lastContact: "2026-12-07" },
    { id: "cl-blogger-khs", name: "김혜수 (블로거)", brand: "개인", branch: "@hyesu_log", type: "블로거", category: "블로그 체험단", region: "부산", status: "운영중", fee: 0, start: "2026-11-01", end: "", manager: "유영", owner: "김혜수", phone: "010-****-3345", email: "hyesu@example.com", campaign: "CMP-014", channels: ["블로그"], keywords: ["부산 맛집"], lastContact: "2026-12-03", note: "방문 12/3 완료 · 포스팅 마감 12/10" },
    { id: "cl-blogger-jsm", name: "이지민 (블로거)", brand: "개인", branch: "@jimin_daily", type: "블로거", category: "블로그 체험단", region: "대구", status: "운영중", fee: 0, start: "2026-11-01", end: "", manager: "유영", owner: "이지민", phone: "010-****-4458", email: "jimin@example.com", campaign: "CMP-005", channels: ["블로그", "릴스"], keywords: ["서면 맛집"], lastContact: "2026-12-04", note: "수정 요청 1회 발송 (키워드·대가성 문구)" },
    { id: "cl-blogger-pes", name: "박은송 (블로거)", brand: "개인", branch: "@luv_co0807", type: "블로거", category: "블로그 체험단", region: "대구", status: "운영중", fee: 0, start: "2026-12-01", end: "", manager: "유영", owner: "박은송", phone: "010-****-5567", email: "eunsong@example.com", campaign: "CMP-017", channels: ["블로그"], keywords: ["대구 교동"], lastContact: "2026-12-08", note: "12/21 방문 예정" },
    { id: "cl-freelancer", name: "정하늘 (에디터)", brand: "개인", branch: "프리랜서", type: "프리랜서", category: "검수·원고", region: "대구", status: "운영중", fee: 1200000, start: "2026-10-01", end: "2027-03-31", manager: "이창희", owner: "정하늘", phone: "010-****-6623", email: "haneul@example.com", campaign: "", channels: ["검수", "원고"], keywords: [], lastContact: "2026-12-05" }
  ];

  var contracts = [
    { id: "ctn-wagzag", tpl: "ct-marketing", clientId: "cl-wagzag", title: "와그자그 교동점 마케팅 대행 위탁 계약서", status: "서명완료", amount: 1800000, createdAt: "2026-11-16", sentAt: "2026-11-16", signedAt: "2026-11-18", fields: { clientName: "와그자그 교동점", clientCeo: "이창희", clientBizNo: "000-00-00000", clientPhone: "010-****-5844", clientAddr: "대구 중구 동성로2길 00, 2층", clientManager: "이 대표", startDate: "2026-12-01", endDate: "2027-11-30", fee: 1800000, payDay: "5", scope: ["네이버 플레이스 최적화", "블로그 체험단 운영", "키워드 순위 리포트"], deliverables: "월간 성과 리포트, 체험단 결과보고서" } },
    { id: "ctn-rooms-hd", tpl: "ct-marketing", clientId: "cl-rooms-hd", title: "룸의정석 홍대점 마케팅 대행 위탁 계약서", status: "서명완료", amount: 1500000, createdAt: "2026-11-20", sentAt: "2026-11-20", signedAt: "2026-11-21", fields: { clientName: "룸의정석 홍대점", clientCeo: "김도현", clientBizNo: "000-00-00000", clientPhone: "010-****-2211", clientAddr: "서울 마포구 홍익로 00, 3층", clientManager: "김 실장", startDate: "2026-12-01", endDate: "2027-11-30", fee: 1500000, payDay: "5", scope: ["네이버 플레이스 최적화", "릴스 콘텐츠 제작"], deliverables: "월간 성과 리포트, 릴스 월 2편" } },
    { id: "ctn-noliter-hd", tpl: "ct-marketing", clientId: "cl-noliter-hd", title: "노리터 홍대점 마케팅 대행 위탁 계약서 (재계약)", status: "서명요청", amount: 1200000, createdAt: "2026-12-07", sentAt: "2026-12-07", signedAt: "", fields: { clientName: "노리터 홍대점", clientCeo: "서지훈", clientBizNo: "000-00-00000", clientPhone: "010-****-4412", clientAddr: "서울 마포구 와우산로 00, 2층", clientManager: "서 대표", startDate: "2027-01-01", endDate: "2027-12-31", fee: 1200000, payDay: "5", scope: ["네이버 플레이스 최적화", "블로그 체험단 운영"], deliverables: "월간 성과 리포트, 체험단 결과보고서" } },
    { id: "ctn-bobo", tpl: "ct-marketing", clientId: "cl-bobo", title: "보보차이나 마케팅 대행 위탁 계약서 (갱신)", status: "서명요청", amount: 900000, createdAt: "2026-12-05", sentAt: "2026-12-05", signedAt: "", fields: { clientName: "보보차이나", clientCeo: "왕리", clientBizNo: "000-00-00000", clientPhone: "010-****-7781", clientAddr: "대구 중구 동성로1길 00, 2층", clientManager: "왕 사장", startDate: "2027-01-01", endDate: "2027-12-31", fee: 900000, payDay: "10", scope: ["네이버 플레이스 최적화", "블로그 체험단 운영"], deliverables: "월간 성과 리포트" } },
    { id: "ctn-honmi", tpl: "ct-marketing", clientId: "cl-honmi", title: "혼미 대구교동점 마케팅 대행 위탁 계약서", status: "서명요청", amount: 1400000, createdAt: "2026-12-08", sentAt: "2026-12-08", signedAt: "", fields: { clientName: "혼미 대구교동점", clientCeo: "최윤아", clientBizNo: "000-00-00000", clientPhone: "010-****-8890", clientAddr: "대구 중구 동성로2길 00, 1층", clientManager: "최 대표", startDate: "2026-12-15", endDate: "2027-12-14", fee: 1400000, payDay: "5", scope: ["네이버 플레이스 최적화", "블로그 체험단 운영", "키워드 순위 리포트", "릴스 콘텐츠 제작"], deliverables: "월간 성과 리포트, 체험단 결과보고서, 릴스 월 2편", note: "오픈 기념 12월 대행료 50% 감면" } },
    { id: "ctn-jsgarden", tpl: "ct-marketing", clientId: "cl-jsgarden", title: "js가든 송도점 마케팅 대행 위탁 계약서", status: "작성중", amount: 1200000, createdAt: "2026-12-06", sentAt: "", signedAt: "", fields: { clientName: "js가든 송도점", clientCeo: "제이슨", clientBizNo: "000-00-00000", clientPhone: "010-****-9910", clientAddr: "인천 연수구 컨벤시아대로 00, 1층", clientManager: "제이슨", startDate: "2026-12-22", endDate: "2027-12-21", fee: 1200000, payDay: "5", scope: ["네이버 플레이스 최적화", "블로그 체험단 운영", "릴스 콘텐츠 제작"], deliverables: "월간 성과 리포트, 체험단 결과보고서" } },
    { id: "ctn-khs", tpl: "ct-blog-consent", clientId: "cl-blogger-khs", title: "노리터 부산서면점 체험단 동의서 · 김혜수", status: "서명완료", amount: 120000, createdAt: "2026-11-28", sentAt: "2026-11-28", signedAt: "2026-11-29", fields: { store: "노리터 부산서면점", campaign: "노리터 부산서면점 12월 블로그 체험단", name: "김혜수", phone: "010-****-3345", blog: "blog.naver.com/hyesu_log", visitDate: "2026-12-03", dueDate: "2026-12-10", keywords: "부산 실내 데이트, 서면역, 이색 카페", offer: "2인 식사 + 주류 1병 (약 12만 원 상당)", penalty: 120000, manager: "유영" } },
    { id: "ctn-pes", tpl: "ct-blog-consent", clientId: "cl-blogger-pes", title: "혼미 대구교동점 체험단 동의서 · 박은송", status: "서명완료", amount: 100000, createdAt: "2026-12-06", sentAt: "2026-12-06", signedAt: "2026-12-07", fields: { store: "혼미 대구교동점", campaign: "혼미 대구교동점 12월 오픈 체험단", name: "박은송", phone: "010-****-5567", blog: "blog.naver.com/luv_co0807", visitDate: "2026-12-21", dueDate: "2026-12-28", keywords: "대구 교동 이자카야, 대구 교동 술집", offer: "2인 식사 + 사케 1병 (약 10만 원 상당)", penalty: 100000, manager: "유영" } },
    { id: "ctn-jsm", tpl: "ct-reels", clientId: "cl-blogger-jsm", title: "노리터 서면점 릴스 제작 동의서 · 이지민", status: "서명완료", amount: 300000, createdAt: "2026-12-01", sentAt: "2026-12-01", signedAt: "2026-12-02", fields: { brand: "노리터 부산서면점", influencer: "이지민", channel: "instagram.com/jimin_daily", followers: "8,200", shootDate: "2026-12-03", uploadDue: "2026-12-09", count: "1", fee: 300000, usagePeriod: "12개월", exclusive: "30일" } },
    { id: "ctn-haneul", tpl: "ct-freelance", clientId: "cl-freelancer", title: "에디터 업무 위촉 계약서 · 정하늘", status: "서명완료", amount: 1200000, createdAt: "2026-10-01", sentAt: "2026-10-01", signedAt: "2026-10-02", fields: { name: "정하늘", residentNo: "900101-0******", phone: "010-****-6623", email: "haneul@example.com", task: "체험단 포스팅 검수, 통합 관리 대장 업데이트(주 3회), 원고 교정", startDate: "2026-10-01", endDate: "2027-03-31", payType: "월 정액", pay: 1200000, payDay: "10" } }
  ];

  var docs = [
    { id: "doc-wagzag-report", tpl: "dg-report", clientId: "cl-wagzag", title: "와그자그 교동점 2026년 11월 성과 리포트", status: "발송", createdAt: "2026-12-01", views: 4, clicks: 2, fields: { client: "와그자그 교동점", month: "2026년 11월", rank: "'대구 교동 술집' 30위 (전월 33위 → 5계단 상승)", campaign: "15명 참여 · 합산 방문자 5,035명", clientUrl: "https://hya910819.github.io/growthkorea/client/" } },
    { id: "doc-khs-guide", tpl: "dg-signup", clientId: "cl-blogger-khs", title: "노리터 부산서면점 체험단 선정 안내 · 김혜수", status: "발송", createdAt: "2026-11-29", views: 3, clicks: 1, fields: { name: "김혜수", store: "노리터 부산서면점", campaign: "노리터 부산서면점 12월 블로그 체험단", visitDate: "2026-12-03", visitTime: "19:00", people: "2인", addr: "부산 부산진구 서면로 00, 2층", parking: "인근 공영주차장 1시간 지원", manager: "유영 · 053-000-0000" } },
    { id: "doc-jsm-revision", tpl: "dg-revision", clientId: "cl-blogger-jsm", title: "노리터 부산서면점 포스팅 수정 요청 · 이지민", status: "발송", createdAt: "2026-12-04", views: 1, clicks: 0, fields: { name: "이지민", store: "노리터 부산서면점", postUrl: "blog.naver.com/jimin_daily/00000000", reason: "필수 키워드 2개가 본문에 없고, 대가성 문구가 빠져 있습니다.", request: "'부산 실내 데이트', '서면역' 키워드를 본문에 한 번씩 넣고, 글 하단에 대가성 문구 한 줄을 추가해 주세요.", due: "2026-12-09" } },
    { id: "doc-honmi-onboard", tpl: "dg-onboarding", clientId: "cl-honmi", title: "혼미 대구교동점 온보딩 안내", status: "작성", createdAt: "2026-12-08", views: 0, clicks: 0, fields: { client: "혼미 대구교동점", manager: "유영", start: "2026-12-15", report: "2027-01-05", channel: "네이버 플레이스 · 블로그 체험단" } }
  ];

  var messages = [
    { id: "mg-1", tpl: "mt-report", clientId: "cl-wagzag", docId: "doc-wagzag-report", status: "발송완료", sentAt: "2026-12-01 10:12", to: "010-****-5844", simulated: true, text: "안녕하세요 와그자그 교동점 대표님, 그로스코리아입니다.\n2026년 11월 성과 리포트가 준비되었습니다.\n\n▸ 플레이스 노출: '대구 교동 술집' 30위 (전월 33위 → 5계단 상승)\n▸ 블로그 체험단: 15명 참여 · 합산 방문자 5,035명\n\n아래 버튼에서 상세 내용을 확인하실 수 있습니다." },
    { id: "mg-2", tpl: "mt-signup", clientId: "cl-blogger-khs", docId: "doc-khs-guide", status: "발송완료", sentAt: "2026-11-29 18:40", to: "010-****-3345", simulated: true, text: "안녕하세요 김혜수님, 그로스코리아입니다.\n노리터 부산서면점 블로그 체험단에 선정되셨습니다.\n\n▸ 방문일: 2026. 12. 3.\n▸ 방문시간: 19:00\n▸ 주소: 부산 부산진구 서면로 00, 2층\n\n방문 전 아래 안내를 꼭 확인해 주세요." },
    { id: "mg-3", tpl: "mt-revision", clientId: "cl-blogger-jsm", docId: "doc-jsm-revision", status: "발송완료", sentAt: "2026-12-04 14:20", to: "010-****-4458", simulated: true, text: "안녕하세요 이지민님, 그로스코리아입니다.\n노리터 부산서면점 포스팅 검수 결과 수정이 필요해 연락드립니다." }
  ];

  var activity = [
    { at: "2026-12-08 15:42", kind: "계약", text: "혼미 대구교동점 마케팅 대행 계약서 서명 요청 발송", clientId: "cl-honmi" },
    { at: "2026-12-08 11:20", kind: "CRM", text: "박은송 체험단 12/21 방문 일정 확정 메모 추가", clientId: "cl-blogger-pes" },
    { at: "2026-12-07 17:05", kind: "계약", text: "노리터 홍대점 재계약서 서명 요청 발송", clientId: "cl-noliter-hd" },
    { at: "2026-12-06 16:10", kind: "문서", text: "혼미 대구교동점 온보딩 안내 문서 생성", clientId: "cl-honmi" },
    { at: "2026-12-04 14:20", kind: "알림톡", text: "이지민님께 포스팅 수정 요청 알림톡 발송(시뮬레이션)", clientId: "cl-blogger-jsm" },
    { at: "2026-12-03 10:05", kind: "CRM", text: "룸의정석 모란점 계약 종료 6개월 전 안내 준비", clientId: "cl-rooms-mr" }
  ];

  var sql = [
    "-- GROWTH KOREA OPS · Supabase 스키마 (v1)",
    "create table if not exists ops_clients (",
    "  id text primary key,",
    "  name text not null,",
    "  brand text, branch text, type text, category text, region text,",
    "  status text not null default '상담중',",
    "  fee integer default 0,",
    "  contract_start date, contract_end date,",
    "  manager text, owner text, phone text, email text, campaign text,",
    "  channels jsonb default '[]', keywords jsonb default '[]',",
    "  memo text, last_contact date,",
    "  created_at timestamptz default now()",
    ");",
    "",
    "create table if not exists ops_contracts (",
    "  id text primary key,",
    "  template_id text not null,",
    "  client_id text references ops_clients(id) on delete set null,",
    "  title text not null,",
    "  status text not null default '작성중',",
    "  amount integer default 0,",
    "  fields jsonb not null default '{}',",
    "  body_html text,",
    "  signatures jsonb default '[]',",
    "  created_at timestamptz default now(),",
    "  sent_at timestamptz, signed_at timestamptz",
    ");",
    "",
    "create table if not exists ops_documents (",
    "  id text primary key,",
    "  template_id text not null,",
    "  client_id text references ops_clients(id) on delete set null,",
    "  title text not null,",
    "  fields jsonb not null default '{}',",
    "  status text default '작성',",
    "  created_at timestamptz default now()",
    ");",
    "",
    "create table if not exists ops_messages (",
    "  id text primary key,",
    "  template_id text, client_id text, document_id text,",
    "  to_phone text, status text, simulated boolean default true,",
    "  body text, sent_at timestamptz default now()",
    ");",
    "",
    "create table if not exists ops_events (",
    "  id bigserial primary key,",
    "  document_id text, contract_id text,",
    "  event text not null,  -- view / click / sign / send",
    "  meta jsonb default '{}',",
    "  created_at timestamptz default now()",
    ");",
    "",
    "-- 공개 서명·문서 링크용 최소 권한 (데모)",
    "-- 실제 운영에서는 아래 select 정책 대신, 서명 토큰을 검증하는 Edge Function(RPC)만 anon에 허용하세요.",
    "alter table ops_contracts enable row level security;",
    "create policy \"anon_sign_insert\" on ops_contracts for insert to anon with check (true);",
    "create policy \"anon_read_all\" on ops_contracts for select to anon using (true);"
  ].join("\n");

  window.GK_DATA = {
    company: COMPANY,
    contractTemplates: contractTemplates,
    docTemplates: docTemplates,
    msgTemplates: msgTemplates,
    seed: { clients: clients, contracts: contracts, docs: docs, messages: messages, activity: activity },
    sql: sql
  };
})();
