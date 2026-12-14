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
    assert re.search(r"[?&]error=invite(?:&|$)", v.url), v.url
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

    # Synthetic provider fixtures (demo repository). Real Supabase Auth and mail delivery are NOT exercised here.
    def recover(token, pw="synthetic-new-1", confirm=None):
        f.goto(BASE + "/artist/reset?token_hash=" + token)
        f.fill("input[name=password]", pw)
        f.fill("input[name=password_confirm]", confirm or pw)
        f.click("button[type=submit]")
        f.wait_for_load_state()

    recover("demo-ok~a", confirm="different-pass-2")
    assert "/artist/reset" in f.url and "error=password-mismatch" in f.url and "token_hash=demo-ok~a" in f.url, f.url
    expect(f.locator("[role=alert]")).to_contain_text("do not match")
    f.fill("input[name=password]", "synthetic-new-1")
    f.fill("input[name=password_confirm]", "synthetic-new-1")
    f.click("button[type=submit]")
    f.wait_for_load_state()
    assert "/artist/login" in f.url and "notice=reset-done" in f.url, "mismatch did not consume the token: " + f.url
    status = f.locator("[role=status]")
    expect(status).to_contain_text("password was changed")
    expect(status).to_contain_text("provider confirmed")
    expect(status).to_contain_text("up to about an hour")  # an already-issued access pass is not recalled
    recover("demo-ok~a")
    assert "error=reset-invalid" in f.url, "replay refused: " + f.url
    recover("demo-expired~1")
    assert "error=reset-invalid" in f.url
    expired_text = f.inner_text("[role=alert]")
    recover("demo-revoked~1")
    assert "error=reset-invalid" in f.url and f.inner_text("[role=alert]") == expired_text, "revoked indistinguishable from expired"
    recover("demo-update-fail~1")
    assert "error=reset-failed" in f.url, f.url
    expect(f.locator("[role=alert]")).to_contain_text("not changed")
    recover("demo-signout-fail~1")
    assert "/artist/login" in f.url and "error=reset-sessions-unconfirmed" in f.url, f.url
    expect(f.locator("[role=alert]")).to_contain_text("could not confirm")
    assert "reset-done" not in f.url and f.locator("[role=status]").count() == 0, "partial completion shown as success"
    recover("demo-unknown~1")
    assert "error=reset-unknown" in f.url, f.url
    expect(f.locator("[role=alert]")).to_contain_text("could not confirm whether")
    print("PASS password recovery outcomes (synthetic provider; real Supabase unverified)", flush=True)
    browser.close()
