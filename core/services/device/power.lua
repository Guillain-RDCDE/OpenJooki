-- services.device.power: battery, cable, charging, heat, inactivity, and the power-off sequence.
-- Owns:
--   state.power    = { connected, charging, level = { mv, p, t }, warned_at }
--   state.activity = { last, warned, place, buttons = { [name] = down_at } }   (buttons is services.device.buttons';
--     place = where the music was at the last inactivity check)
--   state.token_off_int = { waiting } | { quiet }   (switch off when the token is taken off, #52)
-- The volume chain (audiocfg) stays the facade's, services.device: it is asked for at call time, never
-- at load time, since the facade requires this module. Installed by services.device, which re-exports
-- its handlers.
local util = require("services.util")
local lights = require("services.device.lights")
local power = {}

local LED = "/j/led/output/"

local copy, emit = util.copy, util.emit
local function cfg(doc, key, default)
  local c = doc.config or {}
  if c[key] ~= nil then return c[key] end
  return default
end
local function volume() return require("services.device") end

local function activity_of(doc)
  local a = copy(doc.activity or {})
  a.buttons = a.buttons or {}
  return a
end

-- ------------------------------------------------------------------ power
local function power_of(doc)
  local p = copy(doc.power or {})
  p.level = p.level or { mv = 0, p = 0, t = 0 }
  return p
end

function power.on_battery(doc, ev)
  local p = power_of(doc)
  p.level = { mv = ev.mv or 0, p = ev.tenths or 0, t = ev.mc or 0 }
  local cmds = {}
  if (ev.mc or 0) > cfg(doc, "overheat_mc", 80000) then
    cmds[#cmds + 1] = { kind = "log", level = "error", key = "device.overheat", fields = { mc = ev.mc } }
    cmds[#cmds + 1] = emit("device.toy_safe_request", { enable = true })
    cmds[#cmds + 1] = { kind = "shell", action = "power_overheat" }
    local s = volume().set_volume(doc, 80)
    for _, c in ipairs(s.commands) do cmds[#cmds + 1] = c end
    return { state = { power = p, audiocfg = s.state.audiocfg }, commands = cmds }
  end
  -- On battery only (plugged in, the Jooki never runs out, even when it does not charge). The Holtek
  -- cuts the power at once, with no sync, below about 3.40 V, and blinks the heart red below about
  -- 3.47 V (Muuselabs' holtek-code config.h: 0x80, 0x8A at 2500 + 7 mV a step); 10 % is only 3.48 V
  -- (power_ctrl: 3400-4170 mV, linear). So the clean shutdown also looks at the voltage itself.
  if not p.charging and not p.connected then
    local percent = (ev.tenths or 0) / 10
    local mv = tonumber(ev.mv) or 0
    local low_mv = mv > 0 and mv < cfg(doc, "battery_off_mv", 3500)
    if percent < cfg(doc, "battery_off_percent", 10) or low_mv then
      cmds[#cmds + 1] = emit("system.event", { name = "Evt.Power.Low.Shutdown", after = { type = "power.off_request", reason = "battery" } })
    elseif percent < cfg(doc, "battery_warn_percent", 20) and (not p.warned_at or ev.now - p.warned_at >= 300) then
      p.warned_at = ev.now
      cmds[#cmds + 1] = emit("system.event", { name = "Evt.Power.Low.Warning" })
    end
  end
  return { state = { power = p }, commands = cmds }
end

function power.on_plugged(doc, ev)
  local p = power_of(doc)
  if p.connected == ev.on then return nil end
  local first = p.connected == nil
  p.connected = ev.on
  local cmds = {}
  local st = { power = p }
  if not first then
    -- usb_mux also pulls up the headphones detection (services.device): it is told, and skips the next reading.
    -- Headphones switched on by the last reading, or with a reading pending that says they are out, were
    -- the charger (or an adapter swapped for it): the next reading goes back to the speaker (drop).
    local hp = doc.hp_int or {}
    local on_hp = volume().audiocfg_of(doc).headphones_en == true
    local drop = (ev.on and on_hp and (hp.new_on or hp.pending == false)) and true or nil
    local mux = (ev.on and (not on_hp or drop)) and "0" or "1"
    cmds[#cmds + 1] = { kind = "files.write_text", path = "/sys/kernel/htdrv/usb_mux", text = mux }
    st.hp_int = { mux = mux, fresh = true, drop = drop }
    if drop then cmds[#cmds + 1] = { kind = "timer.once", name = "device.hp_check", seconds = 1 } end
    cmds[#cmds + 1] = emit("system.event", { name = ev.on and "Evt.Power.Cable.Insert" or "Evt.Power.Cable.Remove" })
  end
  return { state = st, commands = cmds }
end

function power.on_charging(doc, ev)
  local p = power_of(doc)
  if p.charging == ev.on then return nil end
  local first = p.charging == nil
  p.charging = ev.on
  if ev.on then p.warned_at = nil end
  local cmds = {}
  if not first and ev.on then cmds[#cmds + 1] = emit("system.event", { name = "Evt.Power.Charging" }) end
  return { state = { power = p }, commands = cmds }
end

-- The services audio_ctrl plays. While its pipeline plays, it reports the position about every second
-- (a file, a web radio, a song from an app alike), and a pipeline that starts to play always says
-- "playing" first (audio_ctrl.c: gstj_update_position, cb_state_changed). Spotify and Deezer are
-- closed programs: nothing proves that they are silent, so their word is taken as it is.
local AUDIO_CTRL = { FILE = true, STREAM = true, UPNP = true }

--- Does what plays keep the Jooki awake? Not a song that never starts (a dead address, an app gone
--- during a pause) or that stands still: the state alone would hold the Jooki on until its battery
--- runs low. `place` is the position at the last check; "playing" without a position yet counts.
local function sounding(doc, place)
  if not util.is_playing(doc) then return false end
  local pb = doc.playback
  if not (pb.now and AUDIO_CTRL[pb.now.service]) then return true end
  local ms = tonumber(pb.position_ms) or 0
  return ms ~= place or (ms == 0 and pb.state == "playing")
end

--- Inactivity (every 30 s): 14 min -> warning lights, 15 min -> power off, unless kept awake.
function power.on_inactivity(doc, ev)
  if doc.flags and doc.flags.STAY_ON then return nil end
  local act = doc.activity or {}
  -- a connected Bluetooth speaker no longer keeps it awake (1.x did): the chip reconnects it
  -- by itself, so a Jooki idle next to its speaker would never switch off (docs/26)
  local plugged = doc.power and doc.power.connected
  if sounding(doc, act.place) or plugged then
    if act.last ~= ev.now then
      local a2 = activity_of(doc)
      -- warned: a radio that comes back by itself is warned again before the next power-off
      a2.last, a2.warned, a2.place = ev.now, nil, tonumber((doc.playback or {}).position_ms) or 0
      return { state = { activity = a2 } }
    end
    return nil
  end
  local idle = ev.now - (act.last or 0)
  if idle >= cfg(doc, "inactivity_off_s", 900) then
    -- stalled: what was still said to play, without a sound (sounding)
    local stalled = util.is_playing(doc) and doc.playback.now.service or nil
    return { commands = { { kind = "log", level = "info", key = "device.inactivity_off", fields = { idle_s = math.floor(idle), stalled = stalled } },
                          emit("power.off_request", { reason = "inactivity" }) } }
  end
  if idle >= cfg(doc, "inactivity_warn_s", 840) and not act.warned then
    local a2 = activity_of(doc); a2.warned = true
    return { state = { activity = a2 }, commands = { emit("lights.event", { name = "Evt.Power.Inactivity.Warning" }) } }
  end
  return nil
end

--- The token was taken off the chosen delay ago with "switch off" on (#52, services.tokens): off, unless
--- a token is back, or the switch was turned off since. While something plays (a page, an app, "keep
--- playing" on), it waits: the delay starts again when all is quiet, so with "keep playing" the Jooki
--- plays to the end, then switches off. state.token_off_int = { waiting } while it plays, then
--- { quiet = when it went quiet }.
function power.on_token_off(doc, ev)
  if doc.flags and doc.flags.STAY_ON then return nil end
  if (doc.nfc or {}).tagId or (doc.poweroff_int or {}).step then return nil end
  local a = volume().audiocfg_of(doc)
  if not a.off_on_token_removal then return nil end
  local s = util.token_off_s(doc)
  local function again(state, seconds)
    return { state = { token_off_int = state }, commands = { { kind = "timer.once", name = "device.token_off", seconds = seconds } } }
  end
  -- services.tokens empties token_off_int at each token taken off: `waiting` is this one's
  if util.is_playing(doc) then return again({ waiting = true }, math.min(s, cfg(doc, "token_off_poll_s", 10))) end
  if (doc.token_off_int or {}).waiting then return again({ quiet = (ev or {}).now }, s) end
  return { state = { token_off_int = {} },
           commands = { { kind = "log", level = "info", key = "device.token_off" },
                        emit("power.off_request", { reason = "token" }) } }
end

--- Anything the child or a page does keeps the Jooki awake.
function power.on_activity(doc, ev)
  local a2 = activity_of(doc)
  if a2.last == ev.now and not a2.warned then return nil end
  a2.last, a2.warned = ev.now, nil
  return { state = { activity = a2 } }
end

-- What a page sends by itself, whoever holds the Jooki: asking for the state and giving the time, at
-- every (re)connection, a few minutes apart for as long as the page is open (#47). Counting them as
-- activity kept a Jooki paused from the app awake for ever, the page still open in a tab.
local PASSIVE = { GET_STATE = true, OJ_TIME = true, ["state.get"] = true }

--- A command from a page (v1) or an app (v2): activity, unless it only reads or gives the time.
function power.on_command(doc, ev)
  local name = ev.name
  if name == nil and ev.type == "api.cmd" then
    local ok, msg = pcall(require("vendor.json").decode, ev.raw or "")
    name = ok and type(msg) == "table" and msg.type or nil
  end
  if PASSIVE[name] then return nil end
  return power.on_activity(doc, ev)
end

-- ------------------------------------------------------------------ power off
local POWEROFF_FRAME_S = 0.15
function power.on_off_request(doc, ev)
  if ev.reason ~= "button" and ev.reason ~= "page" then
    -- the token taken off: a child is there, a little goodbye (#52); never for the others (the
    -- fifteen quiet minutes, the battery), which can come while a child sleeps
    local sound = ev.reason == "token" and "goodbye" or nil
    return { commands = { emit("system.event", { name = "Evt.Jooki.Poweroff", sound = sound, after = { type = "shutdown.request", reason = ev.reason } }) } }
  end
  if (doc.poweroff_int or {}).step then return nil end
  local after = copy(doc); after.poweroff_int = { step = 1, reason = ev.reason }; after.lights_boot_int = {}
  local r = lights.on_apply(after)
  r.state.poweroff_int = after.poweroff_int; r.state.lights_boot_int = {}
  -- No power-off sound, and no music during the acknowledgement. Keep the
  -- desired volume; effective_volume holds all output at zero until shutdown.
  table.insert(r.commands, 1, volume().volume_command(after, 0))
  r.commands[#r.commands + 1] = emit("playback.pause_request", { source = "shutdown", now = ev.now })
  r.commands[#r.commands + 1] = { kind = "bus.publish", topic = "/j/audio/out/stop", payload = "3" }
  r.commands[#r.commands + 1] = { kind = "timer.cancel", name = "device.lights_boot" }
  r.commands[#r.commands + 1] = { kind = "timer.once", name = "device.poweroff", seconds = POWEROFF_FRAME_S }
  return r
end

function power.on_off_frame(doc)
  local s = copy(doc.poweroff_int or {})
  if not s.step then return nil end
  if s.step == 6 then
    -- The heart is also the charging light of a Jooki switched off: give the driver back, unless
    -- the parent asked for darkness.
    local cmds = { emit("shutdown.request", { reason = s.reason }) }
    if not lights.requested_off(doc) then
      table.insert(cmds, 1, { kind = "bus.publish", topic = "/j/ht/output/raw_write", payload = "34 8" })
    end
    return { commands = cmds }
  end
  s.step = s.step + 1
  local after = copy(doc); after.poweroff_int = s
  local r = lights.on_apply(after); r.state.poweroff_int = s
  r.commands[#r.commands + 1] = { kind = "timer.once", name = "device.poweroff", seconds = POWEROFF_FRAME_S }
  return r
end

function power.on_shutdown_request(doc, ev)
  local a = volume().audiocfg_of(doc)
  local cmds = {
    { kind = "files.write", path = volume().audiocfg_path(doc), doc = a, version = 1 },
    { kind = "bus.publish", topic = LED .. "set_raw", payload = "ALL,0,0,0" },
    { kind = "bus.publish", topic = "/j/all/quit", payload = '"from-player"' },
    { kind = "shell", action = "sync" },
  }
  if not lights.off(doc) then table.insert(cmds, 3, { kind = "bus.publish", topic = LED .. "set_raw", payload = "CIRCLE," .. table.concat(lights.colour(doc, "off"), ",") }) end
  if ev.reason ~= "signal" then cmds[#cmds + 1] = { kind = "shell", action = "poweroff" } end
  cmds[#cmds + 1] = { kind = "shutdown", reason = ev.reason or "requested" }
  return { commands = cmds }
end

-- ------------------------------------------------------------------ boot / timers / install
--- Boot: the inactivity timer, and the charger read from its file (the power controller only reports
--- a cable change: without this a Jooki plugged in at boot would believe it runs on battery).
function power.on_boot(_, ev)
  -- plugged at start (1.x did the same): known from the first second, so no cable sound either
  local connected
  if ev.plugged == "1" then connected = true elseif ev.plugged == "0" then connected = false end
  return { state = { power = { level = { mv = 0, p = 0, t = 0 }, connected = connected }, activity = { last = ev.now or 0, buttons = {} } },
           commands = { { kind = "timer.every", name = "device.inactivity", seconds = 30 } } }
end

-- the power timers, each handler on its own name (kernel.dispatch on_timer)
local TIMERS = {
  ["device.inactivity"] = power.on_inactivity,
  ["device.poweroff"] = power.on_off_frame,
  ["device.token_off"] = power.on_token_off,
}
power.TIMERS = TIMERS

--- Any of the power timers, by name (the specs drive this one; the kernel routes each name itself).
function power.on_timer(doc, ev)
  local fn = TIMERS[ev.name]
  if not fn then return nil end
  return fn(doc, ev)
end

power.on_shutdown_request = require("services.device.volume_test").wrap(power.on_shutdown_request)

function power.install(api, dispatch)
  dispatch.on("boot", "device.power", power.on_boot)
  for name, fn in pairs(TIMERS) do dispatch.on_timer(name, "device.power", fn) end
  dispatch.on("power.battery", "device.power", power.on_battery)
  dispatch.on("power.plugged", "device.power", power.on_plugged)
  dispatch.on("power.charging", "device.power", power.on_charging)
  dispatch.on("power.off_request", "device.power", power.on_off_request)
  dispatch.on("shutdown.request", "device.power", power.on_shutdown_request)
  dispatch.on("host.terminating", "device.power", function(doc) return power.on_shutdown_request(doc, { reason = "signal" }) end)
  for _, t in ipairs({ "nfc.tag", "playback.request" }) do dispatch.on(t, "device.power", power.on_activity) end
  for _, t in ipairs({ "api.cmd", "v1.cmd" }) do dispatch.on(t, "device.power", power.on_command) end
  api.command("device.power_off", nil,function(doc, _, ev) return power.on_off_request(doc, { reason = "page", now = ev.now }) end)
end

return power
