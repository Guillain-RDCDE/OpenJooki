local power = require("services.device.power")

local function doc_with(o)
  o = o or {}
  return { config = { data_dir = "/d" }, audiocfg = o.audiocfg or { volume = 40, shuffle_mode = false, repeat_mode = 1 },
           limits = o.limits, power = o.power, activity = o.activity, playback = o.playback, flags = o.flags or {}, device = { toy_safe = true } }
end
local function kinds(r)
  local out = {}
  for _, c in ipairs((r and r.commands) or {}) do
    if c.kind == "host.volume" then out[#out + 1] = "vol " .. c.percent
    elseif c.kind == "bus.publish" then out[#out + 1] = c.topic:gsub("^/j/", "") .. " " .. c.payload
    elseif c.kind == "emit" then out[#out + 1] = "emit " .. c.event.type .. (c.event.name and " " .. c.event.name or "")
    elseif c.kind == "shell" then out[#out + 1] = "shell " .. c.action
    elseif c.kind == "files.write" then out[#out + 1] = "write " .. c.path
    else out[#out + 1] = c.kind end
  end
  return out
end
-- Assertion rule: a handler's commands are a set unless their order is a requirement of the device
-- (the power-off sequence: save, lights, quit, poweroff, then the kernel's shutdown). So `same`
-- compares the whole set regardless of order, `has` / `find` look for one command, and a positional
-- `kinds(r)` stays only where the order itself is what is tested.
local function find(r, kind, key, val)
  for _, c in ipairs((r and r.commands) or {}) do
    if c.kind == kind and (key == nil or c[key] == val) then return c end
  end
  return nil
end
local function has(r, kind, key, val) return find(r, kind, key, val) ~= nil end
local function sorted(list) local out = {} for i, v in ipairs(list) do out[i] = v end table.sort(out) return out end
local function same(actual, expected, msg) assert_eq(sorted(actual), sorted(expected), msg) end

describe("services.device.power — battery, cable, inactivity", function()
  it("battery: warning under 20 % every 5 min, shutdown under 10 %, nothing while charging", function()
    local doc = doc_with({ power = { charging = false } })
    local r = power.on_battery(doc, { mv = 3600, tenths = 150, mc = 30000, now = 100 })
    assert_eq(kinds(r), { "emit system.event Evt.Power.Low.Warning" })
    doc.power = r.state.power
    assert_eq(kinds(power.on_battery(doc, { tenths = 150, now = 200 })), {})
    assert_eq(kinds(power.on_battery(doc, { tenths = 150, now = 401 })), { "emit system.event Evt.Power.Low.Warning" })
    r = power.on_battery(doc, { tenths = 90, now = 500 })
    assert_eq(find(r, "emit").event.after.type, "power.off_request")
    doc.power.charging = true
    assert_eq(kinds(power.on_battery(doc, { tenths = 50, now = 600 })), {})
  end)

  it("battery: a clean shutdown under 3.50 V even above 10 %, before the Holtek's hard cut at 3.40 V", function()
    local doc = doc_with({ power = { charging = false } })
    local r = power.on_battery(doc, { mv = 3490, tenths = 115, mc = 40000, now = 100 })
    assert_eq(find(r, "emit").event.after.type, "power.off_request")
    r = power.on_battery(doc, { mv = 3520, tenths = 155, mc = 40000, now = 100 })
    assert_eq(kinds(r), { "emit system.event Evt.Power.Low.Warning" })
  end)

  it("battery: plugged in (even not charging: a refused cell), never a low-battery shutdown", function()
    local doc = doc_with({ power = { charging = false, connected = true } })
    assert_eq(kinds(power.on_battery(doc, { mv = 3450, tenths = 60, mc = 40000, now = 100 })), {})
  end)

  it("overheat: toy safe, volume 80, script", function()
    local doc = doc_with()
    local r = power.on_battery(doc, { mc = 85000, tenths = 900, now = 1 })
    same(kinds(r), { "log", "emit device.toy_safe_request", "shell power_overheat", "vol 80", "write /d/audiocfg.json" })
  end)

  it("plug and charge events set state and lights only after the first report", function()
    local doc = doc_with({ power = {} })
    local r = power.on_plugged(doc, { on = true })
    assert_true(r.state.power.connected); assert_eq(kinds(r), {})
    doc.power = r.state.power
    r = power.on_plugged(doc, { on = false })
    same(kinds(r), { "files.write_text", "emit system.event Evt.Power.Cable.Remove" })
    assert_nil(power.on_plugged(doc, { on = true }))
  end)

  it("inactivity: warns at 14 min, powers off at 15, unless playing / plugged / BT / STAY_ON", function()
    local doc = doc_with({ activity = { last = 0 }, power = { connected = false } })
    assert_nil(power.on_inactivity(doc, { now = 800 }))
    local r = power.on_inactivity(doc, { now = 841 })
    assert_eq(kinds(r), { "emit lights.event Evt.Power.Inactivity.Warning" }); doc.activity = r.state.activity
    r = power.on_inactivity(doc, { now = 901 })
    assert_eq(find(r, "emit").event.type, "power.off_request")
    doc.playback = { state = "playing" }
    r = power.on_inactivity(doc, { now = 902 })
    assert_eq(r.state.activity.last, 902)
    doc.playback = nil; doc.flags = { STAY_ON = true }
    assert_nil(power.on_inactivity(doc, { now = 2000 }))
    doc.flags = {}; doc.power.connected = true
    assert_eq(power.on_inactivity(doc, { now = 2000 }).state.activity.last, 2000)
  end)

  it("switch off when the token is taken off (#52): only with the switch on, no token back, nothing playing", function()
    local on = { volume = 40, off_on_token_removal = true }
    local doc = doc_with({ audiocfg = on, power = { connected = true } })
    local r = power.on_token_off(doc)
    assert_eq(find(r, "emit").event.type, "power.off_request"); assert_eq(find(r, "emit").event.reason, "token")
    assert_true(has(r, "log", "key", "device.token_off"))
    -- on the charger too: the parent asked for it
    assert_eq(power.on_timer(doc, { name = "device.token_off" }).commands[2].event.type, "power.off_request")
    doc.nfc = { starId = "Jooki.Fox", tagId = "04" }
    assert_nil(power.on_token_off(doc))                       -- a token is back
    doc.nfc = {}
    doc.playback = nil; doc.audiocfg = { volume = 40, off_on_token_removal = false }
    assert_nil(power.on_token_off(doc))                       -- the switch was turned off since
    doc.audiocfg = { volume = 40 }
    assert_nil(power.on_token_off(doc))                       -- never set: off by default
    doc.audiocfg = on; doc.flags = { STAY_ON = true }
    assert_nil(power.on_token_off(doc))
    doc.flags = {}; doc.poweroff_int = { step = 2 }
    assert_nil(power.on_token_off(doc))                       -- already switching off
  end)

  it("switch off when the token is taken off, with something playing: off the delay after the end (#52)", function()
    local doc = doc_with({ audiocfg = { volume = 40, off_on_token_removal = true, off_token_s = 300 }, playback = { state = "playing" } })
    doc.nfc = {}; doc.token_off_int = {}
    local function wait(r) return find(r, "timer.once", "name", "device.token_off") end
    -- "keep playing" (or a page, an app): it waits, looking again every 10 s, never longer than the delay
    local r = power.on_token_off(doc, { now = 300 })
    assert_eq(r.state.token_off_int, { waiting = true }); assert_eq(wait(r).seconds, 10)
    assert_nil(find(r, "emit"))
    doc.token_off_int = r.state.token_off_int
    r = power.on_token_off(doc, { now = 310 })
    assert_eq(wait(r).seconds, 10)
    -- the music is over: the whole delay again, from now
    doc.playback = { state = "paused" }
    r = power.on_token_off(doc, { now = 900 })
    assert_eq(r.state.token_off_int, { quiet = 900 }); assert_eq(wait(r).seconds, 300); assert_nil(find(r, "emit"))
    doc.token_off_int = r.state.token_off_int
    -- music again meanwhile (a page): waiting again
    doc.playback = { state = "starting" }
    assert_eq(power.on_token_off(doc, { now = 1000 }).state.token_off_int, { waiting = true })
    -- still quiet the delay after: off, and the wait forgotten
    doc.playback = { state = "idle" }
    r = power.on_token_off(doc, { now = 1200 })
    assert_eq(find(r, "emit").event.reason, "token"); assert_eq(r.state.token_off_int, {})
    -- a short delay: never looks again later than the delay itself
    doc.audiocfg.off_token_s = nil; doc.config.token_off_s = 5; doc.playback = { state = "playing" }
    assert_eq(wait(power.on_token_off(doc, { now = 0 })).seconds, 5)
    doc.config.token_off_poll_s = 2
    assert_eq(wait(power.on_token_off(doc, { now = 0 })).seconds, 2)
  end)

  it("manual power off: silent blink cue, then save, lights, quit, poweroff, kernel shutdown", function()
    local doc = doc_with()
    local r = power.on_off_request(doc, { reason = "button" })
    assert_eq(r.state.poweroff_int.step, 1)
    assert_true(has(r, "timer.once", "name", "device.poweroff"))
    local auto = power.on_off_request(doc, { reason = "battery" })
    assert_eq(find(auto, "emit").event.name, "Evt.Jooki.Poweroff")
    assert_eq(find(auto, "emit").event.after, { type = "shutdown.request", reason = "battery" })
    assert_nil(find(auto, "emit").event.sound)                -- no goodbye: a child may be asleep
    assert_nil(find(power.on_off_request(doc, { reason = "inactivity" }), "emit").event.sound)
    -- the token taken off: a little goodbye before switching off (#52)
    local tok = find(power.on_off_request(doc, { reason = "token" }), "emit").event
    assert_eq(tok.name, "Evt.Jooki.Poweroff"); assert_eq(tok.sound, "goodbye")
    assert_eq(tok.after, { type = "shutdown.request", reason = "token" })
    r = power.on_shutdown_request(doc, { reason = "button" })
    -- the order IS the point here: save, lights, quit the daemons, sync, poweroff, and the kernel's shutdown last
    assert_eq(kinds(r), { "write /d/audiocfg.json", "led/output/set_raw ALL,0,0,0", "led/output/set_raw CIRCLE,200,0,0", "all/quit \"from-player\"", "shell sync", "shell poweroff", "shutdown" })
    r = power.on_shutdown_request(doc, { reason = "signal" })
    assert_eq(kinds(r)[#kinds(r)], "shutdown"); assert_false(has(r, "shell", "action", "poweroff"))
  end)
end)

describe("services.device.power — boot", function()
  it("boot schedules the inactivity timer and starts the activity clock", function()
    local r = power.on_boot(doc_with(), { now = 5 })
    assert_true(has(r, "timer.every", "name", "device.inactivity"))
    assert_eq(r.state.activity, { last = 5, buttons = {} })
    assert_eq(power.on_timer(doc_with({ activity = { last = 0 }, power = { connected = false } }), { name = "device.inactivity", now = 901 }).commands[2].event.type, "power.off_request")
    assert_nil(power.on_timer(doc_with(), { name = "other" }))
  end)

  it("boot reads the charger: plugged in at start never powers off for inactivity, and no cable sound", function()
    local r = power.on_boot(doc_with(), { now = 5, plugged = "1" })
    assert_true(r.state.power.connected)
    local doc = doc_with({ activity = { last = 0 }, power = r.state.power })
    assert_eq(power.on_inactivity(doc, { now = 5000 }).state.activity.last, 5000)
    assert_nil(power.on_plugged(doc, { on = true }))
    assert_false(power.on_boot(doc_with(), { now = 5, plugged = "0" }).state.power.connected)
    assert_nil(power.on_boot(doc_with(), { now = 5 }).state.power.connected)
  end)
end)

describe("services.device.power — an open page does not keep the Jooki awake (#47)", function()
  local function cmd(type_, name, raw) return { type = type_, name = name, raw = raw, now = 500 } end

  it("a page asking for the state or sending the time is not someone using the Jooki", function()
    local doc = doc_with({ activity = { last = 100 } })
    assert_nil(power.on_command(doc, cmd("v1.cmd", "GET_STATE", "{}")))
    assert_nil(power.on_command(doc, cmd("v1.cmd", "OJ_TIME", '{"utc":1795116745}')))
    assert_nil(power.on_command(doc, cmd("api.cmd", nil, '{"id":"1","type":"state.get"}')))
  end)

  it("any other command still counts: a pause from the app, a v2 command", function()
    local doc = doc_with({ activity = { last = 100 } })
    assert_eq(power.on_command(doc, cmd("v1.cmd", "DO_PAUSE", "{}")).state.activity.last, 500)
    assert_eq(power.on_command(doc, cmd("api.cmd", nil, '{"id":"1","type":"playback.pause"}')).state.activity.last, 500)
    assert_eq(power.on_command(doc, cmd("api.cmd", nil, "not json")).state.activity.last, 500)
  end)

  it("a page polling every two minutes no longer holds the 15 minute power-off back", function()
    local doc = doc_with({ activity = { last = 100 }, playback = { state = "paused" }, power = { connected = false } })
    for t = 220, 1000, 120 do
      local r = power.on_command(doc, cmd("v1.cmd", "GET_STATE", "{}"))
      assert_nil(r)
    end
    assert_true(has(power.on_inactivity(doc, { now = 1001 }), "emit"))
  end)
end)

describe("services.device.power — music that never starts, or stands still, does not keep the Jooki awake", function()
  local playback = require("services.playback")
  local streaming = require("services.streaming")
  local upnp = require("services.upnp")

  local function apply(doc, r)
    for k, v in pairs((r and r.state) or {}) do doc[k] = v end
    return doc
  end
  local function playing(service, state, o)
    o = o or {}
    return { config = {}, flags = o.flags or {}, audiocfg = { volume = 40 }, power = { connected = o.plugged == true }, activity = { last = 0 },
             playback = { state = state or "starting", position_ms = 0, now = { service = service, uri = "x" } } }
  end
  local function engine(doc, kind, ms) return apply(doc, playback.on_audio(doc, { type = "audio." .. kind, id = 7, ms = ms })) end
  -- the inactivity check every 30 s up to `to`; `each(t)` is what happens in between. Returns when it
  -- switched off (doc.why: the log line's fields).
  local function live(doc, from, to, each)
    for t = from + 30, to, 30 do
      if each then each(t) end
      local r = power.on_inactivity(doc, { now = t })
      apply(doc, r)
      local off = find(r, "emit")
      if off and off.event.type == "power.off_request" then doc.why = find(r, "log").fields; return t end
    end
    return nil
  end
  local HOURS = 6 * 3600

  for _, service in ipairs({ "FILE", "STREAM", "UPNP" }) do
    it(service .. ": hours of music, its position moving: never off", function()
      local doc = playing(service)
      engine(doc, "playing")
      assert_nil(live(doc, 0, HOURS, function(t) engine(doc, "position", t * 1000) end))
    end)

    it(service .. ": one song again and again, shorter than a check: never off", function()
      local doc = playing(service)
      engine(doc, "playing")
      assert_nil(live(doc, 0, HOURS, function(t) engine(doc, "position", (t * 1000) % 7001) end))
    end)

    it(service .. ": it never starts: off after 15 minutes, and the log says why", function()
      local doc = playing(service)
      engine(doc, "starting")
      local off = live(doc, 0, HOURS)
      assert_eq(off, 930); assert_eq(doc.why, { idle_s = 900, stalled = service })
    end)

    it(service .. ": it stands still after an hour: off 15 minutes later", function()
      for _, state in ipairs({ "playing", "starting" }) do
        local doc = playing(service)
        engine(doc, "playing")
        assert_nil(live(doc, 0, 3600, function(t) engine(doc, "position", t * 1000) end))
        engine(doc, state)
        local off = live(doc, 3600, HOURS)
        assert_true(off >= 4500 and off <= 4530, "off at " .. tostring(off)); assert_eq(doc.why.stalled, service)
      end
    end)

    it(service .. ": it comes back before the 15 minutes: it stays on, and the next silence is warned again", function()
      local doc = playing(service)
      engine(doc, "playing"); engine(doc, "position", 5000); engine(doc, "starting")
      assert_nil(live(doc, 0, 870))
      assert_true(doc.activity.warned)
      engine(doc, "playing")
      assert_nil(live(doc, 870, HOURS, function(t) engine(doc, "position", t * 1000) end))
      assert_nil(doc.activity.warned)
    end)

    it(service .. ": \"playing\" without any position is believed, as before", function()
      local doc = playing(service)
      engine(doc, "playing")
      assert_nil(live(doc, 0, HOURS))
    end)

    it(service .. ": paused: off after 15 minutes, as before", function()
      local doc = playing(service)
      engine(doc, "playing"); engine(doc, "position", 5000)
      apply(doc, power.on_inactivity(doc, { now = 30 }))
      engine(doc, "paused")
      local off = live(doc, 30, HOURS)
      assert_eq(off, 930); assert_eq(doc.why, { idle_s = 900 })
    end)

    it(service .. ": plugged in, or STAY_ON: never off, even standing still", function()
      assert_nil(live(playing(service, "starting", { plugged = true }), 0, HOURS))
      assert_nil(live(playing(service, "starting", { flags = { STAY_ON = true } }), 0, HOURS))
    end)
  end

  it("a dead address: the engine says error, then starting, and nothing more", function()
    for _, service in ipairs({ "FILE", "STREAM", "UPNP" }) do
      local doc = playing(service)
      engine(doc, "error"); engine(doc, "starting")
      assert_eq(live(doc, 0, HOURS), 930, service)
    end
  end)

  it("a song from an app paused, its server gone meanwhile: the engine starts it again in vain", function()
    local doc = playing("UPNP")
    engine(doc, "playing"); engine(doc, "position", 5000)
    apply(doc, power.on_inactivity(doc, { now = 30 }))
    engine(doc, "paused"); engine(doc, "error"); engine(doc, "starting")
    assert_eq(doc.playback.state, "starting")
    local off = live(doc, 30, HOURS)
    assert_true(off and off <= 990, "off at " .. tostring(off))
  end)

  -- on battery, quiet for almost 15 minutes: something starts at 895 s, still "starting" at the 900 s check
  local function quiet_then(start)
    local doc = { config = {}, flags = {}, audiocfg = { volume = 40, upnp = true }, power = { connected = true }, activity = {},
                  playback = { state = "idle", position_ms = 0 }, library = { tracks = { t = { filename = "http://x/r", isUrl = true } }, playlists = { p = { tracks = { "t" } } } } }
    apply(doc, power.on_inactivity(doc, { now = 0 }))   -- taken off its charger
    doc.power = { connected = false }
    assert_nil(live(doc, 0, 870))
    start(doc, 895)
    engine(doc, "starting")
    assert_eq(doc.playback.state, "starting")
    return doc
  end
  local function app(doc, act, now, uri) return apply(doc, upnp.on_action(doc, { type = "upnp.action", act = act, uri = uri, info = {}, now = now })) end
  local STARTS = {
    ["an app (UPnP)"] = function(doc, t) app(doc, "set_uri", t - 1, "http://x/a.mp3"); app(doc, "play", t) end,
    ["a token"] = function(doc, t)
      local ev = { type = "playback.request", playlist = "p", now = t }
      apply(doc, playback.on_request(doc, ev)); apply(doc, power.on_activity(doc, ev))
    end,
    ["the page"] = function(doc, t)
      apply(doc, playback.on_request(doc, { playlist = "p", now = t })); apply(doc, power.on_command(doc, { type = "v1.cmd", name = "PLAYLIST_PLAY", now = t }))
    end,
  }
  for who, start in pairs(STARTS) do
    it(who .. " starts a song just before the 15 minutes: it has 15 whole minutes to be heard", function()
      local doc = quiet_then(start)
      assert_nil(live(doc, 870, 1770))
      engine(doc, "playing")
      assert_nil(live(doc, 1770, HOURS, function(t) engine(doc, "position", t * 1000) end))
    end)

    it(who .. " starts a dead one: 15 minutes, once, however often the engine tries again", function()
      local doc = quiet_then(start)
      assert_eq(live(doc, 870, HOURS, function() engine(doc, "starting") end), 1800)
    end)
  end

  it("an app says Play again and again to a song that never comes: off all the same; another song: 15 minutes more", function()
    local doc = quiet_then(STARTS["an app (UPnP)"])
    assert_eq(live(doc, 870, HOURS, function(t) app(doc, "play", t) end), 1800)
    doc = quiet_then(STARTS["an app (UPnP)"])
    assert_nil(live(doc, 870, 1770))
    app(doc, "set_uri", 1790, "http://x/b.mp3")
    assert_eq(live(doc, 1770, HOURS), 2700)
  end)

  it("an app plays its paused song again just before the 15 minutes: not switched off under it", function()
    local doc = quiet_then(STARTS["an app (UPnP)"])
    engine(doc, "playing"); engine(doc, "position", 5000); assert_nil(live(doc, 870, 900)); engine(doc, "paused")
    assert_nil(live(doc, 900, 1770))
    app(doc, "play", 1795)
    assert_nil(live(doc, 1770, 1800))
    engine(doc, "playing")
    assert_nil(live(doc, 1800, HOURS, function(t) engine(doc, "position", t * 1000) end))
  end)

  it("Spotify and Deezer are believed: never off while they say they play, even without a position", function()
    for _, state in ipairs({ "starting", "playing" }) do
      for _, service in ipairs({ "SPOTIFY", "DEEZER" }) do
        assert_nil(live(playing(service, state), 0, HOURS), service)
      end
    end
    local doc = playing("SPOTIFY", "playing")
    doc.spotify = { active = true, playing = true }
    assert_nil(live(doc, 0, HOURS, function(t) apply(doc, streaming.on_spotify(doc, { type = "spotify.position", ms = t * 1000, now = t })) end))
    apply(doc, streaming.on_spotify(doc, { type = "spotify.paused", now = HOURS }))
    assert_eq(live(doc, HOURS, 2 * HOURS), HOURS + 900)
  end)
end)
