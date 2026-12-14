"""Keyboard / 390px / axe audit against the demo build (FLTA_DEMO=1 BETA_INVITE_REQUIRED=1).
axe-core is loaded from AXE_PATH (not a repo dependency). Run:
  AXE_PATH=/tmp/axe/node_modules/axe-core/axe.min.js CHROME_PATH=... python3 tests/a11y-audit.py [base-url]
Exits non-zero on any violation. Synthetic data only."""
import json, os, sys, time
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4321"
AXE = open(os.environ["AXE_PATH"]).read()
fails = []

def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + (" :: " + str(detail) if (detail and not ok) else ""), flush=True)
    if not ok: fails.append(name)

def audit(page, label):
    page.add_script_tag(content=AXE)
    res = page.evaluate("async () => (await axe.run(document, {runOnly:['wcag2a','wcag2aa','wcag21aa','best-practice']})).violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.map(n=>n.target.join(' ')).slice(0,3)}))")
    check(f"axe {label}", not res, json.dumps(res))
    over = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    check(f"no horizontal overflow {label}", over <= 0, over)
    unnamed = page.evaluate("""() => [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(e => !(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).map(e => e.name)""")
    check(f"every control labelled {label}", not unnamed, unnamed)
    # WCAG 2.5.8: inline links inside a sentence are exempt; a checkbox/radio is measured by its label.
    small = page.evaluate("""() => [...document.querySelectorAll('button,a[href],input:not([type=hidden]),select')].filter(e => {
      const t = (e.type==='checkbox'||e.type==='radio') && e.labels && e.labels[0] ? e.labels[0] : e;
      const r=t.getBoundingClientRect(); if (!(r.width>0 && (r.height<24||r.width<24))) return false;
      if (e.tagName==='A' && e.parentElement && e.parentElement.tagName==='P' && e.parentElement.textContent.replace(e.textContent,'').trim().length>=5) return false;
      return true}).map(e => (e.textContent||e.name||'').trim().slice(0,30))""")
    check(f"targets >=24px {label}", not small, small)

def tab_order(page, label, minimum):
    page.evaluate("window.fltaFocusSeen = new WeakSet(); document.activeElement?.blur()")
    seen, bad = [], []
    for _ in range(40):
        page.keyboard.press("Tab")
        info = page.evaluate("""() => {const e=document.activeElement; if(!e||e===document.body||e===document.documentElement) return null; const s=getComputedStyle(e); const r=e.getBoundingClientRect();
          const seen=window.fltaFocusSeen; const repeat=seen.has(e); seen.add(e);
          return {repeat, tag:e.tagName, name:e.name||e.textContent.trim().slice(0,25), outline:s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0, shadow:s.boxShadow!=='none', vis:r.width>0, top:r.top}}""")
        if info is None: break
        if info["repeat"]: break
        if not info["vis"]: continue
        seen.append(info)
        if not (info["outline"] or info["shadow"]): bad.append(info["name"])
    check(f"keyboard reaches controls with visible focus {label}", len(seen) >= minimum and not bad, {"seen": [x["name"] for x in seen], "bad": bad})

def focus_contrast(page, label):
    ratio = page.evaluate("""() => {
      const lum = c => {const [r,g,b]=c.map(v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)});return 0.2126*r+0.7152*g+0.0722*b};
      const rgb = s => s.match(/\\d+/g).slice(0,3).map(Number);
      let minimum = Infinity;
      for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea')) {
        if (!el.getClientRects().length || el.disabled) continue;
        el.focus();
        if (document.activeElement !== el) continue;
        const style = getComputedStyle(el);
        if (style.outlineStyle === 'none') continue;
        let bg;
        for (let surface = el.parentElement; surface; surface = surface.parentElement) {
          const color = getComputedStyle(surface).backgroundColor;
          if (color !== 'rgba(0, 0, 0, 0)') { bg = rgb(color); break; }
        }
        const a=lum(rgb(style.outlineColor)), b=lum(bg ?? [255,255,255]);
        minimum = Math.min(minimum, (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05));
      }
      return Number.isFinite(minimum) ? minimum : 0;
    }""")
    check(f"focus indicator contrast >=3:1 {label} (got {ratio:.2f})", ratio >= 3, ratio)

with sync_playwright() as p:
    browser = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}))
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    page = ctx.new_page()
    pages = [("signup", "/artist/signup", 5), ("login", "/artist/login", 3), ("forgot", "/artist/forgot", 2),
             ("reset", "/artist/reset?token_hash=demo-ok~audit", 3),
             ("signup-error", "/artist/signup?error=invite", 5), ("login-error", "/artist/login?error=reset-sessions-unconfirmed", 3),
             ("reset-mismatch", "/artist/reset?token_hash=demo-ok~audit2&error=password-mismatch", 3),
             ("forgot-notice", "/artist/forgot?notice=reset-sent", 2)]
    for label, path, minimum in pages:
        page.goto(BASE + path)
        audit(page, label)
        tab_order(page, label, minimum)
    page.goto(BASE + "/artist/login?error=reset-unknown")
    check("error message announced via role=alert", page.locator("[role=alert]").count() == 1)
    page.goto(BASE + "/artist/login?notice=reset-done")
    check("confirmation announced via role=status", page.locator("[role=status]").count() == 1)
    focus_contrast(page, "login")

    # reduced motion: no running animation/transition longer than a frame on these pages
    page.goto(BASE + "/artist/signup")
    anim = page.evaluate("document.getAnimations().filter(a=>a.playState==='running').length")
    check("reduced motion: no running animations", anim == 0, anim)

    # admin: invitation creation, review list, revoke controls
    page.goto(BASE + "/artist/login")
    page.fill("input[name=email]", "admin@demo.invalid"); page.fill("input[name=password]", "demo-admin-123")
    page.click("button[type=submit]"); page.wait_for_url("**/admin")
    page.fill("form[action='/api/invites'] input[name=email]", f"a11y{int(time.time())}@example.test")
    page.select_option("select[name=city]", "phoenix"); page.check("input[name=consent]")
    page.click("form[action='/api/invites'] button[type=submit]:has-text('Create')"); page.wait_for_load_state()
    audit(page, "invitation-created")
    page.goto(BASE + "/admin")
    audit(page, "admin")
    tab_order(page, "admin", 8)
    names = page.evaluate("[...document.querySelectorAll('button')].filter(b=>/Revoke/.test(b.textContent)).map(b=>b.getAttribute('aria-label')||b.textContent.trim())")
    check("revoke buttons have unique accessible names", len(names) > 0 and len(set(names)) == len(names) and all("@" in n for n in names), names)
    # destructive action needs confirmation, enforced by the browser (required) and by the server
    check("revoke forms require confirmation", page.locator("form:has(button[value=revoke]) input[name=confirm][required]").count() >= 1)
    with page.expect_response(lambda r: r.url == BASE + "/api/invites" and r.request.method == "POST") as revoke:
        page.evaluate("""() => { void fetch('/api/invites', {
          method: 'POST', redirect: 'manual',
          body: new URLSearchParams({action: 'revoke', id: '00000000-0000-0000-0000-000000000000'}),
        }); }""")
    r = revoke.value
    check("server refuses revoke without confirmation", "confirm-required" in (r.headers.get("location") or ""), r.headers.get("location"))
    page.goto(BASE + "/admin?error=confirm-required")
    check("admin error announced via role=alert", page.locator("[role=alert]").count() == 1)
    browser.close()

print("FAILURES:", fails if fails else "none")
sys.exit(1 if fails else 0)
