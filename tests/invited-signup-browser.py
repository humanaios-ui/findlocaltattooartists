"""Synthetic invited-signup journey against the demo repository (FLTA_DEMO=1 BETA_INVITE_REQUIRED=1).
No real participants or data. Run: python3 tests/invited-signup-browser.py [base-url]"""
import os
import re
import sys
import time
from playwright.sync_api import sync_playwright, expect

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4321"
EMAIL = f"invitee{int(time.time())}@example.test"
PASSWORD = "synthetic-pass-1"

with sync_playwright() as p:
    browser = p.chromium.launch(**({"executable_path": os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}))
    admin = browser.new_context()
    page = admin.new_page()
    page.goto(BASE + "/artist/login")
    page.fill("input[name=email]", "admin@demo.invalid")
    page.fill("input[name=password]", "demo-admin-123")
    page.click("button[type=submit]")
    page.wait_for_url("**/admin")
    page.fill("form[action='/api/invites'] input[name=email]", EMAIL)
    page.select_option("select[name=city]", "phoenix")
    page.check("input[name=consent]")
    page.click("form[action='/api/invites'] button[type=submit]:has-text('Create')")
    code = re.search(r"[0-9a-f]{32}", page.inner_text("body")).group(0)
    assert code, "invite code shown once"

    visitor = browser.new_context()
    v = visitor.new_page()
    v.goto(BASE + "/artist/signup")
    expect(v.locator("input[name=invite_code]")).to_be_visible()

    def submit_signup(invite, email):
        v.goto(BASE + "/artist/signup")
        v.fill("input[name=invite_code]", invite)
        v.fill("input[name=email]", email)
        v.fill("input[name=password]", PASSWORD)
        v.check("input[name=age]")
        v.check("input[name=image_rights]")
        v.click("button[type=submit]")
        v.wait_for_load_state()

    submit_signup("0" * 32, EMAIL)
    assert "/artist/signup" in v.url and "error=" in v.url, "bad code rejected"
    submit_signup(code, "someone-else@example.test")
    assert "error=" in v.url, "code bound to the invited email"
    submit_signup(code, EMAIL)
    assert v.url.endswith("/artist/listing"), v.url
    v = browser.new_context().new_page()
    submit_signup(code, EMAIL)
    assert "error=" in v.url, "replay rejected"
    v = visitor.new_page()

    v.goto(BASE + "/artist/listing")
    v.select_option("select[name=city]", "fort-walton-beach")
    v.fill("input[name=display_name]", "Synthetic Artist")
    v.fill("textarea[name=bio]", "A synthetic bio that is comfortably longer than forty characters.")
    v.locator("input[name=styles]").first.check()
    v.click("form[action='/api/listings'] button[type=submit]")
    v.wait_for_load_state()
    assert "error=city-invite" in v.url, v.url
    v.goto(BASE + "/artist/listing")
    v.select_option("select[name=city]", "phoenix")
    v.fill("input[name=display_name]", "Synthetic Artist")
    v.fill("textarea[name=bio]", "A synthetic bio that is comfortably longer than forty characters.")
    v.locator("input[name=styles]").first.check()
    v.click("form[action='/api/listings'] button[type=submit]")
    v.wait_for_load_state()
    assert "error=" not in v.url, v.url
    print("PASS invited signup journey, replay refusal and city enforcement", flush=True)

    f = browser.new_page()
    f.goto(BASE + "/artist/login")
    f.click("text=Forgot your password?")
    f.fill("input[name=email]", "nobody@example.test")
    f.click("button[type=submit]")
    f.wait_for_load_state()
    assert "notice=reset-sent" in f.url
    f.goto(BASE + "/artist/reset?token_hash=bogus")
    f.fill("input[name=password]", PASSWORD)
    f.fill("input[name=password_confirm]", PASSWORD)
    f.click("button[type=submit]")
    f.wait_for_load_state()
    assert "error=reset-invalid" in f.url, f.url
    print("PASS password recovery pages (generic response, invalid token refused)", flush=True)
    browser.close()
