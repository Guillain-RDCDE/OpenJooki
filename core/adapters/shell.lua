-- adapters.shell: named actions only, never a free command string (ADR-0008).
-- Each action lists its program and how its arguments are checked. Output is
-- read from a pipe; no temp file is ever written. A counter lets the budget
-- test see how many processes the core started.
local shell = {}

local function is_lang(s) return type(s) == "string" and s:match("^[A-Z][A-Z]$") ~= nil end
local function is_path(s) return type(s) == "string" and s:sub(1, 1) == "/" and not s:find("[%c'\"\\]") and not s:find("%.%.") end
-- an SSH public key on one line: the one definition is services.security (pure), checked again here
local is_pubkey = require("services.security").is_pubkey
shell.is_pubkey = is_pubkey
-- a network name: lower-case letters, digits, inner hyphens, 1-32 characters ("" = back to the factory name)
local function is_hostname(s) return type(s) == "string" and #s <= 32 and (s:match("^[a-z0-9]$") or s:match("^[a-z0-9][a-z0-9%-]*[a-z0-9]$")) ~= nil end
-- an address the updater may fetch from: our GitHub (releases, Pages) or the bench's own server
local function is_update_url(s)
  if type(s) ~= "string" or #s > 200 or not s:match("^[%w%-%._~:/%?=&%%]+$") then return false end
  return (s:match("^https://github%.com/Guillain%-RDCDE/OpenJooki/") or s:match("^https://guillain%-rdcde%.github%.io/OpenJooki/")
          or s:match("^http://127%.0%.0%.1:%d+/")) ~= nil
end
shell.is_update_url = is_update_url
-- the relay (#50): a whole number, and an https address with nothing a shell or curl could read as more
local function is_relay_id(n) return type(n) == "number" and n % 1 == 0 and n >= 1 and n <= 1000000000 end
local function is_relay_url(s)
  return type(s) == "string" and #s <= 2048 and s:match("^https://[%w%[]") ~= nil and not s:find("[%c%s'\"\\`]")
end
shell.is_relay_url = is_relay_url
-- a WebDAV music server (#61): like the relay, but http is allowed too (a server on the home network).
-- The login never rides here: it is in a curl config file (-K), out of the process list.
local function is_webdav_url(s)
  return type(s) == "string" and #s <= 2048 and s:match("^https?://[%w%[]") ~= nil and not s:find("[%c%s'\"\\`]")
end
shell.is_webdav_url = is_webdav_url

-- name -> { argv = function(args) -> list | nil, err ; background = bool }
shell.ACTIONS = {
  -- Fixed, short PCM asset; a separate player leaves audio_ctrl's paused music loaded.
  volume_test_start = { argv = function(a)
    if type(a.id) ~= "number" or a.id % 1 ~= 0 or a.id < 1 or a.id > 1000000000
        or not is_path(a.file) or not a.file:match("/volume%-test%.wav$")
        or (a.output ~= "speaker" and a.output ~= "headphones") then return nil, "bad volume test" end
    return { "sh", "-c", [=[
P=/tmp/oj-volume-test.$1
rm -f "$P.pid" "$P.status"
(
  aplay -q -D "$2" "$3" </dev/null >/dev/null 2>&1 &
  A=$!; echo "$A" > "$P.pid"
  wait "$A"; R=$?
  echo "$R" > "$P.status"
) </dev/null >/dev/null 2>&1 &
# Hand back only once cancellation can find the player (normally a few ms; well over 200 ms on a
# real Jooki just after a volume change wrote to the card, and giving up there killed the tone).
N=0
while [ ! -s "$P.pid" ] && [ ! -s "$P.status" ] && [ "$N" -lt 150 ]; do busybox usleep 10000; N=$((N+1)); done
[ -s "$P.pid" ] || [ -s "$P.status" ]]=], "volume_test", tostring(a.id), a.output, a.file }
  end },
  volume_test_stop = { argv = function(a)
    if type(a.id) ~= "number" or a.id % 1 ~= 0 or a.id < 1 or a.id > 1000000000 then return nil, "bad volume test" end
    return { "sh", "-c", [=[
P=/tmp/oj-volume-test.$1
A=$(cat "$P.pid" 2>/dev/null)
case "$A" in ''|*[!0-9]*) ;; *)
  if tr '\000' ' ' < "/proc/$A/cmdline" 2>/dev/null | grep -qE '(^|[/ ])aplay .*volume-test[.]wav( |$)'; then kill -9 "$A" 2>/dev/null; fi ;;
esac
rm -f "$P.pid" "$P.status"
exit 0]=], "volume_test_stop", tostring(a.id) }
  end },
  sync           = { argv = function() return { "sync" } end },
  probe_audio    = { argv = function(a) if not (is_path(a.file) and is_path(a.image) and is_path(a.out)) then return nil, "bad path" end
                             return { "/jooki/app/services/ml-audio-probe-wrapper.sh", a.file, a.image, a.out } end },
  set_lang       = { argv = function(a) if not is_lang(a.lang) then return nil, "bad lang" end return { "/jooki/app/services/lang_set.sh", a.lang } end },
  toysafe_update = { argv = function() return { "/jooki/app/services/toy_safe_update.sh" } end },
  volume_mode    = { argv = function(a)
    if type(a.bypass) ~= "boolean" then return nil, "invalid volume mode" end
    return { "/usr/bin/amixer", "-q", "set", "Toysafe override", a.bypass and "on" or "off" }
  end },
  -- louder headphones (services.util.hp_gain, #10): the sound chip's playback gain on card 0, only
  -- the factory 0 dB (31) or +6 dB (37)
  hp_gain        = { argv = function(a) if a.db ~= 0 and a.db ~= 6 then return nil, "bad gain" end
                             return { "/usr/bin/amixer", "-q", "-c", "0", "cset", "name=MERCURY Playback Volume", tostring(31 + a.db) } end },
  speak_info     = { argv = function() return { "/jooki/app/services/speak_info.sh" } end, background = true },
  radio          = { argv = function(a) return { "/jooki/app/services/radio.sh", a.wifi and "true" or "false", a.bt and "true" or "false" } end },
  -- the phone's time while the Jooki's own clock is unset (services.device on_clock): whole UTC seconds, 2024-2099
  set_clock      = { argv = function(a) local u = a.utc
                             if type(u) ~= "number" or u ~= math.floor(u) or u < 1704067200 or u >= 4102444800 then return nil, "bad time" end
                             return { "date", "-u", "-s", "@" .. string.format("%d", u) } end },
  power_overheat = { argv = function() return { "/jooki/app/services/power_overheat.sh" } end, background = true },
  -- the broker, when the core cannot reach it (adapters.broker_watch): started again only if it is not
  -- running, exactly as /etc/rcS.d/S58_mosquitto.sh starts it at boot
  -- The hardware controllers stop "cleanly" (exit 0) when the broker goes, and their launcher only
  -- restarts a crash: without them tokens, buttons and power are deaf (seen on a Jooki, 29/09).
  -- Started again as ml-start-app.sh starts them (same launcher, same nice level), if missing.
  broker_start   = { argv = function() return { "sh", "-c", [[
if ps 2>/dev/null | grep -q '[m]osquitto -c'; then echo running; exit 0; fi
rm -f /var/run/mosquitto.pid
# detached from our pipe: a daemon holding it would keep the core waiting for its output for good
/usr/sbin/mosquitto -c /etc/mosquitto/mosquitto.conf -d </dev/null >/dev/null 2>&1 || { echo failed; exit 0; }
sleep 1
L=/jooki/bin/ml-launch-controller.sh; n=0
for c in "gpio_ctrl -5" "ht_ctrl -1" "esp32_ctrl -5"; do
  set -- $c
  p=/jooki/bin/$1
  [ "$1" = esp32_ctrl ] && { e=$(/jooki/bin/oj-esp32-ctrl 2>/dev/null); [ -x "$e" ] && p=$e; }
  if [ -x "$L" ] && [ -x "$p" ] && ! pidof "$1" >/dev/null 2>&1; then
    "$L" "$p" "$2" </dev/null >/dev/null 2>&1 &
    n=$((n+1))
  fi
done
echo "started controllers=$n"]] } end },
  poweroff       = { argv = function() return { "/sbin/poweroff" } end },
  -- the Wi-Fi watchdog's restart (services.network): never during an OpenJooki update
  watchdog_reboot = { argv = function() return { "sh", "-c", [[
if [ -e /tmp/oj-updating ]; then rm -f /data/openjooki/quiet_boot; echo updating; exit 0; fi
logger -t openjooki-core "warn network.watchdog: restarting the Jooki to bring the Wi-Fi back"
sync; sleep 1; /sbin/reboot]] } end, background = true },
  -- maintenance SSH (docs/adr/0007): a second dropbear on 2222 (the factory one on 22 keeps root off);
  -- turned off after an hour by the core. Killing targets only the 2222 instance, never port 22.
  -- The keys live on /data (kept across A/B updates, which rewrite /home): put back before dropbear starts.
  ssh_on         = { argv = function() return { "sh", "-c", [[
K=/data/openjooki/authorized_keys; H=/home/root/.ssh
if [ -s "$K" ]; then mkdir -p "$H" && chmod 700 "$H" && cp "$K" "$H/authorized_keys" && chmod 600 "$H/authorized_keys"; fi
dropbear -p 2222 -R >/dev/null 2>&1; echo on]] } end, background = true },
  -- a public key for the maintenance access (checked by the core: type, base64, comment), at most five kept
  ssh_key_add    = { argv = function(a) if not is_pubkey(a.key) then return nil, "bad key" end
                             return { "sh", "-c", [[
K=/data/openjooki/authorized_keys; H=/home/root/.ssh
mkdir -p /data/openjooki || exit 1
touch "$K"; grep -qxF "$1" "$K" || printf '%s\n' "$1" >> "$K"
tail -n 5 "$K" > "$K.tmp" && mv "$K.tmp" "$K" && chmod 600 "$K"
mkdir -p "$H" && chmod 700 "$H" && cp "$K" "$H/authorized_keys" && chmod 600 "$H/authorized_keys"
sync; echo ok]], "ssh_key_add", a.key } end },
  ssh_key_clear  = { argv = function() return { "sh", "-c", "rm -f /data/openjooki/authorized_keys /home/root/.ssh/authorized_keys; sync; echo ok" } end },
  ssh_off        = { argv = function() return { "sh", "-c",
                             "for p in $(ps 2>/dev/null | grep 'dropbear -p 2222' | grep -v grep | awk '{print $1}'); do kill $p 2>/dev/null; done; echo off" } end },
  -- MQTT on the LAN for home automation: flip the flag, then let the boot script rebuild the
  -- broker config and restart it (it adds/removes a LAN listener bound to the Wi-Fi IP, password required).
  mqtt_lan       = { argv = function(a) return { "sh", "-c", [[
if [ "$1" = "on" ]; then touch /data/openjooki/mqtt_lan; else rm -f /data/openjooki/mqtt_lan; fi
[ -x /etc/rcS.d/S57_oj-security.sh ] && /etc/rcS.d/S57_oj-security.sh >/dev/null 2>&1
echo ok]], "mqtt_lan", (a.on == true) and "on" or "off" } end, background = true },
  -- OpenJooki updates (docs/18): the Jooki itself fetches version.json / the installer, in the background,
  -- from the addresses the configuration gives (kernel.config update_*_url; the bench serves its own)
  update_check   = { argv = function(a) if not is_path(a.out) then return nil, "bad path" end
                             if not is_update_url(a.url) then return nil, "bad url" end
                             return { "sh", "-c", [[
O="$1"; U="$2"; echo '{"pending":true}' > "$O"
if curl -fsSL --max-time 30 "$U" -o "$O.tmp"; then mv "$O.tmp" "$O"; else echo '{"error":"offline"}' > "$O"; fi]], "update_check", a.out, a.url } end, background = true },
  update_start   = { argv = function(a) if not (is_path(a.status) and is_path(a.link)) then return nil, "bad path" end
                             if not is_update_url(a.url) then return nil, "bad url" end
                             return { "sh", "-c", [[
S="$1"; L="$2"; U="$3"; [ -e /tmp/oj-updating ] && exit 0; touch /tmp/oj-updating; : > "$S"; ln -sf "$S" "$L"
if curl -fsSL --max-time 60 "$U" -o /tmp/oj-o.sh; then sh /tmp/oj-o.sh; else echo '[openjooki] ERROR: cannot reach GitHub - nothing changed' >> "$S"; fi
rm -f /tmp/oj-updating]], "update_start", a.status, a.link, a.url } end, background = true },
  -- the Wi-Fi chip firmware on trial (docs/32): oj-esp32-trial does the checks and the writing (at the
  -- next start); this only fetches the package, asks it, says where it stands in OUT, and restarts
  chip_trial     = { argv = function(a) if not is_path(a.out) then return nil, "bad path" end
                             if a.op ~= "status" and a.op ~= "try" and a.op ~= "back" and a.op ~= "auto" then return nil, "bad op" end
                             if (a.op == "try" or a.op == "auto") and not is_update_url(a.url) then return nil, "bad url" end
                             return { "sh", "-c", [[
O="$1"; OP="$2"; U="$3"; T=${OJ_CHIP_TOOL:-/jooki/bin/oj-esp32-trial}; R=${OJ_CHIP_REBOOT:-reboot}; P=${OJ_CHIP_PKG:-/data/openjooki/esp32-candidate.tgz}; M=/tmp/oj-chip.out
st() { "$T" status 2>/dev/null | head -n 1 | sed 's/^state: //'; }
put() { { "$T" status 2>/dev/null | grep -E '^(state|version): '; echo "step: $1"; if [ -f "$M" ]; then cat "$M"; fi; } > "$O.tmp" && mv -f "$O.tmp" "$O"; }
if [ ! -x "$T" ]; then printf 'state: none\nstep: unavailable\n' > "$O"; exit 0; fi
A=${OJ_CHIP_AUTO:-/data/openjooki/esp32-auto}.$(echo "$U" | sed 's/.*[-.]\([0-9a-f]\{8\}\)\.tgz$/\1/;s/[^0-9a-z]//g')
case "$OP" in
  auto)
    [ -e /tmp/oj-chip-busy ] || [ -e /tmp/oj-updating ] || [ -e "$A" ] && exit 0
    case "$(st)" in none) ;; accepted) "$T" status 2>/dev/null | grep -q '^version: older' || exit 0 ;; *) exit 0 ;; esac
    OP=try ;;
esac
case "$OP" in
  status) [ -e /tmp/oj-chip-busy ] || rm -f "$M"; [ -e /tmp/oj-chip-busy ] || put idle ;;
  try)
    [ -e /tmp/oj-chip-busy ] && exit 0; touch /tmp/oj-chip-busy; rm -f "$M"; put downloading
    if curl -fsSL --max-time 300 "$U" -o "$P.part" && mv -f "$P.part" "$P"; then
      : > "$A"; sync
      put checking; "$T" install "$P" > "$M" 2>&1
      if [ "$(st)" = staged ]; then put restarting; rm -f /tmp/oj-chip-busy; sync; sleep 3; $R; exit 0; fi
      put refused
    else rm -f "$P.part"; echo "NOT OK  the Jooki could not download the new firmware" > "$M"; put refused; fi
    rm -f /tmp/oj-chip-busy ;;
  back)
    [ -e /tmp/oj-chip-busy ] && exit 0; rm -f "$M"; "$T" uninstall > "$M" 2>&1
    if [ "$(st)" = restore ]; then put restarting; sync; sleep 3; $R; exit 0; fi
    put idle ;;
esac]], "chip_trial", a.out, a.op, a.url or "" } end, background = true },
  df             = { argv = function(a) if not is_path(a.dir) then return nil, "bad path" end return { "df", "-k", a.dir } end },
  -- a song an app sent over https (#50): the player has no TLS, curl has. curl writes it to the music
  -- card as it comes, and the web server hands it to the player over http while it grows
  -- (adapters.httpd /relay/). One at a time: the one before is stopped and removed.
  -- `cred` (a curl config file, #61 WebDAV): present -> the song needs a login (http allowed, the
  -- login stays in the file, never in the process list); absent -> the #50 relay, https only.
  relay_start    = { argv = function(a)
    if not is_path(a.dir) or not is_relay_id(a.id) then return nil, "bad relay" end
    if type(a.max_bytes) ~= "number" or a.max_bytes < 1 or a.max_bytes % 1 ~= 0 then return nil, "bad relay" end
    local protos
    if a.cred ~= nil then
      if not is_path(a.cred) or not is_webdav_url(a.url) then return nil, "bad relay" end
      protos = "=http,https"
    else
      if not is_relay_url(a.url) then return nil, "bad relay" end
      protos = "=https"
    end
    return { "sh", "-c", [=[
D="$1"; F="$1/r-$2"; U="$3"; M="$4"; K="$5"; P="$6"
mkdir -p "$D" || exit 1
for p in "$D"/r-*.pid; do
  C=$(cat "$p" 2>/dev/null)
  case "$C" in ''|*[!0-9]*) ;; *) tr '\000' ' ' < "/proc/$C/cmdline" 2>/dev/null | grep -q '^curl ' && kill "$C" 2>/dev/null ;; esac
done
rm -f "$D"/r-*
: > "$F"
if [ -n "$K" ]; then
  (
    curl -sSL --fail --proto "$P" --proto-redir "$P" --connect-timeout 15 --max-filesize "$M" -K "$K" -D "$F.h" -o "$F" "$U" </dev/null >/dev/null 2>"$F.err" &
    C=$!; echo "$C" > "$F.pid"
    wait "$C"; echo "$?" > "$F.end"; rm -f "$F.pid"
  ) </dev/null >/dev/null 2>&1 &
else
  (
    curl -sSL --fail --proto "$P" --proto-redir "$P" --connect-timeout 15 --max-filesize "$M" -D "$F.h" -o "$F" "$U" </dev/null >/dev/null 2>"$F.err" &
    C=$!; echo "$C" > "$F.pid"
    wait "$C"; echo "$?" > "$F.end"; rm -f "$F.pid"
  ) </dev/null >/dev/null 2>&1 &
fi
exit 0]=], "relay_start", a.dir, tostring(a.id), a.url, string.format("%d", a.max_bytes), a.cred or "", protos }
  end, background = true },
  -- WebDAV music server (#61): the Jooki lists a folder itself (PROPFIND depth 1), login in the curl
  -- config file (-K, out of the process list), the XML answer written atomically for the core to read.
  -- `<oj-error/>` is written instead when the server could not be reached or refused.
  webdav_list    = { argv = function(a)
    if not is_webdav_url(a.url) or not is_path(a.cred) or not is_path(a.out) then return nil, "bad webdav" end
    return { "sh", "-c", [=[
U="$1"; K="$2"; O="$3"
if curl -sS --fail --proto =http,https --proto-redir =http,https --connect-timeout 10 --max-time 25 \
  -X PROPFIND -H 'Depth: 1' -H 'Content-Type: application/xml' \
  --data '<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/><d:getcontentlength/><d:getcontenttype/></d:prop></d:propfind>' \
  -K "$K" "$U" -o "$O.tmp" 2>"$O.err"; then
  mv -f "$O.tmp" "$O"
else
  printf '<oj-error/>' > "$O.tmp" && mv -f "$O.tmp" "$O"
fi]=], "webdav_list", a.url, a.cred, a.out }
  end, background = true },
  -- the WebDAV login file written by the core (files.write_text): make it readable by root only
  webdav_cred_finalize = { argv = function(a)
    if not is_path(a.path) then return nil, "bad path" end
    return { "sh", "-c", 'chmod 600 "$1" 2>/dev/null; echo ok', "webdav_cred_finalize", a.path }
  end },
  -- the logs the original system piled up (docs/20): the Papertrail queue and the never-rotated file, once at boot;
  -- and the Wi-Fi chip's dumps of its network slots (name and password in hex), which syslog-ng.conf now drops:
  -- rewritten in place (cat >), as syslog-ng keeps today's file open
  log_cleanup    = { argv = function() return { "sh", "-c", [[
cd /jooki/external/logs/syslog-ng 2>/dev/null || exit 0
rm -f syslog-ng-0*.qf
if [ -f syslog-ng.log ]; then tail -n 3000 syslog-ng.log > syslog-ng.old.log; rm -f syslog-ng.log; fi
P='WCM_NVS: (\[idx [0-9]+\] settings|(0x[0-9a-fA-F]+ +)?[0-9a-fA-F]{2}( [0-9a-fA-F]{2})*( |$))'
for f in jooki-*.log syslog-ng.old.log; do
  [ -f "$f" ] && grep -qE "$P" "$f" || continue
  sed -r "/$P/d" "$f" > /tmp/oj-log.$$ && cat /tmp/oj-log.$$ > "$f"; rm -f /tmp/oj-log.$$
done
exit 0]] } end, background = true },
  -- what web_ctrl serves: /tmp/web_ctrl_dirs/{public,uploads,wifi_setup,deezer} rebuilt once at boot (1.x setupWebServer).
  -- In the background (0.8 s on the device, web_ctrl starts 5 s after the core): a failure goes to syslog itself.
  -- The page is linked BEFORE the family's folders are made: a music partition that cannot be written (a worn
  -- card, #27) used to stop the script before any link, and every address answered 404.
  setup_web_dirs = { argv = function(a) if not is_path(a.data) then return nil, "bad path" end
                             return { "sh", "-c", [[
D="$1"; W=/tmp/web_ctrl_dirs
fail() { logger -t openjooki-core "error boot.web_dirs_failed"; exit 1; }
rm -rf "$W" && mkdir -p "$W/public" "$W/wifi_setup/setup" "$W/deezer" || fail
ln -s "$D/uploads" "$W/uploads" && ln -s "$D/artwork" "$W/public/artwork" || fail
for f in /jooki/app/www/public/*; do [ -e "$f" ] && ln -s "$f" "$W/public/"; done
for f in /jooki/app/www/wifi_setup/public/*; do [ -e "$f" ] && ln -s "$f" "$W/wifi_setup/setup/"; done
for f in /jooki/app/www/deezer/*; do [ -e "$f" ] && ln -s "$f" "$W/deezer/"; done
rm -f "$D"/uploads/upload_* 2>/dev/null
mkdir -p "$D/uploads" "$D/artwork" || fail
exit 0]], "setup_web_dirs", a.data } end, background = true },
  -- the Jooki's own Spotify account forgotten (services.streaming): spotify_ctrl only saves the first account
  -- that reaches it with none, so it is stopped, its file removed, and it starts again with no account, as
  -- S51_ml-start-app-audio.sh starts it. The next account that picks the Jooki in the Spotify app is the one
  -- it keeps, restarts included. SIGTERM: the launcher stops too (exit 143) instead of restarting it.
  spotify_forget = { argv = function(a) if not is_path(a.file) then return nil, "bad path" end
                             return { "sh", "-c", [[
for p in $(pidof spotify_ctrl 2>/dev/null); do kill "$p" 2>/dev/null; done
n=0; while pidof spotify_ctrl >/dev/null 2>&1 && [ $n -lt 10 ]; do sleep 1; n=$((n+1)); done
rm -f "$1"; sync
if [ -x /jooki/bin/spotify_ctrl ] && [ ! -e /data/mode/SPOTIFY_OFF ] && [ ! -e /data/mode/WIFI_OFF ]; then
  /jooki/bin/ml-launch-realtime.sh /jooki/bin/spotify_ctrl </dev/null >/dev/null 2>&1 &
fi
echo ok]], "spotify_forget", a.file } end, background = true },
  md5            = { argv = function(a) if not is_path(a.file) then return nil, "bad path" end return { "md5sum", a.file } end },
  -- the name chosen on the page: kept on /data (survives A/B updates), applied now; the boot script
  -- (ml-jooki-hostname.sh) applies it again at every start. /etc/hostname keeps the factory name (device id).
  set_name       = { argv = function(a) if not (a.name == "" or is_hostname(a.name)) then return nil, "bad name" end
                             return { "sh", "-c", [[
N="$1"; F=/data/openjooki/hostname
mkdir -p /data/openjooki || exit 1
if [ -z "$N" ]; then rm -f "$F"; N=$(cat /etc/hostname); else printf '%s\n' "$N" > "$F.tmp" && mv "$F.tmp" "$F" || exit 1; fi
sync; hostname "$N"]], "set_name", a.name } end },
}

shell.count = 0
local runner = nil     -- tests inject a fake runner(argv, background) -> output, rc

local function quote(s) return "'" .. tostring(s):gsub("'", "'\\''") .. "'" end

local function run(argv, background)
  local parts = {}
  for _, a in ipairs(argv) do parts[#parts + 1] = quote(a) end
  local cmd = table.concat(parts, " ") .. " 2>&1"
  if background then
    os.execute("(" .. cmd .. ") >/dev/null &")
    return "", 0
  end
  local p = io.popen(cmd, "r")
  if not p then return nil, -1 end
  local out = p:read("*a")
  local ok, _, code = p:close()
  return out, (ok == true and 0) or tonumber(code) or 1
end

--- Run a named action. Returns output, exit code | nil, reason.
function shell.run(name, args)
  local action = shell.ACTIONS[name]
  if not action then return nil, "unknown action: " .. tostring(name) end
  local argv, err = action.argv(args or {})
  if not argv then return nil, name .. ": " .. tostring(err) end
  shell.count = shell.count + 1
  return (runner or run)(argv, action.background == true)
end

function shell._set_runner(fn) runner = fn end
function shell._argv(name, args) local a = shell.ACTIONS[name]; return a and a.argv(args or {}) end

return shell
