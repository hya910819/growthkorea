#!/usr/bin/env python3
"""그로스코리아 OPS (/ops/) 로컬 검증 — 실제 Chromium

    LD_LIBRARY_PATH=/workspace/.cache/chromedeps/usr/lib/x86_64-linux-gnu python3 verify_ops.py

확인 항목
  1) 대시보드 · KPI · 파이프라인 · 추천 카드
  2) 전자계약 — 목록/서식 4종/계약서 상세/인쇄 버튼/새 계약서 3단계 저장
  3) 서명 링크 복사 → ?sign= 페이지 캔버스 서명 → 완료 화면 → 상태 반영
  4) CRM — 목록/보드 4단계, 상세 드로어(개요·문서함·추천), 메모 저장, 상태 변경
  5) 알림톡 — 템플릿 6종, 실시간 미리보기(변수 반영), 시뮬레이션 발송, 문서 생성
  6) 안내페이지 ?doc= 뷰어 · 설정(Supabase SQL)
  7) 콘솔 오류 0 · 페이지 오류 0 · 실패 요청 0
  8) 데스크톱 1440×900 / 모바일 390×844 가로 스크롤 0
결과: preview/ops-desktop.png · preview/ops-mobile.png · preview/ops-sign.png · verify_ops-report.json
"""
import http.server
import json
import socketserver
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
PREVIEW = ROOT / "preview"
PORT = 8848
BASE = f"http://127.0.0.1:{PORT}"
APP = BASE + "/ops/"

checks = []
console_errors, page_errors, failed_local = [], [], []
dialog_messages = []


def serve():
    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(ROOT), **kw)

        def log_message(self, *args):
            pass

    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", PORT), Handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def check(name, ok, detail=""):
    checks.append({"name": name, "ok": bool(ok), "detail": str(detail)[:400]})
    print(("PASS " if ok else "FAIL ") + name + ((" · " + str(detail)[:160]) if detail != "" else ""))
    return bool(ok)


def attach(page, tag):
    def on_console(m):
        if m.type == "error":
            console_errors.append({"screen": tag, "text": m.text[:300]})

    def on_page(e):
        page_errors.append({"screen": tag, "text": str(e)[:300]})

    def on_failed(req):
        if req.url.startswith(BASE):
            failed_local.append({"screen": tag, "url": req.url, "err": (req.failure or "")})

    def on_dialog(d):
        dialog_messages.append(d.message[:120])
        d.accept()

    page.on("console", on_console)
    page.on("pageerror", on_page)
    page.on("requestfailed", on_failed)
    page.on("dialog", on_dialog)


def hscroll(page):
    return page.evaluate("Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)")


def main():
    PREVIEW.mkdir(exist_ok=True)
    httpd = serve()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
        page = ctx.new_page()
        attach(page, "desktop")

        # ---------------------------------------------------------------- 대시보드
        resp = page.goto(APP, wait_until="networkidle")
        page.wait_for_timeout(500)
        check("GET /ops/ 200", resp.status == 200, resp.status)
        check("타이틀", "그로스코리아 OPS" in page.title(), page.title())
        check("KPI 4개", page.locator(".kpi").count() == 4, page.locator(".kpi").count())
        check("인사말", "처리할 일" in page.inner_text(".greet h1"), page.inner_text(".greet h1")[:60])
        check("오늘 할 일 추천", page.locator(".todo").count() >= 3, page.locator(".todo").count())
        check("파이프라인 4단계", page.locator(".fun-row").count() == 4)
        check("서명 대기 카드", page.locator(".mini-row").count() >= 3)
        check("데스크톱 가로 스크롤 없음", hscroll(page) <= 1440, hscroll(page))
        page.screenshot(path=str(PREVIEW / "ops-desktop.png"), full_page=True)

        # ---------------------------------------------------------------- 라우팅
        for route, title in [("#/contracts", "전자계약"), ("#/crm", "거래처 CRM"),
                             ("#/messages", "알림톡·안내페이지"), ("#/settings", "설정")]:
            page.goto(APP + route, wait_until="networkidle")
            page.wait_for_timeout(250)
            check(f"탭 이동 {route}", page.inner_text("#tbTitle") == title, page.inner_text("#tbTitle"))

        # ---------------------------------------------------------------- 전자계약
        page.goto(APP + "#/contracts", wait_until="networkidle")
        page.wait_for_timeout(300)
        check("계약서 10건", page.locator(".ct-card").count() == 10, page.locator(".ct-card").count())
        check("서식 4종", page.locator(".tpl-grid .tpl-card").count() == 4)
        page.locator(".ct-card").first.click()
        page.wait_for_timeout(400)
        check("계약서 상세 모달", page.locator(".modal").count() == 1)
        check("계약서 본문 h1", page.locator(".modal .doc-sheet h1").first.inner_text().strip() != "",
              page.locator(".modal .doc-sheet h1").first.inner_text()[:40])
        check("계약서 조항", page.locator(".modal .doc-art").count() >= 5, page.locator(".modal .doc-art").count())
        check("인쇄 버튼", page.locator(".modal [data-act='print-contract']").count() == 1)
        check("서명 링크 버튼", page.locator(".modal [data-act='copy-sign']").count() == 1)
        page.locator(".modal [data-act='print-contract']").click()
        page.wait_for_timeout(400)
        check("인쇄용 레이아웃 생성", page.locator("#printRoot .doc-sheet").count() == 1,
              page.locator("#printRoot .print-head img").count())
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        check("ESC로 모달 닫기", page.locator("#overlayRoot > *").count() == 0)

        # 서명 링크 복사 (클립보드) — 기존 서명 대기 계약
        page.goto(APP + "#/contracts", wait_until="networkidle")
        page.locator(".ct-card", has_text="혼미").first.click()
        page.wait_for_timeout(300)
        page.locator(".modal [data-act='copy-sign']").click()
        page.wait_for_timeout(500)
        clip = page.evaluate("navigator.clipboard.readText()")
        check("서명 링크 클립보드 복사", "?sign=" in clip and "#c=" in clip, clip[:80])
        sign_url = clip
        page.keyboard.press("Escape")

        # 새 계약서 마법사
        page.locator("[data-act='new-contract']").first.click()
        page.wait_for_timeout(350)
        check("마법사 1단계", page.locator(".modal .steps").count() == 1)
        page.locator(".modal .tpl-card[data-tpl='ct-blog-consent']").click()
        page.wait_for_timeout(350)
        check("마법사 2단계 폼", page.locator(".modal [data-field='name']").count() == 1)
        page.fill(".modal [data-field='store']", "테스트 매장 교동점")
        page.fill(".modal [data-field='name']", "홍서연")
        page.fill(".modal [data-field='phone']", "010-0000-0000")
        page.fill(".modal [data-field='visitDate']", "2026-12-18")
        page.fill(".modal [data-field='dueDate']", "2026-12-25")
        page.fill(".modal [data-field='keywords']", "대구 교동 술집, 동성로 술집")
        page.fill(".modal [data-field='offer']", "2인 식사 + 주류 1병")
        page.locator(".modal [data-act='wiz-next']").click()
        page.wait_for_timeout(400)
        check("필수 항목 검증", page.locator(".modal .steps").count() == 1 and "필수 항목" in page.inner_text("#toastWrap"),
              page.inner_text("#toastWrap")[:60])
        page.fill(".modal [data-field='campaign']", "테스트 매장 12월 블로그 체험단")
        page.locator(".modal [data-act='wiz-next']").click()
        page.wait_for_timeout(400)
        check("마법사 3단계 미리보기", "테스트 매장 교동점" in page.inner_text(".modal .doc-sheet"),
              page.locator(".modal .doc-sheet h1").first.inner_text()[:40])
        page.locator(".modal [data-act='wiz-save']").click()
        page.wait_for_timeout(600)
        cnt = page.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).contracts.length")
        check("계약서 저장 (10→11)", cnt == 11, cnt)
        check("저장 후 상세 열림", page.locator(".modal .doc-sheet").count() == 1)

        # 본문 직접 수정
        page.locator(".modal [data-act='contract-body-edit']").click()
        page.wait_for_timeout(200)
        check("본문 contenteditable", page.get_attribute(".modal .doc-sheet", "contenteditable") == "true")
        page.locator(".modal [data-act='contract-body-save']").click()
        page.wait_for_timeout(300)
        check("본문 저장 후 재렌더", page.locator(".modal .doc-sheet").count() == 1)

        # ---------------------------------------------------------------- 서명 페이지
        page.keyboard.press("Escape")
        page.goto(APP + "#/contracts", wait_until="networkidle")
        page.locator(".ct-card", has_text="혼미").first.click()
        page.wait_for_timeout(300)
        page.locator(".modal [data-act='copy-sign']").click()
        page.wait_for_timeout(400)
        sign_url = page.evaluate("navigator.clipboard.readText()")
        page.keyboard.press("Escape")

        sp = ctx.new_page()
        attach(sp, "sign")
        sp.goto(sign_url, wait_until="networkidle")
        sp.wait_for_timeout(500)
        check("서명 페이지 본문", "마케팅 대행 위탁 계약서" in sp.inner_text(".doc-sheet"),
              sp.inner_text(".doc-sheet h1")[:40])
        check("서명 캔버스", sp.locator("#signPad").count() == 1)
        sp.screenshot(path=str(PREVIEW / "ops-sign.png"), full_page=False)
        box = sp.locator("#signPad").bounding_box()
        sp.mouse.move(box["x"] + 30, box["y"] + 90)
        sp.mouse.down()
        for i in range(1, 24):
            sp.mouse.move(box["x"] + 30 + i * 8, box["y"] + 90 - (i % 6) * 9)
        sp.mouse.up()
        sp.wait_for_timeout(200)
        check("서명 스트로크 기록", sp.locator("#padWrap.drawn").count() == 1)
        sp.fill("#signName", "최윤아")
        sp.check("#agAll")
        sp.click("#signSubmit")
        sp.wait_for_timeout(700)
        check("서명 완료 화면", "서명이 완료되었습니다" in sp.inner_text("body"),
              sp.inner_text("h1")[:40])
        check("서명 이미지 생성", sp.locator(".done-sign img").count() == 1)
        check("결과 코드", len(sp.input_value("#resultCode")) > 50, len(sp.input_value("#resultCode")))
        sp.screenshot(path=str(PREVIEW / "ops-sign-done.png"), full_page=True)

        page.reload(wait_until="networkidle")
        page.wait_for_timeout(400)
        st = page.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).contracts.filter(c=>c.title.includes('혼미'))[0].status")
        check("서명 후 계약 상태 반영", st == "서명완료", st)

        # ---------------------------------------------------------------- CRM
        page.goto(APP + "#/crm", wait_until="networkidle")
        page.wait_for_timeout(300)
        check("CRM 목록 19행", page.locator("#crmRows tr").count() == 19, page.locator("#crmRows tr").count())
        page.locator("#crmRows tr").first.click()
        page.wait_for_timeout(400)
        check("CRM 드로어", page.locator(".drawer").count() == 1)
        check("드로어 탭 3개", page.locator(".dtab").count() == 3)
        check("상담 이력", page.locator(".drawer .timeline .tl-item").count() >= 1)
        page.fill("#memoInput", "12월 둘째 주 연말 프로모션 문구 전달 예정")
        page.locator(".drawer [data-act='memo-save']").click()
        page.wait_for_timeout(500)
        check("메모 저장", "연말 프로모션" in page.inner_text(".drawer .timeline"),
              page.inner_text(".drawer .timeline")[:80])
        page.locator(".dtab", has_text="문서함").click()
        page.wait_for_timeout(400)
        check("문서함 항목", page.locator(".drawer .lib-item").count() >= 2, page.locator(".drawer .lib-item").count())
        page.locator(".dtab", has_text="추천").click()
        page.wait_for_timeout(300)
        check("AI 추천 카드", page.locator(".drawer .ai-card").count() >= 1)
        page.select_option(".drawer-foot select", "재계약예정")
        page.wait_for_timeout(500)
        check("파이프라인 상태 변경", "재계약예정" in page.inner_text(".drawer .drawer-head"),
              page.inner_text(".drawer .drawer-head")[:60])
        page.locator(".drawer [data-act='close-drawer']").click()
        page.wait_for_timeout(200)
        page.locator("[data-act='crm-view'][data-view='board']").click()
        page.wait_for_timeout(400)
        check("보드 4컬럼", page.locator(".board .col").count() == 4)

        # ---------------------------------------------------------------- 알림톡
        page.goto(APP + "#/messages", wait_until="networkidle")
        page.wait_for_timeout(400)
        check("알림톡 템플릿 6종", page.locator(".tpl-grid .tpl-card").count() == 6)
        check("카카오 미리보기", page.locator("#kbText").count() == 1)
        check("변수 자동 채움", "김혜수" in page.inner_text("#kbText"), page.inner_text("#kbText")[:50])
        page.fill("[data-var='이름']", "박은송")
        page.wait_for_timeout(250)
        check("변수 실시간 반영", "박은송" in page.inner_text("#kbText"), page.inner_text("#kbText")[:50])
        page.select_option("[data-act='msg-client']", "cl-blogger-pes")
        page.wait_for_timeout(400)
        check("CRM 연락처 선택 반영", "박은송" in page.inner_text("#kbText"))
        before_docs = page.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).docs.length")
        page.locator("[data-act='msg-send']").click()
        page.wait_for_timeout(900)
        after_docs = page.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).docs.length")
        check("알림톡 발송(시뮬레이션)로 문서 생성", after_docs == before_docs + 1, f"{before_docs}→{after_docs}")
        check("발송 확인 다이얼로그", any("시뮬레이션" in m for m in dialog_messages), dialog_messages[-1:])
        check("발송 후 문서 미리보기", page.locator(".modal .guide-sheet").count() == 1)
        page.keyboard.press("Escape")
        page.wait_for_timeout(200)
        page.locator("[data-act='log-sim']").click()
        page.wait_for_timeout(400)
        check("열람 로그 시뮬레이션", "열람" in page.inner_text("#toastWrap"), page.inner_text("#toastWrap")[:60])

        # ---------------------------------------------------------------- 안내페이지 뷰어
        doc_id = page.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).docs[0].id")
        page.goto(APP + "?doc=" + doc_id, wait_until="networkidle")
        page.wait_for_timeout(400)
        views_before = page.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).docs[0].views")
        page.reload(wait_until="networkidle")
        page.wait_for_timeout(400)
        views_after = page.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).docs[0].views")
        check("열람 수 기록", views_after == views_before + 1, f"{views_before}→{views_after}")
        check("?doc= 안내페이지 렌더", page.locator(".guide-sheet").count() == 1)
        check("안내페이지 히어로", page.locator(".guide-hero h1").count() == 1,
              page.inner_text(".guide-hero h1")[:40])
        check("자세히 보기 CTA", page.locator(".guide-cta a").count() >= 1)

        # 없는 계약서 서명 링크
        page.goto(APP + "?sign=ctn-없는계약", wait_until="networkidle")
        page.wait_for_timeout(300)
        check("없는 계약 링크 안내", "찾을 수 없습니다" in page.inner_text("body"))

        # ---------------------------------------------------------------- 설정
        page.goto(APP + "#/settings", wait_until="networkidle")
        page.wait_for_timeout(300)
        check("Supabase SQL 스키마", "ops_contracts" in page.inner_text("#sqlBox"))
        page.fill("#sbUrl", "https://example.supabase.co")
        page.fill("#sbKey", "anon-test-key")
        page.locator("[data-act='save-settings']").first.click()
        page.wait_for_timeout(400)
        saved = page.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).settings.supabaseUrl")
        check("설정 저장", saved == "https://example.supabase.co", saved)
        page.fill("#coTel", "053-123-4567")
        page.locator("[data-act='save-company']").click()
        page.wait_for_timeout(400)
        page.goto(APP + "#/contracts", wait_until="networkidle")
        page.locator(".ct-card", has_text="와그자그 교동점 마케팅").first.click()
        page.wait_for_timeout(400)
        check("회사 정보가 계약서에 반영", "053-123-4567" in page.inner_text(".modal .doc-sheet"),
              page.inner_text(".modal .doc-parties")[:120])
        page.keyboard.press("Escape")
        page.goto(APP + "#/settings", wait_until="networkidle")
        page.wait_for_timeout(400)
        page.screenshot(path=str(PREVIEW / "ops-settings.png"), full_page=False)

        # ---------------------------------------------------------------- 모바일
        m = ctx.new_page()
        m.set_viewport_size({"width": 390, "height": 844})
        attach(m, "mobile")
        m.goto(APP, wait_until="networkidle")
        m.wait_for_timeout(500)
        check("모바일 가로 스크롤 없음(대시보드)", hscroll(m) <= 391, hscroll(m))
        check("모바일 하단 탭바", m.locator(".tabbar").is_visible())
        check("모바일 상단 메뉴 버튼", m.locator("#menuBtn").is_visible())
        m.screenshot(path=str(PREVIEW / "ops-mobile-full.png"), full_page=True)
        m.locator("#menuBtn").click()
        m.wait_for_timeout(400)
        check("모바일 사이드 드로어", m.evaluate("document.body.classList.contains('nav-open')"))
        check("모바일 메뉴 배경 닫기", m.locator("#navScrim").is_visible())
        m.locator("#navScrim").click(position={"x": 368, "y": 400})
        m.wait_for_timeout(300)
        check("모바일 메뉴 닫힘", not m.evaluate("document.body.classList.contains('nav-open')"))

        m.goto(APP + "#/contracts", wait_until="networkidle")
        m.wait_for_timeout(300)
        total_ct = m.evaluate("JSON.parse(localStorage.getItem('gk.ops.v1')).contracts.length")
        check("모바일 계약 목록", m.locator(".ct-card").count() == total_ct, m.locator(".ct-card").count())
        check("모바일 계약 가로 스크롤 없음", hscroll(m) <= 391, hscroll(m))
        m.locator(".ct-card").first.click()
        m.wait_for_timeout(400)
        mw = m.locator(".modal").bounding_box()
        check("모바일 계약 모달 폭", mw and mw["width"] <= 390, mw["width"] if mw else None)
        m.screenshot(path=str(PREVIEW / "ops-mobile-contract.png"), full_page=False)
        m.keyboard.press("Escape")

        m.goto(APP + "#/crm", wait_until="networkidle")
        m.wait_for_timeout(300)
        m.locator("#crmCards .cc").first.click()
        m.wait_for_timeout(400)
        dw = m.locator(".drawer").bounding_box()
        check("모바일 CRM 드로어 전체 폭", dw and dw["width"] <= 390, dw["width"] if dw else None)
        check("모바일 드로어 가로 스크롤 없음", hscroll(m) <= 391, hscroll(m))
        m.screenshot(path=str(PREVIEW / "ops-mobile-crm.png"), full_page=False)
        m.locator(".drawer [data-act='close-drawer']").click()

        m.goto(APP + "#/messages", wait_until="networkidle")
        m.wait_for_timeout(400)
        check("모바일 알림톡 가로 스크롤 없음", hscroll(m) <= 391, hscroll(m))
        check("모바일 카카오 미리보기", m.locator("#kbText").is_visible())
        m.locator(".preview-col").scroll_into_view_if_needed()
        m.wait_for_timeout(400)
        m.screenshot(path=str(PREVIEW / "ops-mobile-messages.png"), full_page=False)

        # 모바일 서명 페이지 (아직 서명하지 않은 계약)
        mob_sign = m.evaluate("""() => {
            const s = JSON.parse(localStorage.getItem('gk.ops.v1'));
            const c = s.contracts.find(x => x.status === '서명요청') || s.contracts[0];
            const p = btoa(unescape(encodeURIComponent(JSON.stringify({id:c.id,tpl:c.tpl,title:c.title,amount:c.amount,fields:c.fields,createdAt:c.createdAt})))).replace(/=+$/,'');
            return location.origin + location.pathname + '?sign=' + encodeURIComponent(c.id) + '#c=' + p;
        }""")
        m.goto(mob_sign, wait_until="networkidle")
        m.wait_for_timeout(400)
        check("모바일 서명 캔버스", m.locator("#signPad").is_visible())
        check("모바일 서명 바로가기 버튼", m.locator(".sign-fab").is_visible())
        check("모바일 서명 가로 스크롤 없음", hscroll(m) <= 391, hscroll(m))
        m.screenshot(path=str(PREVIEW / "ops-mobile-sign.png"), full_page=False)

        # ---------------------------------------------------------------- 중간 해상도 반응형
        rp = ctx.new_page()
        attach(rp, "responsive")
        for w in [360, 768, 1024, 1280]:
            rp.set_viewport_size({"width": w, "height": 900})
            bad = []
            for route in ["", "#/contracts", "#/crm", "#/messages"]:
                rp.goto(APP + route, wait_until="networkidle")
                rp.wait_for_timeout(200)
                sw = hscroll(rp)
                if sw > w + 1:
                    bad.append(((route or "dashboard"), sw))
            check(f"반응형 가로 스크롤 없음 {w}px", not bad, bad)

        # ---------------------------------------------------------------- 최종 스크린샷 (저장값 없는 새 브라우저)
        shots = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        mp = shots.new_page()
        attach(mp, "shot-mobile")
        mp.goto(APP, wait_until="networkidle")
        mp.wait_for_timeout(700)
        mp.screenshot(path=str(PREVIEW / "ops-mobile.png"), full_page=False)
        mp.goto(APP + "#/contracts", wait_until="networkidle")
        mp.wait_for_timeout(400)
        mp.screenshot(path=str(PREVIEW / "ops-mobile-contracts.png"), full_page=False)

        dctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
        dp = dctx.new_page()
        attach(dp, "shot-desktop")
        dp.goto(APP + "#/contracts", wait_until="networkidle")
        dp.wait_for_timeout(400)
        dp.locator(".ct-card").first.click()
        dp.wait_for_timeout(500)
        dp.screenshot(path=str(PREVIEW / "ops-contract.png"), full_page=False)
        dp.keyboard.press("Escape")
        dp.goto(APP + "?doc=doc-wagzag-report", wait_until="networkidle")
        dp.wait_for_timeout(500)
        dp.screenshot(path=str(PREVIEW / "ops-guide.png"), full_page=True)

        # ---------------------------------------------------------------- 오류 집계
        check("콘솔 오류 0", len(console_errors) == 0, console_errors[:2])
        check("페이지 오류 0", len(page_errors) == 0, page_errors[:2])
        check("로컬 실패 요청 0", len(failed_local) == 0, failed_local[:2])

        browser.close()
    httpd.shutdown()

    passed = sum(1 for c in checks if c["ok"])
    report = {
        "checked_at": "2026-12-08",
        "total": len(checks),
        "passed": passed,
        "failed": len(checks) - passed,
        "console_errors": console_errors,
        "page_errors": page_errors,
        "failed_requests": failed_local,
        "checks": checks,
    }
    (ROOT / "verify_ops-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n{passed}/{len(checks)} 통과 · 콘솔 오류 {len(console_errors)} · 페이지 오류 {len(page_errors)} · 실패 요청 {len(failed_local)}")
    print("결과: verify_ops-report.json · preview/ops-*.png")
    return 0 if passed == len(checks) else 1


if __name__ == "__main__":
    raise SystemExit(main())
