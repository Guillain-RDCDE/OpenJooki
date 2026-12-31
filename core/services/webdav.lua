-- services.webdav: a WebDAV / Nextcloud music server the Jooki reads by itself (#61).
-- The parents connect their server once (address + login); the Jooki lists its folders (PROPFIND,
-- adapters.shell webdav_list) and a whole folder can be added to a playlist. Each song is then a
-- stream track the Jooki pulls itself, with the login, through the relay (services.playback,
-- adapters.shell relay_start with a curl config file). Off until an account is set.
--
-- The login's password NEVER lives in the document or the state: it is written once to a curl config
-- file on /data (files.write_text + webdav_cred_finalize, mode 600), and curl reads it with -K.
-- Owns state.webdav = { url, user, connected, browse = { url, pending?, error?, folders, files } }
-- After an add, browse also says { added, library?, playlistId?, add_error? }.
-- (browse is in memory only; only { url, user, connected } is persisted next to audiocfg).
local util = require("services.util")
local upnp = require("services.upnp")   -- its XML unescape and the player's readable-MIME list
local library = require("services.library")
local webdav = {}

local POLL_TRIES = 30   -- the listing's background curl has this many one-second polls to finish

-- ------------------------------------------------------------------ paths and small checks
local function cred_path(doc) return (doc.config or {}).webdav_cred_file or "/data/openjooki/webdav.conf" end
webdav.cred_path = cred_path
local function account_path(doc) return util.data_dir(doc) .. "/webdav.json" end
webdav.account_path = account_path
local function list_out(doc, seq) return ((doc.config or {}).scratch_dir or "/run/openjooki") .. "/webdav-list." .. tostring(seq) .. ".xml" end

-- an http(s) address, sanitized (same rule as adapters.shell.is_webdav_url, kept pure here)
local function is_url(s) return type(s) == "string" and #s <= 2048 and s:match("^https?://[%w%[]") ~= nil and not s:find("[%c%s'\"\\`]") end
webdav.is_url = is_url
-- the scheme://host of an address (nothing after the first "/" of the path)
local function origin_of(u) return type(u) == "string" and u:match("^(https?://[^/]+)") or nil end
webdav.origin_of = origin_of

-- what the player can read (the image's GStreamer plugins: mpg123, flac, ogg/vorbis, wav; no AAC/MP4),
-- by content type or, for servers that give none, by file extension
local PLAYABLE_MIME = {}
for _, m in ipairs({ "audio/mpeg", "audio/mp3", "audio/x-mpeg", "audio/flac", "audio/x-flac",
                     "audio/ogg", "audio/x-ogg", "application/ogg", "audio/vorbis", "audio/wav", "audio/x-wav", "audio/wave" }) do
  PLAYABLE_MIME[m] = true
end
local PLAYABLE_EXT = { mp3 = true, flac = true, wav = true, ogg = true, oga = true }
local function is_playable(ctype, name)
  if type(ctype) == "string" then
    local base = ctype:gsub(";.*", ""):gsub("%s", ""):lower()
    if PLAYABLE_MIME[base] then return true end
  end
  local ext = type(name) == "string" and name:match("%.([%w]+)$")
  return ext ~= nil and PLAYABLE_EXT[ext:lower()] == true
end
webdav.is_playable = is_playable

-- ------------------------------------------------------------------ the public view (no password)
local function view(doc)
  local w = doc.webdav or {}
  local b = w.browse
  local browse
  if b then
    browse = { url = b.url, pending = b.pending or nil, error = b.error,
               folders = b.folders or {}, files = b.files or {},
               added = b.added, library = b.library, add_error = b.add_error }
  end
  return { url = w.url, user = w.user, connected = w.connected == true, browse = browse }
end
webdav.view = view

-- the account as persisted (only these three keys ever reach the card)
local function account_doc(w) return { url = w.url, user = w.user, connected = w.connected == true } end

-- ------------------------------------------------------------------ the curl config file (-K)
-- curl reads `user = "name:password"`; a quote or backslash in the password is escaped for that parser.
local function cred_text(user, password)
  local v = tostring(user) .. ":" .. tostring(password)
  v = v:gsub("\\", "\\\\"):gsub('"', '\\"')
  return 'user = "' .. v .. '"\n'
end
webdav.cred_text = cred_text

-- ------------------------------------------------------------------ PROPFIND answer -> folders/files
-- A tolerant parser: one entry per <response>, namespace-agnostic. The collection being listed comes
-- back too (depth 1) and is dropped. href stays percent-encoded for the fetch URL; the name is decoded.
local function tag(block, name) return block:match("<%w*:?" .. name .. "%f[^%w]%s*>(.-)</%w*:?" .. name .. ">") end
local function decode_path(s)
  s = tostring(s or ""):gsub("%%(%x%x)", function(h) return string.char(tonumber(h, 16)) end)
  return (upnp.unescape(s))
end
local function last_segment(href)
  local p = href:gsub("/+$", "")
  return decode_path(p:match("([^/]*)$") or "")
end

function webdav.parse(xml, listed_url)
  if type(xml) ~= "string" or xml:find("<oj%-error/>") then return nil end
  local origin = origin_of(listed_url) or ""
  local listed_path = (listed_url:match("^https?://[^/]+(/.*)$") or "/"):gsub("/+$", "")
  local folders, files = {}, {}
  for block in xml:gmatch("<%w*:?response%f[^%w].-</%w*:?response>") do
    local href = tag(block, "href")
    if href then
      href = href:gsub("%s", "")
      local is_dir = block:find("<%w*:?collection%f[^%w]") ~= nil
      -- the entry's absolute, still-encoded URL
      local url
      if href:match("^https?://") then url = href
      elseif href:sub(1, 1) == "/" then url = origin .. href
      else url = (listed_url:gsub("/+$", "")) .. "/" .. href end
      local this_path = (url:match("^https?://[^/]+(/.*)$") or "/"):gsub("/+$", "")
      if this_path ~= listed_path and this_path ~= "" then   -- skip the folder itself
        local name = last_segment(href)
        if is_dir then
          folders[#folders + 1] = { name = name, url = url:gsub("/+$", "") .. "/" }
        else
          local ctype = tag(block, "getcontenttype")
          if is_playable(ctype, name) then
            files[#files + 1] = { name = name, url = url, size = tonumber(tag(block, "getcontentlength") or ""), type = ctype }
          end
        end
      end
    end
  end
  table.sort(folders, function(a, b) return a.name:lower() < b.name:lower() end)
  table.sort(files, function(a, b) return a.name:lower() < b.name:lower() end)
  return { folders = folders, files = files }
end

-- ------------------------------------------------------------------ connect / disconnect
function webdav.on_connect(doc, p)
  p = p or {}
  if not is_url(p.url) then return nil, { code = "invalid_argument", field = "url", message = "invalid server address" } end
  if type(p.user) ~= "string" or p.user == "" or #p.user > 256 then return nil, { code = "invalid_argument", field = "user", message = "invalid user" } end
  if type(p.password) ~= "string" or p.password == "" or #p.password > 256 then return nil, { code = "invalid_argument", field = "password", message = "invalid password" } end
  local url = p.url:gsub("/+$", "") .. "/"   -- a collection ends with a slash
  -- `connected` means "an account is configured" (kept across reboots, like Spotify's saved account);
  -- a wrong address or login does not clear it, it shows as browse.error until the parents fix it.
  local w = { url = url, user = p.user, connected = true }
  local cmds = {
    { kind = "files.write_text", path = cred_path(doc), text = cred_text(p.user, p.password) },
    { kind = "shell", action = "webdav_cred_finalize", args = { path = cred_path(doc) } },
    { kind = "files.write", path = account_path(doc), doc = account_doc(w), version = 1 },
    util.emit("webdav.list", { url = url }),   -- a first listing checks the login and fills the browser
  }
  return { state = { webdav = { url = url, user = p.user, connected = true, browse = { url = url, pending = true } } }, commands = cmds }
end

function webdav.on_disconnect(doc)
  local cmds = {
    { kind = "files.write_text", path = cred_path(doc), text = "" },
    { kind = "files.remove", path = account_path(doc) },
    { kind = "timer.cancel", name = "webdav.poll" },
  }
  return { state = { webdav = {} }, commands = cmds }
end

-- ------------------------------------------------------------------ browse a folder (async PROPFIND)
-- The URL must belong to the connected account's server (no reaching other hosts). `then_add` carries a
-- playlist to fill once the listing comes back (used by add_folder).
local function start_list(doc, url, then_add)
  local w = doc.webdav or {}
  if not w.url then return nil, { code = "unavailable", field = "", message = "no server connected" } end
  if not is_url(url) or origin_of(url) ~= origin_of(w.url) then
    return nil, { code = "invalid_argument", field = "url", message = "address not on this server" }
  end
  local seq = ((tonumber(w.browse_seq) or 0) % 1000000000) + 1
  local browse = { url = url, pending = true, seq = seq, tries = 0, then_add = then_add }
  local cmds = {
    { kind = "shell", action = "webdav_list", args = { url = url, cred = cred_path(doc), out = list_out(doc, seq) } },
    { kind = "timer.every", name = "webdav.poll", seconds = 1 },
  }
  return { state = { webdav = { url = w.url, user = w.user, connected = w.connected, browse_seq = seq, browse = browse } }, commands = cmds }
end

function webdav.on_list(doc, p)
  return start_list(doc, (p or {}).url or (doc.webdav or {}).url)
end

-- the poll timer: read the listing file; parse it when the background curl has written it
function webdav.on_poll(doc)
  local w = doc.webdav or {}
  local b = w.browse
  if not b or not b.pending then return { commands = { { kind = "timer.cancel", name = "webdav.poll" } } } end
  if (tonumber(b.tries) or 0) >= POLL_TRIES then
    local nb = util.copy(b); nb.pending = nil; nb.error = "timeout"; nb.then_add = nil
    return { state = { webdav = { url = w.url, user = w.user, connected = w.connected, browse_seq = w.browse_seq, browse = nb } },
             commands = { { kind = "timer.cancel", name = "webdav.poll" } } }
  end
  local nb = util.copy(b); nb.tries = (tonumber(b.tries) or 0) + 1
  return { state = { webdav = { url = w.url, user = w.user, connected = w.connected, browse_seq = w.browse_seq, browse = nb } },
           commands = { { kind = "files.read_text", path = list_out(doc, b.seq), reply = "webdav.listed", ref = b.seq } } }
end

-- the listing file's content came back (kernel.commands files.read_text reply)
function webdav.on_listed(doc, ev)
  local w = doc.webdav or {}
  local b = w.browse
  if not b or not b.pending or ev.ref ~= b.seq then return nil end   -- stale (a newer browse started)
  local text = ev.text
  if text == nil or text == "" then return nil end                  -- not written yet; the poll tries again
  local cmds = { { kind = "timer.cancel", name = "webdav.poll" }, { kind = "files.remove", path = list_out(doc, b.seq) } }
  local parsed = webdav.parse(text, b.url)
  if not parsed then
    local nb = { url = b.url, error = "unreachable" }
    return { state = { webdav = { url = w.url, user = w.user, connected = w.connected, browse_seq = w.browse_seq, browse = nb } }, commands = cmds }
  end
  local base = { url = w.url, user = w.user, connected = true, browse_seq = w.browse_seq }
  if b.then_add then
    -- add_folder: turn the folder's playable files into stream tracks on a playlist
    local add = b.then_add
    local res, _, val = library.mutate(doc, { playlists = true, tracks = true }, function(lib)
      local pid = add.playlistId
      if add.library then
        pid = nil   -- into the library alone: no playlist is made or touched
      elseif not pid then
        local id, e = library.ops.playlist_new(lib, { title = add.title or b.url }, add.now or 0)
        if not id then return nil, e end
        pid = id
      elseif not lib.playlists[pid] then
        return nil, { code = "not_found", field = "id", message = "unknown playlist" }
      end
      local known, album, n = library.ops.webdav_known(lib), last_segment(b.url), 0
      for _, f in ipairs(parsed.files) do
        if library.ops.add_webdav_track(lib, pid, f.name, f.url, (add.now or 0) + n, album, known) then n = n + 1 end
      end
      library.ops.rebuild_trash(lib)   -- "Unused" follows: songs in no playlist come in, songs now used go out
      return { playlistId = pid, added = n }
    end)
    local st = res and res.state or {}
    st.webdav = { url = base.url, user = base.user, connected = true, browse_seq = w.browse_seq,
                  browse = { url = b.url, folders = parsed.folders, files = parsed.files,
                             added = val and val.added, playlistId = val and val.playlistId,
                             library = add.library, add_error = (not res) or nil } }
    if res and res.commands then for _, c in ipairs(res.commands) do cmds[#cmds + 1] = c end end
    return { state = st, commands = cmds }
  end
  base.browse = { url = b.url, folders = parsed.folders, files = parsed.files }
  return { state = { webdav = base }, commands = cmds }
end

-- add every playable file of a folder to a playlist (new or existing), or, with `library`, to the
-- library alone: the songs are then offered to every playlist, one by one (#61)
function webdav.on_add_folder(doc, p)
  p = p or {}
  local to_library = p.library == true
  if not to_library and type(p.title) ~= "string" and p.playlistId == nil then
    return nil, { code = "invalid_argument", field = "title", message = "a playlist name or id is needed" }
  end
  return start_list(doc, p.url or (doc.webdav or {}).url,
                    { playlistId = p.playlistId, title = p.title, now = p.now, library = to_library or nil })
end

-- ------------------------------------------------------------------ boot
function webdav.on_boot(doc)
  local w = doc.webdav
  if not w or not w.url then return nil end
  return { state = { webdav = { url = w.url, user = w.user, connected = w.connected == true } } }
end

-- ------------------------------------------------------------------ install
function webdav.install(api, dispatch)
  dispatch.on("boot", "webdav", webdav.on_boot)
  dispatch.on("webdav.list", "webdav", webdav.on_list)
  dispatch.on_timer("webdav.poll", "webdav", webdav.on_poll)
  dispatch.on("webdav.listed", "webdav", webdav.on_listed)
  api.command("webdav.connect", webdav.S.connect, function(doc, p) return webdav.on_connect(doc, p) end)
  api.command("webdav.disconnect", nil, function(doc) return webdav.on_disconnect(doc) end)
  api.command("webdav.list", webdav.S.list, function(doc, p) return webdav.on_list(doc, p) end)
  api.command("webdav.add_folder", webdav.S.add, function(doc, p, ev) p = util.copy(p or {}); p.now = ev.wall or ev.now or 0; return webdav.on_add_folder(doc, p) end)
end

-- schemas (api v2)
webdav.S = {
  connect = { type = "object", required = { "url", "user", "password" }, additionalProperties = false,
              properties = { url = { type = "string", maxLength = 2048 }, user = { type = "string", maxLength = 256 }, password = { type = "string", maxLength = 256 } } },
  list = { type = "object", additionalProperties = false, properties = { url = { type = "string", maxLength = 2048 } } },
  add = { type = "object", additionalProperties = false, properties = { url = { type = "string", maxLength = 2048 }, playlistId = { type = "string", maxLength = 64 }, title = { type = "string", maxLength = 200 }, library = { type = "boolean" } } },
}

return webdav
