#!/usr/bin/env python3
"""A WebDAV / Nextcloud music server (#61), against the real core.

A fake WebDAV server (http + Basic auth) stands in for Nextcloud. Over the real network code the core:
  - connects (address + login): a first PROPFIND, run by real curl with the login in a -K config file,
    proves the login and fills the browser; the password never reaches the state or the process list,
  - browses a sub-folder (another PROPFIND), keeping only the files the player can read,
  - adds a whole folder to a playlist: one WebDAV stream track per playable file,
  - plays a track: curl fetches it (again -K, over http) and the player reads it from the Jooki's own
    web server (/relay/), exactly like the #50 relay but authenticated.
The password here has a quote and a backslash, so the -K file's escaping is checked by real curl.
  python3 test_webdav.py
"""
import base64, http.server, json, os, re, threading, urllib.request
import bench as B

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


def good_auth(h):
    a = h.get("Authorization", "")
    if not a.startswith("Basic "):
        return False
    try:
        u, p = base64.b64decode(a[6:]).decode().split(":", 1)
    except Exception:
        return False
    return u == USER and p == PASS


def resp_xml(href, is_dir, ctype, size):
    rt = "<d:collection/>" if is_dir else ""
    extra = "" if is_dir else (("<d:getcontentlength>%d</d:getcontentlength>" % (size or 0))
                               + ("<d:getcontenttype>%s</d:getcontenttype>" % ctype if ctype else ""))
    return ("<d:response><d:href>%s</d:href><d:propstat><d:prop><d:resourcetype>%s</d:resourcetype>%s"
            "</d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>" % (href, rt, extra))


class Dav(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _auth(self):
        if good_auth(self.headers):
            return True
        self.send_response(401); self.send_header("WWW-Authenticate", 'Basic realm="dav"')
        self.send_header("Content-Length", "0"); self.end_headers()
        return False

    def _empty(self, code):
        self.send_response(code); self.send_header("Content-Length", "0"); self.end_headers()

    def do_PROPFIND(self):
        if not self._auth():
            return
        path = self.path if self.path.endswith("/") else self.path + "/"
        kids = DIRS.get(path)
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
        f = FILES.get(self.path)
        if not f:
            return self._empty(404)
        ctype, data = f
        self.send_response(200); self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data))); self.end_headers(); self.wfile.write(data)


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Dav)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d/dav/Music" % PORT

j = B.boot(seed=True)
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

# --- W6 disconnect: the account and the login file are cleared
j.send("OJ_WEBDAV_DISCONNECT", {})
j.wait_state("webdav.connected", t=10, pred=lambda v: not v)
check("W6 the account is forgotten", not j.get("webdav.url") and not j.get("webdav.connected"), j.get("webdav"))
check("W6 the login file is emptied", (not os.path.exists(cred)) or open(cred).read() == "", cred)

srv.shutdown()
audio_out.close()
j.close()
R.finish()
