-- services.library: playlists, tracks, tokens — the family's library.
-- Two halves:
--   library.ops   pure functions on a library table { playlists, tracks, tokens }
--                 (mutate the table they are given; the handlers copy first)
--   handlers      boot + api commands, returning state changes and file writes
-- Data shapes are those of 1.x (docs/22 §4) so that 1.x and 2.0 share files.
--   playlists[id] = { title, tracks = {trackId...}, pos? (place on the home page, #64), star?, also? (more characters that start it, #65), audiobook?, resume?, shuffle_mode?, random_start?, repeat_mode?, volume?, image?, plType?, spotify?, deezer? }
--   (shuffle_mode / random_start / repeat_mode: the playlist's own; absent = the Settings')
--   lights?: { fx = "colour" | "breathe" | "rainbow" | "tree", colour? = "#rrggbb" }, its own lights while it
--   plays (#54, services.device.lights); absent = the Jooki's usual ones
--   tracks[id]    = { filename, userFilename?, title, album, artist, duration, size, hasImage, isUrl? }
--   tokens[uid]   = { starId, seen, name?, image?, playlist? (its own, instead of its character's: #65) }
local util = require("services.util")
local library = {}
local ops = {}
library.ops = ops

local TRASH, SYSTEM = "TRASH", "system"
local TRASH_TITLE = "Unused tracks"
library.TRASH = TRASH
-- Codes shared by many different-looking tokens: each physical token is its own character,
-- "<prefix><uid>" (docs/23 §4). services.tokens names them; tokens learned before are renamed here.
local PER_TOKEN = { ["Jooki.Flat"] = "flat.", ["Jooki.ThankYou"] = "thanks." }
library.PER_TOKEN = PER_TOKEN

-- ------------------------------------------------------------------ helpers
local function trim(s) return (tostring(s):gsub("^%s+", ""):gsub("%s+$", "")) end
local function is_uid(s) return type(s) == "string" and #s == 14 and s:match("^%x+$") ~= nil end
local function is_star(s) return type(s) == "string" and s ~= "" and #s <= 64 end
local function is_jplay(p) return p and p.plType == "JPLAY" end
local function is_url(u) return type(u) == "string" and u:match("^https?://[%w%[]") ~= nil end

local deep_copy = util.copy

local function used_track_ids(lib)
  local used = {}
  for id, p in pairs(lib.playlists) do
    if id ~= TRASH then for _, t in ipairs(p.tracks or {}) do used[t] = true end end
  end
  return used
end

-- ------------------------------------------------------------------ queries
function ops.unused(lib)
  local used = used_track_ids(lib)
  local out = {}
  for id, t in pairs(lib.tracks) do
    if not used[id] and (not t.isUrl or t.webdav) then out[#out + 1] = id end   -- a music server's song stays, like a file
  end
  table.sort(out, function(a, b)
    local x, y = string.lower(tostring(lib.tracks[a].title or "")), string.lower(tostring(lib.tracks[b].title or ""))
    if x == y then return a < b end
    return x < y
  end)
  return out
end

-- "flat.<uid>", "thanks.<uid>", "tag.<uid>": a character of one token only
local function is_own_star(star, uid) return type(star) == "string" and star:sub(-#uid - 1) == "." .. uid end

-- The characters that start a playlist: `star`, and those it is shared with (`also`: a list, absent when empty; #65).
local function starts(p, star)
  if p.star == star then return true end
  for _, s in ipairs(p.also or {}) do if s == star then return true end end
  return false
end
-- One of them starts it no more; the next one takes the first place.
local function drop_star(p, star)
  local rest = {}
  for _, s in ipairs(p.also or {}) do if s ~= star then rest[#rest + 1] = s end end
  if p.star == star then p.star = table.remove(rest, 1) end
  p.also = #rest > 0 and rest or nil
end

--- The playlist a token starts: its own (#65), else its character's (legacy per-token links are honoured too).
--- A token that is a character of its own is linked by that character, so there the link comes first.
function ops.playlist_for(lib, star, uid)
  if uid then
    for id, p in pairs(lib.playlists) do if p.tagId == uid then return id end end
  end
  local linked
  if star then
    for id, p in pairs(lib.playlists) do if not p.tagId and starts(p, star) then linked = id break end end
  end
  local tok = uid and lib.tokens[uid]
  local own = tok and tok.playlist
  if own and lib.playlists[own] and not (linked and is_own_star(star, uid)) then return own end
  return linked
end


-- ------------------------------------------------------------------ maintenance
function ops.rebuild_trash(lib)
  local unused = ops.unused(lib)
  local trash = lib.playlists[TRASH]
  if #unused == 0 then
    if trash then lib.playlists[TRASH] = nil return true end
    return false
  end
  if not trash then
    lib.playlists[TRASH] = { title = TRASH_TITLE, tracks = unused }
    return true
  end
  local same = #trash.tracks == #unused
  if same then for i, t in ipairs(unused) do if trash.tracks[i] ~= t then same = false break end end end
  if same then return false end
  trash.tracks = unused
  return true
end

function ops.drop_orphan_streams(lib)
  local used = {}
  for _, p in pairs(lib.playlists) do for _, t in ipairs(p.tracks or {}) do used[t] = true end end
  local changed = false
  for id, t in pairs(lib.tracks) do
    if t.isUrl and not t.webdav and not used[id] then lib.tracks[id] = nil changed = true end
  end
  return changed
end

--- Everything 1.x's loader did at boot, plus the 1.3 migrations. Returns { playlists=bool, tracks=bool, tokens=bool }.
function ops.normalise(lib)
  local changed = { playlists = false, tracks = false, tokens = false }
  for uid, tok in pairs(lib.tokens) do
    if not is_uid(uid) then lib.tokens[uid] = nil changed.tokens = true
    elseif type(tok) == "table" and PER_TOKEN[tok.starId] then tok.starId = PER_TOKEN[tok.starId] .. uid changed.tokens = true end
  end
  for id, p in pairs(lib.playlists) do
    p.tracks = p.tracks or {}
    if p.star == "Jooki.Flat.Dragon" then p.star = "Jooki.Flat" changed.playlists = true end
    if p.tagId and not is_jplay(p) then
      local tok = lib.tokens[p.tagId]
      local star = tok and tok.starId
      local taken = false
      if star then for oid, q in pairs(lib.playlists) do if oid ~= id and starts(q, star) then taken = true end end end
      if star and not taken then p.star = star end
      p.tagId = nil
      changed.playlists = true
    end
    if p.also and (type(p.also) ~= "table" or not p.star or #p.also == 0) then p.also = nil changed.playlists = true end
    if id == TRASH and (p.star or p.tagId or p.audiobook) then p.star, p.also, p.tagId, p.audiobook = nil, nil, nil, nil changed.playlists = true end
    -- a track list that names unknown tracks is repaired
    local kept = {}
    for _, t in ipairs(p.tracks) do if lib.tracks[t] then kept[#kept + 1] = t end end
    if #kept ~= #p.tracks then p.tracks = kept changed.playlists = true end
  end
  -- one playlist per character, also after an older core, which knows nothing of `also`, moved one of them
  local seen, ids = {}, {}
  for id, p in pairs(lib.playlists) do if p.star then seen[p.star] = true end if p.also then ids[#ids + 1] = id end end
  table.sort(ids)
  for _, id in ipairs(ids) do
    local p, keep = lib.playlists[id], {}
    for _, s in ipairs(p.also) do if not seen[s] then seen[s] = true keep[#keep + 1] = s end end
    if #keep ~= #p.also then p.also = #keep > 0 and keep or nil changed.playlists = true end
  end
  if ops.drop_orphan_streams(lib) then changed.tracks = true end
  if ops.rebuild_trash(lib) then changed.playlists = true end
  return changed
end

-- ------------------------------------------------------------------ playlists
local function unique_id(lib, prefix, now)
  local base = prefix .. tostring(math.floor(now))
  local id, k = base, 0
  while lib.playlists[id] or lib.tracks[id] do k = k + 1 id = base .. "_" .. k end
  return id
end

local function clean_title(t, max)
  if type(t) ~= "string" then return nil end
  t = trim(t)
  if t == "" then return nil end
  return t:sub(1, max or 100)
end

--- Link a character to a playlist: one playlist per character, always. A token can have its own (ops.token_edit).
--- The playlist's other characters lose it, unless `share` (#65).
function ops.link_star(lib, id, star, share)
  local p = lib.playlists[id]
  if not p then return nil, { code = "not_found", field = "id", message = "unknown playlist" } end
  if is_jplay(p) or id == TRASH then return nil, { code = "read_only", field = "id", message = "this playlist cannot be linked" } end
  if not is_star(star) then return nil, { code = "invalid_argument", field = "star", message = "invalid character" } end
  for oid, q in pairs(lib.playlists) do
    if oid ~= id then
      if q.tagId and lib.tokens[q.tagId] and lib.tokens[q.tagId].starId == star then q.star, q.also, q.tagId = nil, nil, nil end
      drop_star(q, star)
    end
  end
  p.tagId = nil
  if not share or not p.star then p.star, p.also = star, nil
  elseif not starts(p, star) then
    p.also = p.also or {}
    p.also[#p.also + 1] = star
  end
  return true
end

function ops.unlink(lib, id)
  local p = lib.playlists[id]
  if not p then return nil, { code = "not_found", field = "id", message = "unknown playlist" } end
  p.star, p.also, p.tagId = nil, nil, nil
  return true
end

function ops.playlist_new(lib, args, now)
  args = args or {}
  local id = unique_id(lib, "user_", now)
  lib.playlists[id] = { title = clean_title(args.title) or "Untitled Playlist", tracks = {}, audiobook = args.audiobook == true or nil }
  if args.star ~= nil then
    local ok, err = ops.link_star(lib, id, args.star)
    if not ok then lib.playlists[id] = nil return nil, err end
  end
  return id
end

function ops.playlist_delete(lib, id)
  if id == TRASH or id == SYSTEM then return nil, { code = "read_only", field = "id", message = "this playlist cannot be deleted" } end
  local p = lib.playlists[id]
  if not p then return nil, { code = "not_found", field = "id", message = "unknown playlist" } end
  if is_jplay(p) then return nil, { code = "read_only", field = "id", message = "Jooki Play playlist" } end
  lib.playlists[id] = nil
  for _, tok in pairs(lib.tokens) do if tok.playlist == id then tok.playlist = nil end end   -- back to their character's
  ops.drop_orphan_streams(lib)
  ops.rebuild_trash(lib)
  return true
end

function ops.playlist_add_track(lib, id, track_id)
  if id == TRASH then return nil, { code = "read_only", field = "id", message = "this playlist cannot be changed" } end
  local p = lib.playlists[id]
  if not p then return nil, { code = "not_found", field = "id", message = "unknown playlist" } end
  if not lib.tracks[track_id] then return nil, { code = "not_found", field = "trackId", message = "unknown track" } end
  if is_jplay(p) then return nil, { code = "read_only", field = "id", message = "this playlist cannot be changed" } end
  table.insert(p.tracks, track_id)
  ops.rebuild_trash(lib)
  return true
end

function ops.playlist_add_stream(lib, id, title, url, now)
  if id == TRASH then return nil, { code = "read_only", field = "id", message = "this playlist cannot be changed" } end
  local p = lib.playlists[id]
  if not p then return nil, { code = "not_found", field = "id", message = "unknown playlist" } end
  if is_jplay(p) then return nil, { code = "read_only", field = "id", message = "this playlist cannot be changed" } end
  if not is_url(url) then return nil, { code = "invalid_argument", field = "url", message = "invalid stream url" } end
  local tid = unique_id(lib, "stream_", now)
  lib.tracks[tid] = { title = (clean_title(title, 200) or url), filename = url, isUrl = true }
  table.insert(p.tracks, tid)
  return tid
end

-- A song on a WebDAV / Nextcloud music server (#61, services.webdav): a stream track the Jooki pulls
-- itself WITH the account's login, so it is marked `webdav` -> services.playback fetches it through
-- the relay (adapters.shell relay_start with the curl config file), never straight like a web radio.
--
-- Such a song stays in the library like a file, also when no playlist uses it: it can be put there
-- alone (`id` nil; the Library tab then offers it to every playlist) and is only deleted from
-- "Unused". One address is one track: `known` (ops.webdav_known) finds the one already there.
-- `album` is its folder's name, which the page sorts and searches by.
-- Returns the track id when something was added (to the playlist, or to the library), else nil.
function ops.webdav_known(lib)
  local known = {}
  for tid, t in pairs(lib.tracks) do if t.webdav and t.filename then known[t.filename] = tid end end
  return known
end

function ops.add_webdav_track(lib, id, title, url, now, album, known)
  local p
  if id ~= nil then
    p = lib.playlists[id]
    if not p or id == TRASH or is_jplay(p) then return nil end
  end
  if not is_url(url) then return nil end
  local tid = known and known[url]
  if tid and not lib.tracks[tid] then tid = nil end
  local new = tid == nil
  if new then
    tid = unique_id(lib, "stream_", now)
    lib.tracks[tid] = { title = (clean_title(title, 200) or url), filename = url, isUrl = true, webdav = true,
                        album = album and clean_title(album, 200) or nil }
    if known then known[url] = tid end
  end
  if p then
    for _, x in ipairs(p.tracks) do if x == tid then return nil end end   -- already in this playlist
    table.insert(p.tracks, tid)
  elseif not new then
    return nil                                                            -- already in the library
  end
  return tid
end

--- Update title / character / audiobook / resume / playback modes / track order. Returns true, { removed_files = {...} }.
--- The order the parents gave their playlists on the home page (#64): `pos` 1, 2, 3 along `ids`.
--- A playlist not named loses its place and is listed after the others, by title; an empty list
--- goes back to the title order for all. Unknown ids (deleted on another phone meanwhile) are skipped.
function ops.playlist_order(lib, ids)
  if type(ids) ~= "table" then return nil, { code = "invalid_argument", field = "ids", message = "expected a list of playlist ids" } end
  local pos, n = {}, 0
  for _, id in ipairs(ids) do
    if type(id) == "string" and id ~= TRASH and lib.playlists[id] and not pos[id] then n = n + 1 pos[id] = n end
  end
  for id, p in pairs(lib.playlists) do p.pos = pos[id] end
  return true
end

local VOLUME_STEP_MAX = 30   -- a playlist's own volume (#59): at most 30 steps (12 dB) either way
ops.VOLUME_STEP_MAX = VOLUME_STEP_MAX
function ops.playlist_update(lib, args)
  local id = args.id
  if id == TRASH and (args.title ~= nil or args.star ~= nil or args.audiobook ~= nil) then
    return nil, { code = "read_only", field = "id", message = "TRASH_READONLY" }
  end
  local p = lib.playlists[id]
  if not p and id == TRASH then p = { title = TRASH_TITLE, tracks = {} } end   -- "Unused" may be empty right now
  if not p then return nil, { code = "not_found", field = "id", message = "unknown playlist" } end
  if is_jplay(p) then return nil, { code = "read_only", field = "id", message = "Jooki Play playlist" } end
  local removed_files = {}
  if args.title ~= nil then
    local t = clean_title(args.title)
    if not t then return nil, { code = "invalid_argument", field = "title", message = "empty title" } end
    p.title = t
  end
  if args.star == false or args.star == "" then
    ops.unlink(lib, id)
  elseif args.star ~= nil then
    -- `also`: the other characters it is shared with; all are checked before anything changes
    local also = args.also or {}
    if type(also) ~= "table" or #also > 100 then return nil, { code = "invalid_argument", field = "also", message = "invalid characters" } end
    for _, s in ipairs(also) do if not is_star(s) then return nil, { code = "invalid_argument", field = "also", message = "invalid character" } end end
    local ok, err = ops.link_star(lib, id, args.star)
    if not ok then return nil, err end
    for _, s in ipairs(also) do ops.link_star(lib, id, s, true) end
  end
  if type(args.audiobook) == "boolean" then p.audiobook = args.audiobook or nil end
  -- a Spotify or Deezer playlist put back on continues where it paused (services.playback)
  if type(args.resume) == "boolean" then p.resume = args.resume or nil end
  -- its own shuffle / repeat (#22); "settings" goes back to the Settings' ones
  if args.shuffle_mode == "settings" then p.shuffle_mode = nil
  elseif type(args.shuffle_mode) == "boolean" then p.shuffle_mode = args.shuffle_mode
  elseif args.shuffle_mode ~= nil then return nil, { code = "invalid_argument", field = "shuffle_mode", message = "invalid shuffle_mode" } end
  if args.random_start == "settings" then p.random_start = nil
  elseif type(args.random_start) == "boolean" then p.random_start = args.random_start
  elseif args.random_start ~= nil then return nil, { code = "invalid_argument", field = "random_start", message = "invalid random_start" } end
  if args.repeat_mode == "settings" then p.repeat_mode = nil
  elseif args.repeat_mode == 0 or args.repeat_mode == 1 or args.repeat_mode == 2 then p.repeat_mode = args.repeat_mode
  elseif args.repeat_mode ~= nil then return nil, { code = "invalid_argument", field = "repeat_mode", message = "invalid repeat_mode" } end
  -- louder or quieter than the others while it plays (#59): steps of the volume scale, 0 = as usual
  if args.volume ~= nil then
    local v = args.volume
    if type(v) ~= "number" or v % 1 ~= 0 or v < -VOLUME_STEP_MAX or v > VOLUME_STEP_MAX then
      return nil, { code = "invalid_argument", field = "volume", message = "expected an integer from -" .. VOLUME_STEP_MAX .. " to " .. VOLUME_STEP_MAX }
    end
    p.volume = v ~= 0 and v or nil
  end
  -- its own lights while it plays (#54); false (or "") gives it the usual ones back
  if args.lights == false or args.lights == "" then p.lights = nil
  elseif args.lights ~= nil then
    local l = ops.valid_lights(args.lights)
    if not l then return nil, { code = "invalid_argument", field = "lights", message = "invalid lights" } end
    p.lights = l
  end
  if args.tracks ~= nil then
    if id == TRASH then
      -- the page removed tracks from "Unused": delete only files that are really unused
      local keep = {}
      for _, t in ipairs(args.tracks) do keep[t] = true end
      for _, t in ipairs(ops.unused(lib)) do
        if not keep[t] then
          local tr = lib.tracks[t]
          lib.tracks[t] = nil
          if tr.filename and not tr.isUrl then removed_files[#removed_files + 1] = tr.filename end   -- a server's song has no file here
        end
      end
    else
      local valid = {}
      for _, t in ipairs(args.tracks) do if type(t) == "string" and lib.tracks[t] then valid[#valid + 1] = t end end
      p.tracks = valid
      ops.drop_orphan_streams(lib)
    end
    ops.rebuild_trash(lib)
  end
  return true, { removed_files = removed_files }
end

-- ------------------------------------------------------------------ tracks
function ops.track_add(lib, id, meta)
  if lib.tracks[id] then return nil, { code = "conflict", field = "id", message = "track exists" } end
  lib.tracks[id] = meta
  ops.rebuild_trash(lib)
  return true
end

--- Remove a track from every playlist and the library; returns its filename.
function ops.track_delete(lib, id)
  local t = lib.tracks[id]
  if not t then return nil, { code = "not_found", field = "id", message = "unknown track" } end
  for _, p in pairs(lib.playlists) do
    local kept = {}
    for _, x in ipairs(p.tracks or {}) do if x ~= id then kept[#kept + 1] = x end end
    p.tracks = kept
  end
  lib.tracks[id] = nil
  ops.rebuild_trash(lib)
  return t.filename
end

-- ------------------------------------------------------------------ tokens
--- A physical token was seen with a character code: learn or update it. Returns true when tokens changed.
function ops.learn(lib, uid, star)
  if not is_uid(uid) then return false end
  local tok = lib.tokens[uid]
  if not tok then tok = { seen = 0 } lib.tokens[uid] = tok end
  tok.seen = (tok.seen or 0) + 1
  if star and tok.starId ~= star then tok.starId = star end
  return true
end

--- A sticker learned as a foreign tag ("tag.<uid>") and written since as a genuine Jooki token of its
--- own ("flat.<uid>", tokens.html): its playlist follows it (its name and picture are kept by uid).
--- Returns true when a playlist moved.
function ops.retag(lib, uid, star)
  local tok = lib.tokens[uid]
  local old = tok and tok.starId
  if old ~= "tag." .. tostring(uid) or type(star) ~= "string" or star == old or star:sub(-#uid) ~= uid then return false end
  local moved = false
  for _, p in pairs(lib.playlists) do
    if p.star == old then p.star = star moved = true end
    for i, s in ipairs(p.also or {}) do if s == old then p.also[i] = star moved = true end end
  end
  return moved
end

--- Name, picture and own playlist of one token; false takes each away. Without a playlist of its own a
--- token starts its character's (#65). Several tokens can have the same one.
function ops.token_edit(lib, uid, name, image, playlist)
  local tok = lib.tokens[uid]
  if not tok then return nil, { code = "not_found", field = "tagId", message = "unknown token" } end
  if name ~= nil then
    if name ~= false and type(name) ~= "string" then return nil, { code = "invalid_argument", field = "name", message = "invalid name" } end
    local n = name ~= false and clean_title(name, 60) or nil
    tok.name = n
  end
  if image ~= nil then
    if image == false or image == "" then tok.image = nil
    elseif ops.valid_image(image) then tok.image = image
    else return nil, { code = "invalid_argument", field = "image", message = "invalid image" } end
  end
  if playlist == false or playlist == "" then tok.playlist = nil
  elseif playlist ~= nil then
    local p = type(playlist) == "string" and lib.playlists[playlist]
    if not p then return nil, { code = "not_found", field = "playlist", message = "unknown playlist" } end
    if is_jplay(p) or playlist == TRASH then return nil, { code = "read_only", field = "playlist", message = "this playlist cannot be linked" } end
    if is_own_star(tok.starId, uid) then return nil, { code = "invalid_argument", field = "playlist", message = "this token is a character of its own: link the playlist to it" } end
    tok.playlist = playlist
  end
  return true
end

--- A token's picture is one of two things, never any other address (the page shows it as is):
---   "lib:<id>"                        a picture of the page's own library (webui/tokimg/<id>.webp)
---   "/artwork/tok_<uid>.png?v=<n>"    a photo made on the page (services.tokens.on_image_moved)
function ops.valid_image(s)
  if type(s) ~= "string" or #s > 80 then return false end
  return s:match("^lib:[a-z0-9_]+$") ~= nil or s:match("^/artwork/tok_%x+%.png%?v=%d+$") ~= nil
end

--- A playlist's lights (#54), cleaned, or nil: a colour effect needs its "#rrggbb", the others none.
local FX = { colour = true, breathe = true, rainbow = true, tree = true }
function ops.valid_lights(l)
  if type(l) ~= "table" or not FX[l.fx] then return nil end
  local c = type(l.colour) == "string" and l.colour:match("^#%x%x%x%x%x%x$") and l.colour:lower() or nil
  if (l.fx == "colour" or l.fx == "breathe") and not c then return nil end
  return { fx = l.fx, colour = c }
end

function ops.token_forget(lib, uid)
  if not lib.tokens[uid] then return nil, { code = "not_found", field = "tagId", message = "unknown token" } end
  lib.tokens[uid] = nil
  return true
end

-- ------------------------------------------------------------------ handlers
local function paths(doc)
  local dir = util.data_dir(doc)
  return { playlists = dir .. "/playlists.json", tracks = dir .. "/tracks.json", tokens = dir .. "/tokens.json" }
end

local function writes(doc, lib, which)
  local p = paths(doc)
  local cmds = {}
  for _, name in ipairs({ "playlists", "tracks", "tokens" }) do
    if which == true or which[name] then
      cmds[#cmds + 1] = { kind = "files.write", path = p[name], doc = lib[name], version = 1 }
    end
  end
  return cmds
end

--- boot: event { type = "boot", library = { playlists, tracks, tokens } } from main (files already read).
function library.on_boot(doc, ev)
  local lib = deep_copy(ev.library or {})
  lib.playlists, lib.tracks, lib.tokens = lib.playlists or {}, lib.tracks or {}, lib.tokens or {}
  local changed = ops.normalise(lib)
  return { state = { library = lib }, commands = writes(doc, lib, changed) }
end

--- Run a mutating op on a copy of the library and return the handler result.
local function mutate(doc, which, fn)
  local lib = deep_copy(doc.library or { playlists = {}, tracks = {}, tokens = {} })
  local ok, extra = fn(lib)
  if not ok then return nil, extra end
  local cmds = writes(doc, lib, which)
  for _, f in ipairs((extra and extra.removed_files) or {}) do cmds[#cmds + 1] = { kind = "files.remove", path = f } end
  return { state = { library = lib }, commands = cmds }, nil, ok
end
library.mutate = mutate

local S = {}   -- schemas
S.id = { type = "string", minLength = 1, maxLength = 80 }
S.playlist_new = { type = "object", properties = { title = { type = "string", maxLength = 200 }, audiobook = { type = "boolean" }, star = { type = "string", maxLength = 64 } }, additionalProperties = false }
S.playlist_id = { type = "object", required = { "id" }, properties = { id = S.id }, additionalProperties = false }
S.playlist_update = { type = "object", required = { "id" }, additionalProperties = false,
  properties = { id = S.id, title = { type = "string", maxLength = 200 }, star = { type = { "string", "boolean" } }, also = { type = "array", items = { type = "string", maxLength = 64 }, maxItems = 100 }, audiobook = { type = "boolean" }, resume = { type = "boolean" },
                 shuffle_mode = { type = { "boolean", "string" } }, random_start = { type = { "boolean", "string" }, enum = { true, false, "settings" } }, repeat_mode = { type = { "integer", "string" } }, volume = { type = "integer", minimum = -VOLUME_STEP_MAX, maximum = VOLUME_STEP_MAX },
                 tracks = { type = "array", items = { type = "string" }, maxItems = 2000 },
                 lights = { type = { "object", "boolean" }, additionalProperties = false,
                            properties = { fx = { type = "string", enum = { "colour", "breathe", "rainbow", "tree" } }, colour = { type = "string", pattern = "^#%x%x%x%x%x%x$" } } } } }
S.add_track = { type = "object", required = { "id", "trackId" }, properties = { id = S.id, trackId = S.id }, additionalProperties = false }
S.add_stream = { type = "object", required = { "id", "url" }, properties = { id = S.id, url = { type = "string", maxLength = 500 }, title = { type = "string", maxLength = 200 } }, additionalProperties = false }
S.token_edit = { type = "object", required = { "tagId" }, properties = { tagId = { type = "string", pattern = "^%x+$", minLength = 14, maxLength = 14 }, name = { type = { "string", "boolean" }, maxLength = 100 }, image = { type = { "string", "boolean" } }, playlist = { type = { "string", "boolean" }, maxLength = 80 } }, additionalProperties = false }
S.token_id = { type = "object", required = { "tagId" }, properties = { tagId = { type = "string", minLength = 14, maxLength = 14 } }, additionalProperties = false }
library.schemas = S

--- Register the api commands and the boot handler.
function library.install(api, dispatch)
  dispatch.on("boot", "library", library.on_boot)
  -- a playlist created by another service (Spotify preset)
  dispatch.on("library.add_playlist", "library", function(doc, ev)
    return mutate(doc, { playlists = true }, function(lib)
      local id, err = ops.playlist_new(lib, { title = ev.title, star = ev.star }, ev.wall or ev.now or 0)
      if not id then return nil, err end
      lib.playlists[id].image, lib.playlists[id].spotify, lib.playlists[id].deezer = ev.image, ev.spotify, ev.deezer
      return id
    end)
  end)
  api.command("playlist.new", S.playlist_new, function(doc, p, ev)
    return mutate(doc, { playlists = true }, function(lib) return ops.playlist_new(lib, p, ev.wall or ev.now or 0) end)
  end)
  api.command("playlist.delete", S.playlist_id, function(doc, p)
    return mutate(doc, { playlists = true, tracks = true, tokens = true }, function(lib) return ops.playlist_delete(lib, p.id) end)
  end)
  api.command("playlist.update", S.playlist_update, function(doc, p)
    local r, e, ok = mutate(doc, { playlists = true, tracks = true }, function(lib) return ops.playlist_update(lib, p) end)
    if r and p.lights ~= nil then r.commands[#r.commands + 1] = util.emit("lights.refresh", {}) end   -- #54
    if r and p.volume ~= nil then r.commands[#r.commands + 1] = util.emit("volume.apply", {}) end   -- #59
    return r, e, ok
  end)
  api.command("playlist.add_track", S.add_track, function(doc, p)
    return mutate(doc, { playlists = true }, function(lib) return ops.playlist_add_track(lib, p.id, p.trackId) end)
  end)
  api.command("playlist.add_stream", S.add_stream, function(doc, p, ev)
    return mutate(doc, { playlists = true, tracks = true }, function(lib) return ops.playlist_add_stream(lib, p.id, p.title, p.url, ev.wall or ev.now or 0) end)
  end)
  api.command("token.edit", S.token_edit, function(doc, p)
    return mutate(doc, { tokens = true }, function(lib) return ops.token_edit(lib, p.tagId, p.name, p.image, p.playlist) end)
  end)
  api.command("token.forget", S.token_id, function(doc, p)
    return mutate(doc, { tokens = true }, function(lib) return ops.token_forget(lib, p.tagId) end)
  end)
end

return library
