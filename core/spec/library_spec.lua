local library = require("services.library")
local ops = library.ops
local TRASH = library.TRASH

local function lib_with(tracks, playlists, tokens)
  local l = { playlists = playlists or {}, tracks = {}, tokens = tokens or {} }
  for _, id in ipairs(tracks or {}) do l.tracks[id] = { title = "Song " .. id, filename = "/data/uploads/" .. id, duration = 10 } end
  return l
end

describe("library.ops — the order of the playlists (#64)", function()
  local function three() return lib_with({}, { a = { title = "A", tracks = {} }, b = { title = "B", tracks = {} }, c = { title = "C", tracks = {} }, TRASH = { title = "Unused tracks", tracks = {} } }) end
  it("places the ids named, in order, and skips the unknown, the double and Unused", function()
    local l = three()
    assert_true(ops.playlist_order(l, { "c", "gone", TRASH, "a", "c", 7 }))
    assert_eq(l.playlists.c.pos, 1); assert_eq(l.playlists.a.pos, 2)
    assert_nil(l.playlists.b.pos); assert_nil(l.playlists[TRASH].pos)
  end)
  it("an empty list takes every place away; anything else than a list is refused", function()
    local l = three()
    ops.playlist_order(l, { "b", "a" })
    assert_true(ops.playlist_order(l, {}))
    assert_nil(l.playlists.a.pos); assert_nil(l.playlists.b.pos)
    local _, err = ops.playlist_order(l, "a")
    assert_eq(err.code, "invalid_argument")
  end)
end)

describe("library.ops — playlists", function()
  it("creates a playlist with a clean title, unique ids, optional character", function()
    local l = lib_with()
    local a = ops.playlist_new(l, { title = "  Comptines  " }, 100)
    local b = ops.playlist_new(l, { title = "" }, 100)
    local c = ops.playlist_new(l, { title = "X", audiobook = true, star = "Jooki.Fox" }, 100)
    assert_eq(a, "user_100"); assert_eq(b, "user_100_1"); assert_eq(c, "user_100_2")
    assert_eq(l.playlists[a].title, "Comptines")
    assert_eq(l.playlists[b].title, "Untitled Playlist")
    assert_eq(l.playlists[c], { title = "X", tracks = {}, audiobook = true, star = "Jooki.Fox" })
  end)

  it("keeps one playlist per character", function()
    local l = lib_with()
    local a = ops.playlist_new(l, { title = "A", star = "Jooki.Fox" }, 1)
    local b = ops.playlist_new(l, { title = "B" }, 2)
    assert_true(ops.link_star(l, b, "Jooki.Fox"))
    assert_nil(l.playlists[a].star); assert_eq(l.playlists[b].star, "Jooki.Fox")
    assert_eq(ops.playlist_for(l, "Jooki.Fox"), b)
    local _, err = ops.link_star(l, b, "")
    assert_eq(err.code, "invalid_argument")
    ops.unlink(l, b)
    assert_nil(ops.playlist_for(l, "Jooki.Fox"))
  end)

  it("lets several characters start one playlist, each still starting only one (#65)", function()
    local l = lib_with()
    local a = ops.playlist_new(l, { title = "A", star = "Jooki.Fox" }, 1)
    local b = ops.playlist_new(l, { title = "B", star = "Jooki.Ghost" }, 2)
    local function up(id, star, also) return ops.playlist_update(l, { id = id, star = star, also = also }) end
    assert_true(up(a, "Jooki.Fox", { "Jooki.Ghost", "Jooki.Ghost", "Jooki.Fox" }) ~= nil)
    assert_eq(l.playlists[a].star, "Jooki.Fox"); assert_eq(l.playlists[a].also, { "Jooki.Ghost" })
    assert_nil(l.playlists[b].star)
    assert_eq(ops.playlist_for(l, "Jooki.Fox"), a); assert_eq(ops.playlist_for(l, "Jooki.Ghost"), a)
    ops.normalise(l); assert_eq(l.playlists[a].also, { "Jooki.Ghost" })
    -- an older core moved the Ghost and left `also` as it was: it starts only the one it was given
    l.playlists[b].star = "Jooki.Ghost"; ops.normalise(l)
    assert_nil(l.playlists[a].also); assert_eq(ops.playlist_for(l, "Jooki.Ghost"), b)
    up(a, "Jooki.Fox", { "Jooki.Ghost" })
    -- the first one leaves for another playlist: the other keeps this one
    up(b, "Jooki.Fox")
    assert_eq(l.playlists[a].star, "Jooki.Ghost"); assert_nil(l.playlists[a].also)
    -- a link without `also` takes the playlist over, as a page that knows nothing of sharing expects
    up(a, "Jooki.Ghost", { "Jooki.Whale" }); up(a, "Jooki.Whale")
    assert_eq(l.playlists[a].star, "Jooki.Whale"); assert_nil(l.playlists[a].also); assert_nil(ops.playlist_for(l, "Jooki.Ghost"))
    -- a wrong name changes nothing; none at all frees everyone
    local _, err = up(a, "Jooki.Ghost", { "" }); assert_eq(err.code, "invalid_argument"); assert_eq(l.playlists[a].star, "Jooki.Whale")
    up(a, "Jooki.Whale", { "Jooki.Ghost" }); up(a, false)
    assert_nil(l.playlists[a].star); assert_nil(l.playlists[a].also)
  end)

  it("a sticker written anew keeps the playlist it shares (#65)", function()
    local l = lib_with()
    local uid = "04AAAAAAAAAA01"
    ops.learn(l, uid, "tag." .. uid)
    local a = ops.playlist_new(l, { title = "A", star = "Jooki.Fox" }, 1)
    ops.link_star(l, a, "tag." .. uid, true)
    assert_true(ops.retag(l, uid, "flat." .. uid))
    assert_eq(l.playlists[a].also, { "flat." .. uid }); assert_eq(ops.playlist_for(l, "flat." .. uid, uid), a)
  end)

  it("deleting a playlist sends its tracks to Unused and forgets its radios", function()
    local l = lib_with({ "t1", "t2" })
    local p = ops.playlist_new(l, { title = "P" }, 1)
    ops.playlist_add_track(l, p, "t1")
    local s = ops.playlist_add_stream(l, p, "FIP", "https://icecast.radiofrance.fr/fip", 1)
    assert_eq(l.playlists[TRASH].tracks, { "t2" })
    assert_true(ops.playlist_delete(l, p))
    assert_eq(l.playlists[TRASH].tracks, { "t1", "t2" })
    assert_nil(l.tracks[s])
    local _, err = ops.playlist_delete(l, TRASH)
    assert_eq(err.code, "read_only")
  end)

  it("update: rename, flag, reorder, and unknown track ids are dropped", function()
    local l = lib_with({ "t1", "t2", "t3" })
    local p = ops.playlist_new(l, { title = "P" }, 1)
    ops.playlist_add_track(l, p, "t1"); ops.playlist_add_track(l, p, "t2")
    assert_true(ops.playlist_update(l, { id = p, title = " New ", audiobook = true, tracks = { "t2", "t1", "ghost" } }))
    assert_eq(l.playlists[p].title, "New"); assert_true(l.playlists[p].audiobook)
    assert_eq(l.playlists[p].tracks, { "t2", "t1" })
    local _, err = ops.playlist_update(l, { id = p, title = "  " })
    assert_eq(err.field, "title")
    assert_true(ops.playlist_update(l, { id = p, audiobook = false }))
    assert_nil(l.playlists[p].audiobook)
    assert_true(ops.playlist_update(l, { id = p, resume = true })); assert_true(l.playlists[p].resume)
    assert_true(ops.playlist_update(l, { id = p, resume = false })); assert_nil(l.playlists[p].resume)
  end)

  it("update: a playlist's own shuffle and repeat (#22); 'settings' goes back to the Settings'", function()
    local l = lib_with({ "t1" })
    local p = ops.playlist_new(l, { title = "P" }, 1)
    assert_true(ops.playlist_update(l, { id = p, shuffle_mode = true, repeat_mode = 2 }))
    assert_true(l.playlists[p].shuffle_mode); assert_eq(l.playlists[p].repeat_mode, 2)
    assert_true(ops.playlist_update(l, { id = p, shuffle_mode = false, repeat_mode = 0 }))
    assert_false(l.playlists[p].shuffle_mode); assert_eq(l.playlists[p].repeat_mode, 0)   -- off, which is not "as in Settings"
    assert_true(ops.playlist_update(l, { id = p, shuffle_mode = "settings", repeat_mode = "settings" }))
    assert_nil(l.playlists[p].shuffle_mode); assert_nil(l.playlists[p].repeat_mode)
    for _, bad in ipairs({ { shuffle_mode = "yes" }, { repeat_mode = 3 }, { repeat_mode = "all" } }) do
      bad.id = p
      local ok, err = ops.playlist_update(l, bad)
      assert_nil(ok); assert_eq(err.code, "invalid_argument")
    end
    local schema = require("api.schema")
    assert_true(schema.validate({ id = p, shuffle_mode = "settings", repeat_mode = 1 }, require("services.library").schemas.playlist_update))
  end)

  it("update: random start overrides Settings, including off, or inherits again", function()
    local l = lib_with({ "t1" })
    local p = ops.playlist_new(l, { title = "P" }, 1)
    assert_true(ops.playlist_update(l, { id = p, random_start = true }))
    assert_true(l.playlists[p].random_start)
    assert_true(ops.playlist_update(l, { id = p, random_start = false }))
    assert_eq(l.playlists[p].random_start, false)
    assert_true(ops.playlist_update(l, { id = p, random_start = "settings" }))
    assert_nil(l.playlists[p].random_start)
    local schema = require("api.schema")
    local s = require("services.library").schemas.playlist_update
    for _, v in ipairs({ true, false, "settings" }) do
      assert_true(schema.validate({ id = p, random_start = v }, s))
    end
    for _, v in ipairs({ "yes", 1 }) do
      assert_false(schema.validate({ id = p, random_start = v }, s))
      local ok, e = ops.playlist_update(l, { id = p, random_start = v })
      assert_nil(ok); assert_eq(e.field, "random_start")
    end
  end)

  it("TRASH is read-only except for deleting really unused files", function()
    local l = lib_with({ "t1", "t2" })
    local p = ops.playlist_new(l, { title = "P" }, 1)
    ops.playlist_add_track(l, p, "t1")
    local _, err = ops.playlist_update(l, { id = TRASH, title = "x" })
    assert_eq(err.message, "TRASH_READONLY")
    -- a stale page asks TRASH to keep nothing while t1 is used by P: only t2 is deleted
    local ok, extra = ops.playlist_update(l, { id = TRASH, tracks = {} })
    assert_true(ok)
    assert_eq(extra.removed_files, { "/data/uploads/t2" })
    assert_true(l.tracks.t1 ~= nil); assert_nil(l.tracks.t2); assert_nil(l.playlists[TRASH])
    local _, err2 = ops.playlist_add_track(l, TRASH, "t1")
    assert_eq(err2.code, "read_only")
  end)

  it("streams: validated url, unique ids, forgotten when no playlist uses them", function()
    local l = lib_with()
    local p = ops.playlist_new(l, { title = "P" }, 1)
    local _, err = ops.playlist_add_stream(l, p, "x", "javascript:alert(1)", 5)
    assert_eq(err.field, "url")
    local s1 = ops.playlist_add_stream(l, p, "", "http://r/a", 5)
    local s2 = ops.playlist_add_stream(l, p, "R", "http://r/a", 5)
    assert_eq(s1, "stream_5"); assert_eq(s2, "stream_5_1")
    assert_eq(l.tracks[s1].title, "http://r/a")
    ops.playlist_update(l, { id = p, tracks = { s2 } })
    assert_nil(l.tracks[s1]); assert_true(l.tracks[s2] ~= nil)
    assert_nil(l.playlists[TRASH])   -- radios never appear in Unused
  end)

  it("a music server's song stays in the library: alone, once, and deleted from Unused without touching a file (#61)", function()
    local l = lib_with()
    local known = ops.webdav_known(l)
    local url = "http://nas/dav/Music/a.mp3"
    local a = ops.add_webdav_track(l, nil, "a.mp3", url, 7, "Music", known)
    assert_eq(a, "stream_7"); assert_eq(l.tracks[a].album, "Music"); assert_true(l.tracks[a].webdav)
    assert_nil(ops.add_webdav_track(l, nil, "a.mp3", url, 8, "Music", known))   -- already in the library
    assert_nil(ops.add_webdav_track(l, nil, "x", "ftp://nas/a.mp3", 8, "Music", known))
    ops.rebuild_trash(l)
    assert_eq(l.playlists[TRASH].tracks, { a })   -- in no playlist: Unused lists it
    local p = ops.playlist_new(l, { title = "P" }, 1)
    assert_eq(ops.add_webdav_track(l, p, "a.mp3", url, 9, "Music", ops.webdav_known(l)), a)   -- the same track joins the playlist
    assert_nil(ops.add_webdav_track(l, p, "a.mp3", url, 9, "Music", ops.webdav_known(l)))     -- and not twice
    assert_eq(l.playlists[p].tracks, { a })
    ops.playlist_update(l, { id = p, tracks = {} })
    assert_true(l.tracks[a] ~= nil)   -- taken off its playlist, it stays (a radio is forgotten)
    assert_eq(l.playlists[TRASH].tracks, { a })
    ops.normalise(l); assert_true(l.tracks[a] ~= nil)   -- and a restart keeps it
    local ok, extra = ops.playlist_update(l, { id = TRASH, tracks = {} })
    assert_true(ok); assert_eq(extra.removed_files, {})   -- its address is not a file to remove
    assert_nil(l.tracks[a]); assert_nil(l.playlists[TRASH])
  end)
end)

describe("library.ops — tracks and tokens", function()
  it("track_delete removes the track everywhere and returns its file", function()
    local l = lib_with({ "t1" })
    local p = ops.playlist_new(l, { title = "P" }, 1)
    ops.playlist_add_track(l, p, "t1")
    assert_eq(ops.track_delete(l, "t1"), "/data/uploads/t1")
    assert_eq(l.playlists[p].tracks, {})
    local _, err = ops.track_add(l, "t1", { title = "x" }); assert_nil(err)
    local _, err2 = ops.track_add(l, "t1", { title = "x" }); assert_eq(err2.code, "conflict")
  end)

  it("learn / edit / forget tokens; unknown characters are learned too", function()
    local l = lib_with()
    assert_true(ops.learn(l, "04000000F00001", "Jooki.Fox"))
    assert_true(ops.learn(l, "04000000F00001", "Jooki.Fox"))
    assert_eq(l.tokens["04000000F00001"], { starId = "Jooki.Fox", seen = 2 })
    assert_false(ops.learn(l, "bad", "Jooki.Fox"))
    assert_true(ops.learn(l, "04000000F00002", "new.abc"))
    assert_true(ops.token_edit(l, "04000000F00001", "  Dark  ", nil))
    assert_eq(l.tokens["04000000F00001"].name, "Dark")
    assert_true(ops.token_edit(l, "04000000F00001", false, "lib:cat_face"))
    assert_nil(l.tokens["04000000F00001"].name); assert_eq(l.tokens["04000000F00001"].image, "lib:cat_face")
    assert_true(ops.token_edit(l, "04000000F00001", nil, "/artwork/tok_04000000F00001.png?v=812"))
    assert_eq(l.tokens["04000000F00001"].image, "/artwork/tok_04000000F00001.png?v=812")
    local _, err = ops.token_edit(l, "04000000F00001", 42)
    assert_eq(err.field, "name")
    -- a picture is a library name or our own photo, never any other address
    for _, bad in ipairs({ "pic.png", "https://evil.example/x.png", "lib:../x", "lib:Cat", "javascript:alert(1)", "/artwork/../oj-auth.json" }) do
      local ok, e = ops.token_edit(l, "04000000F00001", nil, bad)
      assert_nil(ok, bad); assert_eq(e.field, "image")
    end
    assert_eq(l.tokens["04000000F00001"].image, "/artwork/tok_04000000F00001.png?v=812")
    assert_true(ops.token_edit(l, "04000000F00001", nil, false)); assert_nil(l.tokens["04000000F00001"].image)
    assert_true(ops.token_forget(l, "04000000F00001"))
    local _, err2 = ops.token_forget(l, "04000000F00001"); assert_eq(err2.code, "not_found")
  end)

  it("a token starts its own playlist, else its character's (#65)", function()
    local l = lib_with({ "t1" }, { a = { title = "A", star = "Jooki.Whale", tracks = {} }, b = { title = "B", tracks = {} }, TRASH = { title = "Unused tracks", tracks = {} } })
    local one, two = "04000000A00001", "04000000A00002"
    ops.learn(l, one, "Jooki.Whale"); ops.learn(l, two, "Jooki.Whale")
    assert_true(ops.token_edit(l, two, nil, nil, "b"))
    assert_eq(ops.playlist_for(l, "Jooki.Whale", one), "a"); assert_eq(ops.playlist_for(l, "Jooki.Whale", two), "b")
    -- the character's link, its name and a restart leave it alone
    ops.link_star(l, "a", "Jooki.Whale"); ops.token_edit(l, two, "Blue"); ops.normalise(l)
    assert_eq(l.tokens[two].playlist, "b")
    assert_true(ops.token_edit(l, two, nil, nil, false))
    assert_eq(ops.playlist_for(l, "Jooki.Whale", two), "a")
    for id, code in pairs({ gone = "not_found", [TRASH] = "read_only" }) do
      local ok, err = ops.token_edit(l, two, nil, nil, id)
      assert_nil(ok); assert_eq(err.code, code); assert_eq(err.field, "playlist")
    end
  end)

  it("a deleted playlist gives its tokens back to their character", function()
    local l = lib_with({}, { a = { title = "A", star = "Jooki.Whale", tracks = {} }, b = { title = "B", tracks = {} } })
    ops.learn(l, "04000000A00001", "Jooki.Whale"); ops.token_edit(l, "04000000A00001", nil, nil, "b")
    ops.playlist_delete(l, "b")
    assert_nil(l.tokens["04000000A00001"].playlist)
    assert_eq(ops.playlist_for(l, "Jooki.Whale", "04000000A00001"), "a")
  end)

  it("a character of one token is linked as such; the token's own playlist only fills the gap", function()
    local uid = "04000000A00001"
    local l = lib_with({}, { a = { title = "A", tracks = {} }, b = { title = "B", tracks = {} } })
    ops.learn(l, uid, "Jooki.Whale"); ops.token_edit(l, uid, nil, nil, "b")
    ops.learn(l, uid, "tag." .. uid)   -- misread once, or written anew
    assert_eq(ops.playlist_for(l, "tag." .. uid, uid), "b")
    local _, err = ops.token_edit(l, uid, nil, nil, "a"); assert_eq(err.code, "invalid_argument")
    ops.link_star(l, "a", "tag." .. uid)
    assert_eq(ops.playlist_for(l, "tag." .. uid, uid), "a")
  end)

  it("forgetting a token keeps the character's playlist", function()
    local l = lib_with()
    ops.learn(l, "04000000F00001", "Jooki.Fox")
    local p = ops.playlist_new(l, { title = "P", star = "Jooki.Fox" }, 1)
    ops.token_forget(l, "04000000F00001")
    assert_eq(l.playlists[p].star, "Jooki.Fox")
  end)
end)

describe("library.ops — normalise (boot)", function()
  it("migrates per-token links, drops bad tokens, repairs track lists, rebuilds Unused", function()
    local l = lib_with({ "t1", "t2" }, {
      user_1 = { title = "Old", tagId = "04000000B00001", tracks = { "t1", "ghost" } },
      user_2 = { title = "Fox", star = "Jooki.Fox", tracks = {} },
      user_3 = { title = "FoxTag", tagId = "04000000F00001", tracks = {} },
      user_4 = { title = "Flat", star = "Jooki.Flat.Dragon", tracks = {} },
      TRASH = { title = "Unused tracks", star = "Jooki.Whale", tracks = { "zzz" } },
    }, { ["04000000B00001"] = { starId = "Jooki.Black.Dragon", seen = 1 }, ["04000000F00001"] = { starId = "Jooki.Fox", seen = 1 }, bad = { starId = "x" } })
    l.tracks.orphan = { title = "r", filename = "http://x", isUrl = true }
    local changed = ops.normalise(l)
    assert_eq(changed, { playlists = true, tracks = true, tokens = true })
    assert_eq(l.playlists.user_1.star, "Jooki.Black.Dragon"); assert_nil(l.playlists.user_1.tagId)
    assert_eq(l.playlists.user_1.tracks, { "t1" })
    assert_eq(l.playlists.user_2.star, "Jooki.Fox"); assert_nil(l.playlists.user_3.star); assert_nil(l.playlists.user_3.tagId)
    assert_eq(l.playlists.user_4.star, "Jooki.Flat")
    assert_nil(l.playlists[TRASH].star)
    assert_eq(l.playlists[TRASH].tracks, { "t2" })
    assert_nil(l.tokens.bad); assert_nil(l.tracks.orphan)
    assert_eq(ops.normalise(l), { playlists = false, tracks = false, tokens = false })
  end)

  it("flat and Thank-you tokens learned before become characters of their own; the shared link stays", function()
    local l = lib_with({}, { user_1 = { title = "Tous les jetons plats", star = "Jooki.Flat", tracks = {} } }, {
      ["04A1B2C3D49C41"] = { starId = "Jooki.Flat", seen = 4, name = "Chat" },
      ["0400000000AA01"] = { starId = "Jooki.ThankYou", seen = 1 },
      ["04000000F00001"] = { starId = "Jooki.Fox", seen = 1 } })
    assert_true(ops.normalise(l).tokens)
    assert_eq(l.tokens["04A1B2C3D49C41"], { starId = "flat.04A1B2C3D49C41", seen = 4, name = "Chat" })
    assert_eq(l.tokens["0400000000AA01"].starId, "thanks.0400000000AA01")
    assert_eq(l.tokens["04000000F00001"].starId, "Jooki.Fox")
    assert_eq(l.playlists.user_1.star, "Jooki.Flat")
    assert_false(ops.normalise(l).tokens)
  end)
end)

describe("library handlers", function()
  local api = require("api.v2")
  local dispatch = require("kernel.dispatch")
  local json = require("vendor.json")
  before_each(function()
    api.reset(); dispatch.reset({})
    library.install(api, dispatch)
  end)

  it("boot normalises and writes only what changed", function()
    local r = library.on_boot({ config = { data_dir = "/d" } }, { type = "boot", library = { playlists = { a = { title = "A", tagId = "04000000F00001" } }, tracks = {}, tokens = { ["04000000F00001"] = { starId = "Jooki.Fox" } } } })
    assert_eq(r.state.library.playlists.a.star, "Jooki.Fox")
    assert_eq(#r.commands, 1); assert_eq(r.commands[1].path, "/d/playlists.json")
  end)

  it("api commands mutate a copy, persist, and reply with typed errors", function()
    local doc = { config = { data_dir = "/d" }, library = { playlists = {}, tracks = { t1 = { title = "x", filename = "/d/uploads/t1" } }, tokens = {} } }
    local ev = api.translate(api.TOPIC_CMD, json.encode({ v = 2, id = "1", type = "playlist.new", payload = { title = "Soir" } }))
    ev.wall = 42
    local r = api.handle(doc, ev)
    assert_eq(r.state.library.playlists.user_42.title, "Soir")
    assert_true(doc.library.playlists.user_42 == nil, "the original document is not mutated")
    assert_eq(r.commands[1].kind, "files.write"); assert_eq(r.commands[#r.commands].payload.ok, true)
    doc.library = r.state.library
    ev = api.translate(api.TOPIC_CMD, json.encode({ v = 2, id = "2", type = "playlist.update", payload = { id = "TRASH", title = "no" } }))
    r = api.handle(doc, ev)
    assert_eq(r.commands[#r.commands].payload.error.code, "read_only")
    ev = api.translate(api.TOPIC_CMD, json.encode({ v = 2, id = "3", type = "playlist.update", payload = { id = "user_42", tracks = 5 } }))
    r = api.handle(doc, ev)
    assert_eq(r.commands[#r.commands].payload.error.field, "payload.tracks")
  end)
end)
