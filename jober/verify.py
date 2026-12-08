#!/usr/bin/env python3
"""
그로스워크(GrowthWork) 랜딩 + 워크스페이스 검증.

사용법
    cd work/growthkorea-pages
    python3 -m http.server 8765 --bind 127.0.0.1 &      # 저장소 루트에서
    LD_LIBRARY_PATH=/workspace/.cache/chromedeps/usr/lib/x86_64-linux-gnu \
        python3 jober/verify.py [--base http://127.0.0.1:8765/jober/]

확인 항목: 콘솔·페이지 오류 0, 외부 요청 0, 가로 스크롤 0(6개 폭),
랜딩의 모든 탭·모달·데모(알림톡·계약 서명·HR 승인·CRM 이동·요금 토글),
워크스페이스의 발송·계약 발급·서명·연차 승인·CRM 단계 변경·설정 저장·새로고침 유지.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
PREVIEW = ROOT.parent / "preview"
results: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((name, bool(ok), detail))
    mark = "PASS" if ok else "FAIL"
    print(f"[{mark}] {name}" + (f" — {detail}" if detail and not ok else ""))


def reveal_all(pg, steps: int = 14) -> None:
    """스크롤 리빌(.rv)을 모두 발동시켜 전체 페이지 캡처가 비지 않게 한다."""
    total = pg.evaluate("document.body.scrollHeight")
    for i in range(steps + 1):
        pg.evaluate(f"window.scrollTo(0, {int(total * i / steps)})")
        pg.wait_for_timeout(110)
    pg.evaluate("window.scrollTo(0, 0)")
    pg.wait_for_timeout(450)


def run(base: str) -> int:
    console_errors: list[str] = []
    page_errors: list[str] = []
    failed_requests: list[str] = []
    external: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox"])

        def new_page(width: int, height: int, mobile: bool = False):
            ctx = browser.new_context(
                viewport={"width": width, "height": height},
                device_scale_factor=1,
                is_mobile=mobile,
                has_touch=mobile,
            )
            pg = ctx.new_page()
            pg.on("console", lambda m: console_errors.append(f"{m.type}: {m.text}") if m.type == "error" else None)
            pg.on("pageerror", lambda e: page_errors.append(f"{pg.url} :: {e} :: {getattr(e, 'stack', '')}"))
            pg.on("requestfailed", lambda r: failed_requests.append(f"{r.url} ({r.failure})"))
            pg.on("request", lambda r: external.append(r.url) if not r.url.startswith(("data:", "blob:")) and not r.url.startswith(base) else None)
            return ctx, pg

        # ------------------------------------------------------------------ PC 홈
        ctx, pg = new_page(1440, 900)
        pg.goto(base + "index.html", wait_until="networkidle")
        pg.wait_for_timeout(700)

        check("홈 · 제목", "그로스워크" in pg.title(), pg.title())
        check("홈 · 히어로 헤드라인", "한 곳에서" in pg.inner_text("h1"))
        check("홈 · 데스크톱 가로 스크롤 없음",
              pg.evaluate("document.documentElement.scrollWidth") <= 1440,
              str(pg.evaluate("document.documentElement.scrollWidth")))

        # 섹션 존재
        for sec in ["alimtalk", "contract", "hr", "crm", "cases", "security", "pricing"]:
            check(f"홈 · 섹션 #{sec}", pg.query_selector("#" + sec) is not None)

        # 네비 → 앵커 이동
        pg.click('.nav a[href="#pricing"]')
        pg.wait_for_timeout(900)
        check("홈 · 요금제 앵커 이동", pg.evaluate("location.hash") == "#pricing")

        # 허브 다이어그램
        nodes = pg.query_selector_all(".hub__node")
        check("홈 · 허브 노드 4개", len(nodes) == 4, str(len(nodes)))
        pg.click('.hub__node[data-node="2"]')
        pg.wait_for_timeout(900)
        check("홈 · 허브 노드 클릭 → 전자계약", pg.evaluate("location.hash") == "#contract")

        # 마퀴 2줄 (각 항목 중복 포함)
        pg.evaluate("document.querySelector('.trust').scrollIntoView()")
        pg.wait_for_timeout(600)
        mq1 = len(pg.query_selector_all("#mq1 .logo-pill"))
        mq2 = len(pg.query_selector_all("#mq2 .logo-pill"))
        check("홈 · 로고 마퀴 2줄", mq1 >= 20 and mq2 >= 20, f"{mq1}/{mq2}")
        cnt = pg.inner_text("#cnt")
        check("홈 · 도입 기업 카운터", cnt.replace(",", "").isdigit() and int(cnt.replace(",", "")) > 1000, cnt)

        # 알림톡 데모
        pg.eval_on_selector("#alimtalk", "el => el.scrollIntoView()")
        pg.wait_for_timeout(400)
        pg.click('.chip[data-alim="coupon"]')
        pg.wait_for_timeout(200)
        check("홈 · 알림톡 템플릿 전환", "쿠폰" in pg.inner_text("#alimDocTitle"))
        pg.click("#alimSend")
        pg.wait_for_timeout(300)
        check("홈 · 알림톡 발송", "발송 완료" in pg.inner_text("#alimBody"))
        pg.click("#alimBubbleSlot .mini-btn")
        pg.wait_for_timeout(300)
        check("홈 · 웹문서 열림", pg.is_visible("#alimDoc"))
        pg.click("#alimConfirm")
        pg.wait_for_timeout(300)

        # 전자계약 데모 + 서명 모달
        pg.eval_on_selector("#contract", "el => el.scrollIntoView()")
        pg.wait_for_timeout(300)
        pg.click("#ctSend")
        pg.wait_for_timeout(300)
        check("홈 · 서명 링크 표시", pg.is_visible("#ctLink"))
        pg.click("#ctOpen")
        pg.wait_for_timeout(400)
        check("홈 · 서명 모달 열림", pg.is_visible("#signModal .modal__panel"))
        box = pg.query_selector("#sigCanvas").bounding_box()
        pg.mouse.move(box["x"] + 30, box["y"] + 70)
        pg.mouse.down()
        for i in range(10):
            pg.mouse.move(box["x"] + 30 + i * 18, box["y"] + 70 + (12 if i % 2 else -12))
        pg.mouse.up()
        pg.check("#signAgree")
        pg.click("#signDone")
        pg.wait_for_timeout(400)
        check("홈 · 서명 완료 반영", pg.inner_text("#ctStatus") == "서명 완료", pg.inner_text("#ctStatus"))
        check("홈 · 문서함 자동 보관", pg.query_selector("#ctArchive .archive__row") is not None)

        # HR 데모
        pg.eval_on_selector("#hr", "el => el.scrollIntoView()")
        pg.wait_for_timeout(300)
        pg.click("#hrApprove")
        pg.wait_for_timeout(500)
        check("홈 · 연차 승인", "승인 완료" in pg.inner_text("#hrRowBadge"))
        check("홈 · 잔여 연차 차감", pg.inner_text("#hrBalance") == "9.5", pg.inner_text("#hrBalance"))
        check("홈 · 휴가 캘린더 반영", len(pg.query_selector_all("#calGrid .is-leave")) >= 3,
              str(len(pg.query_selector_all("#calGrid .is-leave"))))

        # CRM 데모: 카드 이동
        pg.eval_on_selector("#crm", "el => el.scrollIntoView()")
        pg.wait_for_timeout(300)
        before = pg.evaluate("[...document.querySelectorAll('.crm__col')].map(c=>c.querySelectorAll('.crm-card').length)")
        pg.click(".crm__col:nth-child(1) .crm-card")
        pg.wait_for_timeout(600)
        after = pg.evaluate("[...document.querySelectorAll('.crm__col')].map(c=>c.querySelectorAll('.crm-card').length)")
        check("홈 · CRM 카드 단계 이동", before != after, f"{before} → {after}")

        # 사례 탭
        pg.eval_on_selector("#cases", "el => el.scrollIntoView()")
        pg.wait_for_timeout(300)
        pg.click('.tab[data-case="agency"]')
        pg.wait_for_timeout(300)
        check("홈 · 업종 탭 전환", "모먼트에이전시" in pg.inner_text('.case-panel[data-panel="agency"]'))

        # 요금 토글
        pg.eval_on_selector("#pricing", "el => el.scrollIntoView()")
        pg.wait_for_timeout(300)
        pg.click('[data-billing="year"]')
        pg.wait_for_timeout(300)
        check("홈 · 연간 요금 반영", pg.inner_text(".plan--main .plan__price b") == "31,200",
              pg.inner_text(".plan--main .plan__price b"))

        # 문의 모달 검증
        pg.click('[data-open-contact]')
        pg.wait_for_timeout(400)
        check("홈 · 문의 모달 열림", pg.is_visible("#contactModal .modal__panel"))
        pg.click('#contactForm button[type="submit"]')
        pg.wait_for_timeout(300)
        bad = pg.evaluate("document.querySelectorAll('.field.bad').length")
        check("홈 · 문의 필수값 검증", bad >= 3, str(bad))
        pg.fill("#f-name", "이창희")
        pg.fill("#f-company", "그로스코리아")
        pg.fill("#f-phone", "010-8289-5844")
        pg.fill("#f-msg", "알림톡과 전자계약부터 도입하고 싶습니다.")
        pg.click('#contactForm button[type="submit"]')
        pg.wait_for_timeout(400)
        check("홈 · 문의 접수 확인", pg.query_selector("#cmSummary") is not None)
        check("홈 · 문의 요약 내용", "그로스코리아" in pg.inner_text("#cmSummary"))
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(300)
        check("홈 · ESC로 모달 닫힘", not pg.is_visible("#contactModal .modal__panel"))

        # 텍스트 품질
        body = pg.inner_text("body")
        for bad_txt in ["undefined", "NaN", "clamp设定", "Lorem", "TODO"]:
            check(f"홈 · '{bad_txt}' 없음", bad_txt not in body)
        check("홈 · 영문 표기 GROWTH KOREA 유지", "GrowthWork" in body and "GROSS" not in body)

        # 스크린샷
        PREVIEW.mkdir(parents=True, exist_ok=True)
        pg.goto(base + "index.html", wait_until="networkidle")
        pg.wait_for_timeout(900)
        reveal_all(pg)
        hidden_rv = pg.evaluate("document.querySelectorAll('.rv:not(.in)').length")
        check("홈 · 스크롤 리빌 전 섹션 노출", hidden_rv == 0, f"미노출 {hidden_rv}개")
        check("홈 · 보안 섹션 보임", pg.is_visible("#security .sec-card"))
        check("홈 · 요금제 보임", pg.is_visible(".plan--main"))
        pg.screenshot(path=str(PREVIEW / "jober-home-desktop.png"))
        pg.screenshot(path=str(PREVIEW / "jober-home-desktop-full.png"), full_page=True)
        ctx.close()

        # ------------------------------------------------------------------ 모바일 홈
        ctx, pg = new_page(390, 844, mobile=True)
        pg.goto(base + "index.html", wait_until="networkidle")
        pg.wait_for_timeout(700)
        check("홈 · 모바일 가로 스크롤 없음",
              pg.evaluate("document.documentElement.scrollWidth") <= 390,
              str(pg.evaluate("document.documentElement.scrollWidth")))
        pg.click("#burger")
        pg.wait_for_timeout(300)
        check("홈 · 모바일 드로어 열림", pg.is_visible("#drawer"))
        pg.click('#drawer a[href="#pricing"]')
        pg.wait_for_timeout(500)
        check("홈 · 드로어 링크 이동 후 닫힘", not pg.is_visible("#drawer"))
        pg.goto(base + "index.html", wait_until="networkidle")
        pg.wait_for_timeout(800)
        reveal_all(pg)
        pg.screenshot(path=str(PREVIEW / "jober-home-mobile.png"))
        pg.screenshot(path=str(PREVIEW / "jober-home-mobile-full.png"), full_page=True)
        ctx.close()

        # ------------------------------------------------------------------ 워크스페이스
        ctx, pg = new_page(1440, 900)
        pg.goto(base + "app.html", wait_until="networkidle")
        pg.wait_for_timeout(500)
        check("앱 · 대시보드 렌더", "이창희님" in pg.inner_text("#view"))
        check("앱 · 메뉴 6개", len(pg.query_selector_all("#nav button")) == 6,
              str(len(pg.query_selector_all("#nav button"))))
        kpi = pg.inner_text(".kpis")
        check("앱 · KPI 표시", "이번 달 알림톡" in kpi and "서명 대기 계약" in kpi)

        # 알림톡 발송 → 발송 내역 증가
        pg.click('[data-route="alimtalk"]')
        pg.wait_for_timeout(400)
        rows_before = len(pg.query_selector_all("table.tbl tbody tr"))
        pg.click('[data-tag="신규문의"]')
        pg.wait_for_timeout(200)
        pg.click('[data-act="sendAlim"]')
        pg.wait_for_timeout(500)
        rows_after = len(pg.query_selector_all("table.tbl tbody tr"))
        check("앱 · 알림톡 발송 이력 추가", rows_after == rows_before + 1, f"{rows_before} → {rows_after}")
        check("앱 · 발송 결과 패널", "발송 완료" in pg.inner_text("#sendResult"))

        # 전자계약 생성
        pg.click('[data-route="contract"]')
        pg.wait_for_timeout(400)
        pg.select_option("#ctType", "광고대행")
        pg.wait_for_timeout(200)
        check("앱 · 계약 유형 변경 시 제목 동기화", pg.input_value("#ctTitle") == "광고대행 계약서",
              pg.input_value("#ctTitle"))
        pg.fill("#ctName", "정하늘")
        pg.fill("#ctCompany", "파크짐")
        pg.fill("#ctPhone", "010-5567-2210")
        pg.fill("#ctAmount", "2400000")
        pg.click('[data-act="createContract"]')
        pg.wait_for_timeout(500)
        check("앱 · 서명 링크 발급 모달", pg.is_visible("#newLink"))
        sign_url = pg.inner_text("#newLink").strip()
        check("앱 · 링크 형식", "?sign=" in sign_url, sign_url)
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(200)

        # 서명 링크 열기 (같은 컨텍스트 = 같은 localStorage)
        sign_pg = ctx.new_page()
        sign_errors = []
        sign_pg.on("pageerror", lambda e: sign_errors.append(str(e)))
        sign_pg.on("console", lambda m: sign_errors.append(m.text) if m.type == "error" else None)
        sign_pg.goto(sign_url, wait_until="networkidle")
        sign_pg.wait_for_timeout(400)
        check("서명 · 요청 화면", "서명 완료" in sign_pg.inner_text("#signCard"))
        box = sign_pg.query_selector("#sigCanvas").bounding_box()
        sign_pg.mouse.move(box["x"] + 30, box["y"] + 60)
        sign_pg.mouse.down()
        for i in range(10):
            sign_pg.mouse.move(box["x"] + 30 + i * 20, box["y"] + 60 + (10 if i % 2 else -10))
        sign_pg.mouse.up()
        sign_pg.check("#signAgree")
        sign_pg.click("#signSubmit")
        sign_pg.wait_for_timeout(600)
        check("서명 · 완료 화면", "서명이 완료되었습니다" in sign_pg.inner_text("body"))
        check("서명 · 오류 없음", not sign_errors, "; ".join(sign_errors))
        sign_pg.close()

        # 목록에 서명완료 반영
        pg.reload(wait_until="networkidle")
        pg.wait_for_timeout(500)
        row = pg.evaluate("""() => {
          const rows = [...document.querySelectorAll('table.tbl tbody tr')];
          const r = rows.find(x => x.textContent.includes('정하늘'));
          return r ? r.textContent : '';
        }""")
        check("앱 · 서명 완료가 목록에 반영", "서명완료" in row, row[:80])

        # 잘못된 서명 링크
        bad_pg = ctx.new_page()
        bad_pg.goto(base + "app.html?sign=GW-0000", wait_until="networkidle")
        bad_pg.wait_for_timeout(300)
        check("서명 · 없는 요청 안내", "찾을 수 없습니다" in bad_pg.inner_text("body"))
        bad_pg.close()

        # HR 승인 → 잔여 연차 감소 (새로고침 후에도 유지)
        pg.click('[data-route="hr"]')
        pg.wait_for_timeout(400)
        balance_before = pg.evaluate("""() => {
          const rows = [...document.querySelectorAll('.mem')];
          const r = rows.find(x => x.textContent.includes('김서연'));
          return r ? r.textContent.match(/([0-9.]+)일/)[1] : '';
        }""")
        pg.click('[data-act="approveLeave"]')
        pg.wait_for_timeout(500)
        balance_after = pg.evaluate("""() => {
          const rows = [...document.querySelectorAll('.mem')];
          const r = rows.find(x => x.textContent.includes('김서연'));
          return r ? r.textContent.match(/([0-9.]+)일/)[1] : '';
        }""")
        check("앱 · 연차 승인 → 잔여 차감", float(balance_after) < float(balance_before),
              f"{balance_before} → {balance_after}")
        leave_cells = len(pg.query_selector_all(".cal .ev--leave"))
        check("앱 · 휴가 캘린더 표시", leave_cells >= 1, str(leave_cells))
        pg.reload(wait_until="networkidle")
        pg.wait_for_timeout(400)
        check("앱 · 새로고침 후 승인 유지", "승인" in pg.inner_text("table.tbl"))

        # CRM 상담 이력 + 단계 변경
        pg.click('[data-route="crm"]')
        pg.wait_for_timeout(400)
        pg.click(".deal >> nth=0")
        pg.wait_for_timeout(400)
        pg.fill("#memoText", "검수용 상담 메모입니다.")
        pg.click('[data-act="addMemo"]')
        pg.wait_for_timeout(400)
        check("앱 · 상담 이력 추가", "검수용 상담 메모입니다." in pg.inner_text("#detail"))
        pg.click('[data-dealtab="문서함"]')
        pg.wait_for_timeout(300)
        check("앱 · 문서함 탭", "계약서" in pg.inner_text("#dealTabBody") or "보관된 계약서가 없습니다" in pg.inner_text("#dealTabBody"))
        pg.select_option("#dealStage", "계약완료")
        pg.click('[data-act="saveDeal"]')
        pg.wait_for_timeout(400)
        check("앱 · 단계 변경 저장", "계약완료" in pg.inner_text(".pipe"))

        # 설정 저장 → 새로고침 유지
        pg.click('[data-route="settings"]')
        pg.wait_for_timeout(300)
        pg.fill("#stChannel", "@growthkorea")
        pg.fill("#stApiKey", "demo-key-1234")
        pg.click('[data-act="saveSettings"]')
        pg.wait_for_timeout(400)
        pg.reload(wait_until="networkidle")
        pg.wait_for_timeout(400)
        check("앱 · 설정 저장 유지", pg.input_value("#stChannel") == "@growthkorea", pg.input_value("#stChannel"))
        check("앱 · API 키 마스킹", pg.get_attribute("#stApiKey", "type") == "password")

        # 데모 모드 안내
        check("앱 · 데모 모드 안내", "데모" in pg.inner_text("#view"))

        # 스크린샷
        pg.click('[data-route="dashboard"]')
        pg.wait_for_timeout(500)
        pg.screenshot(path=str(PREVIEW / "jober-app-desktop.png"))
        pg.screenshot(path=str(PREVIEW / "jober-app-desktop-full.png"), full_page=True)
        ctx.close()

        # ------------------------------------------------------------------ 모바일 앱
        ctx, pg = new_page(390, 844, mobile=True)
        pg.goto(base + "app.html#dashboard", wait_until="networkidle")
        pg.wait_for_timeout(500)
        check("앱 · 모바일 가로 스크롤 없음",
              pg.evaluate("document.documentElement.scrollWidth") <= 390,
              str(pg.evaluate("document.documentElement.scrollWidth")))
        pg.click("#menuBtn")
        pg.wait_for_timeout(400)
        check("앱 · 모바일 메뉴 열림", pg.evaluate("document.querySelector('#side').classList.contains('is-open')"))
        pg.click('#nav button[data-route="hr"]')
        pg.wait_for_timeout(500)
        check("앱 · 모바일 라우팅", "인사관리" in pg.inner_text("#view"))
        pg.goto(base + "app.html#dashboard", wait_until="networkidle")
        pg.wait_for_timeout(500)
        pg.screenshot(path=str(PREVIEW / "jober-app-mobile.png"))
        pg.screenshot(path=str(PREVIEW / "jober-app-mobile-full.png"), full_page=True)
        pg.goto(base + "app.html#alimtalk", wait_until="networkidle")
        pg.wait_for_timeout(400)
        pg.screenshot(path=str(PREVIEW / "jober-app-mobile-alimtalk.png"))
        ctx.close()

        # ------------------------------------------------------------------ 폭별 가로 스크롤
        ctx, pg = new_page(1024, 800)
        for w in (1920, 1440, 1280, 1024, 768, 390):
            pg.set_viewport_size({"width": w, "height": 900})
            pg.goto(base + "index.html", wait_until="networkidle")
            pg.wait_for_timeout(300)
            sw = pg.evaluate("document.documentElement.scrollWidth")
            check(f"홈 · {w}px 가로 스크롤 없음", sw <= w, f"scrollWidth {sw}")
        ctx.close()

        # ------------------------------------------------------------------ 모션 최소화
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        pg = ctx.new_page()
        pg.goto(base + "index.html", wait_until="networkidle")
        pg.wait_for_timeout(600)
        op = pg.evaluate("getComputedStyle(document.querySelector('#security .sec-card')).opacity")
        check("홈 · 모션 최소화 시 콘텐츠 노출", op == "1", op)
        anim = pg.evaluate("getComputedStyle(document.querySelector('#mq1')).animationName")
        check("홈 · 모션 최소화 시 마퀴 정지", anim == "none", anim)
        ctx.close()

        # ------------------------------------------------------------------ JavaScript 없음
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, java_script_enabled=False)
        pg = ctx.new_page()
        pg.goto(base + "index.html", wait_until="domcontentloaded")
        pg.wait_for_timeout(400)
        h1_op = pg.evaluate("getComputedStyle(document.querySelector('h1')).opacity")
        check("홈 · JS 없이 헤드라인 노출", h1_op == "1", h1_op)
        check("홈 · JS 없이 요금제 노출", pg.is_visible(".plan--main"))
        ctx.close()

        browser.close()

    check("콘솔 오류 0", not console_errors, "; ".join(console_errors[:3]))
    check("페이지 오류 0", not page_errors, "; ".join(page_errors[:3]))
    check("실패 요청 0", not failed_requests, "; ".join(failed_requests[:3]))
    check("외부 요청 0 (자체 완결)", not external, "; ".join(sorted(set(external))[:5]))

    passed = sum(1 for _, ok, _ in results if ok)
    total = len(results)
    print(f"\n{passed}/{total} 통과")
    report = {
        "passed": passed,
        "total": total,
        "failed": [{"name": n, "detail": d} for n, ok, d in results if not ok],
        "console_errors": console_errors,
        "page_errors": page_errors,
        "failed_requests": failed_requests,
        "external_requests": sorted(set(external)),
    }
    (ROOT / "verify-report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0 if passed == total else 1


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="http://127.0.0.1:8765/jober/")
    args = ap.parse_args()
    sys.exit(run(args.base if args.base.endswith("/") else args.base + "/"))
