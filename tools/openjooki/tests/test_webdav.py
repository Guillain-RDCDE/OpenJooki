#!/usr/bin/env python3
"""A WebDAV / Nextcloud music server (#61), against the real core.

A fake WebDAV server (http + Basic auth) stands in for Nextcloud. Over the real network code the core:
  - connects (address + login): a first PROPFIND, run by real curl with the login in a -K config file,
    proves the login and fills the browser; the password never reaches the state or the process list,
  - browses a sub-folder (another PROPFIND), keeping only the files the player can read,
  - adds a whole folder to a playlist: one WebDAV stream track per playable file,
  - plays a track: curl fetches it (again -K, over http) and the player reads it from the Jooki's own
    web server (/relay/), exactly like the #50 relay but authenticated,
  - on the real page, puts a folder's songs in the library alone: no playlist is made, a second tap
    adds nothing, the Library tab and "From the library" offer the song, and Unused deletes it,
  - takes a second and a third server (another fake one, with another login): each has its own login
    file, each song is fetched with the login of its own server, the page lists them and goes from
    one to the other, a restart keeps them, an account saved by an older version is still there,
    and one server is disconnected without the others.
The password here has a quote and a backslash, so the -K file's escaping is checked by real curl.
  python3 test_webdav.py
"""
import base64, glob, http.server, json, os, re, threading, urllib.request, zlib
from playwright.sync_api import sync_playwright
import bench as B
from jk import PAGE

R = B.Results(); check = R.check
HTTP = B.HTTP_PORT
USER, PASS = "alice", 'p"a\\ss'          # a quote and a backslash: the -K file must escape them for curl
TUNE = os.urandom(300 * 1024)

FILES = {                                 # path -> (content type, bytes)
    "/dav/Music/song1.mp3": ("audio/mpeg", TUNE),
    "/dav/Music/song2.flac": ("audio/flac", b"FLAC" * 200),
    "/dav/Music/readme.txt": ("text/plain", b"not music"),
    "/dav/Music/Sub/deep.ogg": ("audio/ogg", b"OGG" * 200),
}
DIRS = {                                  # a collection -> its children (href, is_dir, ctype, size)
    "/dav/Music/": [("/dav/Music/song2.flac", False, "audio/flac", 800),
                    ("/dav/Music/song1.mp3", False, "audio/mpeg", len(TUNE)),
                    ("/dav/Music/readme.txt", False, "text/plain", 9),
                    ("/dav/Music/Sub/", True, None, None)],
    "/dav/Music/Sub/": [("/dav/Music/Sub/deep.ogg", False, "audio/ogg", 600)],
}


# the second server (several servers, #61): another address, another login, other songs
USER2, PASS2 = "bob", "b#b pw:2"
KID = os.urandom(120 * 1024)
FILES2 = {"/nas/kid.mp3": ("audio/mpeg", KID), "/nas/Tales/tale.mp3": ("audio/mpeg", b"TALE" * 300)}
DIRS2 = {"/nas/": [("/nas/kid.mp3", False, "audio/mpeg", len(KID)), ("/nas/Tales/", True, None, None)],
         "/nas/Tales/": [("/nas/Tales/tale.mp3", False, "audio/mpeg", 1200)]}


def good_auth(h, login):
    a = h.get("Authorization", "")
    if not a.startswith("Basic "):
        return False
    try:
        u, p = base64.b64decode(a[6:]).decode().split(":", 1)
    except Exception:
        return False
    return (u, p) == login


def resp_xml(href, is_dir, ctype, size):
    rt = "<d:collection/>" if is_dir else ""
    extra = "" if is_dir else (("<d:getcontentlength>%d</d:getcontentlength>" % (size or 0))
                               + ("<d:getcontenttype>%s</d:getcontenttype>" % ctype if ctype else ""))
    return ("<d:response><d:href>%s</d:href><d:propstat><d:prop><d:resourcetype>%s</d:resourcetype>%s"
            "</d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>" % (href, rt, extra))


class Dav(http.server.BaseHTTPRequestHandler):
    login, files, dirs = (USER, PASS), FILES, DIRS
    refused = []          # the logins this server turned down (never the other server's, if each song has its own)

    def log_message(self, *a):
        pass

    def _auth(self):
        if good_auth(self.headers, self.login):
            return True
        if self.headers.get("Authorization"):
            self.refused.append(self.headers.get("Authorization"))
        self.send_response(401); self.send_header("WWW-Authenticate", 'Basic realm="dav"')
        self.send_header("Content-Length", "0"); self.end_headers()
        return False

    def _empty(self, code):
        self.send_response(code); self.send_header("Content-Length", "0"); self.end_headers()

    def do_PROPFIND(self):
        if not self._auth():
            return
        path = self.path if self.path.endswith("/") else self.path + "/"
        kids = self.dirs.get(path)
        if kids is None:
            return self._empty(404)
        parts = ['<?xml version="1.0"?><d:multistatus xmlns:d="DAV:">', resp_xml(path, True, None, None)]
        parts += [resp_xml(*k) for k in kids]
        parts.append("</d:multistatus>")
        body = "".join(parts).encode()
        self.send_response(207); self.send_header("Content-Type", 'application/xml; charset="utf-8"')
        self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)

    def do_GET(self):
        if not self._auth():
            return
        f = self.files.get(self.path)
        if not f:
            return self._empty(404)
        ctype, data = f
        self.send_response(200); self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Dav)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d/dav/Music" % PORT


class Nas(Dav):
    login, files, dirs = (USER2, PASS2), FILES2, DIRS2
    refused = []


srv2 = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Nas)
PORT2 = srv2.server_address[1]
threading.Thread(target=srv2.serve_forever, daemon=True).start()
NAS = "http://127.0.0.1:%d/nas/" % PORT2

j = B.boot(seed=True, ui=True)
audio_out = B.Spy("/j/audio/out/#")

# --- W1 connect: a real curl PROPFIND proves the login, the browser fills
check("W1 webdav is advertised in the state", isinstance(j.get("webdav"), dict), j.get("webdav"))
j.send("OJ_WEBDAV_CONNECT", {"url": BASE, "user": USER, "password": PASS})
j.wait_state("webdav.browse.files", t=20, pred=lambda v: isinstance(v, list) and len(v) == 2)
b = j.get("webdav.browse")
check("W1 the account is connected", j.get("webdav.connected") is True, j.get("webdav"))
check("W1 only the playable files, readme.txt dropped",
      sorted(f["name"] for f in b.get("files", [])) == ["song1.mp3", "song2.flac"], b.get("files"))
check("W1 the sub-folder is listed", [f["name"] for f in b.get("folders", [])] == ["Sub"], b.get("folders"))
check("W1 the password is nowhere in the state", PASS not in json.dumps(j.get("webdav")), j.get("webdav"))

# the login file is on /data, readable by root only, and holds the escaped password; the state never does
cred = "/data/openjooki/webdav.conf"
check("W2 the login file was written", os.path.exists(cred), cred)
mode = oct(os.stat(cred).st_mode & 0o777)
check("W2 the login file is mode 600", mode == "0o600", mode)
check("W2 ... and curl's -K escaping is correct", open(cred).read() == 'user = "alice:p\\"a\\\\ss"\n', repr(open(cred).read()))

# --- W3 browse the sub-folder (another PROPFIND)
sub = next(f["url"] for f in b["folders"] if f["name"] == "Sub")
j.send("OJ_WEBDAV_LIST", {"url": sub})
j.wait_state("webdav.browse.files", t=15, pred=lambda v: isinstance(v, list) and [f["name"] for f in v] == ["deep.ogg"])
check("W3 the sub-folder lists its one track (deep.ogg)", [f["name"] for f in j.get("webdav.browse.files")] == ["deep.ogg"], j.get("webdav.browse"))

# --- W4 add a folder to a new playlist: one WebDAV stream track per playable file
j.send("OJ_WEBDAV_ADD", {"url": BASE + "/", "title": "Nextcloud"})
pid = j.wait(lambda: j.pl_by_title("Nextcloud"), 15, "the Nextcloud playlist")
pl = j.pls[pid]
check("W4 the playlist has the two playable files, in order", len(pl["tracks"]) == 2, pl["tracks"])
tr = [j.tracks[t] for t in pl["tracks"]]
check("W4 each track is a WebDAV stream (isUrl + webdav), named by the file",
      all(t.get("isUrl") and t.get("webdav") for t in tr) and [t["title"] for t in tr] == ["song1.mp3", "song2.flac"], tr)
check("W4 each points at its address on the server", all(t["filename"].startswith(BASE) for t in tr), [t["filename"] for t in tr])

# --- W5 play the first track: curl fetches it (http + login), the player reads it from /relay/
n = audio_out.mark()
j.send("PLAYLIST_PLAY", {"playlistId": pid, "trackIndex": 0})
j.wait_state("audio.playback.state", "PLAYING", t=10)
R.expect("W5 the player is given a local relay address, not the server's",
         lambda: any(t == "/j/audio/out/play" and re.match(r"^7\thttp://127\.0\.0\.1:%d/relay/\d+$" % HTTP, p)
                     for t, p in audio_out.since(n)), 5, lambda: audio_out.since(n))
relay = next(p.split("\t", 1)[1] for t, p in audio_out.since(n) if t == "/j/audio/out/play")
check("W5 the page still sees the real address (a STREAM track), not the local relay", j.np.get("uri", "").startswith(BASE) and j.np.get("service") == "STREAM", j.np)
with urllib.request.urlopen(relay, timeout=30) as resp:
    got = resp.read(); clen, ctype = resp.headers.get("Content-Length"), resp.headers.get("Content-Type")
check("W5 the relay serves the whole track (so curl's -K login worked through real curl)", got == TUNE, (len(got), len(TUNE)))
check("W5 with its length and type", clen == str(len(TUNE)) and ctype == "audio/mpeg", (clen, ctype))

# --- W6 on the real page: a folder's songs go to the library alone (no playlist is made)
def unused():
    return (j.pls.get("TRASH") or {}).get("tracks") or []


def deep_ids():
    return [k for k, t in j.tracks.items() if t.get("webdav") and t.get("title") == "deep.ogg"]


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])
    ctx = browser.new_context(locale="en-GB", timezone_id="UTC", viewport={"width": 375, "height": 812})
    pg = ctx.new_page(); errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(PAGE + "/#/settings/webdav"); pg.wait_for_selector("[data-k=wdcard]")
    check("W6 the page says how many songs the folder gave to the playlist", pg.inner_text("[data-k=wdadded]") == "2 tracks added to a new playlist.", pg.inner_text("body"))
    pg.click('[data-k^="wdf-"]')
    pg.wait_for_function("() => (document.querySelector('[data-k=wdhere]') || {}).textContent === 'Sub' && !!document.querySelector('[data-k=wdlib]')")
    check("W6 the page offers the library for this folder", pg.inner_text("[data-k=wdlib]") == "Add 1 track to the library", pg.inner_text("[data-k=wdlib]"))
    before = set(j.pls) - {"TRASH"}
    pg.click("[data-k=wdlib]")
    tid = j.wait(lambda: (deep_ids() or [None])[0], 15, "deep.ogg in the library")
    j.wait(lambda: tid in unused(), 10, "deep.ogg in Unused")
    check("W6 the song is in the library, named by its file, its folder as the album",
          j.tracks[tid].get("isUrl") and j.tracks[tid].get("album") == "Sub" and j.tracks[tid]["filename"].startswith(BASE), j.tracks[tid])
    check("W6 no playlist was made for it: only Unused lists it",
          not any(tid in (p.get("tracks") or []) for k, p in j.pls.items() if k != "TRASH") and set(j.pls) - {"TRASH"} == before, list(j.pls))
    pg.wait_for_selector("[data-k=wdaddedlib]")
    check("W6 the page says so", pg.inner_text("[data-k=wdaddedlib]") == "1 track added to the library.", pg.inner_text("[data-k=wdaddedlib]"))
    pg.click("[data-k=wdlib]")
    pg.wait_for_function("() => (document.querySelector('[data-k=wdaddedlib]') || {}).textContent === 'Already in the library.'")
    check("W6 a second tap adds nothing: one address is one track", deep_ids() == [tid], deep_ids())

    # --- W7 the Library tab lists it; a playlist takes it with "From the library"
    pg.goto(PAGE + "/#/library"); pg.wait_for_selector('[data-track="%s"]' % tid)
    row = pg.inner_text('[data-track="%s"]' % tid)
    check("W7 the library lists it under its folder, in no playlist", "deep" in row and "Music server · Sub" in row and "In no playlist" in row, row)
    pg.goto(PAGE + "/#/p/" + pid); pg.click("text=From the library")
    pg.fill("[data-k=libq]", "deep"); pg.locator(".sheet li").first.click(); pg.click("[data-k=libadd]")
    j.wait(lambda: tid in j.pls[pid]["tracks"], 10, "deep.ogg in the playlist")
    j.wait(lambda: tid not in unused(), 10, "deep.ogg out of Unused")
    check("W7 picked from the library, the same track joins the playlist", j.pls[pid]["tracks"][-1] == tid and deep_ids() == [tid], j.pls[pid]["tracks"])
    for language, word in (("fr", "Ajouter 1 morceau à la bibliothèque"), ("nl", "1 nummer aan de bibliotheek toevoegen"), ("de", "1 Titel zur Mediathek hinzufügen")):
        pg.evaluate("v => localStorage.setItem('oj.lang', v)", language)
        pg.goto(PAGE + "/#/settings/webdav"); pg.reload(); pg.wait_for_selector("[data-k=wdlib]")
        check("W7 " + language + ": translated, and fits a narrow phone",
              pg.inner_text("[data-k=wdlib]") == word and pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth"), pg.inner_text("[data-k=wdlib]"))
    check("W7 no browser errors", not errors, errors)
    browser.close()

# --- W8 taken off its playlist the song stays (a web radio would be forgotten); Unused deletes it, and no file
j.send("PLAYLIST_UPDATE", {"playlist": {"id": pid, "tracks": [x for x in j.pls[pid]["tracks"] if x != tid]}})
j.wait(lambda: tid in unused(), 10, "deep.ogg back in Unused")
check("W8 taken off its playlist, the song stays in the library", tid in j.tracks and tid not in j.pls[pid]["tracks"], j.pls[pid]["tracks"])
j.send("PLAYLIST_UPDATE", {"playlist": {"id": "TRASH", "tracks": [x for x in unused() if x != tid]}})
j.wait(lambda: tid not in j.tracks, 10, "deep.ogg deleted")
check("W8 deleted from Unused, it is gone, the playlist's songs untouched", not deep_ids() and len(j.pls[pid]["tracks"]) == 2, j.pls[pid]["tracks"])

# ------------------------------------------------------------------ several servers
cred2, cred3 = "/data/openjooki/webdav-2.conf", "/data/openjooki/webdav-3.conf"
S1 = {"id": "1", "url": BASE + "/", "user": USER}
S2 = {"id": "2", "url": NAS, "user": USER2}


def play_and_fetch(playlist, index):
    """Play a track; what the Jooki's own web server hands the player for it."""
    n = audio_out.mark()
    j.send("PLAYLIST_PLAY", {"playlistId": playlist, "trackIndex": index})
    url = j.wait(lambda: next((p.split("\t", 1)[1] for t, p in audio_out.since(n) if t == "/j/audio/out/play" and "/relay/" in p), None), 10, "a relay address")
    with urllib.request.urlopen(url, timeout=30) as resp:
        return resp.read()


# --- M1 a second server: its own number, its own login file; the first one is untouched
check("M1 one server so far, number 1", j.get("webdav.servers") == [S1], j.get("webdav.servers"))
j.send("OJ_WEBDAV_CONNECT", {"url": NAS, "user": USER2, "password": PASS2})
j.wait_state("webdav.browse.files", t=20, pred=lambda v: isinstance(v, list) and [f["name"] for f in v] == ["kid.mp3"])
check("M1 both servers are listed, the new one is the one browsed",
      j.get("webdav.servers") == [S1, S2] and j.get("webdav.url") == NAS and j.get("webdav.user") == USER2, j.get("webdav"))
check("M1 its folder is listed too", [f["name"] for f in j.get("webdav.browse.folders")] == ["Tales"], j.get("webdav.browse"))
check("M1 the second login is in a file of its own, mode 600",
      os.path.exists(cred2) and oct(os.stat(cred2).st_mode & 0o777) == "0o600" and open(cred2).read() == 'user = "bob:b#b pw:2"\n',
      os.path.exists(cred2) and repr(open(cred2).read()))
check("M1 the first login file did not change", open(cred).read() == 'user = "alice:p\\"a\\\\ss"\n', repr(open(cred).read()))
check("M1 no password in the state", PASS not in json.dumps(j.get("webdav")) and PASS2 not in json.dumps(j.get("webdav")), j.get("webdav"))
saved = [p for p in glob.glob("/jooki/external/jooki/webdav.json") + glob.glob("/jooki/**/webdav.json", recursive=True)]
check("M1 the card keeps both servers, and no password",
      bool(saved) and USER2 in open(saved[0]).read() and NAS in open(saved[0]).read()
      and "pw:2" not in open(saved[0]).read() and "a\\\\ss" not in open(saved[0]).read(), saved and open(saved[0]).read())

# --- M2 each server is read with its own login
j.send("OJ_WEBDAV_LIST", {"url": BASE + "/Sub/"})
j.wait_state("webdav.browse.files", t=15, pred=lambda v: isinstance(v, list) and [f["name"] for f in v] == ["deep.ogg"])
check("M2 back on the first server: it is the one browsed, both still listed",
      j.get("webdav.url") == BASE + "/" and j.get("webdav.user") == USER and j.get("webdav.servers") == [S1, S2], j.get("webdav"))
j.send("OJ_WEBDAV_LIST", {"url": NAS + "Tales/"})
j.wait_state("webdav.browse.files", t=15, pred=lambda v: isinstance(v, list) and [f["name"] for f in v] == ["tale.mp3"])
check("M2 and on the second again", j.get("webdav.url") == NAS, j.get("webdav"))
j.send("OJ_WEBDAV_LIST", {"url": "http://127.0.0.1:9/elsewhere/"})
B.quiet(2, "a refused listing changes nothing")
check("M2 an address on neither server is refused", j.get("webdav.browse.url") == NAS + "Tales/", j.get("webdav.browse"))

# --- M3 a playlist from the second server; each song is fetched with its own server's login
j.send("OJ_WEBDAV_ADD", {"url": NAS, "title": "Nas"})
pid2 = j.wait(lambda: j.pl_by_title("Nas"), 15, "the Nas playlist")
check("M3 the second server's song is on its playlist", [j.tracks[t]["filename"] for t in j.pls[pid2]["tracks"]] == [NAS + "kid.mp3"], j.pls[pid2])
check("M3 the second server's song plays (bob's login)", play_and_fetch(pid2, 0) == KID, "not the song")
check("M3 the first server's song still plays (alice's login)", play_and_fetch(pid, 0) == TUNE, "not the song")
check("M3 the second server's song again", play_and_fetch(pid2, 0) == KID, "not the song")
check("M3 no server was ever sent the other's login", not Dav.refused and not Nas.refused, (Dav.refused, Nas.refused))

# --- M4 on the real page: the servers as rows, one more from the form, in four languages
HOST1, HOST2 = "127.0.0.1:%d" % PORT, "127.0.0.1:%d" % PORT2
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])
    ctx = browser.new_context(locale="en-GB", timezone_id="UTC", viewport={"width": 375, "height": 812})
    pg = ctx.new_page(); errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(PAGE + "/#/settings"); pg.wait_for_selector("[data-k=wdrow]")
    check("M4 Settings says which server, and that there is one more", (HOST2 + " +1") in pg.inner_text("[data-k=wdrow]"), pg.inner_text("[data-k=wdrow]"))
    pg.goto(PAGE + "/#/settings/webdav"); pg.wait_for_selector("[data-k=wdservers]")
    rows = pg.locator("[data-k=wdservers] .srow")
    check("M4 the page lists the two servers, address and user", rows.count() == 2 and HOST1 in rows.nth(0).inner_text() and USER in rows.nth(0).inner_text()
          and HOST2 in rows.nth(1).inner_text() and USER2 in rows.nth(1).inner_text(), pg.inner_text("[data-k=wdservers]"))
    check("M4 the one being browsed is ticked, and only it",
          pg.locator("[data-k=wdsrv-2] .tick").count() == 1 and pg.locator("[data-k=wdsrv-1] .tick").count() == 0, pg.inner_html("[data-k=wdservers]"))
    pg.click("[data-k=wdsrv-1]")
    pg.wait_for_function("() => !!document.querySelector('[data-k=wdsrv-1] .tick') && !!document.querySelector('[data-k=wdadd]')")
    check("M4 a tap on the other server opens its own folder", "song1.mp3" in pg.inner_text("body") and "kid.mp3" not in pg.inner_text("body")
          and pg.text_content("[data-k=wdhere]") == "Music", pg.inner_text("body"))
    check("M4 the card names the server being browsed", HOST1 in pg.inner_text("[data-k=wdcard]") and USER in pg.inner_text("[data-k=wdcard]"), pg.inner_text("[data-k=wdcard]"))
    # one more: the form opens empty, Cancel and the back arrow close it
    check("M4 the page offers one more server", pg.inner_text("[data-k=wdnew]") == "Add another server", pg.inner_text("[data-k=wdnew]"))
    pg.click("[data-k=wdnew]"); pg.wait_for_selector("[data-k=wdurl]")
    check("M4 the form is empty: no address, no user of another server",
          pg.input_value("[data-k=wdurl]") == "" and pg.input_value("[data-k=wduser]") == "" and pg.input_value("[data-k=wdpass]") == "", pg.input_value("[data-k=wdurl]"))
    pg.click("[data-k=wdcancel]"); pg.wait_for_selector("[data-k=wdservers]")
    check("M4 Cancel goes back to the servers", pg.locator("[data-k=wdurl]").count() == 0, pg.inner_text("body"))
    pg.click("[data-k=wdnew]"); pg.wait_for_selector("[data-k=wdurl]")
    pg.fill("[data-k=wdurl]", NAS + "Tales"); pg.fill("[data-k=wduser]", USER2); pg.fill("[data-k=wdpass]", PASS2)
    pg.click("[data-k=wdconnect]")
    j.wait_state("webdav.servers", t=20, pred=lambda v: isinstance(v, list) and len(v) == 3)
    pg.wait_for_function("() => document.querySelectorAll('[data-k=wdservers] .srow').length === 3 && !!document.querySelector('[data-k=wdadd]')")
    check("M4 a third server from the form: listed, ticked, its songs shown",
          pg.locator("[data-k=wdsrv-3] .tick").count() == 1 and "tale.mp3" in pg.inner_text("body"), pg.inner_text("body"))
    check("M4 two servers at one address are told apart by their folder",
          "nas" in pg.inner_text("[data-k=wdsrv-2]") and "Tales" in pg.inner_text("[data-k=wdsrv-3]"), pg.inner_text("[data-k=wdservers]"))
    check("M4 its login has its own file", os.path.exists(cred3) and open(cred3).read() == 'user = "bob:b#b pw:2"\n', os.path.exists(cred3))
    for language, word in (("fr", "Ajouter un autre serveur"), ("nl", "Nog een server toevoegen"), ("de", "Weiteren Server hinzufügen")):
        pg.evaluate("v => localStorage.setItem('oj.lang', v)", language)
        pg.goto(PAGE + "/#/settings/webdav"); pg.reload(); pg.wait_for_selector("[data-k=wdnew]")
        check("M4 " + language + ": translated, and the three servers fit a narrow phone",
              pg.inner_text("[data-k=wdnew]") == word and pg.locator("[data-k=wdservers] .srow").count() == 3
              and pg.evaluate("() => document.documentElement.scrollWidth <= innerWidth"), pg.inner_text("[data-k=wdnew]"))
    pg.evaluate("v => localStorage.setItem('oj.lang', v)", "en"); pg.reload(); pg.wait_for_selector("[data-k=wddisc]")
    # --- M5 the page disconnects the server being browsed (the third), and only it
    pg.click("[data-k=wddisc]")
    pg.wait_for_selector(".modal, .sheet, dialog")
    said = pg.inner_text("body")
    check("M5 the question names the server that leaves", (HOST2 + " · " + USER2) in said, said[-400:])
    pg.locator(".sheet button", has_text="Disconnect the server").click()
    j.wait_state("webdav.servers", t=15, pred=lambda v: isinstance(v, list) and len(v) == 2)
    pg.wait_for_function("() => document.querySelectorAll('[data-k=wdservers] .srow').length === 2")
    check("M5 the two others stay, the first is shown", j.get("webdav.servers") == [S1, S2] and j.get("webdav.url") == BASE + "/", j.get("webdav"))
    check("M5 the login file of the one that left is emptied, the others kept",
          open(cred3).read() == "" and open(cred2).read() != "" and open(cred).read() != "", (open(cred3).read(), len(open(cred2).read())))
    check("M5 no browser errors", not errors, errors)
    browser.close()

# --- M6 a restart keeps the servers, and the songs of both still play
j = B.restart(j)
j.wait_state("webdav.servers", t=15, pred=lambda v: isinstance(v, list) and len(v) == 2)
check("M6 after a restart both servers are there", j.get("webdav.servers") == [S1, S2] and j.get("webdav.connected") is True, j.get("webdav"))
pid, pid2 = j.wait(lambda: j.pl_by_title("Nextcloud"), 10, "Nextcloud"), j.wait(lambda: j.pl_by_title("Nas"), 10, "Nas")
check("M6 the second server's song plays after the restart", play_and_fetch(pid2, 0) == KID, "not the song")
check("M6 the first server's song too", play_and_fetch(pid, 0) == TUNE, "not the song")

# --- M7 disconnecting the first server by its number: the second stays and plays
j.send("OJ_WEBDAV_DISCONNECT", {"id": "1"})
j.wait_state("webdav.servers", t=15, pred=lambda v: v == [S2])
check("M7 only the second server is left, still connected", j.get("webdav.connected") is True and j.get("webdav.url") == NAS, j.get("webdav"))
check("M7 the first login file is emptied, the second kept", open(cred).read() == "" and open(cred2).read() != "", repr(open(cred).read()))
check("M7 the second server's song still plays", play_and_fetch(pid2, 0) == KID, "not the song")
j.send("OJ_WEBDAV_DISCONNECT", {"id": "2"})
j.wait_state("webdav.connected", t=10, pred=lambda v: not v)
check("M7 the last one gone: nothing is left", not j.get("webdav.servers") and not j.get("webdav.url"), j.get("webdav"))
check("M7 the card's file is gone", not glob.glob("/jooki/**/webdav.json", recursive=True), glob.glob("/jooki/**/webdav.json", recursive=True))

# --- M8 an account saved by a version before 2.7.4 (one address, one user, no list): still there after the update
j.send("OJ_WEBDAV_CONNECT", {"url": BASE, "user": USER, "password": PASS})
j.wait_state("webdav.browse.files", t=20, pred=lambda v: isinstance(v, list) and len(v) == 2)
path = glob.glob("/jooki/**/webdav.json", recursive=True)[0]
# the file exactly as 2.7.3 wrote it: three keys, and the sum of its body (adapters.files)
body = '{"connected":true,"url":"%s/","user":"%s"}' % (BASE, USER)
j.close(); B.stop_core()
open(path, "w").write('{"_":{"version":1,"sum":%d},%s' % (zlib.adler32(body.encode()), body[1:]))
if os.path.exists(path + ".bak"): os.remove(path + ".bak")
mark = B.log_mark()
j = B.restart()
check("M8 the old file was read as it is (no complaint, no copy taken instead)", "boot.file_unreadable" not in B.log_since(mark), B.log_since(mark)[-400:])
j.wait_state("webdav.connected", True, t=15)
check("M8 the old account is server 1", j.get("webdav.servers") == [S1] and j.get("webdav.url") == BASE + "/", j.get("webdav"))
pid = j.wait(lambda: j.pl_by_title("Nextcloud"), 10, "Nextcloud")
check("M8 and its songs play with the login file already on the card", play_and_fetch(pid, 0) == TUNE, "not the song")

# --- W9 disconnect: the account and the login file are cleared
j.send("OJ_WEBDAV_DISCONNECT", {})
j.wait_state("webdav.connected", t=10, pred=lambda v: not v)
check("W9 the account is forgotten", not j.get("webdav.url") and not j.get("webdav.connected"), j.get("webdav"))
check("W9 the login file is emptied", (not os.path.exists(cred)) or open(cred).read() == "", cred)

srv.shutdown(); srv2.shutdown()
audio_out.close()
j.close()
R.finish()
