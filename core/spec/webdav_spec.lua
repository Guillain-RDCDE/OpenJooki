local webdav = require("services.webdav")
local shell = require("adapters.shell")
local playback = require("services.playback")

-- A WebDAV / Nextcloud music server (#61). The network is never touched here: the PROPFIND answer
-- is written by hand, and the handlers' commands (files.write_text, shell, emit, timer) are read as a set.
local ORIGIN = "https://nc.example.com"
local BASE = ORIGIN .. "/remote.php/dav/files/alice/Music/"
local CFG = { data_dir = "/d", system_dir = "/sys", http_port = 80, relay_dir = "/r", relay_max_mb = 600,
              webdav_cred_file = "/data/openjooki/webdav.conf", scratch_dir = "/run/oj" }

local XML = [[<?xml version="1.0"?>
<d:multistatus xmlns:d="DAV:">
  <d:response>
    <d:href>/remote.php/dav/files/alice/Music/</d:href>
    <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat>
  </d:response>
  <d:response>
    <d:href>/remote.php/dav/files/alice/Music/song%20one.mp3</d:href>
    <d:propstat><d:prop><d:resourcetype/><d:getcontentlength>123</d:getcontentlength><d:getcontenttype>audio/mpeg</d:getcontenttype></d:prop></d:propstat>
  </d:response>
  <d:response>
    <d:href>/remote.php/dav/files/alice/Music/Beta/</d:href>
    <d:propstat><d:prop><d:resourcetype><d:collection/></d:resourcetype></d:prop></d:propstat>
  </d:response>
  <d:response>
    <d:href>/remote.php/dav/files/alice/Music/alpha.flac</d:href>
    <d:propstat><d:prop><d:resourcetype/></d:prop></d:propstat>
  </d:response>
  <d:response>
    <d:href>/remote.php/dav/files/alice/Music/notes.txt</d:href>
    <d:propstat><d:prop><d:resourcetype/><d:getcontenttype>text/plain</d:getcontenttype></d:prop></d:propstat>
  </d:response>
</d:multistatus>]]

describe("services.webdav — the PROPFIND parser", function()
  it("keeps only playable files and real folders, drops the listed folder itself", function()
    local p = webdav.parse(XML, BASE)
    assert_eq(#p.folders, 1); assert_eq(p.folders[1].name, "Beta")
    assert_eq(p.folders[1].url, ORIGIN .. "/remote.php/dav/files/alice/Music/Beta/")
    -- two playable files (mp3 by type, flac by extension), sorted; notes.txt dropped
    assert_eq(#p.files, 2)
    assert_eq(p.files[1].name, "alpha.flac")
    assert_eq(p.files[2].name, "song one.mp3")   -- %20 decoded in the name...
    assert_eq(p.files[2].url, ORIGIN .. "/remote.php/dav/files/alice/Music/song%20one.mp3")   -- ...but kept encoded in the URL
    assert_eq(p.files[2].size, 123); assert_eq(p.files[2].type, "audio/mpeg")
  end)

  it("takes an absolute href as given, and a relative one against the listed folder", function()
    local xml = [[<d:multistatus xmlns:d="DAV:">
      <d:response><d:href>https://nc.example.com/remote.php/dav/files/alice/Music/full.mp3</d:href>
        <d:propstat><d:prop><d:getcontenttype>audio/mpeg</d:getcontenttype></d:prop></d:propstat></d:response>
      <d:response><d:href>rel.mp3</d:href>
        <d:propstat><d:prop><d:getcontenttype>audio/mpeg</d:getcontenttype></d:prop></d:propstat></d:response>
    </d:multistatus>]]
    local p = webdav.parse(xml, BASE)
    assert_eq(#p.files, 2)
    assert_eq(p.files[1].url, ORIGIN .. "/remote.php/dav/files/alice/Music/full.mp3")
    assert_eq(p.files[2].url, ORIGIN .. "/remote.php/dav/files/alice/Music/rel.mp3")
  end)

  it("is namespace-agnostic and works without a prefix", function()
    local xml = [[<multistatus>
      <response><href>/m/a.ogg</href><propstat><prop><getcontenttype>audio/ogg</getcontenttype></prop></propstat></response>
    </multistatus>]]
    local p = webdav.parse(xml, ORIGIN .. "/m/")
    assert_eq(#p.files, 1); assert_eq(p.files[1].name, "a.ogg")
  end)

  it("the server's error marker gives nil", function()
    assert_nil(webdav.parse("<oj-error/>", BASE))
    assert_nil(webdav.parse(42, BASE))
  end)
end)

describe("services.webdav — small checks", function()
  it("an http(s) address with nothing a shell could read as more", function()
    assert_true(webdav.is_url("http://192.168.1.9/webdav"))
    assert_true(webdav.is_url("https://nc.example.com/dav"))
    for _, bad in ipairs({ "ftp://a/b", "https://a/b c", "https://a/b'c", "https://a/$(x)`y`", "file:///etc/shadow", "https://a/\nb", 7 }) do
      assert_false(webdav.is_url(bad) == true)
    end
  end)
  it("the origin is the scheme and host, nothing of the path", function()
    assert_eq(webdav.origin_of("https://nc.example.com/a/b/c"), "https://nc.example.com")
    assert_eq(webdav.origin_of("http://host:8080/x"), "http://host:8080")
  end)
  it("plays what GStreamer can read, by type or by extension", function()
    assert_true(webdav.is_playable("audio/mpeg", "x"))
    assert_true(webdav.is_playable("audio/flac; charset=binary", "x"))
    assert_true(webdav.is_playable(nil, "Song.FLAC"))
    assert_false(webdav.is_playable("audio/mp4", "x.m4a"))
    assert_false(webdav.is_playable("text/plain", "x.txt"))
  end)
end)

describe("services.webdav — the login file (-K)", function()
  it("escapes a backslash and a quote for curl's parser, never logs the password", function()
    assert_eq(webdav.cred_text("u", 'a"b\\c'), 'user = "u:a\\"b\\\\c"\n')
    assert_eq(webdav.cred_text("alice", "secret"), 'user = "alice:secret"\n')
  end)
end)

describe("services.webdav — connect / disconnect", function()
  local function cmdkinds(r)
    local out = {}
    for _, c in ipairs(r.commands or {}) do out[#out + 1] = c.action or c.kind end
    return out
  end
  it("writes the login file (600) and the account, asks for a first listing, keeps the password out of the state", function()
    local doc = { config = CFG }
    local r = webdav.on_connect(doc, { url = "https://nc.example.com/remote.php/dav/files/alice/Music", user = "alice", password = "pw" })
    assert_true(r ~= nil)
    -- the address is normalised to a collection (trailing slash)
    assert_eq(r.state.webdav.url, BASE)
    assert_eq(r.state.webdav.connected, true)   -- "configured", kept across reboots
    assert_true(r.state.webdav.browse.pending)
    -- no password anywhere in the published state
    local flat = require("vendor.json").encode(r.state)
    assert_nil(flat:find("pw"))
    -- the commands: write cred, chmod 600, write account json, emit the first listing
    local cred, finalize, account, emit = nil, nil, nil, nil
    for _, c in ipairs(r.commands) do
      if c.kind == "files.write_text" then cred = c end
      if c.action == "webdav_cred_finalize" then finalize = c end
      if c.kind == "files.write" then account = c end
      if c.kind == "emit" then emit = c end
    end
    assert_eq(cred.path, "/data/openjooki/webdav.conf"); assert_eq(cred.text, 'user = "alice:pw"\n')
    assert_eq(finalize.args.path, "/data/openjooki/webdav.conf")
    assert_eq(account.path, "/d/webdav.json")
    -- NO password persisted; the first server is "1", and the three old keys still describe it
    assert_eq(account.doc, { servers = { { id = "1", url = BASE, user = "alice" } }, url = BASE, user = "alice", connected = true })
    assert_eq(emit.event.type, "webdav.list")
  end)
  it("refuses a bad address, user or password", function()
    assert_nil(webdav.on_connect({ config = CFG }, { url = "ftp://x/y", user = "a", password = "b" }))
    assert_nil(webdav.on_connect({ config = CFG }, { url = BASE, user = "", password = "b" }))
    assert_nil(webdav.on_connect({ config = CFG }, { url = BASE, user = "a", password = "" }))
  end)
  it("disconnect empties the login file, removes the account, stops the poll", function()
    local r = webdav.on_disconnect({ config = CFG, webdav = { url = BASE, user = "alice", connected = true } })
    assert_eq(r.state.webdav, {})
    local k = cmdkinds(r)
    local function has(x) for _, v in ipairs(k) do if v == x then return true end end return false end
    assert_true(has("files.write_text")); assert_true(has("files.remove")); assert_true(has("timer.cancel"))
  end)
end)

describe("services.webdav — several servers", function()
  local NAS = "http://192.168.1.9/webdav/"
  local BOB = ORIGIN .. "/remote.php/dav/files/bob/"
  local function find(r, key, val) for _, c in ipairs(r.commands or {}) do if c[key] == val then return c end end end
  -- a document that follows what the handlers answer, like the kernel does
  local function two()
    local doc = { config = CFG }
    doc.webdav = webdav.on_connect(doc, { url = BASE, user = "alice", password = "pw1" }).state.webdav
    local r = webdav.on_connect(doc, { url = NAS, user = "nas", password = "pw2" })
    doc.webdav = r.state.webdav
    return doc, r
  end

  it("a second server gets its own number, its own login file, and both are saved", function()
    local doc, r = two()
    assert_eq(doc.webdav.servers, { { id = "1", url = BASE, user = "alice" }, { id = "2", url = NAS, user = "nas" } })
    assert_eq(doc.webdav.url, NAS); assert_eq(doc.webdav.user, "nas")   -- the new one is the one browsed
    assert_true(doc.webdav.browse.pending)
    local cred = find(r, "kind", "files.write_text")
    assert_eq(cred.path, "/data/openjooki/webdav-2.conf"); assert_eq(cred.text, 'user = "nas:pw2"\n')
    assert_eq(find(r, "action", "webdav_cred_finalize").args.path, "/data/openjooki/webdav-2.conf")
    assert_eq(find(r, "kind", "files.write").doc,
              { servers = { { id = "1", url = BASE, user = "alice" }, { id = "2", url = NAS, user = "nas" } },
                url = BASE, user = "alice", connected = true })
    assert_eq(find(r, "kind", "emit").event.url, NAS)
    assert_nil(require("vendor.json").encode(r.state):find("pw"))
    -- the page is given the list, and never more than id, address and user
    assert_eq(webdav.view(doc).servers, { { id = "1", url = BASE, user = "alice" }, { id = "2", url = NAS, user = "nas" } })
  end)

  it("each server is listed with its own login, and browsing one makes it the current one", function()
    local doc = two()
    local r = webdav.on_list(doc, { url = BASE .. "Beta/" })
    assert_eq(find(r, "action", "webdav_list").args.cred, "/data/openjooki/webdav.conf")
    assert_eq(r.state.webdav.url, BASE); assert_eq(r.state.webdav.user, "alice")
    assert_eq(#r.state.webdav.servers, 2)
    doc.webdav = r.state.webdav
    r = webdav.on_list(doc, { url = NAS .. "Kids/" })
    assert_eq(find(r, "action", "webdav_list").args.cred, "/data/openjooki/webdav-2.conf")
    assert_eq(r.state.webdav.url, NAS)
    doc.webdav = r.state.webdav
    -- no address: the current server's own folder
    assert_eq(find(webdav.on_list(doc, {}), "action", "webdav_list").args.url, NAS)
    -- a host that is none of them stays refused
    assert_nil(webdav.on_list(doc, { url = "https://evil.example.com/x/" }))
    -- the list survives the whole listing (poll, then the answer)
    local seq = r.state.webdav.browse.seq
    local pr = webdav.on_poll(doc)
    assert_eq(#pr.state.webdav.servers, 2)
    doc.webdav = pr.state.webdav
    local lr = webdav.on_listed(doc, { ref = seq, text = "<multistatus></multistatus>" })
    assert_eq(#lr.state.webdav.servers, 2); assert_eq(lr.state.webdav.url, NAS); assert_true(lr.state.webdav.connected)
    assert_eq(#webdav.on_listed(doc, { ref = seq, text = "<oj-error/>" }).state.webdav.servers, 2)
  end)

  it("two accounts of one Nextcloud: each address goes with its own login", function()
    local doc = { config = CFG }
    doc.webdav = webdav.on_connect(doc, { url = BASE, user = "alice", password = "a" }).state.webdav
    doc.webdav = webdav.on_connect(doc, { url = BOB, user = "bob", password = "b" }).state.webdav
    assert_eq(webdav.cred_for(doc, BASE .. "x.mp3"), "/data/openjooki/webdav.conf")
    assert_eq(webdav.cred_for(doc, BOB .. "Rock/y.mp3"), "/data/openjooki/webdav-2.conf")
    assert_eq(webdav.cred_for(doc, BOB:sub(1, -2)), "/data/openjooki/webdav-2.conf")   -- the folder without its slash
    assert_eq(webdav.cred_for(doc, ORIGIN .. "/elsewhere/z.mp3"), "/data/openjooki/webdav.conf")   -- same host only: the first
    assert_eq(webdav.cred_for(doc, "https://gone.example.com/z.mp3"), "/data/openjooki/webdav.conf")   -- no server: the old file
    assert_eq(webdav.cred_for({ config = { webdav_cred_file = "" }, webdav = doc.webdav }, BOB .. "y.mp3"), "")   -- integration refused
  end)

  it("the same address again replaces its login and adds no server", function()
    local doc = two()
    local r = webdav.on_connect(doc, { url = NAS:sub(1, -2), user = "kid", password = "pw3" })
    assert_eq(r.state.webdav.servers, { { id = "1", url = BASE, user = "alice" }, { id = "2", url = NAS, user = "kid" } })
    assert_eq(find(r, "kind", "files.write_text").path, "/data/openjooki/webdav-2.conf")
    assert_eq(find(r, "kind", "files.write_text").text, 'user = "kid:pw3"\n')
  end)

  it("no more than MAX_SERVERS", function()
    local doc = { config = CFG }
    for i = 1, webdav.MAX_SERVERS do
      doc.webdav = webdav.on_connect(doc, { url = "http://nas" .. i .. ".lan/m/", user = "u", password = "p" }).state.webdav
    end
    assert_eq(#doc.webdav.servers, webdav.MAX_SERVERS)
    local r, e = webdav.on_connect(doc, { url = "http://onemore.lan/m/", user = "u", password = "p" })
    assert_nil(r); assert_eq(e.code, "invalid_argument")
    -- one already there can still change its login
    assert_true(webdav.on_connect(doc, { url = "http://nas3.lan/m/", user = "u2", password = "p" }) ~= nil)
  end)

  it("disconnecting one server keeps the others: its login file is emptied, the rest is saved again", function()
    local doc = two()   -- the NAS ("2") is the one browsed
    local r = webdav.on_disconnect(doc, { id = "1" })
    assert_eq(r.state.webdav.servers, { { id = "2", url = NAS, user = "nas" } })
    assert_eq(r.state.webdav.url, NAS); assert_true(r.state.webdav.connected)   -- still browsing the one that stays
    local w = find(r, "kind", "files.write_text")
    assert_eq(w.path, "/data/openjooki/webdav.conf"); assert_eq(w.text, "")
    -- saved without server "1": the three old keys say "nothing" to an older version
    assert_eq(find(r, "kind", "files.write").doc, { servers = { { id = "2", url = NAS, user = "nas" } }, connected = false })
    assert_nil(find(r, "kind", "files.remove"))
    assert_eq(find(r, "kind", "emit").event.url, NAS)
    -- the number left free is taken by the next server
    doc.webdav = r.state.webdav
    local c = webdav.on_connect(doc, { url = BOB, user = "bob", password = "b" })
    assert_eq(c.state.webdav.servers[2], { id = "1", url = BOB, user = "bob" })
    assert_eq(find(c, "kind", "files.write_text").path, "/data/openjooki/webdav.conf")
  end)

  it("without a number, the server being browsed leaves, and the first that stays is shown", function()
    local doc = two()
    local r = webdav.on_disconnect(doc)
    assert_eq(r.state.webdav.servers, { { id = "1", url = BASE, user = "alice" } })
    assert_eq(r.state.webdav.url, BASE); assert_true(r.state.webdav.browse.pending)
    assert_eq(find(r, "kind", "files.write_text").path, "/data/openjooki/webdav-2.conf")
    assert_eq(find(r, "kind", "emit").event.url, BASE)
    -- the last one: everything is forgotten, as before
    doc.webdav = r.state.webdav
    r = webdav.on_disconnect(doc, { id = "1" })
    assert_eq(r.state.webdav, {})
    assert_eq(find(r, "kind", "files.remove").path, "/d/webdav.json")
    assert_eq(find(r, "kind", "files.write_text").path, "/data/openjooki/webdav.conf")
    -- an unknown number changes nothing
    assert_nil(webdav.on_disconnect(two(), { id = "7" }))
  end)

  it("an account saved by an older version is server 1 after a restart", function()
    -- what the card holds comes in the boot event (the document is still empty then)
    local r = webdav.on_boot({ config = CFG }, { type = "boot", webdav = { url = BASE, user = "alice", connected = true } })
    assert_eq(r.state.webdav, { servers = { { id = "1", url = BASE, user = "alice" } }, url = BASE, user = "alice", connected = true })
    -- the new file, with no server "1" left: the first of the list is shown
    r = webdav.on_boot({ config = CFG }, { type = "boot", webdav = { servers = { { id = "2", url = NAS, user = "nas" } }, connected = false } })
    assert_eq(r.state.webdav, { servers = { { id = "2", url = NAS, user = "nas" } }, url = NAS, user = "nas", connected = true })
    assert_nil(webdav.on_boot({ config = CFG }, { type = "boot", webdav = {} })); assert_nil(webdav.on_boot({ config = CFG }, { type = "boot" }))
    assert_nil(webdav.on_boot({ config = CFG, webdav = { url = BASE, user = "alice" } }, { type = "boot" }))   -- never the document
    -- a damaged list never gives a bad address to the shell
    assert_eq(webdav.servers({ servers = { { id = "1", url = "ftp://x/" }, "junk", { url = NAS }, { id = 3, url = NAS, user = "n" } } }),
              { { id = "3", url = NAS, user = "n" } })
  end)

  it("a song is fetched with the login of the server it lives on", function()
    local doc = two()
    doc.library = { playlists = { nc = { title = "NC", tracks = { "w1" } } },
                    tracks = { w1 = { title = "Song", filename = NAS .. "Kids/song.mp3", isUrl = true, webdav = true } }, tokens = {} }
    doc.audiocfg = { volume = 40 }; doc.playback = { state = "idle" }
    local r = playback.on_request(doc, { playlist = "nc", now = 1 })
    local sh = find(r, "action", "relay_start")
    assert_eq(sh.args.cred, "/data/openjooki/webdav-2.conf"); assert_eq(sh.args.url, NAS .. "Kids/song.mp3")
    doc.library.tracks.w1.filename = BASE .. "song.mp3"
    assert_eq(find(playback.on_request(doc, { playlist = "nc", now = 1 }), "action", "relay_start").args.cred, "/data/openjooki/webdav.conf")
  end)

  it("the numbered login file passes the shell's checks", function()
    assert_true(shell.ACTIONS.webdav_cred_finalize.argv({ path = "/data/openjooki/webdav-2.conf" }) ~= nil)
    assert_true(shell.ACTIONS.webdav_list.argv({ url = NAS, cred = "/data/openjooki/webdav-8.conf", out = "/run/oj/webdav-list.1.xml" }) ~= nil)
  end)
end)

describe("services.webdav — browsing (async PROPFIND)", function()
  it("only the connected server may be listed (anti-SSRF)", function()
    local doc = { config = CFG, webdav = { url = BASE, user = "alice", connected = true } }
    assert_nil(webdav.on_list(doc, { url = "https://evil.example.com/x/" }))   -- another host: refused
    local ok = webdav.on_list(doc, { url = BASE .. "Beta/" })
    assert_true(ok ~= nil); assert_true(ok.state.webdav.browse.pending)
  end)

  it("lists a folder: shell PROPFIND + poll timer, then the parsed answer", function()
    local doc = { config = CFG, webdav = { url = BASE, user = "alice", connected = true } }
    local r = webdav.on_list(doc, { url = BASE })
    local seq = r.state.webdav.browse.seq
    local sh, timer
    for _, c in ipairs(r.commands) do
      if c.action == "webdav_list" then sh = c end
      if c.kind == "timer.every" then timer = c end
    end
    assert_eq(sh.args.url, BASE); assert_eq(sh.args.cred, "/data/openjooki/webdav.conf")
    assert_eq(sh.args.out, "/run/oj/webdav-list." .. tostring(seq) .. ".xml")
    assert_eq(timer.name, "webdav.poll")
    -- apply the browse state, then the poll asks to read the file
    doc.webdav = r.state.webdav
    local pr = webdav.on_poll(doc)
    local read
    for _, c in ipairs(pr.commands) do if c.kind == "files.read_text" then read = c end end
    assert_eq(read.reply, "webdav.listed"); assert_eq(read.ref, seq)
    doc.webdav = pr.state.webdav
    -- the file's content comes back
    local lr = webdav.on_listed(doc, { ref = seq, text = XML })
    assert_eq(#lr.state.webdav.browse.folders, 1)
    assert_eq(#lr.state.webdav.browse.files, 2)
    assert_eq(lr.state.webdav.connected, true)
    assert_nil(lr.state.webdav.browse.pending)
  end)

  it("a stale answer (an older listing) is ignored", function()
    local doc = { config = CFG, webdav = { url = BASE, user = "alice", connected = true, browse = { url = BASE, pending = true, seq = 5 } } }
    assert_nil(webdav.on_listed(doc, { ref = 4, text = XML }))   -- ref does not match the current browse
  end)

  it("a folder can be added to a new playlist: a webdav stream per playable file", function()
    local doc = { config = CFG, webdav = { url = BASE, user = "alice", connected = true },
                  library = { playlists = {}, tracks = {}, tokens = {} } }
    local r = webdav.on_add_folder(doc, { url = BASE, title = "Nextcloud", now = 100 })
    local seq = r.state.webdav.browse.seq
    doc.webdav = r.state.webdav
    local lr = webdav.on_listed(doc, { ref = seq, text = XML })
    -- a playlist was created with the two playable files as webdav stream tracks
    local lib = lr.state.library
    assert_true(lib ~= nil)
    local pid, pl
    for id, p in pairs(lib.playlists) do if p.title == "Nextcloud" then pid, pl = id, p end end
    assert_true(pl ~= nil); assert_eq(#pl.tracks, 2)
    for _, tid in ipairs(pl.tracks) do
      assert_true(lib.tracks[tid].isUrl == true); assert_true(lib.tracks[tid].webdav == true)
    end
    assert_eq(lr.state.webdav.browse.added, 2)
    assert_eq(lr.state.webdav.browse.playlistId, pid)
  end)

  it("a folder can be added to the library alone: no playlist, its name as the album, nothing twice", function()
    local doc = { config = CFG, webdav = { url = BASE, user = "alice", connected = true },
                  library = { playlists = {}, tracks = {}, tokens = {} } }
    local function add(p)
      local r = webdav.on_add_folder(doc, p)
      doc.webdav = r.state.webdav
      local lr = webdav.on_listed(doc, { ref = r.state.webdav.browse.seq, text = XML })
      doc.webdav, doc.library = lr.state.webdav, lr.state.library
      return lr.state.webdav.browse
    end
    local function count(t) local n = 0 for _ in pairs(t) do n = n + 1 end return n end
    local b = add({ url = BASE, library = true, now = 100 })   -- no title, no playlist id: allowed here
    assert_eq(b.added, 2); assert_true(b.library); assert_nil(b.playlistId)
    assert_eq(count(doc.library.tracks), 2)
    for _, t in pairs(doc.library.tracks) do assert_true(t.webdav == true); assert_eq(t.album, "Music") end
    assert_eq(count(doc.library.playlists), 1); assert_eq(#doc.library.playlists.TRASH.tracks, 2)   -- only "Unused" lists them
    local v = webdav.view(doc)
    assert_eq(v.browse.added, 2); assert_true(v.browse.library)   -- the page is told
    -- a second time adds nothing
    b = add({ url = BASE, library = true, now = 200 })
    assert_eq(b.added, 0); assert_eq(count(doc.library.tracks), 2)
    -- the same folder as a playlist then takes the two tracks already there
    b = add({ url = BASE, title = "Nextcloud", now = 300 })
    assert_eq(b.added, 2); assert_nil(b.library); assert_eq(count(doc.library.tracks), 2)
    assert_eq(#doc.library.playlists[b.playlistId].tracks, 2)
    assert_nil(doc.library.playlists.TRASH)   -- both are used now
  end)

  it("add to an unknown playlist id fails cleanly", function()
    local doc = { config = CFG, webdav = { url = BASE, user = "alice", connected = true },
                  library = { playlists = {}, tracks = {}, tokens = {} } }
    local r = webdav.on_add_folder(doc, { url = BASE, playlistId = "nope", now = 1 })
    local seq = r.state.webdav.browse.seq
    doc.webdav = r.state.webdav
    local lr = webdav.on_listed(doc, { ref = seq, text = XML })
    assert_true(lr.state.webdav.browse.add_error)
  end)

  it("the view never carries the password nor the internal counter", function()
    local v = webdav.view({ webdav = { url = BASE, user = "alice", password = "SHOULD_NOT_BE_HERE", connected = true, browse_seq = 9,
                                       browse = { url = BASE, folders = {}, files = {}, seq = 9, then_add = { x = 1 } } } })
    assert_eq(v.url, BASE); assert_eq(v.user, "alice"); assert_eq(v.connected, true)
    assert_nil(v.password); assert_nil(v.browse_seq)
    assert_nil(v.browse.seq); assert_nil(v.browse.then_add)
  end)
end)

describe("services.webdav — the shell actions", function()
  it("webdav_list is a PROPFIND with the login in the -K file, the URL http(s), the paths sane", function()
    local argv = shell.ACTIONS.webdav_list.argv
    local a = argv({ url = "http://192.168.1.9/webdav/Music/", cred = "/data/openjooki/webdav.conf", out = "/run/oj/webdav-list.1.xml" })
    assert_eq(a[1], "sh")
    assert_eq(a[#a - 2], "http://192.168.1.9/webdav/Music/"); assert_eq(a[#a - 1], "/data/openjooki/webdav.conf"); assert_eq(a[#a], "/run/oj/webdav-list.1.xml")
    assert_nil(argv({ url = "https://a/b c", cred = "/k", out = "/o" }))
    assert_nil(argv({ url = "https://a/b", cred = "../k", out = "/o" }))
  end)
  it("relay_start with a login takes http too, and passes the cred file (never the password)", function()
    local argv = shell.ACTIONS.relay_start.argv
    local a = argv({ dir = "/r", id = 1, url = "http://192.168.1.9/webdav/song.mp3", max_bytes = 1000, cred = "/data/openjooki/webdav.conf" })
    assert_true(a ~= nil)
    local joined = table.concat(a, " ")
    assert_match(joined, "/data/openjooki/webdav%.conf")
    -- without a login, http is still refused (the #50 relay is https only)
    assert_nil(argv({ dir = "/r", id = 1, url = "http://192.168.1.9/x.mp3", max_bytes = 1000 }))
    -- a bad cred path is refused
    assert_nil(argv({ dir = "/r", id = 1, url = "http://a/x.mp3", max_bytes = 1000, cred = "../k" }))
  end)
  it("webdav_cred_finalize chmods its file and nothing else", function()
    local argv = shell.ACTIONS.webdav_cred_finalize.argv
    assert_true(argv({ path = "/data/openjooki/webdav.conf" }) ~= nil)
    assert_nil(argv({ path = "../x" }))
  end)
end)

describe("services.webdav — playing a webdav track (relay with login)", function()
  local function doc_webdav()
    return {
      config = CFG,
      library = { playlists = { nc = { title = "NC", tracks = { "w1" } } },
                  tracks = { w1 = { title = "Song", filename = BASE .. "song.mp3", isUrl = true, webdav = true } }, tokens = {} },
      audiocfg = { volume = 40 },
      playback = { state = "idle" },
    }
  end
  it("fetches through the relay with the cred file, plays the local relay URL, keeps the https for display", function()
    local doc = doc_webdav()
    local r = playback.on_request(doc, { playlist = "nc", now = 1 })
    local sh, play
    for _, c in ipairs(r.commands) do
      if c.kind == "shell" and c.action == "relay_start" then sh = c end
      if c.kind == "bus.publish" and c.topic == "/j/audio/out/play" then play = c.payload end
    end
    assert_true(sh ~= nil); assert_eq(sh.args.cred, "/data/openjooki/webdav.conf"); assert_eq(sh.args.url, BASE .. "song.mp3")
    assert_eq(play, "7\thttp://127.0.0.1:80/relay/1")
    assert_eq(r.state.playback.now.uri, BASE .. "song.mp3")   -- display keeps the real address
    assert_true(r.state.playback.now.webdav)
    assert_eq(r.state.playback.now.relay_uri, "http://127.0.0.1:80/relay/1")
  end)
  it("a plain web radio (isUrl, not webdav) still goes straight to the player", function()
    local doc = doc_webdav()
    doc.library.tracks.w1 = { title = "FIP", filename = "https://radio.example/stream", isUrl = true }
    local r = playback.on_request(doc, { playlist = "nc", now = 1 })
    for _, c in ipairs(r.commands) do assert_true(c.kind ~= "shell") end
  end)
end)
