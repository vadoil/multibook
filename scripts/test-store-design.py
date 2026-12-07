"""Run against a built store with the Multibook collection and Python Playwright.

python3 scripts/test-store-design.py http://127.0.0.1:3000
Set CHROME_BIN to use an existing Chromium installation.
"""

import os
import sys

from playwright.sync_api import sync_playwright


def layout(page):
    page.evaluate("document.fonts.ready")
    return page.evaluate("""() => {
      const el = s => document.querySelector(s);
      const style = s => getComputedStyle(el(s));
      const bounds = s => el(s).getBoundingClientRect();
      const shell = bounds('.page-shell');
      const gutter = parseFloat(style('.page-shell').paddingLeft);
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        left: shell.left + gutter,
        width: shell.width - 2 * gutter,
        paper: style('body').backgroundColor,
        header: style('.store-header').backgroundColor,
        heading: style('h1').font,
        italic: [...document.querySelectorAll('main *')].some(
          x => x.offsetWidth && getComputedStyle(x).fontStyle === 'italic'
        )
      };
    }""")


def check(page, base, width):
    page.set_viewport_size({"width": width, "height": 850})
    assert page.goto(base + "/catalog").ok
    notice = page.get_by_text("Понятно", exact=True)
    if notice.count():
        notice.first.click()
    catalog = layout(page)
    assert not catalog["overflow"] and not catalog["italic"]
    assert catalog["paper"] == catalog["header"]
    # Navigate in the same tab to catch page styles leaking across client navigation.
    if width <= 760:
        nav = ".mobile-tabbar"
    elif width <= 960:
        page.locator(".store-menu-toggle").click()
        nav = ".store-mobile-menu"
    else:
        nav = ".store-navigation"
    page.locator(nav + ' a[href="/corporate"]').click()
    for path in ["/corporate", "/"]:
        if path == "/":
            page.locator(".store-wordmark").click()
        page.wait_for_url(base + path)
        page.locator(".gift-stage").wait_for()
        assert layout(page) == catalog, (width, path, layout(page))
        hero = page.locator(".gift-stage").bounding_box()
        assert abs(hero["width"] - catalog["width"]) < 1
        assert abs(hero["x"] - catalog["left"]) < 1
        video = page.locator(".binding-video-frame")
        if width > 860:
            copy = page.locator(".binding-copy").bounding_box()
            assert abs(copy["height"] - video.bounding_box()["height"]) < 1
        if width in (375, 1366):
            video.get_by_role("button").click()
            page.wait_for_function("""() => {
              const v = document.querySelector('.binding-feature video');
              return v && !v.paused && v.currentTime > 13.1;
            }""")
            video.get_by_role("button", name="Закрыть видео").click()
    links = set()
    for _ in range(5):
        page.wait_for_function("""() => [...document.querySelectorAll('.city-scene img')]
            .every(img => img.complete && img.naturalWidth > 0)""")
        links.add(page.locator(".city-scene").get_attribute("href"))
        assert page.locator(".gift-stage").bounding_box()["height"] == hero["height"]
        page.get_by_role("button", name="Следующая модель").click()
    assert len(links) == 5 and all(link.startswith("/product/") for link in links)
    print(width, "OK", flush=True)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
        tab = browser.new_page(has_touch=True)
        for size in (320, 375, 820, 1024, 1366, 1920):
            check(tab, sys.argv[1].rstrip("/"), size)
        browser.close()
