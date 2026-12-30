"""End-to-end tests of the new web UI against the bench (real Lua app + mosquitto)."""
import time, json, os, re, tempfile, urllib.request, urllib.parse, base64
from playwright.sync_api import sync_playwright, expect
import bench as B
from jk import PAGE
URL = PAGE
R = B.Results(); check = R.check
B.setup(seed=True, ui=True)
# The update check (E16) stays on this machine: the core fetches its "newest version" and its
# installer from its own web server, never from GitHub (CI must not run the real o.sh as root).
WEB_PUBLIC = B.WEB_PUBLIC
CFG = B.core_config({"update_manifest_url": URL + "/oj-test/version.json", "update_script_url": URL + "/oj-test/o.sh"}, "core")
B.start_core(config=CFG)
os.makedirs(WEB_PUBLIC + "/oj-test", exist_ok=True)   # the core rebuilt its public directory at boot
with open(WEB_PUBLIC + "/oj-test/version.json", "w") as f:
    json.dump({"version": "9.9.9", "file": "openjooki-firmware-9.9.9.img.gz", "sha256": "0" * 64, "device_type": "ml-j2000"}, f)
with open(WEB_PUBLIC + "/oj-test/o.sh", "w") as f:   # an installer that fails on purpose, in the installer's own words
    f.write("#!/bin/sh\nS=/jooki/app/www/public/openjooki-status.txt\n"
            "echo '[openjooki] checking for updates...' >> $S\necho '[openjooki] ERROR: bench installer - nothing changed' >> $S\n")
J = B.Jooki()
pl_by_title = J.pl_by_title
def titles_of(p): return [J.tracks[x]["title"] for x in J.pls[p]["tracks"]]
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, locale="fr-FR", timezone_id="Europe/Paris", bypass_csp=True)
    pg = ctx.new_page(); errs = []
    pg.on("console", lambda m: errs.append(m.text + " " + str((m.location or {}).get("url", ""))) if m.type == "error" and "ERR_CONNECTION_REFUSED" not in m.text and "ERR_CONNECTION_RESET" not in m.text else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.goto(URL + "/")
    try: pg.wait_for_selector(".pl[data-pl]")
    except Exception:
        B.page_diag(pg, J, errs, "E0 page never listed the playlists"); raise
    check("E0 home lists the 6 playlists", pg.locator(".pl[data-pl]").count() == 6, pg.locator(".pl[data-pl]").count())
    # E1 create
    pg.click("[data-k=newpl]"); pg.fill("[data-k=plname]", "  Histoires du soir "); pg.keyboard.press("Enter")
    pg.wait_for_url("**/#/p/*", timeout=5000)
    pid = pg.url.split("/#/p/")[1]
    J.wait(lambda: pid in J.pls)
    check("E1 playlist created and opened (trimmed name)", J.pls.get(pid, {}).get("title") == "Histoires du soir", J.pls.get(pid))
    # E2 upload from the file picker (phone path)
    pg.set_input_files("input[type=file]", ["media/song4.mp3", "media/song5.mp3", "media/notaudio.mp3", "media/garbage.mp3"])
    pg.wait_for_function("document.querySelectorAll('.up.done, .up.error').length >= 4", timeout=60000)
    done = pg.locator(".up.done").count(); err = pg.locator(".up.error").count()
    J.poll(lambda: len(J.pls[pid]["tracks"]) == 2)
    check("E2 upload: 2 added, 2 refused with a reason", done == 2 and err == 2 and len(J.pls[pid]["tracks"]) == 2, (done, err, J.pls[pid]))
    txt = pg.locator(".uploads").inner_text()
    check("E2 upload errors are explained in French", "trop petit" in txt and ("format audio" in txt), txt)
    # E3 rename
    pg.click("[data-k=renamebtn]"); pg.fill("[data-k=title]", "Histoires"); pg.keyboard.press("Enter")
    R.expect("E3 rename with Enter", lambda: J.pls[pid].get("title") == "Histoires", 5, lambda: J.pls[pid])
    # E4 character: take the Dragon (used by Pierre et le Loup) -> warning, then moved
    pierre = pl_by_title("Pierre et le Loup")
    pg.click("[data-k=tokbtn]"); pg.click("[data-char='Jooki.Dragon']")
    warn = pg.locator(".sheet .banner").inner_text()
    pg.click("[data-k=charsave]")
    J.poll(lambda: J.pls[pid].get("star") == "Jooki.Dragon")
    check("E4 moving a character warns and moves it", "Pierre et le Loup" in warn and J.pls[pid].get("star") == "Jooki.Dragon" and not J.pls[pierre].get("star"), (warn, J.pls[pid], J.pls[pierre]))
    pg.click("[data-k=tokbtn]"); pg.click("[data-char='none']"); pg.click("[data-k=charsave]")
    R.expect("E4 unlink character", lambda: not J.pls[pid].get("star"), 5, lambda: J.pls[pid])
    J.send("PLAYLIST_UPDATE", {"playlist": {"id": pierre, "star": "Jooki.Dragon"}}); J.wait(lambda: J.pls[pierre].get("star") == "Jooki.Dragon")
    # E5 add from library
    pg.click("text=Depuis la bibliothèque")
    liblist = pg.locator(".sheet ul").first
    liblist.evaluate("e => { e.scrollTop = e.scrollHeight; }")
    scroll0 = liblist.evaluate("e => e.scrollTop")
    checks = pg.locator(".sheet li input[type=checkbox]")
    checks.last.click(); scroll1 = liblist.evaluate("e => e.scrollTop")
    checks.nth(checks.count() - 2).click(); scroll2 = liblist.evaluate("e => e.scrollTop")
    check("E5 selecting several library tracks keeps the list in place (issue #13)",
          scroll0 > 0 and abs(scroll1 - scroll0) < 2 and abs(scroll2 - scroll0) < 2, (scroll0, scroll1, scroll2))
    checks.last.click(); checks.nth(checks.count() - 2).click()  # leave the two scroll-test tracks unselected
    pg.fill("[data-k=libq]", "cygne")
    pg.locator(".sheet li").first.click()
    pg.fill("[data-k=libq]", "hémiones"); pg.locator(".sheet li").first.click()
    pg.click("[data-k=libadd]")
    J.wait(lambda: len(J.pls[pid]["tracks"]) == 4)
    names = titles_of(pid)
    check("E5 add 2 tracks from the library (search)", len(names) == 4 and "Le Cygne" in names and "Hémiones" in names, names)
    # E7 remove + undo
    before = list(J.pls[pid]["tracks"])
    pg.locator("[data-remove='0']").click()
    J.wait(lambda: len(J.pls[pid]["tracks"]) == 3)
    pg.locator(".toast button").click()
    R.expect("E7 remove then undo", lambda: J.pls[pid]["tracks"] == before, 5, lambda: J.pls[pid]["tracks"])
    # E8 radio
    pg.click("text=Radio web"); pg.fill("[data-k=rname]", "FIP"); pg.fill("[data-k=rurl]", "fip.fr"); pg.keyboard.press("Enter")
    bad = pg.locator(".sheet .banner").inner_text()
    pg.fill("[data-k=rurl]", "https://icecast.radiofrance.fr/fip-hifi.aac"); pg.keyboard.press("Enter")
    J.poll(lambda: len(J.pls[pid]["tracks"]) == 5)
    check("E8 radio: bad URL explained, good URL added", "http" in bad and len(J.pls[pid]["tracks"]) == 5, bad)
    # E9 audiobook
    pg.click("[data-k=audiobook]")
    R.expect("E9 audiobook toggle", lambda: J.pls[pid].get("audiobook") is True, 5, lambda: J.pls[pid])
    # E13 play from a track row + player bar + sheet
    pg.locator("li[data-i='1']").click()
    J.poll(lambda: J.np.get("playlistId") == pid and J.np.get("trackIndex") == 2)
    np = J.np
    check("E13 tap a track plays it", np.get("playlistId") == pid and np.get("trackIndex") == 2, np)
    title = J.tracks[J.pls[pid]["tracks"][1]]["title"]
    try: pg.wait_for_function("t => document.querySelector('.player .t') && document.querySelector('.player .t').textContent.trim() === t", arg=title, timeout=5000)
    except Exception: pass
    bar = pg.locator(".player .t").inner_text()
    check("E13 player bar shows the track", bar.strip() == title, bar)
    pg.click("[data-k=pp]")
    R.expect("E13 pause from the bar", lambda: J.pb == "PAUSED", 5, lambda: J.get("audio.playback"))
    pg.click(".player .info"); pg.wait_for_selector(".np")
    pg.click("[data-k=nppp]")
    R.expect("E13 play from the sheet", lambda: J.pb == "PLAYING", 5, lambda: J.get("audio.playback"))
    # E13b an audiobook (E9): ±15 s in the sheet, as the original page had; no shuffle / repeat, which do nothing there
    check("E13b an audiobook: -15 s and +15 s, no shuffle or repeat",
          pg.locator("[data-k=back15]").count() == 1 and pg.locator("[data-k=fwd15]").count() == 1
          and pg.locator("[data-k=npshuffle]").count() == 0 and pg.locator("[data-k=nprepeat]").count() == 0)
    J.poll(lambda: (J.get("audio.playback.position_ms") or 0) >= 2000, 5)
    p0 = J.get("audio.playback.position_ms") or 0
    pg.click("[data-k=fwd15]")
    J.poll(lambda: (J.get("audio.playback.position_ms") or 0) >= p0 + 15000, 5)
    p1 = J.get("audio.playback.position_ms") or 0
    pg.click("[data-k=back15]")
    J.poll(lambda: (J.get("audio.playback.position_ms") or 0) <= p1 - 10000, 5)
    p2 = J.get("audio.playback.position_ms") or 0
    check("E13b +15 s then -15 s move the reading by 15 s", p1 >= p0 + 15000 and p2 <= p1 - 10000, (p0, p1, p2))
    pg.keyboard.press("Escape")
    # E13c a playlist that is not an audiobook: shuffle and repeat; repeat goes off -> all -> this one
    pg.click("[data-k=audiobook]"); J.wait(lambda: not J.pls[pid].get("audiobook"))
    pg.click(".player .info"); pg.wait_for_selector("[data-k=nprepeat]")
    check("E13c not an audiobook: shuffle and repeat, no ±15 s",
          pg.locator("[data-k=npshuffle]").count() == 1 and pg.locator("[data-k=back15]").count() == 0)
    # #22: the toggles of a playlist of ours change that playlist's own repeat / shuffle, not the Settings'
    glob = J.get("audio.config.repeat_mode")
    seen = []
    for _ in range(3):
        before = J.pls[pid].get("repeat_mode")
        pg.click("[data-k=nprepeat]")
        J.poll(lambda: J.pls[pid].get("repeat_mode") != before, 5)
        pg.wait_for_function("m => document.querySelector('[data-k=nprepeat]').dataset.mode === String(m)", arg=J.pls[pid].get("repeat_mode"), timeout=5000)
        seen.append((J.pls[pid].get("repeat_mode"), pg.locator("[data-k=nprepeat]").inner_text().strip()))
    check("E13c repeat cycles all -> this one -> off -> all, the label says which (its own words for 'this one')",
          [m for m, _ in seen] == [2, 0, 1] and seen[0][1] != seen[2][1] and seen[1][1] == seen[2][1], seen)
    check("E13c ... on the playlist only: the Settings' repeat is untouched", J.get("audio.config.repeat_mode") == glob, (glob, J.get("audio.config")))
    sh0 = bool(J.get("audio.config.shuffle_mode"))
    pg.click("[data-k=npshuffle]"); J.poll(lambda: J.pls[pid].get("shuffle_mode") is (not sh0), 5)
    check("E13c shuffle in the player: the playlist's own", J.pls[pid].get("shuffle_mode") is (not sh0) and bool(J.get("audio.config.shuffle_mode")) == sh0, (J.pls[pid], J.get("audio.config")))
    pg.keyboard.press("Escape")
    # E13d the playlist page: its shuffle / repeat, or "as in Settings"
    pg.wait_for_selector("[data-k=plshuffle]")
    pg.select_option("[data-k=plrepeat]", "2"); J.poll(lambda: J.pls[pid].get("repeat_mode") == 2, 5)
    pg.select_option("[data-k=plshuffle]", "on"); J.poll(lambda: J.pls[pid].get("shuffle_mode") is True, 5)
    check("E13d the playlist page sets its own shuffle and repeat", J.pls[pid].get("repeat_mode") == 2 and J.pls[pid].get("shuffle_mode") is True, J.pls[pid])
    pg.select_option("[data-k=plrepeat]", "settings"); pg.select_option("[data-k=plshuffle]", "settings")
    J.poll(lambda: "repeat_mode" not in J.pls[pid] and "shuffle_mode" not in J.pls[pid], 5)
    check("E13d 'As in Settings' takes the playlist's own choice away", "repeat_mode" not in J.pls[pid] and "shuffle_mode" not in J.pls[pid], J.pls[pid])
    pg.select_option("[data-k=plrandomstart]", "on"); J.wait(lambda: J.pls[pid].get("random_start") is True)
    check("E13d the playlist sets its own random start", J.pls[pid].get("random_start") is True, J.pls[pid])
    pg.select_option("[data-k=plrandomstart]", "off"); J.wait(lambda: J.pls[pid].get("random_start") is False)
    pg.select_option("[data-k=plrandomstart]", "settings"); J.wait(lambda: "random_start" not in J.pls[pid])
    pg.click("[data-k=audiobook]"); J.wait(lambda: J.pls[pid].get("audiobook") is True)
    pg.wait_for_selector("[data-k=plrandomstart]", state="detached")
    check("E13d audiobooks have no random start control", pg.locator("[data-k=plrandomstart]").count() == 0)
    # E6 reorder by drag (pointer events) on desktop-size page
    dctx = b.new_context(viewport={"width": 1200, "height": 900}, locale="fr-FR", bypass_csp=True); dp = dctx.new_page()
    dp.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    dp.goto(URL + "/#/p/" + pid); dp.wait_for_selector("li[data-i='2']")
    dp.wait_for_selector("li[data-i='0'] .handle", state="visible")   # the handle renders after the row
    order = list(J.pls[pid]["tracks"])
    # the page redraws its list when the Jooki's state comes in: a box read in between is None, so wait for both
    h0 = B.wait_until(lambda: dp.locator("li[data-i='0'] .handle").bounding_box(), 5, "the first row's handle laid out")
    h2 = B.wait_until(lambda: dp.locator("li[data-i='2']").bounding_box(), 5, "the third row laid out")
    dp.mouse.move(h0["x"] + 10, h0["y"] + 10); dp.mouse.down()
    for k in range(1, 11): dp.mouse.move(h0["x"] + 10, h0["y"] + 10 + (h2["y"] - h0["y"]) * k / 10)
    dp.mouse.up()
    exp = order[1:3] + order[0:1] + order[3:]
    R.expect("E6 drag to reorder", lambda: J.pls[pid]["tracks"] == exp, 5, lambda: (order, J.pls[pid]["tracks"]))
    # E6b the same, on a long playlist of its own: held still near an edge, the page scrolls and
    # the row keeps up with the pointer (#60). A separate playlist, so pid is left as E10 expects it.
    others = sorted({x for q, v in J.pls.items() if q not in (pid, "TRASH") for x in (v.get("tracks") or [])} - set(exp))
    mine = exp[0]   # a track not among `others`, so it is the only one of its kind in the long list
    fill = [others[i % len(others)] for i in range(39)]
    lp = J.newpl("Longue liste")
    def drag_long(at, y, name, want):
        long = fill[:at] + [mine] + fill[at:]
        J.send("PLAYLIST_UPDATE", {"playlist": {"id": lp, "tracks": long}}); J.wait(lambda: J.pls[lp]["tracks"] == long)
        dp.goto(URL + "/#/p/" + lp)
        dp.wait_for_function("n => document.querySelectorAll('[data-list=tracks] > li').length === n", arg=40)
        dp.evaluate("i => document.querySelector(`li[data-i='${i}']`).scrollIntoView({block: 'center'})", at)
        hb = B.wait_until(lambda: dp.locator("li[data-i='%d'] .handle" % at).bounding_box(), 5, "the long list's row laid out")
        x0, y0 = hb["x"] + 10, hb["y"] + hb["height"] / 2
        dp.mouse.move(x0, y0); dp.mouse.down()
        for k in range(1, 11): dp.mouse.move(x0, y0 + (y - y0) * k / 10)
        mid = "() => { const r = document.querySelector('li.dragging').getBoundingClientRect(); return r.top + r.height / 2; }"
        dp.wait_for_timeout(400); gap = abs(dp.evaluate(mid) - y)   # the page scrolls while the pointer stays still
        check("E6b %s: the row stays under the pointer while the page scrolls" % name, gap < 40, gap)
        try: dp.wait_for_function("([i, s]) => { const l = [...document.querySelectorAll('[data-list=tracks] > li')], d = l[i]; const y = new DOMMatrix(getComputedStyle(d).transform).m42; return Math.abs(y - (s - i) * d.offsetHeight) < 2; }", arg=[at, want], timeout=15000)
        except Exception: pass   # the check below says what the list became
        dp.mouse.up()
        done = fill[:want] + [mine] + fill[want:]
        R.expect("E6b %s: dropped at the %s of the list" % (name, "start" if want == 0 else "end"), lambda: J.pls[lp]["tracks"] == done, 5, lambda: J.pls[lp]["tracks"].index(mine))
    drag_long(30, 40, "up", 0)
    drag_long(5, 860, "down", 39)
    J.send("PLAYLIST_DELETE", {"playlistId": lp}); J.wait(lambda: lp not in J.pls)
    # E6c the playlists' own order, with a finger (real touch events), and nothing off a narrow screen (#64)
    tctx = b.new_context(viewport={"width": 320, "height": 640}, is_mobile=True, has_touch=True, locale="de-DE", bypass_csp=True)
    tp = tctx.new_page(); cdp = tctx.new_cdp_session(tp)
    tp.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    wide = "() => [...document.querySelectorAll('.shell *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).map(e => e.tagName + '.' + e.className)"
    tp.goto(URL + "/#/p/" + pierre); tp.wait_for_selector("[data-k=plshuffle]")
    off = tp.evaluate(wide)
    check("E6c a German playlist page fits a 320 px screen", not off, off)
    tp.goto(URL + "/"); tp.click("[data-k=orderbtn]")
    rows = "[data-list=playlists] > li"
    tp.wait_for_selector(rows)
    ids = tp.locator(rows).evaluate_all("l => l.map(e => e.dataset.order)")
    hb = B.wait_until(lambda: tp.locator(rows + " .handle").first.bounding_box(), 5, "the first playlist's handle laid out")
    third = B.wait_until(lambda: tp.locator(rows).nth(2).bounding_box(), 5, "the third playlist's row laid out")
    x, y0, y1 = hb["x"] + hb["width"] / 2, hb["y"] + hb["height"] / 2, third["y"] + third["height"] / 2
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y0}]})
    for k in range(1, 13):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y0 + (y1 - y0) * k / 12}]})
        tp.wait_for_timeout(30)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    want = ids[1:3] + ids[0:1] + ids[3:]
    placed = lambda: sorted((q for q, v in J.pls.items() if v.get("pos")), key=lambda q: J.pls[q]["pos"])
    R.expect("E6c a finger moves a playlist to third place", lambda: placed() == want, 5, lambda: (ids, placed()))
    tp.click("[data-k=orderdone]"); tp.wait_for_selector(".pl[data-pl]")
    shown = lambda: tp.locator(".pl[data-pl]").evaluate_all("l => l.map(e => e.dataset.pl)")
    check("E6c the home page shows that order", shown() == want, (shown(), want))
    tp.reload(); tp.wait_for_selector(".pl[data-pl]")
    check("E6c ... still after a reload: the Jooki keeps it", shown() == want, (shown(), want))
    late = J.newpl("AAA neu")
    R.expect("E6c a new playlist comes after the placed ones", lambda: shown() == want + [late], 5, lambda: shown())
    J.send("PLAYLIST_DELETE", {"playlistId": late}); J.wait(lambda: late not in J.pls)
    tp.click("[data-k=orderbtn]"); tp.click("[data-k=orderaz]")
    R.expect("E6c back to A to Z", lambda: not placed() and tp.locator(rows).evaluate_all("l => l.map(e => e.dataset.order)") == ids, 5, lambda: placed())
    tctx.close()
    # E10 delete playlist -> tracks become unused -> delete forever
    pg.goto(URL + "/#/p/" + pid); pg.wait_for_selector("text=Supprimer la playlist")
    pg.click("text=Supprimer la playlist"); pg.click("[data-k=ok]")
    J.wait(lambda: pid not in J.pls)
    pg.wait_for_url("**/#/")
    un = J.pls.get("TRASH", {}).get("tracks", [])
    check("E10 deleting a playlist keeps its songs (in Unused)", pid not in J.pls and len(un) == 3, un)  # 2 uploads + test tone; library tracks still used
    pg.goto(URL + "/#/library/unused"); pg.wait_for_selector("li[data-track]")
    victims = [x for x in un if J.tracks[x].get("userFilename") in ("song4.mp3", "song5.mp3")]
    for v in victims: pg.locator("li[data-track='%s']" % v).click()
    pg.click("text=Supprimer du Jooki"); pg.click("[data-k=ok]")
    J.poll(lambda: all(v not in J.tracks for v in victims))
    check("E10 delete forever from Unused (files erased)", all(v not in J.tracks and not os.path.exists("/jooki/external/jooki/uploads/" + v) for v in victims), victims)
    # E11 tokens
    # the screen is a grid of tiles, one per token; a tile opens the token's sheet (name, playlist, its character's playlist)
    pg.goto(URL + "/#/tokens"); pg.wait_for_selector("[data-char]")
    tiles = pg.locator("[data-char]").count()
    check("E11 tokens screen is tiles only (no select, no input on the page)", tiles >= 6 and pg.locator("[data-char-select]").count() == 0 and pg.locator("[data-k^='name-']").count() == 0, (tiles, pg.locator("[data-char-select]").count()))
    tag = "04000000D00002"  # unnamed dragon
    check("E11 two dragons, two tiles", pg.locator("[data-char='Jooki.Dragon']").count() == 2, pg.locator("[data-char='Jooki.Dragon']").count())
    pg.click("[data-k='char-Jooki.Dragon']"); pg.wait_for_selector("[data-char-select='Jooki.Dragon']")
    check("E11 the card of a character with several tokens opens the character alone", pg.locator(".sheet .physical").count() == 0, pg.locator(".sheet .physical").count())
    pg.keyboard.press("Escape"); pg.wait_for_selector(".sheet", state="detached", timeout=5000)
    pg.click("[data-uid='%s']" % tag); pg.wait_for_selector("[data-k='name-%s']" % tag)
    check("E11 a tile opens its own token only", pg.locator(".sheet .physical").count() == 1 and pg.locator("[data-tok-select='%s']" % tag).count() == 1, pg.locator(".sheet .physical").count())
    inp = pg.locator("[data-k='name-%s']" % tag)
    inp.fill("Dragon de Léo"); inp.press("Enter")
    J.wait(lambda: J.tokens[tag].get("name") == "Dragon de Léo")
    inp = pg.locator("[data-k='name-%s']" % tag); inp.fill("Dragon de Léo"); inp.press("Enter")
    B.quiet(0.8, "the same name a second time must raise no error toast: there is nothing to wait for")
    errtoast = pg.locator(".toast.error").count()
    check("E11 naming a token (twice) works, no error", J.tokens[tag].get("name") == "Dragon de Léo" and errtoast == 0, (J.tokens[tag], errtoast))
    check("E11 naming does not steal the playlist", J.pls[pierre].get("star") == "Jooki.Dragon" and not J.pls[pierre].get("tagId"), J.pls[pierre])
    # the token's own playlist (#65): its card says so, the other dragon keeps the character's
    dino = pl_by_title("Chansons de marins"); pg.select_option("[data-tok-select='%s']" % tag, dino)
    pg.wait_for_selector("[data-k=ok]"); pg.click("[data-k=ok]")   # the Knight starts it already: shared
    J.poll(lambda: J.tokens[tag].get("playlist") == dino)
    check("E11 a shared playlist stays with the character that had it", J.tokens[tag].get("playlist") == dino and J.pls[dino].get("star") == "Jooki.Knight", (J.tokens[tag], J.pls[dino]))
    pg.keyboard.press("Escape"); pg.wait_for_selector(".sheet", state="detached", timeout=5000)
    subs = lambda: [pg.locator("[data-uid='%s'] .sub" % u).last.inner_text() for u in (tag, "04000000D00001")]
    R.expect("E11 a token given its own playlist shows it, the other one does not", lambda: subs() == ["Chansons de marins", J.pls[pierre].get("title")], 5, subs)
    J.send("TOKEN_EDIT", {"tagId": tag, "playlist": False}); J.poll(lambda: not J.tokens[tag].get("playlist"))
    pg.fill("[data-k=tokq]", "léo")
    try: pg.wait_for_function("document.querySelectorAll('[data-char]').length === 1", timeout=5000)
    except Exception: pass
    check("E11 search by a token's name keeps only its character", pg.locator("[data-char]").count() == 1 and pg.locator("[data-char='Jooki.Dragon']").count() == 1, pg.locator("[data-char]").count())
    pg.fill("[data-k=tokq]", ""); pg.wait_for_function("document.querySelectorAll('[data-char]').length >= 6", timeout=5000)
    tri = pl_by_title("Chansons de marins")   # started by the Knight in the seed: taking it asks first
    pg.click("[data-char='Jooki.Black.Whale']"); pg.wait_for_selector("[data-char-select='Jooki.Black.Whale']")
    pg.select_option("[data-char-select='Jooki.Black.Whale']", tri)
    pg.wait_for_selector("[data-k=ok]"); asked = pg.locator(".sheet").inner_text(); pg.click("[data-k=alt]")   # moved here, not shared
    J.poll(lambda: J.pls[tri].get("star") == "Jooki.Black.Whale")
    check("E11 link a character to a playlist from the tokens page (asks when the playlist is taken)", "Chevalier" in asked and J.pls[tri].get("star") == "Jooki.Black.Whale", (asked, J.pls[tri]))
    if not pg.locator("[data-tag='04000000B00002'] button").count(): pg.click("[data-char='Jooki.Black.Whale']")   # the sheet comes back after the question
    pg.wait_for_selector("[data-tag='04000000B00002'] button")
    pg.locator("[data-tag='04000000B00002'] button").click(); pg.click("[data-k=ok]")
    J.poll(lambda: "04000000B00002" not in J.tokens)
    check("E11 forget a token keeps the character's playlist", "04000000B00002" not in J.tokens and J.pls[tri].get("star") == "Jooki.Black.Whale", J.pls[tri])
    if pg.locator(".sheet").count(): pg.keyboard.press("Escape")
    # E11b a foreign NFC tag (an amiibo): its own tile, linked like a character, then it plays
    amiibo = "046158B2661290"; fch = "tag." + amiibo
    J.nfc_foreign(amiibo); J.wait(lambda: amiibo in J.tokens)
    pg.wait_for_selector("[data-char='%s']" % fch)
    card = pg.locator("[data-char='%s'] .title" % fch).inner_text()
    check("E11b a foreign tag gets its own tile, named by the end of its id", card.strip().endswith("1290"), card)
    pg.click("[data-char='%s']" % fch); pg.wait_for_selector("[data-char-select='%s']" % fch)
    pg.select_option("[data-char-select='%s']" % fch, tri)
    pg.wait_for_selector("[data-k=ok]"); pg.click("[data-k=alt]")   # taken from the Black whale: asks
    J.wait(lambda: J.pls[tri].get("star") == fch)
    # E11c a photo for the tag: a red disc on white -> background removed in the browser -> 128 px PNG on the Jooki
    photo = os.path.join(tempfile.gettempdir(), "oj-e2e-tag_photo.png")
    open(photo, "wb").write(B.png(200, 160, lambda x, y: b"\xe0\x30\x20" if (x - 100) ** 2 + (y - 80) ** 2 < 55 ** 2 else b"\xff\xff\xff"))
    if not pg.locator("[data-k=photo]").count(): pg.click("[data-char='%s']" % fch)
    pg.wait_for_selector("[data-k=photo]", state="attached")
    pg.set_input_files("[data-k=photo]", photo)
    pg.wait_for_selector("[data-k=edsave]")
    ALPHA = "(function(){var c=document.querySelector('.edcanvas');if(!c||!c.width)return null;var d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;var a=0;for(var i=3;i<d.length;i+=4)if(d[i]>200)a++;return a/(d.length/4);})()"
    pg.wait_for_function(ALPHA + " > 0", timeout=10000)          # the photo is drawn on the editor's canvas
    pg.click("[data-k=edbg]")
    try: pg.wait_for_function(ALPHA + " < 0.5", timeout=10000)   # the background removal went through
    except Exception: pass
    alpha = pg.evaluate(ALPHA)
    check("E11c the background is removed in the browser (most of the frame is transparent)", alpha is not None and 0.02 < alpha < 0.5, alpha)
    pg.click("[data-k=edsave]")
    J.poll(lambda: (J.tokens.get(amiibo) or {}).get("image"), 15)
    img = (J.tokens.get(amiibo) or {}).get("image") or ""
    path = "/jooki/external/jooki/artwork/tok_%s.png" % amiibo
    check("E11c the photo is saved on the Jooki and linked to the tag", img.startswith("/artwork/tok_%s.png?v=" % amiibo) and os.path.exists(path) and 0 < os.path.getsize(path) < 40000, (img, os.path.exists(path) and os.path.getsize(path)))
    pg.wait_for_selector("[data-char='%s'] .tok img" % fch, timeout=5000)
    check("E11c the tag's tile shows the photo", pg.locator("[data-char='%s'] .tok img" % fch).get_attribute("src").endswith(img), pg.locator("[data-char='%s'] .tok img" % fch).get_attribute("src"))
    pg.wait_for_selector("[data-k=photo-remove]", timeout=10000)   # the editor gives way to the tag's sheet again
    # a picture of the library instead of the photo: the photo's file goes
    pg.click("[data-k=libpick]"); pg.wait_for_selector(".libcell[data-img='unicorn']")
    pg.click(".libcell[data-img='unicorn']")
    J.poll(lambda: (J.tokens.get(amiibo) or {}).get("image") == "lib:unicorn")
    check("E11c a library picture replaces the photo, whose file goes", (J.tokens.get(amiibo) or {}).get("image") == "lib:unicorn" and not os.path.exists(path),
          ((J.tokens.get(amiibo) or {}).get("image"), os.path.exists(path)))
    pg.wait_for_selector("[data-k=photo-remove]", timeout=10000)
    pg.click("[data-k=photo-remove]")
    R.expect("E11c removing the picture", lambda: not (J.tokens.get(amiibo) or {}).get("image"), 5, lambda: J.tokens.get(amiibo))
    if pg.locator(".sheet").count(): pg.keyboard.press("Escape")
    J.nfc_foreign(amiibo); J.poll(lambda: J.np.get("playlistId") == tri)
    check("E11b the linked foreign tag starts its playlist", J.pls[tri].get("star") == fch and J.np.get("playlistId") == tri, (J.pls[tri], J.np))
    # E11d a sticker written as a genuine Jooki token (docs/tokens.html): the sheet links there, and
    # once written the sticker keeps its name, picture and playlist, and is on the Jooki like a token
    STK = "04D00D00D00D01"; sch = "tag." + STK
    J.nfc_foreign(STK); J.wait(lambda: STK in J.tokens)
    spl = J.newpl("E11d sticker", files=["media/song3.mp3"], star=sch)
    J.send("TOKEN_EDIT", {"tagId": STK, "name": "Bus", "image": "lib:unicorn"}); J.wait(lambda: (J.tokens.get(STK) or {}).get("name") == "Bus")
    pg.goto(URL + "/#/tokens"); pg.wait_for_selector("[data-char='%s']" % sch)
    pg.click("[data-char='%s']" % sch); pg.wait_for_selector("[data-k=maketoken]")
    check("E11d a sticker's sheet offers to make it a real Jooki token, with its number",
          pg.get_attribute("[data-k=maketoken]", "href") == "https://guillain-rdcde.github.io/OpenJooki/tokens.html?uid=" + STK
          and pg.get_attribute("[data-k=maketoken]", "target") == "_blank", pg.get_attribute("[data-k=maketoken]", "href"))
    pg.keyboard.press("Escape")
    J.nfc(STK, "200"); J.wait(lambda: (J.tokens.get(STK) or {}).get("starId") == "flat." + STK)
    J.poll(lambda: J.np.get("playlistId") == spl)
    tk = J.tokens.get(STK) or {}
    check("E11d written, it is a flat token of its own: same name and picture, its playlist follows it and plays",
          tk.get("name") == "Bus" and tk.get("image") == "lib:unicorn" and J.pls[spl].get("star") == "flat." + STK
          and J.np.get("playlistId") == spl and J.nfc_state.get("tagId") == STK, (tk, J.pls[spl], J.np, J.nfc_state))
    pg.wait_for_selector("[data-char='flat.%s']" % STK)
    check("E11d the page shows it as a token, no more as a sticker", pg.locator("[data-char='%s']" % sch).count() == 0)
    J.poll(lambda: J.pb == "PLAYING", 5)   # really playing, not still starting (as test_backend.py TFL)
    J.nfc_off(); J.wait(lambda: not J.nfc_state)
    R.expect("E11d taking it off now pauses", lambda: J.pb == "PAUSED", 5, lambda: J.get("audio.playback"))
    # E22 flat tokens: one code (512) for all of them, but each one is its own tile; a picture from the library
    CAT, ELE = "04A1B2C3D49C41", "04A1B2C3D477A0"
    J.nfc(CAT, "200"); J.wait(lambda: CAT in J.tokens); J.nfc_off(); J.wait(lambda: not J.nfc_state)
    J.nfc(ELE, "200"); J.wait(lambda: ELE in J.tokens); J.nfc_off(); J.wait(lambda: not J.nfc_state)
    pg.goto(URL + "/#/tokens"); pg.wait_for_selector("[data-char='flat.%s']" % ELE)
    tcat = pg.locator("[data-char='flat.%s'] .title" % CAT).inner_text()
    check("E22 two flat tokens, two tiles, named by the part of their id that differs", pg.locator("[data-char='flat.%s']" % ELE).count() == 1 and tcat.strip().endswith("A1B2"), tcat)
    pg.click("[data-char='flat.%s']" % CAT); pg.wait_for_selector("[data-k=libpick]")
    pg.click("[data-k=libpick]"); pg.wait_for_selector(".libcell[data-img]", timeout=10000)
    ncell = pg.locator(".libcell[data-img]").count()
    check("E22 the library opens with all its pictures, by family", ncell > 600 and pg.locator(".libcats button").count() >= 10, (ncell, pg.locator(".libcats button").count()))
    pg.fill("[data-k=imgq]", "minou")
    try: pg.wait_for_function("(function(){var e=Array.from(document.querySelectorAll('.libcell[data-img]'));return e.length>0&&e.length<=6&&e.every(function(x){return x.getAttribute('data-img').indexOf('cat')>=0;});})()", timeout=5000)
    except Exception: pass
    hits = pg.locator(".libcell[data-img]").evaluate_all("els => els.map(e => e.getAttribute('data-img'))")
    check("E22 the search knows children's words ('minou' finds the cats)", "cat" in hits and 0 < len(hits) <= 6 and all("cat" in x for x in hits), hits)
    pg.click(".libcell[data-img='cat']")
    J.poll(lambda: J.tokens[CAT].get("image") == "lib:cat")
    check("E22 the picture is set; the unnamed token takes its name", J.tokens[CAT].get("image") == "lib:cat" and J.tokens[CAT].get("name") == "Chat", J.tokens[CAT])
    if pg.locator(".sheet").count(): pg.keyboard.press("Escape")
    # the round token's own picture is an <img> too: wait for the library one, loaded
    pg.wait_for_function("(function(){var i=document.querySelector(\"[data-char='flat.%s'] .tok img\");return !!i && i.getAttribute('src')==='/tokimg/cat.webp' && i.complete && i.naturalWidth>0;})()" % CAT, timeout=10000)
    src = pg.locator("[data-char='flat.%s'] .tok img" % CAT).get_attribute("src")
    loaded = pg.evaluate("(function(){var i=document.querySelector(\"[data-char='flat.%s'] .tok img\");return i.complete && i.naturalWidth;})()" % CAT)
    check("E22 the tile shows the picture, served by the Jooki", src == "/tokimg/cat.webp" and loaded == 128, (src, loaded))
    with urllib.request.urlopen(URL + "/tokimg/cat.webp") as r:
        check("E22 the Jooki serves the pictures as WebP the phone may keep", r.headers.get("Content-Type") == "image/webp" and "max-age" in (r.headers.get("Cache-Control") or ""), dict(r.headers))
    # E11e a new playlist straight from a token's sheet (issue #12): born on that token, then opened to add music
    ech = "flat." + ELE
    pg.click("[data-char='%s']" % ech); pg.wait_for_selector("[data-char-select='%s']" % ech)
    before = set(J.pls)
    pg.select_option("[data-char-select='%s']" % ech, "oj:new")
    pg.wait_for_selector("[data-k=plname]"); pg.fill("[data-k=plname]", "Histoires de l'éléphant"); pg.click("[data-k=plcreate]")
    J.wait(lambda: [k for k in J.pls if k not in before])
    fresh = [k for k in J.pls if k not in before][0]
    pg.wait_for_url("**/#/p/" + fresh, timeout=5000)
    check("E11e '+ New playlist' in a token's sheet: created on that token, then opened",
          J.pls[fresh].get("title") == "Histoires de l'éléphant" and J.pls[fresh].get("star") == ech and pg.url.endswith("#/p/" + fresh), (J.pls[fresh], pg.url))
    # E12 settings
    pg.goto(URL + "/#/settings/play"); pg.wait_for_selector("[data-k=shuffle]")
    check("E12 random start is off by default", not pg.is_checked("[data-k=randomstart]"))
    sh0 = bool(J.get("audio.config.shuffle_mode"))
    pg.check("[data-k=randomstart]"); J.wait(lambda: J.get("audio.config.random_start") is True)
    check("E12 random start leaves shuffle unchanged", bool(J.get("audio.config.shuffle_mode")) == sh0, J.get("audio.config"))
    pg.reload(); pg.wait_for_selector("[data-k=randomstart]:checked")
    check("E12 random start is restored when reopening the page", pg.is_checked("[data-k=randomstart]"))
    pg.uncheck("[data-k=randomstart]"); J.wait(lambda: J.get("audio.config.random_start") is False)
    pg.click("[data-k=shuffle]")
    R.expect("E12 shuffle toggle", lambda: J.get("audio.config.shuffle_mode") is True, 5, lambda: J.get("audio.config"))
    check("E12 token removal continues disabled by default", not pg.is_checked("[data-k=continuetoken]"))
    pg.check("[data-k=continuetoken]")
    R.expect("E12 token removal setting enabled", lambda: J.get("audio.config.continue_on_token_removal") is True, 5, lambda: J.get("audio.config"))
    pg.uncheck("[data-k=continuetoken]"); J.wait(lambda: J.get("audio.config.continue_on_token_removal") is False)
    check("E12 switch off on token removal disabled by default (#52)", not pg.is_checked("[data-k=offtoken]"))
    pg.check("[data-k=offtoken]")
    R.expect("E12 switch off on token removal saved", lambda: J.get("audio.config.off_on_token_removal") is True, 5, lambda: J.get("audio.config"))
    R.expect("E12 how long: shown once the switch is on (#52)", lambda: pg.locator("[data-k=offtokenlen]").count() == 1, 5)
    check("E12 how long: 15 s by default", pg.input_value("[data-k=offtokenlen]") == "15")
    pg.select_option("[data-k=offtokenlen]", "900")
    R.expect("E12 how long: 15 min saved", lambda: J.get("audio.config.off_token_s") == 900, 5, lambda: J.get("audio.config"))
    # with "keep playing" on too, the small line says the Jooki waits for the end of the music
    sub = "label.srow:has([data-k=offtoken]) .l2"
    sub0 = pg.inner_text(sub)
    pg.check("[data-k=continuetoken]"); J.wait(lambda: J.get("audio.config.continue_on_token_removal") is True)
    R.expect("E12 both switches on: the small line says after the music (#52)", lambda: pg.inner_text(sub) != sub0, 5, lambda: pg.inner_text(sub))
    pg.uncheck("[data-k=continuetoken]"); J.wait(lambda: J.get("audio.config.continue_on_token_removal") is False)
    R.expect("E12 ... and back without keep playing", lambda: pg.inner_text(sub) == sub0, 5, lambda: pg.inner_text(sub))
    pg.uncheck("[data-k=offtoken]"); J.wait(lambda: J.get("audio.config.off_on_token_removal") is False)
    R.expect("E12 how long: hidden once the switch is off", lambda: pg.locator("[data-k=offtokenlen]").count() == 0, 5)
    pg.goto(URL + "/#/settings/sound"); pg.wait_for_selector("[data-k=hpboost]")
    check("E12 louder headphones off by default (issue #10)", not pg.is_checked("[data-k=hpboost]"))
    pg.check("[data-k=hpboost]")
    R.expect("E12 louder headphones saved", lambda: J.get("audio.config.hp_boost") is True, 5, lambda: J.get("audio.config"))
    pg.uncheck("[data-k=hpboost]"); J.wait(lambda: J.get("audio.config.hp_boost") is False)
    pg.goto(URL + "/#/settings/buttons"); pg.wait_for_selector("[data-k=heartpress]")
    pg.select_option("[data-k=heartpress]", "next")
    R.expect("E12 the heart's short press is chosen in Settings (issue #11)", lambda: J.get("audio.config.heart_press") == "next", 5, lambda: J.get("audio.config"))
    pg.select_option("[data-k=heartpress]", "none"); J.wait(lambda: J.get("audio.config.heart_press") == "none")
    check("E12 the track knob is the original Jooki's by default", pg.input_value("[data-k=knobmode]") == "song", pg.input_value("[data-k=knobmode]"))
    pg.select_option("[data-k=knobmode]", "wind")
    R.expect("E12 the track knob's choice is made in Settings (issue #11)", lambda: J.get("audio.config.knob_mode") == "wind", 5, lambda: J.get("audio.config"))
    # the page redraws from the Jooki's state a moment after it changes: wait for it, do not look at once
    R.expect("E12 'wind': the back-to-the-start switch is off and greyed (issue #40)", lambda: pg.is_disabled("[data-k=knobrestart]") and not pg.is_checked("[data-k=knobrestart]"), 5)
    pg.select_option("[data-k=knobmode]", "song"); J.wait(lambda: J.get("audio.config.knob_mode") == "song")
    check("E12 three choices for the knob, 'both' named plainly (issue #40)", pg.locator("[data-k=knobmode] option").count() == 3 and pg.locator("[data-k=knobmode] option[value=start]").count() == 0)
    pg.wait_for_selector("[data-k=knobrestart]:not([disabled])")
    pg.check("[data-k=knobrestart]")
    R.expect("E12 held left, back to the start: its own switch (issue #40)", lambda: J.get("audio.config.knob_restart") is True and J.get("audio.config.knob_mode") == "song", 5, lambda: J.get("audio.config"))
    pg.uncheck("[data-k=knobrestart]"); J.wait(lambda: J.get("audio.config.knob_restart") is False)
    pg.goto(URL + "/#/settings"); pg.wait_for_selector("[data-k=langnav]")
    check("E12 the settings page is short: the topics open on their own pages",
          pg.locator(".settings.home .srow").count() <= 20 and pg.locator("[data-k=shuffle]").count() == 0 and pg.locator("[data-k=heartpress]").count() == 0 and pg.locator("[data-k=hpboost]").count() == 0 and pg.locator("[data-k=nightstart]").count() == 0 and pg.locator("[data-k=sshkey]").count() == 0 and pg.locator("a[href='#/settings/night']").count() == 1)
    pg.click("[data-k=langnav]"); pg.wait_for_url("**/#/settings/language")
    pg.click("text=English"); pg.wait_for_selector("h1:text-is('Language')")
    pg.click("a.icon-btn[href='#/settings']"); pg.wait_for_selector("h1:text-is('Settings')")
    check("E12 language switch to English, back to Settings", pg.locator("h1").inner_text() == "Settings")
    pg.goto(URL + "/#/settings/language"); pg.click("text=Français"); pg.wait_for_selector("h1:text-is('Langue')")
    # E16 update from the page (the core asks its own web server here, see the top of this file: a 9.9.9 is offered, its installer fails)
    pg.goto(URL + "/#/settings"); pg.wait_for_selector("[data-k=verline]", timeout=15000)
    ver = pg.locator("[data-k=verline]").inner_text()
    check("E16 settings shows the installed OpenJooki version", "OpenJooki 1.0.0" in ver, ver)
    pg.wait_for_selector("[data-k=updrow]", timeout=60000)
    check("E16 the settings page offers the update first", pg.locator("[data-k=updrow]").count() == 1 and pg.locator("[data-k=updrow]").get_attribute("href") == "#/settings/update")
    pg.goto(URL + "/#/settings/update"); pg.wait_for_selector("[data-k=updnow]", timeout=60000)
    txt = pg.locator("main").inner_text()
    check("E16 a newer GitHub release is offered", "Nouvelle version" in txt, txt[-300:])
    pg.goto(URL + "/#/"); pg.wait_for_selector("[data-k=updbanner]", timeout=5000)
    check("E16 update banner on the home page", pg.locator("[data-k=updbanner]").count() == 1)
    pg.goto(URL + "/#/settings/update"); pg.wait_for_selector("[data-k=updnow]")
    pg.click("[data-k=updnow]"); pg.click("[data-k=ok]")
    pg.wait_for_selector("text=Mise à jour en cours", timeout=5000)
    pg.wait_for_selector("text=n'a pas pu se faire", timeout=90000)
    check("E16 update start: progress shown, the installer's failure reported clearly", True)
    # E16 a page opened while an installer runs takes the update where it is; when nothing has moved
    # for a while (3 minutes on a Jooki, 1.5 s here) it says so and offers to reload, which stops nothing
    STATUS = "/jooki/app/www/public/openjooki-status.txt"
    with open(STATUS, "w") as f: f.write("[openjooki] checking for updates...\n[ota] downloading openjooki-firmware-9.9.9.img.gz\n")
    uctx = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, locale="fr-FR", bypass_csp=True)
    uctx.add_init_script("window.OJ_CONFIG = { updStuckMs: 1500 }; try { localStorage.setItem('oj.upd', String(Date.now())); } catch (e) {}")   # the phone that started it
    up = uctx.new_page(); up.goto(URL + "/#/settings/update")
    try: up.wait_for_selector("text=Mise à jour en cours", timeout=10000); resumed = True
    except Exception: resumed = False
    check("E16 a page opened during an install shows the install, not 'update available'", resumed and up.locator("[data-k=updnow]").count() == 0, up.locator("main").inner_text()[:200])
    try: up.wait_for_selector("[data-k=updreload]", timeout=10000); stuck = up.locator("[data-k=updstuck]").inner_text()
    except Exception: stuck = ""
    check("E16 nothing moving: the page says the Jooki reconnects and offers to reload", "actualiser la page" in stuck, stuck)
    up.click("[data-k=updreload]")
    try: up.wait_for_load_state("load"); up.wait_for_selector("text=Mise à jour en cours", timeout=10000); again = True
    except Exception: again = False
    check("E16 ... and after the reload the install is still shown", again, up.locator("main").inner_text()[:200])
    with open(STATUS, "w") as f: f.write("")       # no installer any more: later pages start as usual
    uctx.close()
    # E17 bedtime settings (the page also sends the browser's time zone)
    pg.goto(URL + "/#/settings"); pg.click("a[href='#/settings/night']"); pg.wait_for_selector("[data-k=bedcard]")
    J.wait(lambda: J.get("bedtime.cfg.tzbase") is not None)
    cfg = lambda: J.get("bedtime.cfg", {})
    check("E17 night mode off by default, its hours hidden", cfg().get("enabled") is False and pg.locator("[data-k=nightstart]").count() == 0, cfg())
    pg.click("[data-k=nighton]"); J.wait(lambda: cfg()["enabled"] is True)
    pg.wait_for_selector("[data-k=nightstart]")
    txt = pg.locator("[data-k=bedcard]").inner_text()
    check("E17 night mode shown with its defaults", "Mode nuit" in txt and pg.locator("[data-k=nightstart]").input_value() == "20:00"
          and pg.locator("[data-k=nightstop]").input_value() == "07:00" and pg.locator("[data-k=nighttimer]").input_value() == "20", txt[:200])
    pg.fill("[data-k=nightstart]", "19:45"); pg.locator("[data-k=nightstart]").dispatch_event("change")
    pg.select_option("[data-k=nighttimer]", "30")
    R.expect("E17 start time and automatic timer changed from the page", lambda: cfg()["start"] == 1185 and cfg()["timer"] == 30, 5, cfg)
    check("E17 time zone sent by the page (Paris)", cfg()["tzbase"] == 60 and cfg()["tzdst"] == "EU", cfg())
    pg.click("[data-k=nighton]"); J.poll(lambda: cfg()["enabled"] is False)
    pg.wait_for_selector("[data-k=nightstart]", state="detached", timeout=5000)
    check("E17 night mode can be turned off", cfg()["enabled"] is False and pg.locator("[data-k=nightstart]").count() == 0)
    pg.click("[data-k=nighton]"); J.wait(lambda: cfg()["enabled"] is True)
    # E17 a topic page fades in once, not again at each message of the Jooki (2.2.0-2.2.4: it blinked)
    pg.wait_for_selector("[data-k=nightdim]")
    # A rebuild can detach the panel before its queued animationstart reaches the document.
    # Inspect the real CSS animation when the panel is attached, before the next state update.
    pg.evaluate("""window.__fades = 0;
      window.__fadeObserver = new MutationObserver(function (records) {
        records.forEach(function (record) { record.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1 || !node.isConnected) return;
          var panel = node.matches('.settings.sub.enter') ? node : node.querySelector('.settings.sub.enter');
          if (panel && panel.getAnimations().some(function (a) { return a.animationName === 'fade'; })) window.__fades++;
        }); });
      });
      window.__fadeObserver.observe(document.getElementById('app'), { childList: true, subtree: true });""")
    dim0 = cfg().get("dim")
    pg.click("[data-k=nightdim]"); J.wait(lambda: cfg().get("dim") != dim0)
    pg.click("[data-k=nightdim]"); J.wait(lambda: cfg().get("dim") == dim0)
    B.quiet(1, "the page must stay still while the Jooki's answers come in: a fade here is the bug")
    still = pg.evaluate("window.__fades")
    pg.click("a.icon-btn[href='#/settings']"); pg.wait_for_selector("a[href='#/settings/night']")
    pg.click("a[href='#/settings/night']"); pg.wait_for_selector("[data-k=nightdim]")
    try: pg.wait_for_function("window.__fades >= 1", timeout=5000)
    except Exception: pass
    B.quiet(0.3, "a second fade, the bug of 2.2.0-2.2.4, would follow the first one at once")
    check("E17 the night mode page stays still while the Jooki answers, and fades in once when opened",
          still == 0 and pg.evaluate("window.__fades") == 1, (still, pg.evaluate("window.__fades")))
    pg.evaluate("window.__fadeObserver.disconnect()")
    # E18 sleep timer from the player
    comp = pl_by_title("Comptines 2")
    J.send("PLAYLIST_PLAY", {"playlistId": comp}); J.wait_state("audio.playback.state", "PLAYING")
    pg.goto(URL + "/#/"); pg.click(".player .info"); pg.wait_for_selector("[data-sleep-min='20']")
    pg.click("[data-sleep-min='20']")
    J.poll(lambda: J.get("bedtime.sleep.total") == 1200)
    pg.wait_for_function("document.querySelector('[data-sleep]') && /Arrêt dans (20:00|19:)/.test(document.querySelector('[data-sleep]').textContent)", timeout=5000)
    check("E18 20-minute timer started, countdown shown", J.get("bedtime.sleep.total") == 1200)
    check("E18 moon + countdown in the player bar", pg.locator(".player .sleepmini").count() == 1)
    pg.click("[data-k=sleepoff]"); J.poll(lambda: not J.get("bedtime.sleep"))
    pg.wait_for_selector(".player .sleepmini", state="detached", timeout=5000)
    check("E18 timer cancelled", not J.get("bedtime.sleep") and pg.locator(".player .sleepmini").count() == 0)
    pg.click("[data-sleep-min='track']"); J.wait(lambda: J.get("bedtime.sleep.mode") == "track")
    pg.wait_for_selector("text=Arrêt à la fin de ce morceau")
    check("E18 'end of song' timer", pg.locator("[data-sleep-min='track']").inner_text() == "Fin du morceau")
    pg.click("[data-k=sleepoff]"); pg.keyboard.press("Escape")
    # E19 audiobook: put the chapters back in order, resume shown, start again
    pierre = pl_by_title("Pierre et le Loup")
    shuffled = list(reversed(J.pls[pierre]["tracks"]))
    J.send("PLAYLIST_UPDATE", {"playlist": {"id": pierre, "tracks": shuffled, "audiobook": True}}); J.wait(lambda: J.pls[pierre]["tracks"] == shuffled)
    pg.goto(URL + "/#/p/" + pierre); pg.wait_for_selector("[data-k=sortbtn]")
    pg.click("[data-k=sortbtn]"); pg.wait_for_selector("[data-k=sortby-title]")
    pg.click("[data-k=sortby-title]"); pg.click("[data-k=sortok]")
    J.wait(lambda: J.pls[pierre]["tracks"] != shuffled)
    titles = titles_of(pierre)
    check("E19 'sort by title' puts the chapters back in order", titles == sorted(titles, key=str.lower), titles)
    # the same criterion twice reverses the order; the preview and the button follow
    pg.click("[data-k=sortbtn]"); pg.wait_for_selector("[data-k=sortby-title]")
    pg.click("[data-k=sortby-title]"); pg.click("[data-k=sortby-title]"); pg.click("[data-k=sortok]")
    R.expect("E19 second tap reverses the order", lambda: titles_of(pierre) == sorted(titles, key=str.lower, reverse=True), 5, lambda: titles_of(pierre))
    pg.click("[data-k=sortbtn]"); pg.wait_for_selector("[data-k=sortby-title]")
    pg.click("[data-k=sortby-title]"); pg.click("[data-k=sortok]")
    J.wait(lambda: titles_of(pierre) == sorted(titles, key=str.lower))
    J.send("PLAYLIST_PLAY", {"playlistId": pierre, "trackIndex": 3})
    J.wait(lambda: J.np.get("playlistId") == pierre and J.np.get("trackIndex") == 3 and J.pb == "PLAYING")
    pg.click(".player .info"); pg.wait_for_selector("[data-sleep-min='track']")
    expect(pg.locator("[data-sleep-min='track']")).to_have_text("Fin du chapitre")
    check("E19 audiobook offers an end-of-chapter timer", pg.locator("[data-sleep-min='track']").inner_text() == "Fin du chapitre")
    pg.keyboard.press("Escape")
    J.send("SEEK", {"position_ms": 65000}); J.wait(lambda: J.get("audio.playback.position_ms", 0) >= 65000); J.send("DO_PAUSE", {})
    pg.wait_for_function("document.querySelector('[data-k=resume]') && /chapitre 3 · 0:5/.test(document.querySelector('[data-k=resume]').textContent)", timeout=8000)
    rtxt = pg.locator("[data-k=resume]").inner_text()
    check("E19 resume shown: chapter 3 at 0:50", "chapitre 3" in rtxt and "0:5" in rtxt, rtxt)
    pg.click("[data-k=resumereset]"); pg.wait_for_selector("text=Reprendra au chapitre 1")
    check("E19 start again from the beginning", pierre not in (J.get("bedtime.resume") or {}))
    # E20 weak Wi-Fi: the transfer is cut twice, then goes through on its own
    comp = pl_by_title("Comptines 3"); n0 = len(J.pls[comp]["tracks"])
    cuts = {"n": 0, "max": 2}
    def flaky(route):
        if cuts["n"] < cuts["max"]: cuts["n"] += 1; route.abort("connectionreset")
        else: route.continue_()
    pg.route("**/upload", flaky)
    pg.goto(URL + "/#/p/" + comp); pg.wait_for_selector("input[type=file]", state="attached")
    pg.set_input_files("input[type=file]", ["media/song6.mp3"])
    pg.wait_for_selector("text=nouvel essai", timeout=10000)
    pg.wait_for_selector(".up.done", timeout=60000)
    J.poll(lambda: len(J.pls[comp]["tracks"]) == n0 + 1)
    check("E20 upload cut twice by the network: retried on its own and added once", cuts["n"] == 2 and len(J.pls[comp]["tracks"]) == n0 + 1, (cuts, len(J.pls[comp]["tracks"])))
    cuts.update(n=0, max=4)
    pg.set_input_files("input[type=file]", ["media/song3.mp3"])
    pg.wait_for_selector("[data-k^=upretry]", timeout=90000)
    check("E20 still failing after 4 tries: clear error + 'Réessayer'", cuts["n"] == 4 and pg.locator(".up.error").count() >= 1)
    pg.locator("[data-k^=upretry]").first.click()
    pg.wait_for_function("document.querySelectorAll('.up.done').length >= 2", timeout=60000)
    R.expect("E20 'Réessayer' sends it", lambda: len(J.pls[comp]["tracks"]) == n0 + 2, 5, lambda: len(J.pls[comp]["tracks"]))
    pg.unroute("**/upload")
    # E20b a file the phone cannot read (Google Drive on Android, #55): said plainly, nothing sent
    posts = {"n": 0}
    def count_post(route): posts["n"] += 1; route.continue_()
    pg.route("**/upload", count_post)
    pg.evaluate("""() => { const real = File.prototype.arrayBuffer; File.prototype.arrayBuffer = function () {
      return this.name === 'song4.mp3' ? Promise.reject(new DOMException('gone', 'NotReadableError')) : real.call(this); }; }""")
    pg.set_input_files("input[type=file]", ["media/song4.mp3"])
    pg.wait_for_function("[...document.querySelectorAll('.up.error')].some(e => /Google Drive/.test(e.textContent))", timeout=15000)
    check("E20b unreadable file: Google Drive advice, nothing sent", posts["n"] == 0 and len(J.pls[comp]["tracks"]) == n0 + 2, (posts, len(J.pls[comp]["tracks"])))
    pg.unroute("**/upload")
    # E21 Wi-Fi quality in the settings
    J.c.publish("/j/esp32/input/net/sta/config", json.dumps({"ssid": "Box", "signal": -84, "stat": "success", "ip": "10.0.0.2"}))
    pg.goto(URL + "/#/settings/wifi"); pg.wait_for_selector("[data-k=wifiq]", timeout=15000)
    wt = pg.locator("[data-k=wifirow]").inner_text()
    check("E21 weak Wi-Fi explained, with advice", "Signal faible" in wt and "Rapprochez" in wt and "-84 dBm" in wt, wt)
    J.c.publish("/j/esp32/input/net/sta/config", json.dumps({"ssid": "Salon", "signal": -42, "stat": "success", "ip": "10.0.0.2"}))
    pg.wait_for_function("document.querySelector('[data-k=wifiq]') && /Signal bon/.test(document.querySelector('[data-k=wifiq]').textContent)", timeout=15000)
    check("E21 good Wi-Fi shown as good", "Rapprochez" not in pg.locator("[data-k=wifirow]").inner_text())
    check("E21 address shows the .local name", "jooki-bench.local" in pg.locator("main").inner_text())
    bt = pg.locator("[data-k=wifibt]")
    check("E21 the way back over Bluetooth is said, with the Jooki's Bluetooth name and the page's link",
          bt.count() == 1 and "JOOKI2_BENCH" in bt.inner_text() and "Bluetooth" in bt.inner_text()
          and bt.locator("a").get_attribute("href") == "https://guillain-rdcde.github.io/OpenJooki/wifi.html" and bt.locator("a").get_attribute("target") == "_blank",
          bt.inner_text() if bt.count() else "no line")
    # E24 Appearance: dark or light chosen on the page, kept on the phone, 'automatic' follows the phone
    def bg(): return pg.evaluate("getComputedStyle(document.body).backgroundColor")
    pg.goto(URL + "/#/settings/theme"); pg.wait_for_selector("[data-k=theme-dark]", timeout=15000)
    pg.click("[data-k=theme-dark]")
    check("E24 dark chosen: the page turns dark", pg.evaluate("document.documentElement.dataset.theme") == "dark" and bg() == "rgb(22, 21, 20)", bg())
    pg.reload(); pg.wait_for_selector("[data-k=theme-dark]", timeout=15000)
    check("E24 the choice stays after a reload, with its tick", bg() == "rgb(22, 21, 20)" and pg.locator("[data-k=theme-dark] .tick").count() == 1, bg())
    pg.click("[data-k=theme-auto]")
    check("E24 automatic: back to the phone's own look (light on the bench)", pg.evaluate("document.documentElement.hasAttribute('data-theme')") is False and bg() == "rgb(246, 244, 241)", bg())
    # E23 the Christmas tree (OpenJooki 2 core only): 5 s of colours on the lights, then back to normal
    pg.goto(URL + "/#/settings"); pg.wait_for_selector("[data-k=langnav]", timeout=15000)
    if pg.locator("[data-k=party]").count():
        NORMAL = ("RING,200,200,200", "RING,0,0,0", "RING,10,10,10")   # white (idle), off (a token plays) or dimmed white (night)
        spy = B.Spy("/j/led/output/set_raw", name="e2e-leds")
        def rings(): return [p for t, p in spy.since() if p.startswith("RING,")]
        pg.click("[data-k=party]")
        # the show is over once the ring is back to a real colour and nothing has followed for a while
        B.poll(lambda: len(set(rings())) >= 6 and rings()[-1] in NORMAL and time.time() - spy.last_time() > 0.7, 10)
        shown = rings(); spy.close()
        check("E23 the Christmas tree runs through many colours on the ring", len(set(shown)) >= 6, shown[:12])
        check("E23 then the ring goes back to its real colour", shown and shown[-1] in NORMAL, shown[-3:])
    # E25 discs: FLAC (24 bit / 96 kHz) turned into MP3 in the browser, tags and a small cover kept
    FLAC1 = "media/Disque FLAC/b - première.flac"
    pid = pl_by_title("Comptines 1")
    pg.goto(URL + "/#/p/" + pid); pg.wait_for_selector("input[type=file]", state="attached", timeout=15000)
    n0 = len(J.pls[pid]["tracks"])
    pg.set_input_files("input[type=file]", [FLAC1])
    seen = {"conv": False}
    def arrived():
        if pg.locator(".up.converting").count(): seen["conv"] = True
        return len(J.pls[pid]["tracks"]) > n0
    B.poll(arrived, 60, every=0.25)
    new = J.pls[pid]["tracks"][-1] if len(J.pls[pid]["tracks"]) > n0 else None
    tr = J.tracks.get(new, {}) if new else {}
    check("E25 a FLAC sent from the page arrives as an MP3, converted in the browser", tr.get("codec2") == "mp3" and seen["conv"], (seen["conv"], tr))
    check("E25 ... with its tags (title, artist, album)", tr.get("title") == "Première piste" and tr.get("artist") == "Les Testeurs" and tr.get("album") == "Disque d'essai", tr)
    pr = B.ffprobe(tr.get("filename") or "")
    st = [s for s in pr.get("streams", []) if s.get("codec_type") == "audio"]
    pic = [s for s in pr.get("streams", []) if s.get("codec_type") == "video"]
    tags = {k.lower(): v for k, v in (pr.get("format", {}).get("tags") or {}).items()}
    check("E25 ... 256 kbps, 44.1 kHz stereo (from 24 bit / 96 kHz)", st and st[0].get("sample_rate") == "44100" and st[0].get("channels") == 2
          and abs(int(st[0].get("bit_rate") or 0) - 256000) < 2000, st)
    check("E25 ... track number, year, album artist and a 300 px cover inside", tags.get("track") == "1/2" and tags.get("date") == "1999"
          and tags.get("album_artist") == "Les Testeurs" and pic and max(pic[0].get("width", 0), pic[0].get("height", 0)) == 300, (tags, pic))
    check("E25 ... and much smaller than the FLAC", 0 < int(pr.get("format", {}).get("size") or 0) < os.path.getsize(FLAC1) / 2,
          (pr.get("format", {}).get("size"), os.path.getsize(FLAC1)))
    # E25 a folder chosen on a computer becomes a playlist named after its album, tracks in disc order
    dctx = b.new_context(viewport={"width": 1280, "height": 900}, locale="fr-FR", timezone_id="Europe/Paris", bypass_csp=True)
    dpg = dctx.new_page()
    dpg.on("pageerror", lambda e: errs.append("PAGEERROR (desktop) " + str(e)))
    dpg.goto(URL + "/"); dpg.wait_for_selector("[data-k=discinput]", state="attached", timeout=15000)
    check("E25 the playlists page offers 'Ajouter des disques' and a drop zone for folders on a computer",
          dpg.locator("[data-k=discadd]").count() == 1 and dpg.locator("[data-k=discdrop]").count() == 1)
    dpg.set_input_files("[data-k=discinput]", "media/Disque FLAC")
    def disc_done():
        disc = pl_by_title("Disque d'essai")
        return disc and len(J.pls[disc]["tracks"]) >= 2 and not dpg.locator(".up.converting, .up.uploading").count()
    B.poll(disc_done, 90, every=0.25)
    disc = pl_by_title("Disque d'essai")
    titles = [J.tracks.get(x, {}).get("title") for x in (J.pls[disc]["tracks"] if disc else [])]
    check("E25 ... a playlist 'Disque d'essai' with its 2 tracks in disc order (not file-name order)", titles == ["Première piste", "Deuxième piste"], titles)
    dpg.wait_for_function("document.querySelector('[data-k=discs]') && /2 \\/ 2/.test(document.querySelector('[data-k=discs]').textContent)", timeout=30000)
    check("E25 ... the cover.jpg and the .cue are left out, no error", "pas pu" not in dpg.locator("[data-k=discs]").inner_text()
          and all(J.tracks.get(x, {}).get("codec2") == "mp3" for x in J.pls[disc]["tracks"]), dpg.locator("[data-k=discs]").inner_text())
    dctx.close()
    # E26 a story read in the studio (another tab, on the project's site) comes back as an audiobook playlist
    pg.goto(URL + "/"); pg.wait_for_selector("[data-k=story]", timeout=15000)
    check("E26 the playlists page offers Jookistory ('Enregistrer une histoire'), a card next to 'Nouvelle playlist'",
          pg.locator(".plgrid [data-k=newpl] + [data-k=story]").count() == 1
          and pg.locator("[data-k=story]").inner_text().split() == "Jookistory Enregistrer une histoire".split(), pg.locator("[data-k=story]").inner_text())
    pages64 = [base64.b64encode(open("media/" + f, "rb").read()).decode() for f in ("song1.mp3", "song2.mp3")]
    hand_over = """([origin, title, pages]) => {
      const files = pages.map((b, i) => ({ name: '0' + (i + 1) + ' ' + title + '.mp3',
        blob: new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'audio/mpeg' }) }));
      window.dispatchEvent(new MessageEvent('message', { origin: origin, data: { type: 'oj-story', v: 1, title: title, files: files } }));
    }"""
    pg.evaluate(hand_over, ["https://evil.example", "Histoire volée", pages64])
    pg.evaluate(hand_over, ["https://guillain-rdcde.github.io", "Le petit renard", pages64])
    pg.evaluate(hand_over, ["https://guillain-rdcde.github.io", "Le petit renard", pages64])   # a second tap in the studio
    def story_done():
        s = pl_by_title("Le petit renard")
        return s and len(J.pls[s]["tracks"]) >= 2 and not pg.locator(".up.uploading, .up.processing").count()
    B.poll(story_done, 60, every=0.25)
    story = pl_by_title("Le petit renard")
    names = [J.tracks.get(x, {}).get("userFilename") for x in (J.pls[story]["tracks"] if story else [])]
    check("E26 the story arrives as a playlist with its pages in order", names == ["01 Le petit renard.mp3", "02 Le petit renard.mp3"], names)
    check("E26 ... an audiobook, opened on the page", story and J.pls[story].get("audiobook") is True and pg.url.endswith("/#/p/" + story), (J.pls.get(story), pg.url))
    J.barrier()
    check("E26 ... added once, and nothing from another website", len([p for p in J.pls.values() if p.get("title") == "Le petit renard"]) == 1
          and not pl_by_title("Histoire volée"), [p.get("title") for p in J.pls.values()])
    # E27 the same story added by hand (its files saved from the studio, chosen in no order): in order, and an audiobook
    byhand = tempfile.mkdtemp()
    for n, src in (("01 Mon conte.mp3", "song1.mp3"), ("02 Mon conte.mp3", "song2.mp3")):
        with open(os.path.join(byhand, n), "wb") as f: f.write(open("media/" + src, "rb").read() + n.encode())   # not the bytes E26 sent
    pg.goto(URL + "/"); pg.wait_for_selector("[data-k=newpl]", timeout=15000)
    pg.click("[data-k=newpl]"); pg.fill("[data-k=plname]", "Conte à la main"); pg.keyboard.press("Enter")
    pg.wait_for_url("**/#/p/*", timeout=5000)
    hand = pg.url.split("/#/p/")[1]
    J.wait(lambda: hand in J.pls)
    pg.wait_for_selector("input[type=file]", state="attached", timeout=15000)
    pg.set_input_files("input[type=file]", [os.path.join(byhand, "02 Mon conte.mp3"), os.path.join(byhand, "01 Mon conte.mp3")])
    B.poll(lambda: len(J.pls[hand].get("tracks") or []) >= 2, 60, every=0.25)
    names = [J.tracks.get(x, {}).get("userFilename") for x in (J.pls[hand].get("tracks") or [])]
    check("E27 a story's files chosen in no order arrive in name order", names == ["01 Mon conte.mp3", "02 Mon conte.mp3"], names)
    check("E27 ... and their playlist becomes an audiobook", J.pls[hand].get("audiobook") is True, J.pls[hand])
    pg.keyboard.press("Escape")
    # E28 a story received as one file (the studio's zip: pages, cover, story.json) opened with "Open a story";
    # the token put on the Jooki while the sheet waits starts it, and the cover becomes the token's picture
    import zipfile, zlib, struct
    def png(w, h, rgb):   # a plain PNG the browser can draw (no PIL on the bench)
        raw = b"".join(b"\0" + bytes(rgb) * w for _ in range(h))
        def chunk(k, d): return struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d) & 0xffffffff)
        return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")
    zpath = os.path.join(tempfile.mkdtemp(), "Mamie.zip")
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_STORED) as z:
        z.writestr("02 Mamie.mp3", open("media/song2.mp3", "rb").read() + b"zip2"); z.writestr("01 Mamie.mp3", open("media/song1.mp3", "rb").read() + b"zip1")
        z.writestr("cover.png", png(60, 80, (200, 40, 40))); z.writestr("story.json", json.dumps({"jookistory": 1, "title": "Le conte de Mamie", "pages": 2}))
        z.writestr("__MACOSX/._01 Mamie.mp3", b"junk")
    pg.goto(URL + "/"); pg.wait_for_selector("[data-k=storyopen]", timeout=15000)
    check("E28 the playlists page offers 'Ouvrir une histoire' next to Jookistory",
          pg.locator(".plgrid [data-k=story] + [data-k=storyopen]").count() == 1 and "Ouvrir une histoire" in pg.locator("[data-k=storyopen]").inner_text(), pg.locator("[data-k=storyopen]").inner_text())
    pg.set_input_files("[data-k=storyfile]", zpath)
    pg.wait_for_selector("[data-k=tokwait]", timeout=15000)
    mamie = J.wait(lambda: pl_by_title("Le conte de Mamie"), 10)
    B.poll(lambda: len(J.pls[mamie].get("tracks") or []) >= 2 and not pg.locator(".up.uploading, .up.processing").count(), 60, every=0.25)
    names = [J.tracks.get(x, {}).get("userFilename") for x in J.pls[mamie]["tracks"]]
    check("E28 the zip becomes a playlist named by story.json, its pages in order, an audiobook, opened on the page",
          names == ["01 Mamie.mp3", "02 Mamie.mp3"] and J.pls[mamie].get("audiobook") is True and pg.url.endswith("/#/p/" + mamie), (names, J.pls[mamie], pg.url))
    check("E28 ... and the sheet asks which token starts it, waiting for one on the Jooki",
          "Quel jeton lance cette histoire" in pg.locator(".sheet h3").inner_text() and "J'attends un jeton" in pg.locator("[data-k=tokwait]").inner_text(), pg.locator(".sheet").inner_text()[:200])
    sticker = "04AABBCCDDEE01"
    J.nfc_foreign(sticker); J.wait(lambda: sticker in J.tokens)
    pg.wait_for_function("document.querySelector('[data-char=\"tag.%s\"].sel') !== null" % sticker, timeout=10000)
    check("E28 an NFC sticker put on the Jooki is picked by itself", "Jeton vu" in pg.locator("[data-k=tokwait]").inner_text(), pg.locator("[data-k=tokwait]").inner_text())
    pg.click("[data-k=charsave]")
    J.wait(lambda: J.pls[mamie].get("star") == "tag." + sticker, 5)
    R.expect("E28 Save: the sticker starts the story, and the cover is its picture", lambda: str(J.tokens.get(sticker, {}).get("image", "")).startswith("/artwork/tok_" + sticker), 15, lambda: J.tokens.get(sticker))
    img = urllib.request.urlopen(URL + J.tokens[sticker]["image"], timeout=10).read()
    check("E28 ... a 128 px PNG the page can show", img[:8] == b"\x89PNG\r\n\x1a\n" and struct.unpack(">II", img[16:24]) == (128, 128), (len(img), img[:24]))
    # E29 the same from the studio (another tab) with the cover, a flat token put on; the sheet picks it, Later leaves everything as it is
    cover64 = base64.b64encode(png(40, 50, (30, 90, 200))).decode()
    hand_cover = """([origin, title, pages, cover]) => {
      const files = pages.map((b, i) => ({ name: '0' + (i + 1) + ' ' + title + '.mp3', blob: new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'audio/mpeg' }) }));
      const cv = { name: 'cover.jpg', blob: new Blob([Uint8Array.from(atob(cover), c => c.charCodeAt(0))], { type: 'image/png' }) };
      window.dispatchEvent(new MessageEvent('message', { origin: origin, data: { type: 'oj-story', v: 2, title: title, files: files, cover: cv } }));
    }"""
    pg.goto(URL + "/"); pg.wait_for_selector("[data-k=story]", timeout=15000)
    pg.evaluate(hand_cover, ["https://guillain-rdcde.github.io", "Petit monstre", pages64, cover64])
    pg.wait_for_selector("[data-k=tokwait]", timeout=15000)
    monstre = J.wait(lambda: pl_by_title("Petit monstre"), 10)
    flat = "04A1B2C3D49C77"
    J.nfc(flat, "200"); J.wait(lambda: flat in J.tokens)
    pg.wait_for_function("document.querySelector('[data-char=\"flat.%s\"].sel') !== null" % flat, timeout=10000)
    J.nfc_off(); J.wait(lambda: not J.nfc_state)
    check("E29 a flat token put on the Jooki is picked for a story from the studio", pg.locator("[data-char='flat.%s'].sel" % flat).count() == 1)
    later = pg.locator(".sheet .foot button").first
    check("E29 the sheet's first button says 'Plus tard'", later.inner_text().strip() == "Plus tard", later.inner_text())
    later.click(); J.barrier()
    check("E29 Later: no token, no picture", not J.pls[monstre].get("star") and not J.tokens[flat].get("image"), (J.pls[monstre], J.tokens[flat]))
    B.poll(lambda: len(J.pls[monstre].get("tracks") or []) >= 2 and not pg.locator(".up.uploading, .up.processing").count(), 60, every=0.25)
    pg.click("[data-k=tokbtn]"); pg.wait_for_selector("[data-k=tokwait]")
    J.nfc(flat, "200"); pg.wait_for_function("document.querySelector('[data-char=\"flat.%s\"].sel') !== null" % flat, timeout=10000); J.nfc_off()
    pg.click("[data-k=charsave]")
    R.expect("E29 the playlist's own token sheet also takes a token put on the Jooki", lambda: J.pls[monstre].get("star") == "flat." + flat, 5, lambda: J.pls[monstre])
    # E30 labels for the books: one round label per token of its own, with its name and its story
    pg.goto(URL + "/#/tokens"); pg.wait_for_selector("[data-k=labels]", timeout=15000)
    pg.click("[data-k=labels]"); pg.wait_for_selector("[data-k=labelsheet]", timeout=10000)
    tags = [e.get_attribute("data-tag") for e in pg.locator(".label").all()]
    txt = pg.locator("[data-k=labelsheet]").inner_text()
    check("E30 the labels page shows one label per token of its own, with the story it starts",
          sticker in tags and flat in tags and "Le conte de Mamie" in txt and "Petit monstre" in txt and pg.locator("[data-k=label30].on").count() == 1, (tags, txt))
    pg.click("[data-k=label40]"); pg.wait_for_selector("[data-k=label40].on")
    check("E30 the size is a choice (40 mm)", "--mm:40mm" in (pg.get_attribute("[data-k=labelsheet]", "style") or "") and pg.locator("[data-k=print]").count() == 1, pg.get_attribute("[data-k=labelsheet]", "style"))
    # E31 the way back from the studio as on a phone: the Jookistory card opens the studio's address (a stub answers
    # for it here), the studio hands the story to this tab, and hears 'got' only once the playlist exists. This tab
    # slept behind the studio for a whole book: its WebSocket looks open and is dead (frozen by Playwright).
    ctx.route("https://guillain-rdcde.github.io/**", lambda r: r.fulfill(status=200, content_type="text/html", body="""<!doctype html><title>stub studio</title><script>
      window.acks = []; addEventListener('message', function (e) { if (e.data && e.data.type) window.acks.push(e.data.type); });
      window.hand = function (title, pages) {
        var to = decodeURIComponent(location.hash.split('jooki=')[1]);
        var files = pages.map(function (b, i) { return { name: '0' + (i + 1) + ' ' + title + '.mp3', blob: new Blob([Uint8Array.from(atob(b), function (c) { return c.charCodeAt(0); }), title], { type: 'audio/mpeg' }) }; });   // not the bytes E26 sent
        window.opener.postMessage({ type: 'oj-story', v: 2, title: title, files: files, cover: null }, to);
      };</script>"""))
    frozen = {"on": False}
    # a WebSocket that passes nothing while frozen: open for the page, dead for the Jooki. The relay runs on this
    # thread, inside Playwright calls: a wait on the Jooki's state alone would starve it, so every wait below asks
    # the page first.
    def zombie(ws):
        up = ws.connect_to_server()
        ws.on_message(lambda m: None if frozen["on"] else up.send(m))
        up.on_message(lambda m: None if frozen["on"] else ws.send(m))
    zp = ctx.new_page(); zp.route_web_socket(re.compile(r".*/mqtt$"), zombie)
    zp.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    zp.goto(URL + "/"); zp.wait_for_selector("[data-k=story]", timeout=15000)
    zp.wait_for_selector(".conn.on", timeout=15000)
    with ctx.expect_page() as pop:
        zp.click("[data-k=story]")
    st = pop.value; st.wait_for_load_state()
    check("E31 the Jookistory card opens the studio with this page's address", st.url == "https://guillain-rdcde.github.io/OpenJooki/studio.html#jooki=" + urllib.parse.quote(URL, safe=""), st.url)
    frozen["on"] = True
    t0 = time.time()
    st.evaluate("([t, p]) => window.hand(t, p)", ["La poire géante", pages64])
    st.evaluate("([t, p]) => window.hand(t, p)", ["La poire géante", pages64])   # a second tap, the first still on its way
    B.quiet(7, "the page asks the Jooki, hears nothing, and connects again; the second connection is dead too")
    check("E31 nothing reaches the Jooki through the dead connection, no answer for the studio yet", not pl_by_title("La poire géante") and st.evaluate("window.acks") == [], (pl_by_title("La poire géante"), st.evaluate("window.acks")))
    frozen["on"] = False
    st.wait_for_function("window.acks.length >= 2", timeout=30000)
    poire = J.wait(lambda: pl_by_title("La poire géante"), 3)
    J.wait(lambda: J.pls[poire].get("audiobook") is True, 3)
    check("E31 once connected again the story is made, once, and the studio hears 'got' for each tap (%.0f s)" % (time.time() - t0),
          st.evaluate("window.acks") == ["oj-story-got", "oj-story-got"] and len([p for p in J.pls.values() if p.get("title") == "La poire géante"]) == 1
          and J.pls[poire].get("audiobook") is True, (st.evaluate("window.acks"), [p.get("title") for p in J.pls.values()]))
    B.poll(lambda: not zp.locator(".up.uploading, .up.processing").count() and len(J.pls[poire].get("tracks") or []) >= 2, 60, every=0.25)
    check("E31 ... with its two pages", [J.tracks.get(x, {}).get("userFilename") for x in J.pls[poire]["tracks"]] == ["01 La poire géante.mp3", "02 La poire géante.mp3"], J.pls[poire])
    # the Jooki never answers: the page gives up, says so, and the studio hears 'failed' and keeps the story; a new tap starts afresh
    zp.goto(URL + "/"); zp.wait_for_selector(".conn.on", timeout=15000)
    frozen["on"] = True
    st.evaluate("window.acks = []"); st.evaluate("([t, p]) => window.hand(t, p)", ["Le navet", pages64])
    st.wait_for_function("window.acks.length >= 1", timeout=45000)
    check("E31 a Jooki that never answers: the studio hears 'failed', nothing is made, the page says it",
          st.evaluate("window.acks") == ["oj-story-failed"] and not pl_by_title("Le navet") and "Le navet" in " ".join(zp.locator(".toast.error").all_inner_texts()), (st.evaluate("window.acks"), zp.locator(".toast").all_inner_texts()))
    frozen["on"] = False
    zp.wait_for_selector(".conn.on", timeout=20000)
    st.evaluate("([t, p]) => window.hand(t, p)", ["Le navet", pages64])
    st.wait_for_function("window.acks.length >= 2", timeout=20000)
    navet = J.wait(lambda: pl_by_title("Le navet"), 3)
    J.wait(lambda: J.pls[navet].get("audiobook") is True, 3)
    check("E31 the Jooki back, the same story sent again is made this time", st.evaluate("window.acks") == ["oj-story-failed", "oj-story-got"], st.evaluate("window.acks"))
    B.poll(lambda: not zp.locator(".up.uploading, .up.processing").count() and len(J.pls[navet].get("tracks") or []) >= 2, 60, every=0.25)
    st.close(); zp.close(); ctx.unroute("https://guillain-rdcde.github.io/**")
    # E14 offline / reconnect
    B.kill_brokers()
    pg.wait_for_function("document.querySelector('.conn') && !document.querySelector('.conn').classList.contains('on')", timeout=20000)
    off = pg.locator(".conn").inner_text()
    B.start_broker()
    B.start_core(config=CFG)
    pg.wait_for_function("document.querySelector('.conn') && document.querySelector('.conn').classList.contains('on')", timeout=20000)
    check("E14 shows offline and reconnects by itself", "Hors ligne" in off and pg.locator(".conn").inner_text().strip() == "Connecté", off)
    check("E15 no JavaScript errors", not errs, errs)
    b.close()
R.finish()
