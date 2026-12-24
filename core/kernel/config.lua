-- kernel.config: every tunable in one place, with its default and its meaning.
-- Values can be overridden by a table (config.load) that main.lua reads from the
-- JSON file named by the OPENJOOKI_CONFIG environment variable (the bench sets it;
-- a Jooki has none), never by code elsewhere. Handlers read the copy in doc.config.
local config = {}

config.defaults = {
  -- paths
  data_dir = "/jooki/external/jooki",         -- family data (playlists, tracks, tokens...)
  system_dir = "/jooki/app/system",           -- event sounds shipped with the firmware
  scratch_dir = "/run/openjooki",             -- tmpfs scratch (never the flash)
  version_file = "/etc/openjooki-version",
  plugged_file = "/sys/kernel/htdrv/plugged",  -- "1" when the charger is in (read once at boot, like 1.x)
  wifi_watchdog_file = "/data/openjooki/wifi_watchdog",   -- restarts in a row made by the Wi-Fi watchdog
  quiet_boot_file = "/data/openjooki/quiet_boot",         -- present: the next start plays no "ready" chime
  -- present when the installer patched spotify_ctrl to start a playlist at a track and time
  -- (tools/openjooki/spotify_direct.py); on the partition itself, so a rollback leaves it behind
  spotify_direct_file = "/jooki/lib/spotify-direct",
  -- bus
  mqtt_host = "127.0.0.1",
  mqtt_port = 1883,
  mqtt_client_id = "openjooki-core",
  mqtt_keepalive_s = 30,
  mqtt_reconnect_min_s = 1,
  mqtt_reconnect_max_s = 30,
  broker_watch_s = 20,                        -- broker unreachable this long -> start it again (0 = never)
  -- Wi-Fi watchdog (services.network): offline this long, radios on, nothing playing -> restart the Jooki
  wifi_watchdog_s = 10 * 60,                  -- 0 = never
  wifi_watchdog_max = 2,                      -- restarts in a row without Wi-Fi, then it stops trying
  -- our own web server (adapters.httpd): serves the page and /upload so web_ctrl (with /ll and
  -- /cmd) can stop (ADR-0007). 0 = off (the bench smoke, or to fall back to web_ctrl).
  http_port = 80,
  web_public_dir = "/tmp/web_ctrl_dirs/public",   -- what web_ctrl served, rebuilt at boot
  -- an https song from an app (#50): the player has no TLS, so curl fetches it to this folder on the
  -- music card and the web server above hands it to the player over http (/relay/). "" = refused.
  relay_dir = "/jooki/external/oj-relay",
  relay_max_mb = 600,                         -- one song bigger than this is cut there
  -- WebDAV / Nextcloud music server (#61): the login (a curl config file, -K) lives on /data, so it
  -- survives an A/B update; the account itself (address + user, no password) is a data file next to
  -- audiocfg. "" = the WebDAV integration is refused.
  webdav_cred_file = "/data/openjooki/webdav.conf",
  -- Wired headphones through the USB-C port (a passive USB-C to jack adapter, no chip in it). The
  -- detection follows Muuselabs' player.lua (services.device): usb_mux pulls the line up on battery,
  -- two readings in a row decide. false = never leave the speaker. Bluetooth is separate.
  headphone_jack = true,
  -- the start-up "waiting for Wi-Fi" side-dot chase (services.device): interval between frames.
  -- 0 = off. Off the real Jooki (bench, smoke) it is set to 0 so it adds no idle bus traffic.
  wifi_anim_s = 0.45,
  -- loop
  tick_s = 0.5,                               -- longest wait when nothing is due
  state_publish_min_interval_s = 0.25,        -- coalescing window for state patches
  error_budget_per_minute = 20,               -- a handler over budget is disabled
  -- power (from the original program, docs/22 §3.6)
  inactivity_warn_s = 14 * 60,
  inactivity_off_s = 15 * 60,
  token_off_s = 15,                           -- the token taken off, with "switch off" on: off after this (#52)
  token_off_poll_s = 10,                      -- ... something still plays: look again this often, then wait it again
  battery_warn_percent = 20,
  battery_off_percent = 10,
  battery_off_mv = 3500,   -- shut down cleanly before the Holtek's hard cut at ~3.40 V (services.device.power)
  overheat_mc = 80000,
  -- streaming module (ADR-0009)
  streaming_enabled = true,
  -- the Spotify account the daemon logs back into at every start: spotify_ctrl writes it only for the
  -- first account that reaches it with no account at all; its name starts the file, NUL-terminated
  spotify_credentials_file = "/data/spotify/credentials.bin",
  -- OpenJooki updates (services.update): where the Jooki reads the newest version and the installer.
  -- The bench points both at its own web server (adapters.shell only accepts GitHub or 127.0.0.1).
  update_manifest_url = "https://github.com/Guillain-RDCDE/OpenJooki/releases/latest/download/version.json",
  update_script_url = "https://guillain-rdcde.github.io/OpenJooki/o.sh",
  -- the Wi-Fi chip firmware on trial (docs/32): its package, pinned by its SHA-256 in oj-esp32-trial
  chip_package_url = "https://github.com/Guillain-RDCDE/OpenJooki/releases/download/esp32-wifi/openjooki-esp32-d87df74a.tgz",
  -- since 2.5.17 every Jooki takes it by itself (#51), once, chip_auto_s after starting, when it is
  -- online and plays nothing (services.update); 0 = never on its own (the page still offers it)
  chip_auto_s = 600,
}

local current = {}

local function copy(t)
  local out = {}
  for k, v in pairs(t) do out[k] = v end
  return out
end

--- Build the effective configuration: defaults, then overrides (unknown keys are refused).
function config.load(overrides)
  current = copy(config.defaults)
  for k, v in pairs(overrides or {}) do
    if config.defaults[k] == nil then error("unknown config key: " .. tostring(k)) end
    if type(v) ~= type(config.defaults[k]) then
      error("config " .. k .. ": expected " .. type(config.defaults[k]) .. ", got " .. type(v))
    end
    current[k] = v
  end
  return current
end

function config.get(key)
  local v = current[key]
  if v == nil then
    if config.defaults[key] == nil then error("unknown config key: " .. tostring(key)) end
    return config.defaults[key]
  end
  return v
end

function config.all() return copy(current) end

config.load({})
return config
