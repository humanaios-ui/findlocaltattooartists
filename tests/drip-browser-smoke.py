"""Local synthetic browser smoke; no production data, no form submissions."""
from playwright.sync_api import sync_playwright, expect
BASE = "http://127.0.0.1:4321"
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(320, 640), (390, 844), (1280, 800)]:
        page = browser.new_page(viewport={"width": width, "height": height})
        for route in ["/", "/search", "/phoenix", "/fort-walton-beach", "/terms", "/privacy"]:
            response = page.goto(BASE + route, wait_until="domcontentloaded")
            assert response and response.ok, route
            guide = page.locator("[data-flta-guide]")
            expect(guide).to_have_count(1)
            assert guide.get_attribute("open") is None
            trigger = guide.locator("summary")
            trigger.focus()
            page.keyboard.press("Enter")
            expect(guide.locator(".guide-panel")).to_be_visible()
            bounds = guide.locator(".guide-panel").bounding_box()
            assert bounds and bounds["x"] >= 0 and bounds["y"] >= 0 and bounds["x"] + bounds["width"] <= width + 1 and bounds["y"] + bounds["height"] <= height + 1, (width, route, bounds)
            page.keyboard.press("Escape")
            expect(guide.locator(".guide-panel")).not_to_be_visible()
            expect(trigger).to_be_focused()
            trigger.click()
            expect(guide.locator(".guide-panel")).to_be_visible()
            page.mouse.click(width - 2, 2)
            expect(guide.locator(".guide-panel")).not_to_be_visible()
        for route, label in [("/search?q=Miami", "Outside service area"), ("/artists/nonexistent-drip-fixture", "Artist not found"), ("/bookings/nonexistent-drip-fixture", "Request not found")]:
            page.goto(BASE + route, wait_until="domcontentloaded")
            guide = page.locator("[data-flta-guide]")
            guide.locator("summary").click()
            expect(guide).to_contain_text(label)
            assert "nonexistent-drip-fixture" not in guide.inner_text()
            guide.get_by_role("button", name="Close guide").click()
            expect(guide.locator(".guide-panel")).not_to_be_visible()
        page.close()
        print(f"PASS browser viewport {width}x{height}", flush=True)
    page = browser.new_page(java_script_enabled=False)
    page.goto(BASE + "/search")
    guide = page.locator("[data-flta-guide]")
    guide.locator("summary").click()
    expect(guide.locator(".guide-panel")).to_be_visible()
    expect(guide.locator("[data-guide-close]")).not_to_be_visible()
    print("PASS native disclosure without JavaScript", flush=True)
    browser.close()
