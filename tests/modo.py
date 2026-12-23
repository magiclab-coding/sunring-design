"""Choose the ring mode through the visible menu, as a user would."""


def choose_mode(page, mode):
    label = page.locator(f"#variant option[value={mode}]").text_content()
    page.click(".modeOpen")
    page.locator(".modeMenu button").filter(has=page.get_by_text(label, exact=True)).click()
    page.wait_for_function("mode => p.mode === mode", arg=mode)
