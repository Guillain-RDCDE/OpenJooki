-- services.webdav: the WebDAV / Nextcloud music servers the Jooki reads by itself (#61).
-- The parents connect a server once (address + login), and as many as MAX_SERVERS of them: each has
-- its own login file, and a song is fetched with the login of the server it lives on (cred_for).
-- The Jooki lists a server's folders (PROPFIND,
-- adapters.shell webdav_list) and a whole folder can be added to a playlist. Each song is then a
-- stream track the Jooki pulls itself, with the login, through the relay (services.playback,
-- adapters.shell relay_start with a curl config file). Off until an account is set.
--
-- A login's password NEVER lives in the document or the state: it is written once to a curl config
-- file on /data (files.write_text + webdav_cred_finalize, mode 600), and curl reads it with -K.
-- Owns state.webdav = { servers = { { id, url, user }... }, url, user, connected,
--                       browse = { url, pending?, error?, folders, files } }
-- url and user are those of the server being browsed (one of `servers`); connected = there is one.
-- After an add, browse also says { added, library?, playlistId?, add_error? }.
-- (browse is in memory only; { servers, url, user, connected } is persisted next to audiocfg, where
-- url / user / connected describe server "1", all a version before 2.7.4 knows about).
local util = require("services.util")
local upnp = require("services.upnp")   -- its XML unescape and the player's readable-MIME list
local library = require("services.library")
local webdav = {}

local POLL_TRIES = 30   -- the listing's background curl has this many one-second polls to finish
local MAX_SERVERS = 8
webdav.MAX_SERVERS = MAX_SERVERS

-- ------------------------------------------------------------------ paths and small checks
-- a server's login file: server "1" has the file there has always been, the others their number in the name
local function cred_path(doc, id)
  local base = (doc.config or {}).webdav_cred_file or "/data/openjooki/webdav.conf"
  if base == "" or id == nil or tostring(id) == "1" then return base end
  return (base:gsub("%.conf$", "")) .. "-" .. tostring(id) .. ".conf"
end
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

-- ------------------------------------------------------------------ the servers
-- The list, clean: { id, url, user } each. An account saved before 2.7.4 has no list, only its one
-- url and user: that is server "1", whose login file is the one already on the card.
local function servers(w)
  local out = {}
  if type(w) ~= "table" then return out end
  if type(w.servers) == "table" then
    for _, s in ipairs(w.servers) do
      if type(s) == "table" and is_url(s.url) and s.id ~= nil and #out < MAX_SERVERS then
        out[#out + 1] = { id = tostring(s.id), url = s.url, user = s.user }
      end
    end
  elseif is_url(w.url) then
    out[1] = { id = "1", url = w.url, user = w.user }
  end
  return out
end
webdav.servers = servers

-- The server an address belongs to: the one whose own address starts it (the longest wins, so two
-- accounts of one Nextcloud each keep their songs), else the first on the same host.
local function server_for(list, url)
  if type(url) ~= "string" then return nil end
  local best, same_host
  for _, s in ipairs(list) do
    if url:sub(1, #s.url) == s.url or url .. "/" == s.url then
      if not best or #s.url > #best.url then best = s end
    elseif not same_host and origin_of(s.url) == origin_of(url) then
      same_host = s
    end
  end
  return best or same_host
end
webdav.server_for = server_for

-- the login file for a song's address (services.playback): its server's; a song whose server is gone
-- gets server "1"'s file, as before there were several
function webdav.cred_for(doc, url)
  local s = server_for(servers(doc.webdav), url)
  return cred_path(doc, s and s.id)
end

-- the server being browsed: the one state.webdav.url names, else the first
local function current(w, list)
  for _, s in ipairs(list) do if s.url == w.url then return s end end
  return list[1]
end

-- state.webdav, whole: the list, the server being browsed (`active`, else the current one) and `browse`
local function keep(w, browse, active, list)
  list = list or servers(w)
  local a = active or current(w, list)
  if not a then return {} end
  return { servers = list, url = a.url, user = a.user, connected = true, browse_seq = w.browse_seq, browse = browse }
end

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
  local list = servers(w)
  return { url = w.url, user = w.user, connected = w.connected == true, browse = browse,
           servers = #list > 0 and list or nil }
end
webdav.view = view

-- the accounts as persisted (never a password). url / user / connected are server "1"'s: an older
-- version put back on the Jooki reads only those, and server "1" is the one whose login file it knows.
local function account_doc(list)
  local first
  for _, s in ipairs(list) do if s.id == "1" then first = s end end
  return { servers = list, url = first and first.url, user = first and first.user, connected = first ~= nil }
end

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
  local w = doc.webdav or {}
  local list, server = servers(w), nil
  for _, s in ipairs(list) do if s.url == url then server = s end end
  if server then
    server.user = p.user   -- the same address again: its login is replaced
  else
    if #list >= MAX_SERVERS then return nil, { code = "invalid_argument", field = "url", message = "too many servers" } end
    local used, id = {}, 1
    for _, s in ipairs(list) do used[s.id] = true end
    while used[tostring(id)] do id = id + 1 end
    server = { id = tostring(id), url = url, user = p.user }
    list[#list + 1] = server
  end
  -- `connected` means "an account is configured" (kept across reboots, like Spotify's saved account);
  -- a wrong address or login does not clear it, it shows as browse.error until the parents fix it.
  local cmds = {
    { kind = "files.write_text", path = cred_path(doc, server.id), text = cred_text(p.user, p.password) },
    { kind = "shell", action = "webdav_cred_finalize", args = { path = cred_path(doc, server.id) } },
    { kind = "files.write", path = account_path(doc), doc = account_doc(list), version = 1 },
    util.emit("webdav.list", { url = url }),   -- a first listing checks the login and fills the browser
  }
  return { state = { webdav = keep(w, { url = url, pending = true }, server, list) }, commands = cmds }
end

-- forget one server (`id`; without one, the server being browsed): its login file is emptied. The
-- others stay, and the first of them is the one browsed next.
function webdav.on_disconnect(doc, p)
  local w = doc.webdav or {}
  local list = servers(w)
  local id = (p or {}).id
  if id == nil then id = (current(w, list) or {}).id end
  local left, gone = {}, nil
  for _, s in ipairs(list) do
    if s.id == tostring(id) then gone = s else left[#left + 1] = s end
  end
  if not gone and #list > 0 then return nil, { code = "not_found", field = "id", message = "unknown server" } end
  local cmds = {
    { kind = "files.write_text", path = cred_path(doc, gone and gone.id), text = "" },
    { kind = "timer.cancel", name = "webdav.poll" },
  }
  if #left == 0 then
    cmds[#cmds + 1] = { kind = "files.remove", path = account_path(doc) }
    return { state = { webdav = {} }, commands = cmds }
  end
  cmds[#cmds + 1] = { kind = "files.write", path = account_path(doc), doc = account_doc(left), version = 1 }
  -- the server being browsed stays if it is not the one leaving
  local nxt = (gone.url ~= w.url and current(w, left)) or left[1]
  cmds[#cmds + 1] = util.emit("webdav.list", { url = nxt.url })
  return { state = { webdav = keep(w, { url = nxt.url, pending = true }, nxt, left) }, commands = cmds }
end

-- ------------------------------------------------------------------ browse a folder (async PROPFIND)
-- The URL must belong to one of the connected servers (no reaching other hosts), and that server
-- becomes the one being browsed: its login is the one sent. `then_add` carries a playlist to fill
-- once the listing comes back (used by add_folder).
local function start_list(doc, url, then_add)
  local w = doc.webdav or {}
  local list = servers(w)
  if #list == 0 then return nil, { code = "unavailable", field = "", message = "no server connected" } end
  if url == nil then url = current(w, list).url end
  local server = is_url(url) and server_for(list, url) or nil
  if not server then
    return nil, { code = "invalid_argument", field = "url", message = "address not on this server" }
  end
  local seq = ((tonumber(w.browse_seq) or 0) % 1000000000) + 1
  local browse = { url = url, pending = true, seq = seq, tries = 0, then_add = then_add }
  local cmds = {
    { kind = "shell", action = "webdav_list", args = { url = url, cred = cred_path(doc, server.id), out = list_out(doc, seq) } },
    { kind = "timer.every", name = "webdav.poll", seconds = 1 },
  }
  local st = keep(w, browse, server, list)
  st.browse_seq = seq
  return { state = { webdav = st }, commands = cmds }
end

function webdav.on_list(doc, p)
  return start_list(doc, (p or {}).url)
end

-- the poll timer: read the listing file; parse it when the background curl has written it
function webdav.on_poll(doc)
  local w = doc.webdav or {}
  local b = w.browse
  if not b or not b.pending then return { commands = { { kind = "timer.cancel", name = "webdav.poll" } } } end
  if (tonumber(b.tries) or 0) >= POLL_TRIES then
    local nb = util.copy(b); nb.pending = nil; nb.error = "timeout"; nb.then_add = nil
    return { state = { webdav = keep(w, nb) }, commands = { { kind = "timer.cancel", name = "webdav.poll" } } }
  end
  local nb = util.copy(b); nb.tries = (tonumber(b.tries) or 0) + 1
  return { state = { webdav = keep(w, nb) },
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
    return { state = { webdav = keep(w, { url = b.url, error = "unreachable" }) }, commands = cmds }
  end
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
    st.webdav = keep(w, { url = b.url, folders = parsed.folders, files = parsed.files,
                          added = val and val.added, playlistId = val and val.playlistId,
                          library = add.library, add_error = (not res) or nil })
    if res and res.commands then for _, c in ipairs(res.commands) do cmds[#cmds + 1] = c end end
    return { state = st, commands = cmds }
  end
  return { state = { webdav = keep(w, { url = b.url, folders = parsed.folders, files = parsed.files }) }, commands = cmds }
end

-- add every playable file of a folder to a playlist (new or existing), or, with `library`, to the
-- library alone: the songs are then offered to every playlist, one by one (#61)
function webdav.on_add_folder(doc, p)
  p = p or {}
  local to_library = p.library == true
  if not to_library and type(p.title) ~= "string" and p.playlistId == nil then
    return nil, { code = "invalid_argument", field = "title", message = "a playlist name or id is needed" }
  end
  return start_list(doc, p.url,
                    { playlistId = p.playlistId, title = p.title, now = p.now, library = to_library or nil })
end

-- ------------------------------------------------------------------ boot
-- The boot event carries what the card holds (main reads webdav.json; handlers do no I/O): the list,
-- or the one account of a version before 2.7.4 (-> server "1"). Until 2.7.4 this read the document,
-- empty at boot: after a restart the songs still played, but the page asked for the server again.
function webdav.on_boot(_, ev)
  local w = (ev or {}).webdav
  if type(w) ~= "table" or #servers(w) == 0 then return nil end
  return { state = { webdav = keep({ servers = w.servers, url = w.url, user = w.user }) } }
end

-- ------------------------------------------------------------------ install
function webdav.install(api, dispatch)
  dispatch.on("boot", "webdav", webdav.on_boot)
  dispatch.on("webdav.list", "webdav", webdav.on_list)
  dispatch.on_timer("webdav.poll", "webdav", webdav.on_poll)
  dispatch.on("webdav.listed", "webdav", webdav.on_listed)
  api.command("webdav.connect", webdav.S.connect, function(doc, p) return webdav.on_connect(doc, p) end)
  api.command("webdav.disconnect", webdav.S.disconnect, function(doc, p) return webdav.on_disconnect(doc, p) end)
  api.command("webdav.list", webdav.S.list, function(doc, p) return webdav.on_list(doc, p) end)
  api.command("webdav.add_folder", webdav.S.add, function(doc, p, ev) p = util.copy(p or {}); p.now = ev.wall or ev.now or 0; return webdav.on_add_folder(doc, p) end)
end

-- schemas (api v2)
webdav.S = {
  connect = { type = "object", required = { "url", "user", "password" }, additionalProperties = false,
              properties = { url = { type = "string", maxLength = 2048 }, user = { type = "string", maxLength = 256 }, password = { type = "string", maxLength = 256 } } },
  disconnect = { type = "object", additionalProperties = false, properties = { id = { type = "string", maxLength = 8 } } },
  list = { type = "object", additionalProperties = false, properties = { url = { type = "string", maxLength = 2048 } } },
  add = { type = "object", additionalProperties = false, properties = { url = { type = "string", maxLength = 2048 }, playlistId = { type = "string", maxLength = 64 }, title = { type = "string", maxLength = 200 }, library = { type = "boolean" } } },
}

return webdav
